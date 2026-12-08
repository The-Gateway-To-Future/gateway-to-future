import { isFreeAccessEnabled } from "@/lib/access";
import { NextResponse } from "next/server";
import { requireVerifiedSession } from "@/lib/server/auth-session";
import {
  getUnlockedProductSlugs,
  getWorkbookById,
  getWorkbookForClient,
} from "@/lib/server/catalog";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function normalizeGermanAnswer(val: string): string {
  return val
    .trim()
    .toLowerCase()
    .replace(/[.!?]+$/g, "")
    .replace(/\s+/g, " ");
}

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireVerifiedSession(req);
  if (auth.response) return auth.response;

  const { id } = await context.params;
  const workbook = await getWorkbookForClient(
    id,
    auth.session.email,
    auth.session.uid,
  );
  if (!workbook) {
    return NextResponse.json({ error: "Workbook not found." }, { status: 404 });
  }

  return NextResponse.json({ workbook });
}

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireVerifiedSession(req);
  if (auth.response) return auth.response;

  const { id } = await context.params;
  const wb = getWorkbookById(id);
  if (!wb) {
    return NextResponse.json({ error: "Workbook not found." }, { status: 404 });
  }

  // Enforce entitlement before revealing correct answers & explanations
  const isFreeAccess = isFreeAccessEnabled();
  if (!isFreeAccess && !wb.isFree) {
    const unlocked = await getUnlockedProductSlugs(auth.session.email, auth.session.uid);
    if (!unlocked.has(wb.productSlug)) {
      return NextResponse.json(
        { error: "This workbook is locked. Unlock it to submit answers and view solutions." },
        { status: 402 },
      );
    }
  }

  const body = (await req.json().catch(() => ({}))) as {
    answers?: Record<string, string>;
    questionId?: string;
  };
  const answers = body.answers || {};
  const targetQuestionId =
    typeof body.questionId === "string" && body.questionId.trim()
      ? body.questionId.trim()
      : null;

  const targetQuestions = targetQuestionId
    ? wb.questions.filter((q) => q.id === targetQuestionId)
    : wb.questions;

  if (targetQuestionId && targetQuestions.length === 0) {
    return NextResponse.json({ error: "Question not found in workbook." }, { status: 404 });
  }

  const graded = targetQuestions.map((q) => {
    const given = (answers[q.id] || "").trim();
    const expectedList = Array.isArray(q.answer)
      ? q.answer
      : q.answer
        ? [q.answer]
        : [];

    const isCorrect =
      given.length > 0 &&
      expectedList.some(
        (exp) => normalizeGermanAnswer(exp) === normalizeGermanAnswer(given),
      );

    const correctOptionId = q.type === "mcq" ? expectedList[0] || "" : undefined;

    const displayCorrect =
      q.type === "mcq" && q.options
        ? (() => {
            const opt = q.options.find((o) => o.id === expectedList[0]);
            return opt ? `${opt.id.toUpperCase()}) ${opt.text}` : expectedList[0];
          })()
        : expectedList[0] || "";

    return {
      id: q.id,
      label: q.label,
      given,
      isCorrect,
      correctOptionId,
      correctAnswer: displayCorrect,
      explanation: q.explanation || "",
    };
  });

  const correctCount = graded.filter((g) => g.isCorrect).length;
  const percent = Math.round((correctCount / Math.max(1, graded.length)) * 100);

  return NextResponse.json({
    score: correctCount,
    total: graded.length,
    percent,
    items: graded,
  });
}
