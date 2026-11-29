import { NextResponse } from "next/server";
import { requireVerifiedSession } from "@/lib/server/auth-session";
import { checkRateLimit, rateLimitExceededResponse } from "@/lib/server/rate-limit";
import {
  evaluateCandidateEmployerMatches,
  type CandidateCefrLevel,
  type EmployerSector,
} from "@/lib/employers/readiness-matching";
import type { PathwayTrackId } from "@/lib/pathway-readiness";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function isTrackId(v: unknown): v is PathwayTrackId {
  return v === "studienkolleg_uni" || v === "ausbildung_dual" || v === "pflege_medizin";
}

function normalizeCefr(v: unknown): CandidateCefrLevel {
  const upper = String(v || "A1").toUpperCase();
  if (upper === "A0" || upper === "A1" || upper === "A2" || upper === "B1" || upper === "B2") {
    return upper;
  }
  return "A1";
}

function normalizeSector(v: unknown): EmployerSector | "all" {
  if (v === "healthcare" || v === "hospitality" || v === "logistics") return v;
  return "all";
}

/**
 * POST /api/employers/match
 * Evaluates a candidate's verified readiness metrics against the 16 German employers
 * and strictly gates surfacing (`eligible` only when all 4 readiness gates pass).
 */
export async function POST(req: Request) {
  const auth = await requireVerifiedSession(req);
  if (auth.response) return auth.response;

  try {
    const rl = checkRateLimit(`emp-match:${auth.session.uid}`, {
      limit: 60,
      windowMs: 60 * 60 * 1000,
    });
    if (!rl.allowed) return rateLimitExceededResponse(rl.resetAt);

    const body = (await req.json()) as Record<string, unknown>;
    const trackId: PathwayTrackId = isTrackId(body.trackId) ? body.trackId : "pflege_medizin";
    const currentCefr = normalizeCefr(body.currentCefr);
    const readinessScore = Math.max(0, Math.min(100, Math.round(Number(body.readinessScore) || 0)));
    const completedDossierMilestones = Math.max(
      0,
      Math.min(12, Math.round(Number(body.completedDossierMilestones) || 0)),
    );
    const overdueMistakesCount = Math.max(
      0,
      Math.min(50, Math.round(Number(body.overdueMistakesCount) || 0)),
    );
    const sectorFilter = normalizeSector(body.sectorFilter);

    const summary = evaluateCandidateEmployerMatches({
      trackId,
      currentCefr,
      readinessScore,
      completedDossierMilestones,
      overdueMistakesCount,
      sectorFilter,
    });

    return NextResponse.json({
      ok: true,
      authenticated: true,
      uid: auth.session.uid,
      summary,
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Employer matching failed." },
      { status: 500 },
    );
  }
}
