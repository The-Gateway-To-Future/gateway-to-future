import { NextResponse } from "next/server";
import { requireVerifiedSession } from "@/lib/server/auth-session";
import { checkRateLimit, rateLimitExceededResponse } from "@/lib/server/rate-limit";
import { invokeStructuredJsonSkill } from "@/lib/ai/skills/provider";
import {
  PATHWAY_READINESS_SKILL,
  buildDeterministicPathwayGuidance,
  buildPathwayGuidancePrompts,
  normalizePathwayGuidanceAiResult,
  type PathwayGuidanceInput,
} from "@/lib/ai/skills/pathway-readiness-advisor";
import { PATHWAY_TRACKS, type PathwayTrackId } from "@/lib/pathway-readiness";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function isTrackId(v: unknown): v is PathwayTrackId {
  return v === "studienkolleg_uni" || v === "ausbildung_dual" || v === "pflege_medizin";
}

function normalizeCefrInput(v: unknown): PathwayGuidanceInput["currentCefr"] {
  const upper = String(v || "A1").toUpperCase();
  if (upper === "A0" || upper === "A1" || upper === "A2" || upper === "B1" || upper === "B2") {
    return upper;
  }
  return "A1";
}

export async function POST(req: Request) {
  const auth = await requireVerifiedSession(req);
  if (auth.response) return auth.response;

  try {
    const rl = checkRateLimit(`ai-pathway:${auth.session.uid}`, {
      limit: 24,
      windowMs: 60 * 60 * 1000,
    });
    if (!rl.allowed) return rateLimitExceededResponse(rl.resetAt);

    const body = (await req.json()) as Record<string, unknown>;
    const trackId: PathwayTrackId = isTrackId(body.trackId) ? body.trackId : "studienkolleg_uni";
    const track = PATHWAY_TRACKS[trackId];
    const currentCefr = normalizeCefrInput(body.currentCefr);
    const readinessScore = Math.max(
      0,
      Math.min(100, Math.round(Number(body.readinessScore) || 0)),
    );
    const completedMilestoneIds = Array.isArray(body.completedMilestoneIds)
      ? body.completedMilestoneIds.map(String)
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

    const completedMilestoneCount = Math.max(
      0,
      Math.min(
        track.milestones.length,
        typeof body.completedMilestoneCount === "number"
          ? Math.round(body.completedMilestoneCount)
          : track.milestones.length - missingMilestones.length,
      ),
    );

    const input: PathwayGuidanceInput = {
      trackId,
      currentCefr,
      readinessScore,
      completedMilestoneCount,
      totalMilestoneCount: track.milestones.length,
      missingMilestones,
      dueMistakesCount: Math.max(0, Math.min(50, Math.round(Number(body.dueMistakesCount) || 0))),
      topMistakeCodes: Array.isArray(body.topMistakeCodes)
        ? body.topMistakeCodes.map(String).slice(0, 5)
        : [],
      eligibleEmployerCount:
        typeof body.eligibleEmployerCount === "number"
          ? Math.max(0, Math.min(16, Math.round(body.eligibleEmployerCount)))
          : undefined,
      totalEmployerCount:
        typeof body.totalEmployerCount === "number" ? Math.round(body.totalEmployerCount) : 16,
      studentNote: typeof body.studentNote === "string" ? body.studentNote.slice(0, 280) : undefined,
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
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Pathway guidance failed." },
      { status: 500 },
    );
  }
}
