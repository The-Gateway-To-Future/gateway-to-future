import crypto from "crypto";
import fs from "fs";
import path from "path";
import { NextResponse } from "next/server";
import {
  auth as googleTtsAuth,
  texttospeech as createTtsClient,
} from "googleapis/build/src/apis/texttospeech";
import {
  getJourneySafeSpeakingRate,
  getNaturalSpeakingRateForLevel,
  resolveProsodyLevel,
  textToNaturalGermanPlainText,
  textToNaturalGermanSsml,
  voiceSupportsSsml,
  type ProsodyCefrLevel,
} from "@/lib/audio/german-prosody";
import { requireVerifiedSession } from "@/lib/server/auth-session";
import { serverEnv } from "@/lib/server/env";
import { parseRange } from "@/lib/server/http-range";
import { checkRateLimit, rateLimitExceededResponse } from "@/lib/server/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_TEXT_LENGTH = 2000;
const MAX_CACHE_ENTRIES = 500;
const CACHE_CONTROL_PRIVATE = "private, max-age=86400";
/** Per Google Cloud TTS request timeout (unchanged 5s fast-fail contract). */
const GOOGLE_TTS_TIMEOUT_MS = 5000;
/** Stop attempting further voices once this much wall-clock time has elapsed. */
const GOOGLE_TTS_TOTAL_BUDGET_MS = 8000;

const ALLOWED_CORS_ORIGINS = new Set([
  "https://app.gatewaytofuture.com",
  "https://www.gatewaytofuture.com",
  "capacitor://localhost",
  "ionic://localhost",
  "https://localhost",
  "http://localhost",
  "http://localhost:3000",
]);

function buildCorsHeaders(req: Request): Record<string, string> {
  const origin = (req.headers.get("origin") || "").trim();
  if (origin && ALLOWED_CORS_ORIGINS.has(origin)) {
    return {
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Credentials": "true",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization, Range",
      "Access-Control-Expose-Headers": "Content-Length, Content-Range, Accept-Ranges, X-GTF-TTS-Voice",
      Vary: "Origin, Cookie, Authorization",
    };
  }
  return {
    Vary: "Cookie, Authorization",
  };
}

function resolveGoogleTtsServiceAccount(): {
  clientEmail: string;
  privateKey: string;
  projectId: string;
} | null {
  const defaultProject =
    process.env.GOOGLE_CLOUD_PROJECT ||
    process.env.GCLOUD_PROJECT ||
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ||
    "gateway-to-future";

  // 1. Primary production credential in Vercel: FIREBASE_SERVICE_ACCOUNT_JSON
  const rawJson = (process.env.FIREBASE_SERVICE_ACCOUNT_JSON || "").trim();
  if (rawJson) {
    try {
      const parsed = JSON.parse(rawJson) as {
        project_id?: string;
        client_email?: string;
        private_key?: string;
      };
      const key = (parsed.private_key || "").replace(/\\n/g, "\n");
      if (
        parsed.client_email &&
        key.includes("BEGIN") &&
        key.includes("PRIVATE KEY") &&
        key.length > 800
      ) {
        return {
          clientEmail: parsed.client_email.trim(),
          privateKey: key,
          projectId: (parsed.project_id || defaultProject).trim(),
        };
      }
    } catch {
      // Fall through to discrete env vars
    }
  }

  // 2. Discrete Firebase Admin credentials
  const fbEmail = (process.env.FIREBASE_CLIENT_EMAIL || "").trim();
  const fbKey = (process.env.FIREBASE_PRIVATE_KEY || "")
    .trim()
    .replace(/^"|"$/g, "")
    .replace(/\\n/g, "\n");
  if (fbEmail && fbKey.includes("BEGIN") && fbKey.includes("PRIVATE KEY") && fbKey.length > 800) {
    return {
      clientEmail: fbEmail,
      privateKey: fbKey,
      projectId: (process.env.FIREBASE_PROJECT_ID || defaultProject).trim(),
    };
  }

  // 3. Legacy GOOGLE_CLIENT_EMAIL / GOOGLE_PRIVATE_KEY
  const pem = serverEnv.googlePrivateKey || "";
  if (
    serverEnv.googleClientEmail &&
    pem.includes("BEGIN") &&
    pem.includes("PRIVATE KEY") &&
    pem.length > 800
  ) {
    return {
      clientEmail: serverEnv.googleClientEmail,
      privateKey: pem,
      projectId: defaultProject,
    };
  }

  return null;
}

