import { isFreeAccessEnabled } from "@/lib/access";
import { NextResponse } from "next/server";
import { isLevel } from "@/lib/config";
import { requireVerifiedSession } from "@/lib/server/auth-session";
import { getServerExamTest, getUnlockedProductSlugs } from "@/lib/server/catalog";
import { checkRateLimit, rateLimitExceededResponse } from "@/lib/server/rate-limit";
import type { Option, Question } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface CheckItemBody {
  level?: string;
  testId?: string;
  section?: "lesen" | "hoeren";
  itemId?: string;
  given?: string;
}

function formatOptionLabel(options: Option[] | undefined, val: string | null): string {
  if (!val) return "";
  if (val === "richtig") return "Richtig (True)";
  if (val === "falsch") return "Falsch (False)";
  const found = (options || []).find((o) => o.id === val);
  return found ? `${found.id.toUpperCase()}) ${found.text}` : val;
}

export async function POST(req: Request) {
  const auth = await requireVerifiedSession(req);
  if (auth.response) return auth.response;

  const session = auth.session;
  const callerKey = session.uid || session.email;

  const rl = checkRateLimit(`exam-check-item:${callerKey}`, {
    limit: 240,
    windowMs: 60 * 60 * 1000,
  });
  if (!rl.allowed) return rateLimitExceededResponse(rl.resetAt);

  const body = (await req.json().catch(() => ({}))) as CheckItemBody;
  const rawLevel = (body.level || "b1").toLowerCase().trim();
  const level = isLevel(rawLevel) ? rawLevel : "b1";
  const testId = (body.testId || `gtf-${level}-modelltest-1`).trim().toLowerCase();
  const section = body.section === "hoeren" ? "hoeren" : "lesen";
  const itemId = (body.itemId || "").trim();
  const given = (body.given || "").trim();

  if (!itemId) {
    return NextResponse.json({ error: "Missing itemId." }, { status: 400 });
  }

  const test = getServerExamTest(level, testId);

  // Enforce same entitlement lock as /api/drive/fetch-test
  const isFreeAccess = isFreeAccessEnabled();
  if (!isFreeAccess && !test.isFree) {
    if (!session) {
      return NextResponse.json(
        { error: "Authentication required to verify answers for this pack." },
        { status: 401 },
      );
    }
    try {
      const unlocked = await getUnlockedProductSlugs(session.email, session.uid);
      if (test.productSlug && !unlocked.has(test.productSlug)) {
        return NextResponse.json(
          { error: "This mock test pack is locked." },
          { status: 402 },
        );
      }
    } catch {
      return NextResponse.json(
        { error: "Unable to verify pack entitlement right now." },
        { status: 503 },
      );
    }
  }

  if (section === "lesen") {
    for (const teil of test.sections.lesen.teile) {
      if (teil.kind === "reading") {
        const q: Question | undefined = teil.questions.find((it) => it.id === itemId);
        if (q) {
          const correctId = (q.answer || "").trim();
          const isCorrect = Boolean(given && correctId && given === correctId);
          const opts = q.type === "mcq" ? q.options : undefined;
          return NextResponse.json({
            ok: true,
            itemId,
            isCorrect,
            correctId,
            correctText: formatOptionLabel(opts, correctId),
            givenText: formatOptionLabel(opts, given),
            explanation: q.explanation || "",
          });
        }
      } else {
        const gap = teil.gaps.find(
          (g) => g.id === itemId || `gap-${g.id}` === itemId,
        );
        if (gap) {
          const correctId = (gap.answer || "").trim();
          const isCorrect = Boolean(given && correctId && given === correctId);
          const pool = gap.options || teil.wordBank || [];
          return NextResponse.json({
            ok: true,
            itemId,
            isCorrect,
            correctId,
            correctText: formatOptionLabel(pool, correctId),
            givenText: formatOptionLabel(pool, given),
            explanation: gap.explanation || "",
          });
        }
      }
    }
  } else {
    for (const teil of test.sections.hoeren.teile) {
      const q = teil.questions.find((it) => it.id === itemId);
      if (q) {
        const correctId = (q.answer || "").trim();
        const isCorrect = Boolean(given && correctId && given === correctId);
        const opts = q.type === "mcq" ? q.options : undefined;
        return NextResponse.json({
          ok: true,
          itemId,
          isCorrect,
          correctId,
          correctText: formatOptionLabel(opts, correctId),
          givenText: formatOptionLabel(opts, given),
          explanation: q.explanation || "",
        });
      }
    }
  }

  return NextResponse.json({ error: "Question not found in exam section." }, { status: 404 });
}
