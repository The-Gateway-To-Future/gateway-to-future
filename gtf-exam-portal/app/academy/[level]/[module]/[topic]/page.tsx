"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowRight, Ban, Clock, ShieldCheck } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { BreadcrumbHeader, resolveHeaderImage } from "@/components/BreadcrumbHeader";
import { BottomNavigationBar } from "@/components/BottomNavigationBar";
import { WorkspaceSkeleton } from "@/components/WorkspaceStateCard";
import { useAuth } from "@/lib/auth-context";
import { SECTION_META, type SectionKey } from "@/lib/config";
import {
  getStepId,
  getUserProgress,
  resolveProgressUid,
  updateUserProgress,
  USER_PROGRESS_EVENT,
  type UserProgress,
} from "@/lib/firebase/progress";
import {
  cleanWorkbookTitle,
  getLevelInfo,
  getModuleStaticMeta,
  normalizeModuleSlug,
  type SubdivisionTopicItem,
} from "@/lib/subdivisions-meta";
import { getComingSoonMeta } from "@/lib/coming-soon";
import { setPreferredLevel } from "@/lib/preferred-level";
import { isNativeCapacitorApp } from "@/lib/use-native-platform";
import type { FlashcardDeckItem, WorkbookClientView } from "@/lib/types";

const FlashcardEngine = dynamic(
  () => import("@/components/FlashcardEngine").then((m) => m.FlashcardEngine),
  { loading: () => <WorkspaceSkeleton rows={2} label="Loading flashcard deck…" /> },
);

const FocusedWorkbookWorkspace = dynamic(
  () =>
    import("@/components/FocusedWorkbookWorkspace").then((m) => m.FocusedWorkbookWorkspace),
  { loading: () => <WorkspaceSkeleton rows={4} label="Loading workbook workspace…" /> },
);

const StudienkollegHub = dynamic(
  () => import("@/components/StudienkollegHub").then((m) => m.StudienkollegHub),
  { loading: () => <WorkspaceSkeleton rows={3} label="Loading Studienkolleg workspace…" /> },
);

const FachspracheMedizinHub = dynamic(
  () => import("@/components/FachspracheMedizinHub").then((m) => m.FachspracheMedizinHub),
  { loading: () => <WorkspaceSkeleton rows={3} label="Loading Pflege workspace…" /> },
);