type TtsVoiceGender = "female" | "male";
type TtsEngine = "neural2" | "journey";

const globalForTts = globalThis as unknown as {
  __gtfTtsCache?: Map<string, { buf: Buffer; voice: string }>;
};

function getMemoryCache(): Map<string, { buf: Buffer; voice: string }> {
  if (!globalForTts.__gtfTtsCache) {
    globalForTts.__gtfTtsCache = new Map<string, { buf: Buffer; voice: string }>();
  }
  return globalForTts.__gtfTtsCache;
}

function setMemoryCache(key: string, buf: Buffer, voice: string): void {
  const cache = getMemoryCache();
  if (cache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey) cache.delete(oldestKey);
  }
  cache.set(key, { buf, voice });
}

function isInvalidArgumentError(err: unknown): boolean {
  const e = err as {
    code?: number | string;
    status?: number;
    response?: { status?: number };
    message?: string;
  };
  const status = Number(e?.response?.status ?? e?.status ?? e?.code);
  return status === 400 || /INVALID_ARGUMENT|invalid argument/i.test(String(e?.message || ""));
}

interface VoiceAttempt {
  name: string;
  /** SSML only for voices that support it — Journey voices strictly receive plain text. */
  input: { ssml: string } | { text: string };
  audioConfig: { audioEncoding: "MP3"; speakingRate?: number; pitch?: number };
}

/**
 * Builds the ordered voice attempt chain.
 *  - Neural2 voices: SSML `<speak>` + `<break>` pacing, CEFR-calibrated natural speaking rate.
 *  - Journey voices: PLAIN TEXT ONLY (SSML → HTTP 400), punctuation-driven pacing, NO `pitch`,
 *    safe CEFR rate (0.92 A1–A2 · 1.0 B1–B2 · 1.04 C1) with an automatic retry WITHOUT
 *    `speakingRate` if the voice rejects that parameter.
 */
function buildVoiceAttempts(
  text: string,
  level: ProsodyCefrLevel,
  gender: TtsVoiceGender,
  engine: TtsEngine,
): VoiceAttempt[] {
  const neural2Name = gender === "male" ? "de-DE-Neural2-B" : "de-DE-Neural2-F";
  const journeyName = gender === "male" ? "de-DE-Journey-D" : "de-DE-Journey-F";
  const plainText = textToNaturalGermanPlainText(text);

  const neural2: VoiceAttempt[] = [
    {
      name: neural2Name,
      input: voiceSupportsSsml(neural2Name)
        ? { ssml: textToNaturalGermanSsml(text, level) }
        : { text: plainText },
      audioConfig: {
        audioEncoding: "MP3",
        speakingRate: getNaturalSpeakingRateForLevel(level),
        pitch: 0.0,
      },
    },
  ];

  const journey: VoiceAttempt[] = [
    {
      name: journeyName,
      input: { text: plainText },
      audioConfig: { audioEncoding: "MP3", speakingRate: getJourneySafeSpeakingRate(level) },
    },
    {
      // Defensive retry: identical plain-text request without speakingRate.
      name: journeyName,
      input: { text: plainText },
      audioConfig: { audioEncoding: "MP3" },
    },
  ];

  return engine === "journey" ? [...journey, ...neural2] : [...neural2, ...journey];
}

