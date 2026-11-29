import { NextResponse } from "next/server";
import { requireVerifiedSession } from "@/lib/server/auth-session";
import { serverEnv } from "@/lib/server/env";
import { recordMistakeOccurrencesAdmin } from "@/lib/server/mistake-dna-admin";
import {
  checkRateLimit,
  rateLimitExceededResponse,
  signAiEvaluation,
} from "@/lib/server/rate-limit";
import {
  invokeGeminiAudioJsonSkill,
  invokeStructuredJsonSkill,
  transcribeAudioWithGroqWhisper,
} from "@/lib/ai/skills/provider";
import {
  SPEAKING_COACH_SKILL,
  buildSprechenPrompts,
  evaluateSprechenDeterministic,
  normalizeAudioMimeType,
  normalizeSprechenAiResult,
} from "@/lib/ai/skills/speaking-shadowing-coach";
import { buildMistakeCoachingNotes } from "@/lib/ai/skills/mistake-dna-coach";
import { isMistakeCode, type MistakeCode } from "@/lib/mistake-dna/taxonomy";
import type { SprechenEvaluation } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_AUDIO_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_TRANSCRIPT_CHARS = 5000;

export async function POST(req: Request) {
  const auth = await requireVerifiedSession(req);
  if (auth.response) return auth.response;

  const rl = checkRateLimit(`ai-sprechen:${auth.session.uid}`, {
    limit: 25,
    windowMs: 60 * 60 * 1000,
  });
  if (!rl.allowed) return rateLimitExceededResponse(rl.resetAt);

  try {
    const form = await req.formData();
    const audio = form.get("audio");
    const level = String(form.get("level") || "b1");
    const teilId = String(form.get("teilId") || "sprechen-1");
    const teilTitle = String(form.get("teilTitle") || "Sprechen Teil 1");
    const durationSeconds = Math.max(0, Math.min(600, Number(form.get("durationSeconds") || 0)));
    const clientTranscript = String(form.get("clientTranscript") || "")
      .trim()
      .slice(0, MAX_TRANSCRIPT_CHARS);
    const promptBulletsRaw = String(form.get("promptBullets") || "[]");
    let promptBullets: string[] = [];
    try {
      const parsed = JSON.parse(promptBulletsRaw);
      promptBullets = Array.isArray(parsed) ? parsed.map(String).slice(0, 12) : [];
    } catch {
      promptBullets = [];
    }

    const hasAudioFile = audio instanceof File && audio.size > 0;
    if (hasAudioFile && audio.size > MAX_AUDIO_BYTES) {
      return NextResponse.json(
        { error: "Audiodatei ist zu groß (maximal 10 MB erlaubt)." },
        { status: 413 },
      );
    }

    const persistSprechenMistakes = async (evaluation: SprechenEvaluation) => {
      const occurrences = (evaluation.corrections || [])
        .filter((c) => isMistakeCode(c.mistakeCode))
        .map((c) => ({
          errorKey: c.mistakeCode as MistakeCode,
          source: "sprechen" as const,
          prompt: teilTitle,
          wrong: c.original,
          right: c.corrected,
        }));
      if (occurrences.length === 0 && (evaluation.mistakeTags || []).length > 0) {
        for (const tag of evaluation.mistakeTags || []) {
          occurrences.push({
            errorKey: tag,
            source: "sprechen",
            prompt: teilTitle,
            wrong: "",
            right: "",
          });
        }
      }
      if (occurrences.length > 0) {
        await recordMistakeOccurrencesAdmin(auth.session.uid, occurrences).catch(() => {});
      }
    };

    const signAndWrap = (
      normalized: Omit<SprechenEvaluation, "evalToken">,
    ): SprechenEvaluation => ({
      ...normalized,
      evalToken: signAiEvaluation({
        kind: "sprechen",
        uid: auth.session.uid,
        itemId: normalized.teilId,
        score: normalized.score,
        cefrEstimate: normalized.cefrEstimate,
        evaluatedAt: normalized.evaluatedAt,
      }),
    });

    // 1. Prefer direct single-pass Gemini multimodal audio evaluation (fastest & works natively on Android/iOS without double-hop latency)
    if (hasAudioFile && serverEnv.geminiApiKey) {
      const buf = Buffer.from(await audio.arrayBuffer());
      const mimeType = normalizeAudioMimeType(audio.type);
      const { systemPrompt, userPrompt } = buildSprechenPrompts({
        level,
        teilTitle,
        promptBullets,
        durationSeconds: durationSeconds || 15,
        withAudio: true,
        clientHint: clientTranscript || undefined,
      });

      const audioSkill = await invokeGeminiAudioJsonSkill<Record<string, unknown>>({
        systemPrompt,
        userPrompt,
        audioBuffer: buf,
        mimeType,
        temperature: SPEAKING_COACH_SKILL.temperature,
        timeoutMs: SPEAKING_COACH_SKILL.timeoutMs,
      });

      if (audioSkill.ok && audioSkill.data) {
        const ai = audioSkill.data;
        const geminiTranscript =
          typeof ai.transcript === "string" ? ai.transcript.trim() : clientTranscript;
        const speechWords = geminiTranscript.split(/\s+/).filter(Boolean).length;

        if (ai.speechDetected === false || speechWords < 3) {
          return NextResponse.json(
            {
              error:
                "Keine deutliche deutsche Sprache in der Aufnahme erkannt. Bitte sprechen Sie 2–3 vollständige Sätze ins Mikrofon und versuchen Sie es erneut.",
              code: "NO_SPEECH_DETECTED",
            },
            { status: 422 },
          );
        }

        const evaluation = signAndWrap(
          normalizeSprechenAiResult({
            engine: "gemini",
            transcriptionEngine: "gemini",
            teilId,
            transcript: geminiTranscript,
            durationSeconds: durationSeconds || 15,
            rawAi: ai,
          }),
        );
        await persistSprechenMistakes(evaluation);
        return NextResponse.json({
          evaluation,
          skill: {
            id: SPEAKING_COACH_SKILL.id,
            version: SPEAKING_COACH_SKILL.version,
            engine: "gemini",
            latencyMs: audioSkill.latencyMs,
          },
          coachingNotes: buildMistakeCoachingNotes(evaluation.mistakeTags || []),
        });
      }
    }

    // 2. Optional Groq Whisper fallback if audio is present and Gemini was unavailable
    let transcript = clientTranscript;
    let transcriptionEngine: "groq-whisper" | "gemini" | "browser" | "none" = clientTranscript
      ? "browser"
      : "none";

    if (hasAudioFile && serverEnv.groqApiKey) {
      const whisperText = await transcribeAudioWithGroqWhisper(audio, 16000);
      if (whisperText) {
        transcript = whisperText;
        transcriptionEngine = "groq-whisper";
      }
    }

    // 3. Never fabricate speech if fewer than 4 real words were captured
    const spokenWordCount = transcript.split(/\s+/).filter(Boolean).length;
    if (spokenWordCount < 4) {
      return NextResponse.json(
        {
          error:
            "Keine Sprachaufnahme oder Transkription erkannt. Bitte nehmen Sie Ihre Antwort mit dem Mikrofon auf (mind. 4 Wörter) oder geben Sie Ihre gesprochene Antwort ein.",
          code: "EMPTY_SPEECH_SUBMISSION",
        },
        { status: 422 },
      );
    }

    // 4. Structured transcript evaluation via Gemini / Groq
    const { systemPrompt, userPrompt } = buildSprechenPrompts({
      level,
      teilTitle,
      promptBullets,
      durationSeconds: durationSeconds || 15,
      withAudio: false,
      transcript,
    });

    const textSkill = await invokeStructuredJsonSkill<Record<string, unknown>>({
      systemPrompt,
      userPrompt,
      preferredEngine: SPEAKING_COACH_SKILL.preferredEngine,
      temperature: SPEAKING_COACH_SKILL.temperature,
      timeoutMs: 18000,
    });

    if (textSkill.ok && textSkill.data && textSkill.engine !== "offline-heuristic") {
      const evaluation = signAndWrap(
        normalizeSprechenAiResult({
          engine: textSkill.engine,
          transcriptionEngine,
          teilId,
          transcript,
          durationSeconds: durationSeconds || 15,
          rawAi: textSkill.data,
        }),
      );
      await persistSprechenMistakes(evaluation);
      return NextResponse.json({
        evaluation,
        skill: {
          id: SPEAKING_COACH_SKILL.id,
          version: SPEAKING_COACH_SKILL.version,
          engine: textSkill.engine,
          latencyMs: textSkill.latencyMs,
        },
        coachingNotes: buildMistakeCoachingNotes(evaluation.mistakeTags || []),
      });
    }

    // 5. Honest conservative deterministic fallback on real captured transcript
    const offline = evaluateSprechenDeterministic({
      teilId,
      transcript,
      durationSeconds: durationSeconds || 15,
      transcriptionEngine,
    });
    offline.evalToken = signAiEvaluation({
      kind: "sprechen",
      uid: auth.session.uid,
      itemId: offline.teilId,
      score: offline.score,
      cefrEstimate: offline.cefrEstimate,
      evaluatedAt: offline.evaluatedAt,
    });
    await persistSprechenMistakes(offline);
    return NextResponse.json({
      evaluation: offline,
      skill: {
        id: SPEAKING_COACH_SKILL.id,
        version: SPEAKING_COACH_SKILL.version,
        engine: "offline-heuristic",
        latencyMs: textSkill.latencyMs,
      },
      coachingNotes: buildMistakeCoachingNotes(offline.mistakeTags || []),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Sprechen evaluation failed" },
      { status: 500 },
    );
  }
}
