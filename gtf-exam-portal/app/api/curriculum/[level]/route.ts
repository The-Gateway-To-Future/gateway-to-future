import { FREE_ACCESS_MODE, isFreeAccessEnabled } from "@/lib/access";
import { NextResponse } from "next/server";
import type { RoadmapWorkbookSummary } from "@/components/GuidedRoadmapTimeline";
import type { DivisionId } from "@/lib/types";
import { getAllMergedProducts } from "@/lib/server/admin-auth";
import { requireVerifiedSession } from "@/lib/server/auth-session";
import {
  ALWAYS_PAID_PRODUCT_SLUGS,
  getAllWorkbooks,
  getPaidUnlockedProductSlugs,
  getUnlockedProductSlugs,
} from "@/lib/server/catalog";
import { resolveTopicFlashcardDeckServer } from "@/lib/server/flashcard-decks";
import { checkRateLimit, rateLimitExceededResponse } from "@/lib/server/rate-limit";
import {
  cleanWorkbookTitle,
  getSubdivisionsForLevel,
  getTopicsForSubdivision,
} from "@/lib/subdivisions";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/curriculum/[level]?module=...&topic=...
 *
 * Authenticated per-level curriculum & flashcard deck loader.
 * Keeps the 585 KB flashcard bank and 207 KB curriculum-labs repository strictly
 * server-side while delivering <15 KB per-level payloads to `/academy/*`.
 */
export async function GET(
  req: Request,
  context: { params: Promise<{ level: string }> },
) {
  const auth = await requireVerifiedSession(req);
  if (auth.response) return auth.response;

  const rl = checkRateLimit(`curriculum:${auth.session.uid}`, {
    limit: 240,
    windowMs: 60 * 60 * 1000,
  });
  if (!rl.allowed) return rateLimitExceededResponse(rl.resetAt);

  const { level } = await context.params;
  const rawLevel = decodeURIComponent(level || "a1").slice(0, 40);
  const { searchParams } = new URL(req.url);
  const rawModule = (searchParams.get("module") || "").trim().slice(0, 40);
  const rawTopic = (searchParams.get("topic") || "").trim().slice(0, 120);

  const isFreeAccess = isFreeAccessEnabled();
  const email = auth.session.email;
  const uid = auth.session.uid;

  const [unlocked, paidSlugs, mergedProducts] = await Promise.all([
    getUnlockedProductSlugs(email, uid),
    getPaidUnlockedProductSlugs(email, uid),
    getAllMergedProducts(),
  ]);

  const unlockedProductSlugs = mergedProducts
    .filter((p) => {
      if (FREE_ACCESS_MODE) return true;
      const isAlwaysPaid = ALWAYS_PAID_PRODUCT_SLUGS.has(p.slug);
      return isAlwaysPaid
        ? paidSlugs.has(p.slug)
        : isFreeAccess || p.isFree || unlocked.has(p.slug);
    })
    .map((p) => p.slug);

  const allServerWorkbooks = getAllWorkbooks();
  const workbookSummaries: RoadmapWorkbookSummary[] = allServerWorkbooks.map((wb) => ({
    id: wb.id,
    title: wb.title,
    subtitle: wb.subtitle,
    level: wb.level,
    divisionId:
      (wb as unknown as { divisionId?: DivisionId }).divisionId || "sprachakademie",
    track: (wb as unknown as { track?: string }).track,
    contentType: wb.contentType,
    module: wb.module,
    skill: wb.skill,
    audioUrl: wb.audioUrl
      ? wb.audioUrl.startsWith("/")
        ? wb.audioUrl
        : `/${wb.audioUrl}`
      : undefined,
    productSlug: wb.productSlug,
    isFree: isFreeAccess || wb.isFree,
    priceEur: 0,
    priceInr: isFreeAccess || wb.isFree ? 0 : 499,
    pages: wb.pages,
    coverColor: wb.coverColor,
    topics: wb.topics,
    questionCount: wb.questions?.length || 0,
    // Omit full flashcard arrays on summary lists; only populate count marker if present
    flashcards: wb.flashcards && wb.flashcards.length > 0 ? [wb.flashcards[0]] : [],
    unlocked: isFreeAccess || wb.isFree || unlocked.has(wb.productSlug),
  }));

  const levelData = getSubdivisionsForLevel(rawLevel, workbookSummaries);
  const moduleData = rawModule
    ? getTopicsForSubdivision(rawLevel, rawModule, workbookSummaries)
    : null;

  let resolvedDeck: { title: string; cards: ReturnType<typeof resolveTopicFlashcardDeckServer> extends infer R ? R extends { cards: infer C } ? C : never : never } | null = null;
  if (rawTopic && moduleData) {
    const matchedTopic = moduleData.topics.find((t) => t.id === rawTopic);
    let factoryFlashcards = undefined;
    if (rawTopic.startsWith("wb-fc-")) {
      const wbId = rawTopic.slice("wb-fc-".length);
      const foundWb = allServerWorkbooks.find((w) => w.id === wbId);
      factoryFlashcards = foundWb?.flashcards;
    }
    resolvedDeck = resolveTopicFlashcardDeckServer({
      levelKey: levelData.info.levelKey,
      flashcardKey: levelData.info.flashcardKey || levelData.info.levelKey,
      moduleSlug: moduleData.moduleSlug,
      topicId: rawTopic,
      matchedTopicTitle:
        matchedTopic?.title ||
        (rawTopic.startsWith("wb-fc-")
          ? cleanWorkbookTitle(
              allServerWorkbooks.find((w) => w.id === rawTopic.slice("wb-fc-".length))?.title ||
                "Vocabulary Deck",
            )
          : undefined),
      factoryFlashcards,
    });
  }

  return NextResponse.json(
    {
      ok: true,
      info: levelData.info,
      subdivisions: levelData.subdivisions,
      dynamicChapters: levelData.dynamicChapters,
      moduleSlug: moduleData?.moduleSlug || null,
      moduleMeta: moduleData?.moduleMeta || null,
      topics: moduleData?.topics || [],
      unlockedProductSlugs,
      deck: resolvedDeck,
    },
    {
      headers: {
        "Cache-Control": "private, max-age=120, stale-while-revalidate=600",
      },
    },
  );
}
