import { NextResponse } from "next/server";
import { requireVerifiedSession } from "@/lib/server/auth-session";
import { recordMistakeOccurrencesAdmin } from "@/lib/server/mistake-dna-admin";
import { checkRateLimit, rateLimitExceededResponse } from "@/lib/server/rate-limit";
import { readBoundedJsonObject, sanitizePromptInput } from "@/lib/server/safe-json";
import { invokeGeminiAudioJsonSkill } from "@/lib/ai/skills/provider";
import {
  SHADOWING_COACH_SKILL,
  buildShadowingPrompt,
  normalizeAudioMimeType,
  normalizeShadowingResult,
} from "@/lib/ai/skills/speaking-shadowing-coach";
import { buildMistakeCoachingNotes } from "@/lib/ai/skills/mistake-dna-coach";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_AUDIO_BYTES = 6 * 1024 * 1024; // 6 MB cap for single-turn shadowing clips
const ALLOWED_LEVELS = new Set(["a1", "a2", "b1", "b2", "c1"]);

function normalizeShadowingLevel(raw: unknown): string {
  const lower = typeof raw === "string" ? raw.trim().toLowerCase() : "b1";
  return ALLOWED_LEVELS.has(lower) ? lower : "b1";
}

export async function POST(req: Request) {
  const auth = await requireVerifiedSession(req);
  if (auth.response) return auth.response;

  const rl = checkRateLimit(`ai:shadowing:${auth.session.uid}`, {
    limit: 30,
    windowMs: 60 * 60 * 1000,
  });
  if (!rl.allowed) {
    return rateLimitExceededResponse(rl.resetAt);
  }

  try {
    const contentType = (req.headers.get("content-type") || "").toLowerCase();
    let targetText = "";
    let clientTranscript = "";
    let level = "b1";
    let audioBuffer: Buffer | null = null;
    let audioMimeType = "audio/webm";

    if (contentType.includes("multipart/form-data")) {
      const declaredLen = Number(req.headers.get("content-length") || "0");
      if (Number.isFinite(declaredLen) && declaredLen > MAX_AUDIO_BYTES + 65_536) {
        return NextResponse.json(
          { ok: false, error: "Audio payload exceeds 6 MB limit. Please record a single turn." },
          { status: 413 },
        );
      }

      let form: FormData;
      try {
        form = await req.formData();
      } catch {
        return NextResponse.json(
          { ok: false, error: "Malformed multipart form-data payload." },
          { status: 400 },
        );
      }

      targetText = sanitizePromptInput(form.get("targetText"), 600);
      clientTranscript = sanitizePromptInput(form.get("clientTranscript"), 600);
      level = normalizeShadowingLevel(form.get("level"));

      const audioEntry = form.get("audio");
      if (audioEntry && typeof audioEntry !== "string") {
        const blob = audioEntry as Blob;
        if (blob.size > MAX_AUDIO_BYTES) {
          return NextResponse.json(
            { ok: false, error: "Audio clip exceeds 6 MB limit. Please record a single turn." },
            { status: 413 },
          );
        }
        if (blob.size > 200) {
          const ab = await blob.arrayBuffer();
          audioBuffer = Buffer.from(ab);
          audioMimeType = normalizeAudioMimeType(blob.type || "audio/webm");
        }
      }
    } else {
      const parsed = await readBoundedJsonObject(req, 16_384);
      if (parsed.response) return parsed.response;
      const body = parsed.data;

      targetText = sanitizePromptInput(body.targetText, 600);
      clientTranscript = sanitizePromptInput(body.clientTranscript, 600);
      level = normalizeShadowingLevel(body.level);
    }

    if (!targetText) {
      return NextResponse.json(
        { ok: false, error: "targetText is required for shadowing evaluation." },
        { status: 400 },
      );
    }

    const persistShadowingMistakes = async (
      codes: ReturnType<typeof normalizeShadowingResult>["mistakeCodes"],
      spoken: string,
    ) => {
      if (codes.length === 0) return;
      await recordMistakeOccurrencesAdmin(
        auth.session.uid,
        codes.map((code) => ({
          errorKey: code,
          source: "sprechen" as const,
          prompt: `Shadowing (${level.toUpperCase()})`,
          wrong: spoken.slice(0, 180),
          right: targetText.slice(0, 180),
        })),
      ).catch(() => {});
    };

    // 1. Native Multimodal Gemini German Phonetics Coach
    if (audioBuffer) {
      const prompt = buildShadowingPrompt({ targetText, level });
      const skillRes = await invokeGeminiAudioJsonSkill<{
        transcript?: string;
        pronunciationScore?: number;
        fluencyScore?: number;
        coachingTips?: string[];
        mistakeCodes?: string[];
      }>({
        userPrompt: prompt,
        audioBuffer,
        mimeType: audioMimeType,
        temperature: SHADOWING_COACH_SKILL.temperature,
        timeoutMs: SHADOWING_COACH_SKILL.timeoutMs,
      });

      if (skillRes.ok && skillRes.data) {
        const resolvedTranscript = sanitizePromptInput(
          skillRes.data.transcript || clientTranscript || "",
          600,
        );
        if (!resolvedTranscript) {
          return NextResponse.json(
            {
              ok: false,
              error:
                "Keine deutliche Sprache erkannt. Bitte sprechen Sie nah am Mikrofon auf Deutsch nach.",
            },
            { status: 422 },
          );
        }

        const result = normalizeShadowingResult({
          mode: "gemini_multimodal",
          transcript: resolvedTranscript,
          targetText,
          rawAi: skillRes.data,
        });

        if (result.accuracyScore < 75 || result.pronunciationScore < 75) {
          await persistShadowingMistakes(result.mistakeCodes, resolvedTranscript);
        }

        return NextResponse.json({
          ...result,
          skill: {
            id: SHADOWING_COACH_SKILL.id,
            version: SHADOWING_COACH_SKILL.version,
            engine: "gemini",
            latencyMs: skillRes.latencyMs,
          },
          coachingNotes: buildMistakeCoachingNotes(result.mistakeCodes),
        });
      }
    }

    // 2. Deterministic Transcript Alignment Fallback (requires real captured transcript)
    if (!clientTranscript || clientTranscript.split(/\s+/).filter(Boolean).length < 1) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Keine Sprachaufnahme oder Transkription erkannt. Bitte sprechen Sie den Satz laut nach oder tippen Sie das Gehörte ein.",
        },
        { status: 422 },
      );
    }

    const result = normalizeShadowingResult({
      mode: "transcript_alignment",
      transcript: clientTranscript,
      targetText,
      rawAi: null,
    });

    if (result.accuracyScore < 75) {
      await persistShadowingMistakes(result.mistakeCodes, clientTranscript);
    }

    return NextResponse.json({
      ...result,
      skill: {
        id: SHADOWING_COACH_SKILL.id,
        version: SHADOWING_COACH_SKILL.version,
        engine: "offline-heuristic",
        latencyMs: 0,
      },
      coachingNotes: buildMistakeCoachingNotes(result.mistakeCodes),
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Shadowing evaluation failed." },
      { status: 500 },
    );
  }
}