export default function AcademyTopicWorkspacePage() {
  const params = useParams<{ level: string; module: string; topic: string }>();
  const rawLevel = decodeURIComponent(params?.level || "a1");
  const rawModule = decodeURIComponent(params?.module || "01-vocabulary");
  const rawTopic = decodeURIComponent(params?.topic || "core-deck");

  const router = useRouter();
  const { user } = useAuth();
  const uid = useMemo(() => resolveProgressUid(user), [user]);

  const info = useMemo(() => getLevelInfo(rawLevel), [rawLevel]);
  const moduleSlug = useMemo(() => normalizeModuleSlug(rawModule), [rawModule]);
  const moduleMeta = useMemo(() => getModuleStaticMeta(info, moduleSlug), [info, moduleSlug]);

  const [userProgress, setUserProgress] = useState<UserProgress | null>(null);
  const [topics, setTopics] = useState<SubdivisionTopicItem[]>([]);
  const [unlockedSlugs, setUnlockedSlugs] = useState<Set<string>>(new Set());
  const [serverDeck, setServerDeck] = useState<{
    title: string;
    cards: FlashcardDeckItem[];
  } | null>(null);
  const [curriculumLoaded, setCurriculumLoaded] = useState(false);
  const [workbookMeta, setWorkbookMeta] = useState<WorkbookClientView | null>(null);

  useEffect(() => {
    setWorkbookMeta(null);
  }, [rawLevel, rawModule, rawTopic]);

  // Deep links into a topic also count as the student's active CEFR level.
  useEffect(() => {
    setPreferredLevel(info.levelKey, { uid: user?.firebaseUid });
  }, [info.levelKey, user?.firebaseUid]);

  useEffect(() => {
    let active = true;
    getUserProgress(uid).then((prog) => {
      if (active) setUserProgress(prog);
    });
    const onProgressUpdate = (ev: Event) => {
      const detail = (ev as CustomEvent<UserProgress>).detail;
      if (detail && detail.uid === uid) {
        setUserProgress(detail);
      }
    };
    window.addEventListener(USER_PROGRESS_EVENT, onProgressUpdate);
    return () => {
      active = false;
      window.removeEventListener(USER_PROGRESS_EVENT, onProgressUpdate);
    };
  }, [uid]);

  useEffect(() => {
    setCurriculumLoaded(false);
    setServerDeck(null);

    const cacheKey = `gtf_curr_top_v3_${info.levelKey}_${moduleSlug}_${rawTopic}`;
    try {
      const cached = sessionStorage.getItem(cacheKey);
      if (cached) {
        const parsed = JSON.parse(cached) as {
          topics?: SubdivisionTopicItem[];
          unlockedProductSlugs?: string[];
          deck?: { title: string; cards: FlashcardDeckItem[] } | null;
        };
        if (Array.isArray(parsed.topics)) setTopics(parsed.topics);
        if (Array.isArray(parsed.unlockedProductSlugs)) {
          setUnlockedSlugs(new Set(parsed.unlockedProductSlugs));
        }
        if (parsed.deck) setServerDeck(parsed.deck);
        setCurriculumLoaded(true);
      }
    } catch {
      // ignore
    }

    let active = true;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 7000);

    fetch(
      `/api/curriculum/${encodeURIComponent(info.levelKey)}?module=${encodeURIComponent(
        moduleSlug,
      )}&topic=${encodeURIComponent(rawTopic)}`,
      {
        credentials: "include",
        signal: controller.signal,
      },
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        clearTimeout(timeoutId);
        if (!active) return;
        if (data?.ok) {
          if (Array.isArray(data.topics)) setTopics(data.topics as SubdivisionTopicItem[]);
          if (Array.isArray(data.unlockedProductSlugs)) {
            setUnlockedSlugs(new Set(data.unlockedProductSlugs as string[]));
          }
          setServerDeck(data.deck || null);
          try {
            sessionStorage.setItem(
              cacheKey,
              JSON.stringify({
                topics: data.topics,
                unlockedProductSlugs: data.unlockedProductSlugs,
                deck: data.deck,
              }),
            );
          } catch {
            // ignore
          }
        }
        setCurriculumLoaded(true);
      })
      .catch(() => {
        clearTimeout(timeoutId);
        if (active) setCurriculumLoaded(true);
      });

    return () => {
      active = false;
      clearTimeout(timeoutId);
      controller.abort();
    };
  }, [info.levelKey, moduleSlug, rawTopic, user]);

  const matchedTopic = useMemo(
    () => topics.find((t) => t.id === rawTopic),
    [topics, rawTopic],
  );

  const handleToggleMasteredCard = (_cardId: string, masteredIdsList: string[]) => {
    setUserProgress((prev) =>
      prev
        ? { ...prev, masteredFlashcards: masteredIdsList }
        : {
            uid,
            completedSteps: [],
            masteredFlashcards: masteredIdsList,
            lastLoginDate: new Date().toISOString().slice(0, 10),
            currentStreak: 1,
          },
    );
    void updateUserProgress(uid, { masteredFlashcards: masteredIdsList });
  };

  const comingSoonGuard = useMemo(() => {
    const meta = getComingSoonMeta(rawTopic, info.levelKey);
    if (meta) return meta;
    if (matchedTopic?.comingSoon) {
      return {
        reason:
          matchedTopic.comingSoonReason ||
          "Dieses Modul befindet sich derzeit in Vorbereitung (Coming Soon).",
        badge: "COMING SOON",
        recommendedHref: `/academy/${info.levelKey}/${moduleSlug}`,
        recommendedLabel: "Zurück zu den Themen",
      };
    }
    return null;
  }, [rawTopic, info.levelKey, matchedTopic, moduleSlug]);

  const isCoreDeck = rawTopic === "core-deck";
  const isFactoryDeck = rawTopic.startsWith("wb-fc-");
  const isVocabLabDeck = moduleSlug === "01-vocabulary" && rawTopic.startsWith("vocab-");
  const isStkWorkspace = rawTopic === "stk-workspace" || rawTopic === "stk-syllabus";
  const isPflegeHub = rawTopic === "pflege-clinical-hub" || rawTopic === "pflege-dialogues";
  const isExamLauncher =
    matchedTopic?.kind === "exam-simulator" ||
    rawTopic === "exam-lesen" ||
    rawTopic === "exam-hoeren" ||
    rawTopic === "exam-schreiben" ||
    rawTopic === "exam-sprechen" ||
    rawTopic === "exam-m2-lesen" ||
    rawTopic === "exam-m2-hoeren" ||
    rawTopic === "exam-m2-schreiben" ||
    rawTopic === "exam-m2-sprechen" ||
    rawTopic === "exam-m3-lesen" ||
    rawTopic === "exam-m3-hoeren" ||
    rawTopic === "exam-m3-schreiben" ||
    rawTopic === "exam-m3-sprechen" ||
    rawTopic === "lab-hoeren" ||
    rawTopic === "lab-hoeren-simulator" ||
    rawTopic === "lab-lesen" ||
    rawTopic === "lab-lesen-simulator";

  const resolvedSection: SectionKey = (() => {
    const clean = rawTopic
      .replace(/^(exam-m3-|exam-m2-|exam-|lab-)/, "")
      .replace(/-simulator$/, "");
    if (
      clean === "lesen" ||
      clean === "hoeren" ||
      clean === "schreiben" ||
      clean === "sprechen"
    ) {
      return clean;
    }
    return "lesen";
  })();

  const resolvedExamTestId: string | undefined =
    matchedTopic?.testId ||
    (rawTopic.startsWith("exam-m3-")
      ? `gtf-${info.examLevel}-modelltest-3`
      : rawTopic.startsWith("exam-m2-")
        ? `gtf-${info.examLevel}-modelltest-2`
        : undefined);

  const liveExamHref =
    resolvedExamTestId && resolvedExamTestId !== `gtf-${info.examLevel}-modelltest-1`
      ? `/exam/${info.examLevel}/${resolvedSection}?testId=${encodeURIComponent(resolvedExamTestId)}`
      : `/exam/${info.examLevel}/${resolvedSection}`;

  const { nextTopicHref, nextTopicLabel } = useMemo(() => {
    const activeTopics = (Array.isArray(topics) ? topics : []).filter((t) => !t.comingSoon);
    if (activeTopics.length > 1) {
      const currIdx = activeTopics.findIndex((t) => t.id === rawTopic);
      const nextIdx = currIdx >= 0 ? (currIdx + 1) % activeTopics.length : 0;
      const nextItem = activeTopics[nextIdx];
      if (nextItem?.href && nextItem.id !== rawTopic) {
        return {
          nextTopicHref: nextItem.href,
          nextTopicLabel: `Load Next Topic Deck (${nextItem.title.slice(0, 28)}${
            nextItem.title.length > 28 ? "..." : ""
          })`,
        };
      }
    }
    return {
      nextTopicHref: `/academy/${info.levelKey}/${
        moduleSlug === "01-vocabulary" ? "02-grammar" : moduleSlug
      }`,
      nextTopicLabel: "Load Next Topic Deck",
    };
  }, [topics, rawTopic, info.levelKey, moduleSlug]);

  const pageTitle =
    matchedTopic?.title ||
    (workbookMeta ? cleanWorkbookTitle(workbookMeta.title) : null) ||
    (isExamLauncher
      ? `${info.label} ${SECTION_META[resolvedSection]?.label || "Prüfung"}`
      : rawTopic === "stk-syllabus"
        ? `${info.label} 2-Semester-Lehrplan & Altklausuren`
        : isStkWorkspace
          ? `${info.label} Formelsammlung & Rechenbeispiele`
          : rawTopic === "pflege-dialogues"
            ? "Clinical Ward Dialogues & Redemittel"
            : isPflegeHub
              ? "ISBAR Shift Handover Simulator"
              : `${info.label} Focused Workspace`);

  const pageSubtitle =
    matchedTopic?.subtitle ||
    workbookMeta?.subtitle ||
    "Single-focus learning environment. No distractions, no stacked modules.";

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Navbar activeDivision={info.divisionId} />

      <main className="flex-1 pb-24 lg:pb-12 bg-slate-50 text-slate-900 light-study">
        <BreadcrumbHeader
          breadcrumbs={[
            { label: "Home", href: "/dashboard" },
            { label: info.divisionLabel, href: info.divisionHref },
            { label: info.label, href: `/academy/${info.levelKey}` },
            {
              label: moduleMeta.title,
              href: `/academy/${info.levelKey}/${moduleSlug}`,
            },
            { label: pageTitle },
          ]}
          eyebrow={matchedTopic?.indexLabel || `${info.label} · FOCUSED WORKSPACE`}
          title={pageTitle}
          subtitle={pageSubtitle}
          theme={matchedTopic?.theme || moduleMeta.theme}
          backgroundImage={resolveHeaderImage(info.levelKey)}
          backHref={`/academy/${info.levelKey}/${moduleSlug}`}
          backLabel="Topics"
          rightBadge={
            info.isStudienkolleg ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.14] bg-white/[0.08] px-2.5 sm:px-3 py-1 text-[10px] sm:text-xs font-semibold uppercase tracking-[0.12em] text-slate-100 backdrop-blur-md">
                <Ban className="h-3 w-3 text-amber-300 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">Prüfungsmodus: </span>
                <span>Ohne Taschenrechner</span>
              </span>
            ) : undefined
          }
        />

        <section className="mx-auto w-full max-w-6xl px-4 sm:px-8 py-6 sm:py-8">
          {comingSoonGuard ? (
            <div className="mx-auto max-w-2xl rounded-3xl border border-slate-200/90 bg-white p-7 sm:p-11 text-center space-y-5 shadow-sm text-slate-900">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-200 bg-amber-50 text-amber-700 shadow-xs">
                <Clock className="h-6 w-6" />
              </div>
              <div className="space-y-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3.5 py-1 text-[10px] sm:text-xs font-semibold uppercase tracking-[0.12em] text-amber-800">
                  {comingSoonGuard.badge || "COMING SOON"}
                </span>
                <h2 className="gtf-display text-xl sm:text-2xl font-bold tracking-[-0.03em] text-slate-900">
                  {pageTitle}
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed max-w-lg mx-auto">
                  {comingSoonGuard.reason}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-3 border-t border-slate-100">
                <Link
                  href={comingSoonGuard.recommendedHref}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl bg-slate-900 px-6 py-3 text-xs font-semibold uppercase tracking-[0.12em] text-white hover:bg-slate-800 active:scale-[0.98] transition-all duration-150 shadow-sm"
                >
                  <span>{comingSoonGuard.recommendedLabel}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href={`/academy/${info.levelKey}/${moduleSlug}`}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-2xl border border-slate-200 bg-white px-5 py-3 text-xs font-semibold uppercase tracking-[0.12em] text-slate-700 hover:bg-slate-50 active:scale-[0.98] transition-all duration-150 shadow-xs"
                >
                  Back to Topics
                </Link>
              </div>
            </div>
          ) : (
            <>
              {(isCoreDeck || isFactoryDeck || isVocabLabDeck) && (
                <div key={`deck-wrap-${rawTopic}`} className="mx-auto max-w-4xl">
                  {!curriculumLoaded ? (
                    <WorkspaceSkeleton rows={2} label="Loading flashcard deck…" />
                  ) : isFactoryDeck && (!serverDeck || serverDeck.cards.length === 0) ? (
                    <div className="rounded-2xl border border-slate-200 bg-white p-8 space-y-4 shadow-sm text-slate-900">
                      <p className="text-sm text-slate-600">
                        This flashcard deck has no cards loaded yet. Open the core {info.label} deck
                        instead.
                      </p>
                      <Link
                        href={`/academy/${info.levelKey}/01-vocabulary/core-deck`}
                        className="relative z-20 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-slate-900 px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-white hover:bg-slate-800 transition shadow-sm cursor-pointer"
                      >
                        Open Core Deck
                      </Link>
                    </div>
                  ) : (
                    <Suspense
                      fallback={<WorkspaceSkeleton rows={2} label="Loading Flashcard Engine…" />}
                    >
                      <FlashcardEngine
                        title={
                          serverDeck?.title ||
                          matchedTopic?.title ||
                          `${info.label} Vocabulary Flashcards`
                        }
                        deck={serverDeck?.cards || []}
                        trackHint={info.flashcardKey || info.levelKey}
                        nextTopicHref={nextTopicHref}
                        nextTopicLabel={nextTopicLabel}
                        masteredCardIds={userProgress?.masteredFlashcards}
                        onToggleMasteredCard={handleToggleMasteredCard}
                        onCompleteDeck={() => {
                          const step1 = getStepId(info.levelKey, 1);
                          const merged = Array.from(
                            new Set([...(userProgress?.completedSteps || []), step1]),
                          );
                          void updateUserProgress(uid, { completedSteps: merged });
                        }}
                      />
                    </Suspense>
                  )}
                </div>
              )}

              {isStkWorkspace && (
                <StudienkollegHub
                  unlockedCourses={unlockedSlugs}
                  initialTrack={info.stkTrack || "t_kurs"}
                  initialView={rawTopic === "stk-syllabus" ? "syllabus" : "formulas"}
                  onRequestAccess={(slug, title) => {
                    if (isNativeCapacitorApp()) return;
                    router.push(
                      `/pricing?product=${encodeURIComponent(slug)}&title=${encodeURIComponent(title)}`,
                    );
                  }}
                />
              )}

              {isPflegeHub && (
                <FachspracheMedizinHub
                  unlockedCourses={unlockedSlugs}
                  initialView={rawTopic === "pflege-dialogues" ? "dialogue" : "isbar_trainer"}
                  onRequestAccess={(slug, title) => {
                    if (isNativeCapacitorApp()) return;
                    router.push(
                      `/pricing?product=${encodeURIComponent(slug)}&title=${encodeURIComponent(title)}`,
                    );
                  }}
                />
              )}

              {isExamLauncher && (
                <div className="mx-auto max-w-3xl rounded-3xl border border-slate-200/90 bg-white p-6 sm:p-10 space-y-6 text-slate-900 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                    <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-[0.12em] text-slate-600">
                      OFFICIAL SIMULATION BRIEFING
                    </span>
                    <span className="rounded-full border border-slate-200 bg-slate-100 px-3 py-1 text-[10px] sm:text-xs font-semibold uppercase tracking-[0.12em] text-slate-700">
                      {info.label} · {SECTION_META[resolvedSection]?.label || "Section"}
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    <h2 className="gtf-display text-2xl sm:text-3xl font-bold tracking-[-0.03em] text-slate-900">
                      {info.label} · {SECTION_META[resolvedSection]?.label || "Section"} (
                      {SECTION_META[resolvedSection]?.english || "Preparation"})
                    </h2>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      Entering the live exam room activates distraction-free Focus Mode. Audio
                      rules, countdown timers, and automated grading follow official Goethe, telc,
                      and Studienkolleg assessment standards.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-4 space-y-1">
                      <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
                        <Clock className="h-4 w-4 text-slate-600" />
                        <span>Focus Mode Timer</span>
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        Real exam pacing with locked listening replay counters where applicable.
                      </p>
                    </div>
                    <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-4 space-y-1">
                      <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
                        <ShieldCheck className="h-4 w-4 text-emerald-600" />
                        <span>Instant Musterlösung</span>
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        Automated scoring and detailed explanations upon submission.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100">
                    <Link
                      href={`/academy/${info.levelKey}/${moduleSlug}`}
                      className="relative z-20 inline-flex min-h-[44px] items-center justify-center rounded-2xl border border-slate-200 bg-white px-6 py-3 text-xs font-semibold uppercase tracking-[0.12em] text-slate-700 hover:bg-slate-50 active:scale-[0.98] transition-all duration-150 shadow-xs cursor-pointer"
                    >
                      Back to Topics
                    </Link>
                    <Link
                      href={liveExamHref}
                      className="relative z-20 inline-flex min-h-[44px] items-center gap-2 rounded-2xl bg-slate-900 px-7 py-3 text-xs font-semibold uppercase tracking-[0.12em] text-white hover:bg-slate-800 active:scale-[0.98] transition-all duration-150 shadow-sm cursor-pointer"
                    >
                      <span>Launch Live Exam</span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              )}

              {!isCoreDeck &&
                !isFactoryDeck &&
                !isVocabLabDeck &&
                !isStkWorkspace &&
                !isPflegeHub &&
                !isExamLauncher && (
                  <Suspense
                    fallback={<WorkspaceSkeleton rows={4} label="Loading Workbook Workspace…" />}
                  >
                    <FocusedWorkbookWorkspace
                      workbookId={rawTopic}
                      levelHint={info.levelKey || rawLevel}
                      moduleHint={rawModule}
                      topicTitleHint={matchedTopic?.title || pageTitle}
                      topicSubtitleHint={matchedTopic?.subtitle || pageSubtitle}
                      nextTopicHref={nextTopicHref}
                      nextTopicLabel={nextTopicLabel}
                      onWorkbookLoaded={setWorkbookMeta}
                    />
                  </Suspense>
                )}
            </>
          )}
        </section>
      </main>

      <BottomNavigationBar />
    </div>
  );
}
