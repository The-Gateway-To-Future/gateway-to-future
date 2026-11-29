import { NextResponse } from "next/server";
import { requireVerifiedSession } from "@/lib/server/auth-session";
import { checkRateLimit, rateLimitExceededResponse } from "@/lib/server/rate-limit";
import {
  readBoundedJsonObject,
  sanitizePromptInput,
  sanitizeUntrustedText,
} from "@/lib/server/safe-json";
import { invokeStructuredJsonSkill } from "@/lib/ai/skills/provider";
import {
  PATHWAY_READINESS_SKILL,
  buildDeterministicPathwayGuidance,
  buildPathwayGuidancePrompts,
  normalizePathwayGuidanceAiResult,
  type PathwayGuidanceInput,
} from "@/lib/ai/skills/pathway-readiness-advisor";
import { isMistakeCode } from "@/lib/mistake-dna/taxonomy";
import { PATHWAY_TRACKS, type PathwayTrackId } from "@/lib/pathway-readiness";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function isTrackId(v: unknown): v is PathwayTrackId {
  return v === "studienkolleg_uni" || v === "ausbildung_dual" || v === "pflege_medizin";
}

function normalizeCefrInput(v: unknown): PathwayGuidanceInput["currentCefr"] {
  const upper = typeof v === "string" ? v.trim().toUpperCase() : "A1";
  if (upper === "A0" || upper === "A1" || upper === "A2" || upper === "B1" || upper === "B2") {
    return upper;
  }
  return "A1";
}

function clampInt(v: unknown, min: number, max: number, fallback: number): number {
  const num = typeof v === "number" ? v : typeof v === "string" ? Number(v) : NaN;
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, Math.round(num)));
}

export async function POST(req: Request) {
  const auth = await requireVerifiedSession(req);
  if (auth.response) return auth.response;

  const rl = checkRateLimit(`ai-pathway:${auth.session.uid}`, {
    limit: 24,
    windowMs: 60 * 60 * 1000,
  });
  if (!rl.allowed) return rateLimitExceededResponse(rl.resetAt);

  const parsed = await readBoundedJsonObject(req, 16_384);
  if (parsed.response) return parsed.response;
  const body = parsed.data;

  try {
    const trackId: PathwayTrackId = isTrackId(body.trackId) ? body.trackId : "studienkolleg_uni";
    const track = PATHWAY_TRACKS[trackId];
    const currentCefr = normalizeCefrInput(body.currentCefr);
    const readinessScore = clampInt(body.readinessScore, 0, 100, 0);

    const completedMilestoneIds = Array.isArray(body.completedMilestoneIds)
      ? body.completedMilestoneIds
          .slice(0, 32)
          .map((item) => sanitizeUntrustedText(item, 64))
          .filter(Boolean)
      : [];
    const completedSet = new Set(completedMilestoneIds);
    const missingMilestones = track.milestones
      .filter((m) => !completedSet.has(m.stepId) && !completedSet.has(m.id))
      .map((m) => ({
        title: m.title,
        authority: m.authority,
        divisionCode: m.divisionCode,
        actionHref: m.actionHref,
        actionLabel: m.actionLabel,
      }));

    const completedMilestoneCount = clampInt(
      body.completedMilestoneCount,
      0,
      track.milestones.length,
      track.milestones.length - missingMilestones.length,
    );

    const topMistakeCodes = Array.isArray(body.topMistakeCodes)
      ? body.topMistakeCodes
          .slice(0, 10)
          .filter(isMistakeCode)
          .slice(0, 5)
      : [];

    const sanitizedNote = sanitizePromptInput(body.studentNote, 280);

    const input: PathwayGuidanceInput = {
      trackId,
      currentCefr,
      readinessScore,
      completedMilestoneCount,
      totalMilestoneCount: track.milestones.length,
      missingMilestones,
      dueMistakesCount: clampInt(body.dueMistakesCount, 0, 50, 0),
      topMistakeCodes,
      eligibleEmployerCount:
        body.eligibleEmployerCount !== undefined
          ? clampInt(body.eligibleEmployerCount, 0, 16, 0)
          : undefined,
      totalEmployerCount: clampInt(body.totalEmployerCount, 1, 16, 16),
      studentNote: sanitizedNote || undefined,
    };

    const allowLiveAi = Boolean(auth.session) && body.preferAi !== false;

    if (allowLiveAi) {
      const { systemPrompt, userPrompt } = buildPathwayGuidancePrompts(input);
      const skillRes = await invokeStructuredJsonSkill<Record<string, unknown>>({
        systemPrompt,
        userPrompt,
        preferredEngine: PATHWAY_READINESS_SKILL.preferredEngine,
        temperature: PATHWAY_READINESS_SKILL.temperature,
        timeoutMs: PATHWAY_READINESS_SKILL.timeoutMs,
      });

      if (skillRes.ok && skillRes.data && skillRes.engine !== "offline-heuristic") {
        const guidance = normalizePathwayGuidanceAiResult(skillRes.data, input);
        return NextResponse.json({
          ok: true,
          guidance,
          skill: {
            id: PATHWAY_READINESS_SKILL.id,
            version: PATHWAY_READINESS_SKILL.version,
            engine: skillRes.engine,
            latencyMs: skillRes.latencyMs,
          },
        });
      }
    }

    const guidance = buildDeterministicPathwayGuidance(input);
    return NextResponse.json({
      ok: true,
      guidance,
      skill: {
        id: PATHWAY_READINESS_SKILL.id,
        version: PATHWAY_READINESS_SKILL.version,
        engine: "offline-heuristic",
        latencyMs: 0,
      },
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Pathway guidance evaluation failed." },
      { status: 500 },
    );
  }
}
