import { NextResponse } from "next/server";
import { requireVerifiedSession } from "@/lib/server/auth-session";
import { recordMistakeOccurrencesAdmin } from "@/lib/server/mistake-dna-admin";
import {
  checkRateLimit,
  rateLimitExceededResponse,
  signAiEvaluation,
} from "@/lib/server/rate-limit";
import {
  MISTAKE_DNA_COACH_SKILL,
  buildMistakeCoachingNotes,
  buildMistakeDnaSchreibenPrompts,
  countGermanWords,
  evaluateSchreibenDeterministic,
  normalizeSchreibenAiResult,
} from "@/lib/ai/skills/mistake-dna-coach";
import { invokeStructuredJsonSkill } from "@/lib/ai/skills/provider";
import { isMistakeCode, type MistakeCode } from "@/lib/mistake-dna/taxonomy";
import type { SchreibenEvaluation } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_SUBMISSION_CHARS = 6000;

interface EvaluateSchreibenBody {
  level?: string;
  taskId?: string;
  taskTitle?: string;
  register?: "informell" | "formell" | "forum";
  situation?: string;
  leitpunkte?: string[];
  minWords?: number;
  text?: string;
}

export async function POST(req: Request) {
  const auth = await requireVerifiedSession(req);
  if (auth.response) return auth.response;

  const rl = checkRateLimit(`ai-schreiben:${auth.session.uid}`, {
    limit: 30,
    windowMs: 60 * 60 * 1000,
  });
  if (!rl.allowed) return rateLimitExceededResponse(rl.resetAt);

  try {
    const body = (await req.json()) as EvaluateSchreibenBody;
    const text = (body.text || "").trim();

    if (text.length < 10) {
      return NextResponse.json(
        { error: "Bitte schreiben Sie mindestens einen kurzen deutschen Text (mind. 10 Zeichen)." },
        { status: 400 },
      );
    }

    if (text.length > MAX_SUBMISSION_CHARS) {
      return NextResponse.json(
        { error: `Text ist zu lang (max. ${MAX_SUBMISSION_CHARS} Zeichen erlaubt).` },
        { status: 400 },
      );
    }

    const words = countGermanWords(text);
    const taskId = (body.taskId || "schreiben-1").trim();

    const { systemPrompt, userPrompt } = buildMistakeDnaSchreibenPrompts({
      level: body.level,
      taskId,
      taskTitle: body.taskTitle,
      register: body.register,
      situation: body.situation,
      leitpunkte: body.leitpunkte,
      minWords: body.minWords,
      text,
    });

    const persistMistakeDna = async (evaluation: SchreibenEvaluation) => {
      const occurrences = (evaluation.corrections || [])
        .filter((c) => isMistakeCode(c.mistakeCode))
        .map((c) => ({
          errorKey: c.mistakeCode as MistakeCode,
          source: "schreiben" as const,
          prompt: body.taskTitle || "Schreiben",
          wrong: c.original,
          right: c.corrected,
        }));
      if (occurrences.length === 0 && (evaluation.mistakeTags || []).length > 0) {
        for (const tag of evaluation.mistakeTags || []) {
          occurrences.push({
            errorKey: tag,
            source: "schreiben",
            prompt: body.taskTitle || "Schreiben",
            wrong: "",
            right: "",
          });
        }
      }
      if (occurrences.length > 0) {
        await recordMistakeOccurrencesAdmin(auth.session.uid, occurrences).catch(() => {});
      }
    };

    const skillResult = await invokeStructuredJsonSkill<Record<string, unknown>>({
      systemPrompt,
      userPrompt,
      preferredEngine: MISTAKE_DNA_COACH_SKILL.preferredEngine,
      temperature: MISTAKE_DNA_COACH_SKILL.temperature,
      timeoutMs: MISTAKE_DNA_COACH_SKILL.timeoutMs,
    });

    let evaluation: SchreibenEvaluation;

    if (skillResult.ok && skillResult.data && skillResult.engine !== "offline-heuristic") {
      const normalized = normalizeSchreibenAiResult({
        engine: skillResult.engine,
        taskId,
        wordCount: words,
        rawAi: skillResult.data,
      });
      evaluation = {
        ...normalized,
        evalToken: signAiEvaluation({
          kind: "schreiben",
          uid: auth.session.uid,
          itemId: taskId,
          score: normalized.score,
          cefrEstimate: normalized.cefrEstimate,
          evaluatedAt: normalized.evaluatedAt,
        }),
      };
    } else {
      evaluation = evaluateSchreibenDeterministic({
        level: body.level,
        taskId,
        taskTitle: body.taskTitle,
        register: body.register,
        situation: body.situation,
        leitpunkte: body.leitpunkte,
        minWords: body.minWords,
        text,
      });
      evaluation.evalToken = signAiEvaluation({
        kind: "schreiben",
        uid: auth.session.uid,
        itemId: evaluation.taskId,
        score: evaluation.score,
        cefrEstimate: evaluation.cefrEstimate,
        evaluatedAt: evaluation.evaluatedAt,
      });
    }

    await persistMistakeDna(evaluation);

    const coachingNotes = buildMistakeCoachingNotes(evaluation.mistakeTags || []);
    return NextResponse.json({
      evaluation,
      skill: {
        id: MISTAKE_DNA_COACH_SKILL.id,
        version: MISTAKE_DNA_COACH_SKILL.version,
        engine: evaluation.engine,
        latencyMs: skillResult.latencyMs,
      },
      coachingNotes,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Evaluation failed" },
      { status: 500 },
    );
  }
}
