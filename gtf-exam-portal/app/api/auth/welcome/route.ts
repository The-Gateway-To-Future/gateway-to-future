import { NextRequest, NextResponse } from "next/server";
import { requireVerifiedSession } from "@/lib/server/auth-session";
import { dispatchStudentWelcomeAutomation } from "@/lib/server/automation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/auth/welcome
 * Authenticated endpoint to trigger onboarding welcome automation for the signed-in user only.
 * Uses the single deduplicated automation dispatcher (no duplicate webhook fires).
 */
export async function POST(request: NextRequest) {
  const auth = await requireVerifiedSession(request);
  if (auth.response) return auth.response;

  try {
    const { session } = auth;
    const dispatch = await dispatchStudentWelcomeAutomation({
      studentId: session.studentId,
      name: session.name,
      email: session.email,
      phone: session.phone,
      course: session.course,
      source: "welcome_api",
    });

    return NextResponse.json({
      ok: true,
      queued: dispatch.dispatched,
      deduplicated: Boolean(dispatch.deduplicated),
      email: session.email,
    });
  } catch (err) {
    console.error("[GTF Auth Welcome] Error:", err);
    return NextResponse.json(
      { ok: false, error: "Failed to queue welcome automation." },
      { status: 500 },
    );
  }
}
