"use client";

import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Ban,
  BookOpen,
  LocateFixed,
  NotebookPen,
  Puzzle,
  Sparkles,
} from "lucide-react";
import { ExamHeader } from "@/components/ExamHeader";
import {
  FocusQuestionStage,
  type FocusStageFeedback,
  type FocusStageQuestion,
} from "@/components/FocusQuestionStage";
import { MathText } from "@/components/MathText";
import {
  WorkspaceErrorState,
  WorkspaceSkeleton,
} from "@/components/WorkspaceStateCard";
import {
  loadExamState,
  resetExamSection,
  saveExamState,
  type ExamMode,
} from "@/lib/client-storage";
import { isLevel, type Level } from "@/lib/config";
import { recordGamificationEvent } from "@/lib/gamification/store";
import {
  extractGapIdFromQuestionId,
  findMatchingParagraphIndex,
  splitPassageParagraphs,
} from "@/lib/reading-highlight";
import type { ExamTest, LesenTeil, SprachbausteineTeil } from "@/lib/types";

function LesenExamPageInner() {
  const router = useRouter();
  const params = useParams<{ level: string }>();
  const searchParams = useSearchParams();
  const rawLevel = (params?.level || "b1").toLowerCase();
  const level: Level = isLevel(rawLevel) ? rawLevel : "b1";
  const defaultTestId = `gtf-${level}-modelltest-1`;
  const testId = (searchParams?.get("testId") || defaultTestId).trim().toLowerCase();
  const testQuery =
    testId !== defaultTestId ? `?testId=${encodeURIComponent(testId)}` : "";

  const [test, setTest] = useState<ExamTest | null>(null);
  const [activeTeilIdx, setActiveTeilIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [examMode, setExamMode] = useState<ExamMode>("practice");
  const [sectionExpired, setSectionExpired] = useState(false);
  const [showScratchpad, setShowScratchpad] = useState(false);
  const [scratchNotes, setScratchNotes] = useState("");
  const [selectedWordId, setSelectedWordId] = useState<string | null>(null);
  const [draggedWordId, setDraggedWordId] = useState<string | null>(null);
  const [feedbackById, setFeedbackById] = useState<Record<string, FocusStageFeedback>>({});
  const [checkingId, setCheckingId] = useState<string | null>(null);
  const [activeFocusQ, setActiveFocusQ] = useState<{
    id: string;
    prompt: string;
    optionTexts: string[];
  } | null>(null);
  const [autoFocusPassage, setAutoFocusPassage] = useState(true);
  const paraRefs = useRef<Record<number, HTMLParagraphElement | null>>({});
  const gapRefs = useRef<Record<string, HTMLSpanElement | null>>({});
  const hasUserNavigatedRef = useRef(false);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  const isExamMode = examMode === "exam";

  useEffect(() => {
    setActiveTeilIdx(0);
    setSelectedWordId(null);
    setFeedbackById({});
    setCheckingId(null);
    setActiveFocusQ(null);
    hasUserNavigatedRef.current = false;
    setLoading(true);
    setFetchError(null);
    const state = loadExamState(level, undefined, testId);
    setAnswers(state.lesenAnswers || {});
    setExamMode(state.examMode || "practice");
    setSectionExpired(
      state.examMode === "exam" && (state.expiredSections || []).includes("lesen"),
    );

    const cacheKey = `gtf_exam_test_v5_${level}_${testId}`;
    let hadCache = false;
    // 1. Instant cache check for <100ms load
    try {
      const cached = sessionStorage.getItem(cacheKey);
      if (cached) {
        const parsed = JSON.parse(cached) as ExamTest;
        if (parsed?.sections?.lesen?.teile?.length) {
          setTest(parsed);
          setLoading(false);
          hadCache = true;
        }
      }
    } catch {
      // ignore
    }

    async function fetchTest() {
      try {
        const res = await fetch(
          `/api/drive/fetch-test?level=${encodeURIComponent(level)}&testId=${encodeURIComponent(testId)}`,
          { credentials: "include" },
        );
        if (res.ok) {
          const data = (await res.json()) as { test: ExamTest };
          if (data?.test?.sections?.lesen?.teile?.length) {
            setTest(data.test);
            setFetchError(null);
            try {
              sessionStorage.setItem(cacheKey, JSON.stringify(data.test));
            } catch {}
          }
        } else if (!hadCache) {
          setFetchError("Prüfungsdaten konnten nicht geladen werden. Bitte erneut versuchen.");
        }
      } catch (err) {
        console.warn("[gtf] Error loading lesen test:", err);
        if (!hadCache) {
          setFetchError(
            typeof navigator !== "undefined" && navigator.onLine === false
              ? "Offline — dieser Modelltest wurde auf diesem Gerät noch nicht zwischengespeichert."
              : "Netzwerkfehler beim Laden von Modul 1 (Lesen). Bitte Verbindung prüfen und erneut versuchen.",
          );
        }
      } finally {
        setLoading(false);
      }
    }
    fetchTest();
  }, [level, testId, reloadNonce]);

  const setAnswer = (key: string, value: string) => {
    if (isExamMode && sectionExpired) return;
    setAnswers((prev) => {
      const next = { ...prev, [key]: value };
      saveExamState(level, (st) => ({ ...st, lesenAnswers: next }), undefined, testId);
      return next;
    });
  };

  const clearAnswer = (key: string) => {
    if (isExamMode && sectionExpired) return;
    setAnswers((prev) => {
      const next = { ...prev };
      delete next[key];
      saveExamState(level, (st) => ({ ...st, lesenAnswers: next }), undefined, testId);
      return next;
    });
  };

  const handleTimeExpired = () => {
    setSectionExpired(true);
    window.setTimeout(() => {
      router.push(`/exam/${level}/hoeren${testQuery}`);
    }, 1800);
  };

  const handleReset = () => {
    if (
      typeof window !== "undefined" &&
      !window.confirm("Alle Antworten in diesem Modul (Lesen) zurücksetzen? Ihre anderen Prüfungsteile bleiben erhalten.")
    ) {
      return;
    }
    const fresh = resetExamSection(level, "lesen", undefined, testId);
    setAnswers(fresh.lesenAnswers);
    setFeedbackById({});
    setCheckingId(null);
    setSectionExpired(false);
  };

  const handleCheckLesenItem = async (itemId: string, given: string) => {
    if (isExamMode || !given.trim()) return;
    setCheckingId(itemId);
    try {
      const res = await fetch("/api/exam/check-item", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          level,
          testId,
          section: "lesen",
          itemId,
          given,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          ok?: boolean;
          isCorrect: boolean;
          correctId?: string;
          correctText: string;
          givenText?: string;
          explanation?: string;
        };
        if (data?.ok) {
          setFeedbackById((prev) => ({
            ...prev,
            [itemId]: {
              isCorrect: data.isCorrect,
              correctId: data.correctId,
              correctText: data.correctText,
              givenText: data.givenText,
              explanation: data.explanation,
            },
          }));
        }
      }
    } catch {
      // keep answer saved cleanly even on offline network errors
    } finally {
      setCheckingId((curr) => (curr === itemId ? null : curr));
    }
  };

  const teile: LesenTeil[] = test?.sections.lesen.teile || [];
  const currentTeil: LesenTeil | undefined = teile[activeTeilIdx];
  const totalLesenItems = teile.reduce(
    (sum, t) => sum + (t.kind === "reading" ? t.questions.length : t.gaps.length),
    0,
  );
  const answeredLesenItems = Object.keys(answers).length;
  const isStkExam =
    level === "m_kurs" ||
    level === "t_kurs" ||
    level === "w_kurs" ||
    level === "g_kurs";

  useEffect(() => {
    setActiveFocusQ(null);
    hasUserNavigatedRef.current = false;
  }, [activeTeilIdx]);

  const readingParagraphs = useMemo(
    () => (currentTeil?.kind === "reading" ? splitPassageParagraphs(currentTeil.passage) : []),
    [currentTeil],
  );

  const highlightedParaIdx = useMemo(() => {
    if (isExamMode || !autoFocusPassage || !activeFocusQ || currentTeil?.kind !== "reading") {
      return null;
    }
    return findMatchingParagraphIndex(
      readingParagraphs,
      activeFocusQ.prompt,
      activeFocusQ.optionTexts,
    );
  }, [isExamMode, autoFocusPassage, activeFocusQ, currentTeil?.kind, readingParagraphs]);

  const activeGapId = useMemo(() => {
    if (
      !autoFocusPassage ||
      !activeFocusQ ||
      currentTeil?.kind !== "sprachbausteine" ||
      currentTeil.mode !== "select"
    ) {
      return null;
    }
    return extractGapIdFromQuestionId(activeFocusQ.id);
  }, [autoFocusPassage, activeFocusQ, currentTeil]);

  useEffect(() => {
    if (typeof window === "undefined" || !hasUserNavigatedRef.current) return;
    const targetEl =
      highlightedParaIdx !== null
        ? paraRefs.current[highlightedParaIdx]
        : activeGapId
          ? gapRefs.current[activeGapId]
          : null;
    if (!targetEl) return;

    const rect = targetEl.getBoundingClientRect();
    const outOfView = rect.top < 88 || rect.bottom > window.innerHeight - 88;
    if (!outOfView) return;

    const prefersReduced =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    targetEl.scrollIntoView({
      behavior: prefersReduced ? "auto" : "smooth",
      block: "center",
    });
  }, [highlightedParaIdx, activeGapId, activeFocusQ?.id]);

  const handleStageQuestionChange = useCallback(
    (q: FocusStageQuestion | null, idx: number) => {
      if (idx > 0) {
        hasUserNavigatedRef.current = true;
      }
      if (!q) {
        setActiveFocusQ(null);
        return;
      }
      hasUserNavigatedRef.current = idx > 0 || hasUserNavigatedRef.current;
      setActiveFocusQ((prev) => {
        if (prev?.id === q.id) return prev;
        return {
          id: q.id,
          prompt: q.prompt,
          optionTexts: (q.options || []).map((o) => o.text),
        };
      });
    },
    [],
  );

  const renderSprachbausteinePassage = (teil: SprachbausteineTeil) => {
    const segments = teil.text.split(/(\{\{\d+\}\})/g);
    const wordBank = teil.wordBank || [];

    return (
      <div className="leading-8 text-sm text-slate-800 sm:text-base whitespace-pre-wrap german-reading prose-optimal">
        {segments.map((seg, idx) => {
          const match = /^\{\{(\d+)\}\}$/.exec(seg);
          if (!match) {
            return <span key={idx}>{seg}</span>;
          }
          const gapId = match[1];
          const answerKey = `gap-${gapId}`;
          const chosenId = answers[answerKey];
          const gapDef = teil.gaps.find((g) => g.id === gapId);
          const pool = gapDef?.options || wordBank;
          const chosenOption = pool.find((o) => o.id === chosenId);
          const isFocusedGap = activeGapId === gapId;

          return (
            <span
              key={idx}
              ref={(el) => {
                gapRefs.current[gapId] = el;
              }}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (draggedWordId) {
                  setAnswer(answerKey, draggedWordId);
                  setDraggedWordId(null);
                }
              }}
              onClick={() => {
                if (teil.mode === "wordbank" && selectedWordId) {
                  setAnswer(answerKey, selectedWordId);
                  setSelectedWordId(null);
                } else if (chosenId) {
                  clearAnswer(answerKey);
                }
              }}
              className={`mx-1 inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-0.5 font-bold transition ${
                isFocusedGap
                  ? "ring-2 ring-amber-500 ring-offset-2 border-amber-500 bg-amber-100 text-amber-950 shadow-xs"
                  : chosenOption
                    ? "bg-slate-900 text-white border-slate-900 shadow-xs"
                    : selectedWordId
                      ? "border-dashed border-emerald-500 bg-emerald-50 text-emerald-800 animate-pulse"
                      : "border-dashed border-slate-300 bg-slate-100 text-slate-700 hover:border-slate-500"
              }`}
              title={
                chosenOption
                  ? "Klicken zum Entfernen"
                  : "Lücke füllen (rechts auswählen oder Wort hineinziehen)"
              }
            >
              <span className="text-[11px] opacity-75">[{gapId}]</span>
              <span>{chosenOption ? chosenOption.text : "____"}</span>
            </span>
          );
        })}
      </div>
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 light-study">
      <ExamHeader
        level={level}
        activeSection="lesen"
        durationMinutes={test?.sections?.lesen?.durationMinutes || 70}
        testTitle={test?.title}
        testId={testId}
        onResetExam={handleReset}
        answeredCount={answeredLesenItems}
        totalQuestions={totalLesenItems}
        examMode={examMode}
        onModeChange={(m) => {
          setExamMode(m);
          if (m === "practice") setSectionExpired(false);
        }}
        onTimeExpired={handleTimeExpired}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
        {loading && !currentTeil ? (
          <WorkspaceSkeleton
            rows={4}
            label="Lade Prüfungsmodul Lesen & Sprachbausteine…"
          />
        ) : !currentTeil ? (
          <WorkspaceErrorState
            title="Prüfungsmodul Lesen nicht verfügbar"
            description={
              fetchError ||
              "Keine Leseaufgaben für dieses Modul verfügbar. Bitte versuchen Sie es erneut oder wählen Sie ein anderes Modul."
            }
            isOffline={typeof navigator !== "undefined" && navigator.onLine === false}
            onRetry={() => setReloadNonce((n) => n + 1)}
            fallbackHref={`/academy/${level}`}
            fallbackLabel="Zurück zur Übersicht"
          />
        ) : (
          <div className="space-y-5">
            {/* Sub-navigation across Lesen Teil 1-3 + Sprachbausteine Teil 1-2 */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5 p-1.5 bg-white rounded-2xl border border-slate-200 shadow-xs">
                {(teile || []).map((t, idx) => {
                  const active = idx === activeTeilIdx;
                  const isSb = t.kind === "sprachbausteine";
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setActiveTeilIdx(idx)}
                      className={`relative z-20 inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-colors select-none cursor-pointer ${
                        active
                          ? "text-white"
                          : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                      }`}
                    >
                      {active && (
                        <motion.div
                          layoutId="active-lesen-teil-pill"
                          className="absolute inset-0 rounded-xl bg-slate-900 shadow-sm"
                          transition={{ type: "spring", stiffness: 450, damping: 32 }}
                        />
                      )}
                      <span className="relative z-10 flex items-center gap-1.5">
                        {isSb ? (
                          <Puzzle className={`h-3.5 w-3.5 ${active ? "text-white" : "text-amber-600"}`} />
                        ) : (
                          <BookOpen className={`h-3.5 w-3.5 ${active ? "text-white" : "text-sky-600"}`} />
                        )}
                        <span>{t.title}</span>
                      </span>
                    </button>
                  );
                })}
              </div>

              <Link
                href={`/exam/${level}/hoeren${testQuery}`}
                onClick={() => {
                  if (answeredLesenItems > 0) {
                    void recordGamificationEvent(undefined, {
                      type: "exam_module",
                      section: "lesen",
                      level,
                      testId,
                    });
                  }
                }}
                className="relative z-10 inline-flex items-center gap-1.5 rounded-xl bg-slate-900 text-white px-4 py-2 text-xs font-bold shadow-sm hover:bg-slate-800 transition cursor-pointer"
              >
                <span>Weiter zu Modul 2: Hören</span>
                <ArrowRight className="h-3.5 w-3.5 text-white" />
              </Link>
            </div>

            {/* Instructions banner */}
            <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs font-medium text-slate-700 shadow-xs german-reading flex flex-wrap items-center justify-between gap-2">
              <div>
                <strong className="text-slate-900">{currentTeil.title}:</strong>{" "}
                {currentTeil.instructions}
              </div>
              {isStkExam && (
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-900">
                    <Ban className="h-3 w-3 text-amber-700 shrink-0" aria-hidden="true" />
                    <span>Ohne Taschenrechner</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowScratchpad((s) => !s)}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1 text-[11px] font-bold transition cursor-pointer ${
                      showScratchpad
                        ? "border-slate-900 bg-slate-900 text-white"
                        : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    <NotebookPen className="h-3.5 w-3.5" />
                    <span>Schmierzettel</span>
                  </button>
                </div>
              )}
            </div>

            {isStkExam && showScratchpad && (
              <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4 space-y-2 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-amber-900 flex items-center gap-1.5">
                    <NotebookPen className="h-3.5 w-3.5" />
                    <span>Rechen-Schmierzettel (Kein Taschenrechner · Lokale Notizen)</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setScratchNotes("")}
                    className="text-[11px] font-bold text-amber-800 hover:underline cursor-pointer"
                  >
                    Leeren
                  </button>
                </div>
                <textarea
                  rows={4}
                  value={scratchNotes}
                  onChange={(e) => setScratchNotes(e.target.value)}
                  placeholder="Nebenrechnungen hier notieren (z. B. x^2 - 5x + 6 = 0 → (x-2)(x-3) = 0, sin(30°) = 1/2)…"
                  className="w-full rounded-xl border border-amber-200 bg-white p-3 font-mono text-xs text-slate-900 focus:border-amber-500 focus:outline-none"
                />
              </div>
            )}

            {/* SPLIT-SCREEN EXAM WORKSPACE */}
            <div className="grid gap-6 lg:grid-cols-12">
              {/* LEFT PANE: Reading Passage or Sprachbausteine Lückentext */}
              <div className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white p-5 sm:p-7 shadow-sm text-slate-900">
                {currentTeil.kind === "reading" ? (
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                      <div>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                          Lesetext
                        </span>
                        <h2 className="text-lg font-bold text-slate-900 german-headline">
                          {currentTeil.passageTitle}
                        </h2>
                      </div>
                      {currentTeil.source && (
                        <span className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-mono text-slate-600">
                          {currentTeil.source}
                        </span>
                      )}
                      {!isExamMode && readingParagraphs.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setAutoFocusPassage((v) => !v)}
                          className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border px-3 py-1 text-[11px] font-bold transition cursor-pointer ${
                            autoFocusPassage
                              ? "border-amber-300 bg-amber-50 text-amber-900"
                              : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                          }`}
                        >
                          <LocateFixed className="h-3.5 w-3.5" />
                          <span>Auto-Focus Passage</span>
                        </button>
                      )}
                    </div>

                    <div className="mt-5 space-y-4 text-sm sm:text-base text-slate-800 leading-relaxed sm:leading-loose german-reading prose-optimal overflow-x-auto">
                      {readingParagraphs.map((para, i) => {
                        const isMatched = highlightedParaIdx === i;
                        return (
                          <p
                            key={i}
                            ref={(el) => {
                              paraRefs.current[i] = el;
                            }}
                            className={
                              isMatched
                                ? "rounded-xl border-l-4 border-amber-400 bg-amber-50/75 px-3.5 py-2.5 text-slate-950 transition-colors"
                                : "transition-colors"
                            }
                          >
                            {isMatched && (
                              <span className="mb-1 inline-flex items-center gap-1 rounded-md bg-amber-200/80 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-amber-950 mr-2">
                                Focused Passage
                              </span>
                            )}
                            {isStkExam ? <MathText text={para} /> : para}
                          </p>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div>
                    <div className="border-b border-slate-100 pb-3">
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-amber-700">
                        <Sparkles className="h-3.5 w-3.5 text-amber-600" />
                        Sprachbausteine Lückentext
                      </span>
                      <h2 className="text-lg font-bold text-slate-900 mt-0.5">
                        {currentTeil.title}
                      </h2>
                    </div>
                    <div className="mt-4">
                      {renderSprachbausteinePassage(currentTeil)}
                    </div>
                  </div>
                )}
              </div>

              {/* RIGHT PANE: Focus Stage (Reading / Sprachbausteine Select) or Wordbank */}
              <div className="lg:col-span-6 space-y-4">
                {currentTeil.kind === "reading" ? (
                  <FocusQuestionStage
                    stageKey={`lesen-${testId}-${currentTeil.id}-${isExamMode ? "exam" : "practice"}`}
                    eyebrow={isExamMode ? "EXAM MODE · LESEN" : "PRACTICE FOCUS STAGE · LESEN"}
                    questions={(currentTeil.questions || []).map(
                      (q): FocusStageQuestion => ({
                        id: q.id,
                        label: currentTeil.title,
                        prompt: q.prompt,
                        kind: q.type === "richtig_falsch" ? "richtig_falsch" : "mcq",
                        options: q.type === "mcq" ? q.options : undefined,
                        badge: q.type === "richtig_falsch" ? "Richtig / Falsch" : "Reading MCQ",
                      }),
                    )}
                    answers={answers}
                    onSelectAnswer={setAnswer}
                    feedbackById={isExamMode ? undefined : feedbackById}
                    checkingId={isExamMode ? null : checkingId}
                    onCheckQuestion={isExamMode ? undefined : handleCheckLesenItem}
                    instantCheck={!isExamMode}
                    enableMath={isStkExam}
                    showHints={!isExamMode && isStkExam}
                    showSummaryOnFinish={!isExamMode}
                    summaryTitle={`${currentTeil.title} Complete`}
                    onActiveQuestionChange={handleStageQuestionChange}
                    disabled={isExamMode && sectionExpired}
                    onFinishStage={() => {
                      if (activeTeilIdx < teile.length - 1) {
                        setActiveTeilIdx((idx) => idx + 1);
                      } else {
                        router.push(`/exam/${level}/hoeren${testQuery}`);
                      }
                    }}
                    finishLabel={
                      activeTeilIdx < teile.length - 1
                        ? "Next Part"
                        : "Continue to Hören"
                    }
                  />
                ) : currentTeil.mode === "select" ? (
                  <FocusQuestionStage
                    stageKey={`lesen-${testId}-${currentTeil.id}-${isExamMode ? "exam" : "practice"}`}
                    eyebrow={isExamMode ? "EXAM MODE · SPRACHBAUSTEINE" : "PRACTICE FOCUS STAGE · LÜCKENTEXT"}
                    questions={(currentTeil.gaps || []).map(
                      (gap): FocusStageQuestion => ({
                        id: `gap-${gap.id}`,
                        label: currentTeil.title,
                        prompt: `Choose the right option for Gap [${gap.id}] in the passage.`,
                        kind: "mcq",
                        options: gap.options || [],
                        badge: `Lücke [${gap.id}]`,
                      }),
                    )}
                    answers={answers}
                    onSelectAnswer={setAnswer}
                    feedbackById={isExamMode ? undefined : feedbackById}
                    checkingId={isExamMode ? null : checkingId}
                    onCheckQuestion={isExamMode ? undefined : handleCheckLesenItem}
                    instantCheck={!isExamMode}
                    enableMath={isStkExam}
                    showHints={!isExamMode && isStkExam}
                    showSummaryOnFinish={!isExamMode}
                    summaryTitle={`${currentTeil.title} Complete`}
                    onActiveQuestionChange={handleStageQuestionChange}
                    disabled={isExamMode && sectionExpired}
                    onFinishStage={() => {
                      if (activeTeilIdx < teile.length - 1) {
                        setActiveTeilIdx((idx) => idx + 1);
                      } else {
                        router.push(`/exam/${level}/hoeren${testQuery}`);
                      }
                    }}
                    finishLabel={
                      activeTeilIdx < teile.length - 1
                        ? "Next Part"
                        : "Continue to Hören"
                    }
                  />
                ) : (
                  /* Wordbank drag-and-drop + tap selector */
                  <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 shadow-sm text-slate-900">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">
                        Wortliste (Drag &amp; Drop oder Wort antippen → Lücke antippen)
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Ziehen Sie ein Wort in eine Lücke links oder wählen Sie es hier für jede Lücke aus.
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {(currentTeil.wordBank || []).map((w) => {
                        const usedInGap = currentTeil.gaps.find(
                          (g) => answers[`gap-${g.id}`] === w.id,
                        );
                        const isSelected = selectedWordId === w.id;
                        return (
                          <button
                            key={w.id}
                            type="button"
                            draggable
                            onDragStart={() => setDraggedWordId(w.id)}
                            onClick={() =>
                              setSelectedWordId((prev) => (prev === w.id ? null : w.id))
                            }
                            className={`relative z-20 rounded-xl border px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                              isSelected
                                ? "bg-slate-900 text-white border-slate-900 shadow-xs"
                                : usedInGap
                                  ? "border-slate-200 bg-slate-100 text-slate-400 line-through"
                                  : "border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100 hover:text-slate-900"
                            }`}
                          >
                            {w.id.toUpperCase()}) {w.text}
                            {usedInGap ? ` [${usedInGap.id}]` : ""}
                          </button>
                        );
                      })}
                    </div>

                    <div className="space-y-2.5 pt-2 border-t border-slate-100">
                      {(currentTeil?.gaps || []).map((gap) => {
                        const key = `gap-${gap.id}`;
                        const currentVal = answers[key] || "";
                        return (
                          <div
                            key={gap.id}
                            className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2"
                          >
                            <span className="text-xs font-bold text-slate-800">
                              Lücke [{gap.id}]
                            </span>
                            <select
                              value={currentVal}
                              onChange={(e) =>
                                e.target.value
                                  ? setAnswer(key, e.target.value)
                                  : clearAnswer(key)
                              }
                              className="relative z-20 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-900 focus:border-slate-900 focus:outline-none shadow-xs cursor-pointer"
                            >
                              <option value="">— Wort wählen —</option>
                              {(currentTeil.wordBank || []).map((w) => (
                                <option key={w.id} value={w.id}>
                                  {w.id.toUpperCase()}) {w.text}
                                </option>
                              ))}
                            </select>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default function LesenExamPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-600 text-sm">
          Lade Prüfungsmodul Lesen…
        </div>
      }
    >
      <LesenExamPageInner />
    </Suspense>
  );
}