async function synthesizeViaGoogleCloud(
  text: string,
  level: ProsodyCefrLevel,
  gender: TtsVoiceGender,
  engine: TtsEngine,
): Promise<{ buf: Buffer; voice: string }> {
  const sa = resolveGoogleTtsServiceAccount();

  const auth = sa
    ? new googleTtsAuth.JWT({
        email: sa.clientEmail,
        key: sa.privateKey,
        scopes: ["https://www.googleapis.com/auth/cloud-platform"],
      })
    : new googleTtsAuth.GoogleAuth({
        scopes: ["https://www.googleapis.com/auth/cloud-platform"],
        projectId:
          process.env.GOOGLE_CLOUD_PROJECT || process.env.GCLOUD_PROJECT || "gateway-to-future",
      });

  const tts = createTtsClient({ version: "v1", auth });
  const attempts = buildVoiceAttempts(text, level, gender, engine);
  const startedAt = Date.now();

  let lastError: unknown;
  for (let i = 0; i < attempts.length; i++) {
    const attempt = attempts[i];
    const elapsed = Date.now() - startedAt;
    if (elapsed >= GOOGLE_TTS_TOTAL_BUDGET_MS) break;

    // Only run the Journey no-speakingRate retry if the previous Journey call was an INVALID_ARGUMENT.
    const prev = attempts[i - 1];
    const isJourneyRetry =
      prev && prev.name === attempt.name && attempt.audioConfig.speakingRate === undefined;
    if (isJourneyRetry && !isInvalidArgumentError(lastError)) continue;

    try {
      const timeoutMs = Math.min(GOOGLE_TTS_TIMEOUT_MS, GOOGLE_TTS_TOTAL_BUDGET_MS - elapsed);
      const response = await Promise.race([
        tts.text.synthesize({
          requestBody: {
            input: attempt.input,
            voice: { languageCode: "de-DE", name: attempt.name },
            audioConfig: attempt.audioConfig,
          },
        }),
        new Promise<never>((_, reject) =>
          setTimeout(
            () => reject(new Error(`Google Cloud TTS timeout (${GOOGLE_TTS_TIMEOUT_MS}ms)`)),
            timeoutMs,
          ),
        ),
      ]);
      const audioContent = response.data.audioContent;
      if (audioContent) {
        return { buf: Buffer.from(audioContent, "base64"), voice: attempt.name };
      }
    } catch (err) {
      lastError = err;
      console.warn(
        `[gtf tts] ${attempt.name} (${"ssml" in attempt.input ? "ssml" : "text"}) failed:`,
        (err as Error)?.message || err,
      );
    }
  }

  throw lastError instanceof Error ? lastError : new Error("Google Cloud TTS synthesis failed");
}

function buildAudioResponse(
  req: Request,
  buf: Buffer,
  rangeHeader: string | null,
  voice: string,
): Response {
  const parsed = parseRange(rangeHeader, buf.length);
  const baseHeaders = {
    "X-GTF-TTS-Voice": voice,
    ...buildCorsHeaders(req),
  };

  if (parsed === "unsatisfiable") {
    return new Response(null, {
      status: 416,
      headers: {
        "Content-Range": `bytes */${buf.length}`,
        "Cache-Control": CACHE_CONTROL_PRIVATE,
        ...baseHeaders,
      },
    });
  }

  if (parsed) {
    const slice = buf.subarray(parsed.start, parsed.end + 1);
    return new Response(new Uint8Array(slice), {
      status: 206,
      headers: {
        "Content-Type": "audio/mpeg",
        "Accept-Ranges": "bytes",
        "Content-Range": `bytes ${parsed.start}-${parsed.end}/${buf.length}`,
        "Content-Length": String(slice.length),
        "Cache-Control": CACHE_CONTROL_PRIVATE,
        "X-Content-Type-Options": "nosniff",
        ...baseHeaders,
      },
    });
  }

  return new Response(new Uint8Array(buf), {
    status: 200,
    headers: {
      "Content-Type": "audio/mpeg",
      "Accept-Ranges": "bytes",
      "Content-Length": String(buf.length),
      "Cache-Control": CACHE_CONTROL_PRIVATE,
      "X-Content-Type-Options": "nosniff",
      ...baseHeaders,
    },
  });
}

const CANONICAL_HOEREN_BY_HASH: Record<string, string> = {
  "2723d84925e8d414e68230958841c7d18e7e347e557a9940a3ec4766e2cc6a79": "a1_sprechen_examiner_sample.mp3",
  "9a26ef330b4fc99d1c026365f0ff72dac61eef56d5a8f4c84183ea981fb9fd2a": "gtf-a2-sprechen-prompt.mp3",
  "6b4683ebb7c8047866467007ec2836aebb0bc9f29874509362d72b3271521ef6": "b1_sprechen_examiner_sample.mp3",
  "da143fb1e302121e4981ba489ff98493224628e6115cbf61623ce9fa3ad9b40c": "b2_sprechen_examiner_sample.mp3",
};

