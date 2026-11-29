import { NextResponse } from "next/server";
import { requireVerifiedSession } from "@/lib/server/auth-session";
import { checkRateLimit, rateLimitExceededResponse } from "@/lib/server/rate-limit";
import { readBoundedJsonObject } from "@/lib/server/safe-json";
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
  const upper = typeof v === "string" ? v.trim().toUpperCase() : "A1";
  if (upper === "A0" || upper === "A1" || upper === "A2" || upper === "B1" || upper === "B2") {
    return upper;
  }
  return "A1";
}

function normalizeSector(v: unknown): EmployerSector | "all" {
  if (v === "healthcare" || v === "hospitality" || v === "logistics") return v;
  return "all";
}

function clampInt(v: unknown, min: number, max: number, fallback: number): number {
  const num = typeof v === "number" ? v : typeof v === "string" ? Number(v) : NaN;
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, Math.round(num)));
}

/**
 * POST /api/employers/match
 * Evaluates a candidate's verified readiness metrics against the 16 German employers
 * and strictly gates surfacing (`eligible` only when all 4 readiness gates pass).
 */
export async function POST(req: Request) {
  const auth = await requireVerifiedSession(req);
  if (auth.response) return auth.response;

  const rl = checkRateLimit(`emp-match:${auth.session.uid}`, {
    limit: 60,
    windowMs: 60 * 60 * 1000,
  });
  if (!rl.allowed) return rateLimitExceededResponse(rl.resetAt);

  const parsed = await readBoundedJsonObject(req, 8_192);
  if (parsed.response) return parsed.response;
  const body = parsed.data;

  try {
    const trackId: PathwayTrackId = isTrackId(body.trackId) ? body.trackId : "pflege_medizin";
    const currentCefr = normalizeCefr(body.currentCefr);
    const readinessScore = clampInt(body.readinessScore, 0, 100, 0);
    const completedDossierMilestones = clampInt(body.completedDossierMilestones, 0, 12, 0);
    const overdueMistakesCount = clampInt(body.overdueMistakesCount, 0, 50, 0);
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
  } catch {
    return NextResponse.json(
      { ok: false, error: "Employer matching evaluation failed." },
      { status: 500 },
    );
  }
}