async function handleTtsRequest(
  req: Request,
  params: { text: string; level?: string | null; voice?: string | null; engine?: string | null },
): Promise<Response> {
  const auth = await requireVerifiedSession(req);
  if (auth.response) return auth.response;

  const rl = checkRateLimit(`tts:${auth.session.uid}`, {
    limit: 120,
    windowMs: 60 * 60 * 1000,
  });
  if (!rl.allowed) return rateLimitExceededResponse(rl.resetAt);

  const text = (params.text || "").trim();
  const prosodyLevel = resolveProsodyLevel(params.level);
  const voiceGender: TtsVoiceGender =
    (params.voice || "").toLowerCase() === "male" ? "male" : "female";
  const engine: TtsEngine = (params.engine || "").toLowerCase() === "journey" ? "journey" : "neural2";

  if (!text) {
    return NextResponse.json({ error: "Missing text parameter" }, { status: 400 });
  }
  if (text.length > MAX_TEXT_LENGTH) {
    return NextResponse.json(
      { error: `Text exceeds maximum length (${MAX_TEXT_LENGTH} characters)` },
      { status: 400 },
    );
  }

  const hash = crypto.createHash("sha256").update(text, "utf8").digest("hex");
  const liveCacheKey = `${hash}:${prosodyLevel}:${voiceGender}:${engine}`;
  const rangeHeader = req.headers.get("range");
  const cache = getMemoryCache();

  // 1. In-memory cache hit (exact level/voice/engine, or static SHA-256 hash)
  const memHit = cache.get(liveCacheKey) || cache.get(hash);
  if (memHit) {
    return buildAudioResponse(req, memHit.buf, rangeHeader, memHit.voice);
  }

  // 2. Pre-synthesized static MP3 cache keyed on the RAW text SHA-256 (keeps every existing binding)
  const runtimeRoot = Reflect.apply(process.cwd, process, []) as string;
  const pubDir = path.join(runtimeRoot, "public");
  const canonicalHoerenFile = CANONICAL_HOEREN_BY_HASH[hash];
  const staticPath = canonicalHoerenFile
    ? path.join(pubDir, "audio", "hoeren", canonicalHoerenFile)
    : path.join(pubDir, "audio", "tts", `${hash}.mp3`);
  const staticCdnRel = canonicalHoerenFile
    ? `/audio/hoeren/${canonicalHoerenFile}`
    : `/audio/tts/${hash}.mp3`;
  try {
    if (fs.existsSync(staticPath)) {
      const fileBuf = fs.readFileSync(staticPath);
      if (fileBuf.length > 0) {
        setMemoryCache(hash, fileBuf, "static-cache");
        return buildAudioResponse(req, fileBuf, rangeHeader, "static-cache");
      }
    }
    const cdnRes = await fetch(new URL(staticCdnRel, req.url));
    if (cdnRes.ok) {
      const ab = await cdnRes.arrayBuffer();
      if (ab.byteLength > 0) {
        const fileBuf = Buffer.from(ab);
        setMemoryCache(hash, fileBuf, "static-cache");
        return buildAudioResponse(req, fileBuf, rangeHeader, "static-cache");
      }
    }
  } catch {
    // Fall through to live Google Cloud TTS synthesis
  }

  // 3. Live Google Cloud TTS (Neural2 SSML ⇄ Journey plain text). No unofficial scraping fallback:
  // if Cloud TTS is unavailable, fail fast so the client uses native browser de-DE SpeechSynthesis.
  try {
    const { buf, voice } = await synthesizeViaGoogleCloud(text, prosodyLevel, voiceGender, engine);
    setMemoryCache(liveCacheKey, buf, voice);
    return buildAudioResponse(req, buf, rangeHeader, voice);
  } catch (err) {
    console.warn("[gtf tts] Google Cloud TTS unavailable, signaling browser fallback:", err);
    return NextResponse.json(
      {
        error: "Cloud TTS unavailable — switch to browser German voice synthesis.",
        fallbackMode: "browser_speech_synthesis",
      },
      { status: 503, headers: { "Cache-Control": "no-store", ...buildCorsHeaders(req) } },
    );
  }
}

export async function OPTIONS(req: Request) {
  return new Response(null, {
    status: 204,
    headers: buildCorsHeaders(req),
  });
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  return handleTtsRequest(req, {
    text: searchParams.get("text") || "",
    level: searchParams.get("level"),
    voice: searchParams.get("voice"),
    engine: searchParams.get("engine"),
  });
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as {
    text?: unknown;
    level?: unknown;
    voice?: unknown;
    engine?: unknown;
  };
  return handleTtsRequest(req, {
    text: typeof body.text === "string" ? body.text : "",
    level: typeof body.level === "string" ? body.level : null,
    voice: typeof body.voice === "string" ? body.voice : null,
    engine: typeof body.engine === "string" ? body.engine : null,
  });
}
