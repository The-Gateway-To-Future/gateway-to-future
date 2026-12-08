"use client";

import React, { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  ChevronRight,
  Flame,
  LayoutGrid,
  Lightbulb,
  Loader2,
  RotateCcw,
  Send,
  Sparkles,
  Target,
  XCircle,
} from "lucide-react";
import { buildTutorBreakdown } from "@/lib/tutor-explanation";
import { buildMathStepHints } from "@/lib/math-step-hints";

const MathText = dynamic(
  () => import("@/components/MathText").then((m) => m.MathText),
  { ssr: false },
);

export interface FocusStageOption {
  id: string;
  text: string;
}

export interface FocusStageQuestion {
  id: string;
  label?: string;
  prompt: string;
  kind: "mcq" | "richtig_falsch" | "text";
  options?: FocusStageOption[];
  badge?: string;
  placeholder?: string;
  topic?: string;
  hints?: string[];
}

export interface FocusStageFeedback {
  isCorrect: boolean;
  correctId?: string;
  correctText: string;
  givenText?: string | null;
  explanation?: string;
}

export interface FocusStageSummaryStats {
  correct: number;
  total: number;
  percent: number;
  bestStreak: number;
}

export interface FocusQuestionStageProps {
  stageKey: string;
  eyebrow?: string;
  questions: FocusStageQuestion[];
  answers: Record<string, string>;
  onSelectAnswer: (questionId: string, value: string) => void;
  feedbackById?: Record<string, FocusStageFeedback>;
  checkingId?: string | null;
  onCheckQuestion?: (questionId: string, currentValue: string) => void | Promise<void>;
  instantCheck?: boolean;
  enableMath?: boolean;
  umlauts?: readonly string[];
  quickKeysLabel?: string;
  showHints?: boolean;
  showSummaryOnFinish?: boolean;
  summaryTitle?: string;
  summaryNextLabel?: string;
  onActiveQuestionChange?: (question: FocusStageQuestion | null, index: number) => void;
  onSummaryReached?: (stats: FocusStageSummaryStats) => void;
  onRetryStage?: () => void;
  onFinishStage?: () => void;
  finishLabel?: string;
  /** Optional strict-mode lock (e.g. expired exam timer). */
  disabled?: boolean;
}

export function FocusQuestionStage({
  stageKey,
  eyebrow = "FOCUS STAGE",
  questions,
  answers,
  onSelectAnswer,
  feedbackById = {},
  checkingId = null,
  onCheckQuestion,
  instantCheck = true,
  enableMath = false,
  umlauts = ["ä", "ö", "ü", "ß"],
  quickKeysLabel = "Quick Umlauts:",
  showHints,
  showSummaryOnFinish,
  summaryTitle,
  summaryNextLabel,
  onActiveQuestionChange,
  onSummaryReached,
  onRetryStage,
  onFinishStage,
  finishLabel = "Finish & View Score",
  disabled = false,
}: FocusQuestionStageProps) {
  const shouldReduceMotion = useReducedMotion();
  const safeQuestions = useMemo(
    () => (Array.isArray(questions) ? questions.filter(Boolean) : []),
    [questions],
  );

  const effectiveShowHints = showHints ?? (instantCheck && enableMath);
  const effectiveShowSummary = showSummaryOnFinish ?? instantCheck;

  const [currentIndex, setCurrentIndex] = useState(0);
  const [viewMode, setViewMode] = useState<"focus" | "overview" | "summary">("focus");
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [revealedHintsById, setRevealedHintsById] = useState<Record<string, number>>({});
  const countedFeedbackRef = React.useRef<Record<string, boolean>>({});
  const summaryFiredRef = React.useRef(false);
  const onActiveQuestionChangeRef = React.useRef(onActiveQuestionChange);
  const onSummaryReachedRef = React.useRef(onSummaryReached);

  useEffect(() => {
    onActiveQuestionChangeRef.current = onActiveQuestionChange;
  }, [onActiveQuestionChange]);

  useEffect(() => {
    onSummaryReachedRef.current = onSummaryReached;
  }, [onSummaryReached]);

  // Reset stage cursor & momentum when moving to a new workbook or Teil
  useEffect(() => {
    setCurrentIndex(0);
    setViewMode("focus");
    setStreak(0);
    setBestStreak(0);
    setRevealedHintsById({});
    countedFeedbackRef.current = {};
    summaryFiredRef.current = false;
  }, [stageKey]);

  const safeIndex = Math.min(currentIndex, Math.max(0, safeQuestions.length - 1));
  const activeQuestion = safeQuestions[safeIndex] || null;
  const activeFeedback = activeQuestion ? feedbackById[activeQuestion.id] : undefined;
  const activeAnswer = activeQuestion ? answers[activeQuestion.id] || "" : "";

  useEffect(() => {
    onActiveQuestionChangeRef.current?.(
      viewMode === "focus" ? activeQuestion : null,
      safeIndex,
    );
  }, [activeQuestion, safeIndex, viewMode]);

  // Update consecutive correct streak & bestStreak whenever new verified feedback arrives
  useEffect(() => {
    for (const q of safeQuestions) {
      const fb = feedbackById[q.id];
      if (fb && !countedFeedbackRef.current[q.id]) {
        countedFeedbackRef.current[q.id] = true;
        setStreak((prev) => {
          const next = fb.isCorrect ? prev + 1 : 0;
          setBestStreak((b) => Math.max(b, next));
          return next;
        });
      }
    }
  }, [feedbackById, safeQuestions]);

  const resolvedOptions: FocusStageOption[] = useMemo(() => {
    if (!activeQuestion) return [];
    if (activeQuestion.kind === "richtig_falsch") {
      return [
        { id: "richtig", text: "Richtig (True)" },
        { id: "falsch", text: "Falsch (False)" },
      ];
    }
    return activeQuestion.options || [];
  }, [activeQuestion]);

  const activeHints = useMemo(() => {
    if (!activeQuestion || !effectiveShowHints) return [];
    if (Array.isArray(activeQuestion.hints) && activeQuestion.hints.length > 0) {
      return activeQuestion.hints;
    }
    if (enableMath) {
      return buildMathStepHints({
        prompt: activeQuestion.prompt,
        topic: activeQuestion.topic || activeQuestion.label,
      });
    }
    return [];
  }, [activeQuestion, effectiveShowHints, enableMath]);

  const answeredCount = safeQuestions.filter((q) => Boolean((answers[q.id] || "").trim())).length;
  const checkedCount = safeQuestions.filter((q) => Boolean(feedbackById[q.id])).length;
  const correctCount = safeQuestions.filter((q) => feedbackById[q.id]?.isCorrect).length;
  const percentScore = Math.round((correctCount / Math.max(1, safeQuestions.length)) * 100);

  const openSummaryOrFinish = () => {
    if (effectiveShowSummary && (checkedCount > 0 || answeredCount > 0)) {
      setViewMode("summary");
      if (!summaryFiredRef.current) {
        summaryFiredRef.current = true;
        onSummaryReachedRef.current?.({
          correct: correctCount,
          total: safeQuestions.length,
          percent: percentScore,
          bestStreak,
        });
      }
      return;
    }
    onFinishStage?.();
  };

  const handleAdvance = () => {
    if (safeIndex < safeQuestions.length - 1) {
      setCurrentIndex(safeIndex + 1);
    } else {
      openSummaryOrFinish();
    }
  };

  const handleChoiceTap = (qId: string, optionId: string) => {
    if (disabled) return;
    const alreadyChecked = Boolean(feedbackById[qId]);
    if (instantCheck && alreadyChecked) return;
    onSelectAnswer(qId, optionId);
    if (instantCheck && onCheckQuestion) {
      void onCheckQuestion(qId, optionId);
    }
  };

  // Keyboard shortcuts (1-4 / A-D to select option, Enter to continue) when not typing
  useEffect(() => {
    if (viewMode !== "focus" || !activeQuestion || disabled) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = (target?.tagName || "").toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select") return;

      if (e.key === "Enter" && (activeFeedback || (!instantCheck && Boolean(activeAnswer)))) {
        e.preventDefault();
        handleAdvance();
        return;
      }

      if (activeQuestion.kind === "text") return;
      const keyLower = e.key.toLowerCase();
      let pickedIdx = -1;
      if (["1", "2", "3", "4"].includes(keyLower)) {
        pickedIdx = Number(keyLower) - 1;
      } else if (["a", "b", "c", "d"].includes(keyLower)) {
        pickedIdx = ["a", "b", "c", "d"].indexOf(keyLower);
      } else if (activeQuestion.kind === "richtig_falsch") {
        if (keyLower === "r") pickedIdx = 0;
        if (keyLower === "f") pickedIdx = 1;
      }
      const opt = resolvedOptions[pickedIdx];
      if (opt) {
        e.preventDefault();
        handleChoiceTap(activeQuestion.id, opt.id);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewMode, activeQuestion?.id, activeFeedback, activeAnswer, instantCheck, disabled, safeIndex, safeQuestions.length]);

  const tutorBreakdown = useMemo(() => {
    if (!activeQuestion || !activeFeedback) return null;
    const chosenId = answers[activeQuestion.id] || "";
    const chosenOpt = resolvedOptions.find((o) => o.id === chosenId);
    const correctOpt = resolvedOptions.find((o) => o.id === activeFeedback.correctId);
    return buildTutorBreakdown({
      isCorrect: activeFeedback.isCorrect,
      prompt: activeQuestion.prompt,
      chosenLabel:
        activeQuestion.kind === "richtig_falsch"
          ? chosenId === "richtig"
            ? "Richtig"
            : chosenId === "falsch"
              ? "Falsch"
              : ""
          : chosenOpt?.id || chosenId,
      chosenText: chosenOpt?.text || activeFeedback.givenText || chosenId,
      correctLabel:
        activeQuestion.kind === "richtig_falsch"
          ? activeFeedback.correctId === "richtig"
            ? "Richtig"
            : "Falsch"
          : activeFeedback.correctId,
      correctText: correctOpt?.text || activeFeedback.correctText,
      rawExplanation: activeFeedback.explanation,
    });
  }, [activeQuestion, activeFeedback, answers, resolvedOptions]);

  if (safeQuestions.length === 0) {
    return null;
  }

  const missedEntries = safeQuestions
    .map((q, idx) => ({ q, idx, fb: feedbackById[q.id] }))
    .filter((entry) => entry.fb && !entry.fb.isCorrect);

  const topRuleSpotlight = (() => {
    for (const q of safeQuestions) {
      const fb = feedbackById[q.id];
      if (!fb) continue;
      const br = buildTutorBreakdown({
        isCorrect: fb.isCorrect,
        prompt: q.prompt,
        correctText: fb.correctText,
        rawExplanation: fb.explanation,
      });
      if (br.ruleSpotlight) return br.ruleSpotlight;
    }
    return "";
  })();

  const revealedHintCount = activeQuestion
    ? Math.min(activeHints.length, revealedHintsById[activeQuestion.id] || 0)
    : 0;

  const ringRadius = 46;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringStrokeOffset =
    ringCircumference - (Math.min(100, Math.max(0, percentScore)) / 100) * ringCircumference;
  const accuracyTier =
    percentScore >= 80
      ? {
          label: "Prüfungsreif · Exam Ready",
          ringColor: "#10b981",
          trackColor: "#d1fae5",
          pillClass: "border-emerald-300 bg-emerald-50 text-emerald-800",
        }
      : percentScore >= 60
        ? {
            label: "Strong Momentum",
            ringColor: "#f59e0b",
            trackColor: "#fef3c7",
            pillClass: "border-amber-300 bg-amber-50 text-amber-900",
          }
        : {
            label: "Review Recommended",
            ringColor: "#f43f5e",
            trackColor: "#ffe4e6",
            pillClass: "border-rose-300 bg-rose-50 text-rose-800",
          };

  return (
    <div className="space-y-4 text-slate-900">
      {/* Top Focus Stage Bar: Segmented Progress, Counter, Momentum Streak & Mode Toggle */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-3.5 sm:p-4 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-700">
              <Target className="h-3 w-3 text-[#0F4C81]" />
              <span>{eyebrow}</span>
            </span>
            <span className="text-xs font-extrabold text-slate-900 tabular-nums">
              {viewMode === "focus"
                ? `Question ${safeIndex + 1} of ${safeQuestions.length}`
                : viewMode === "summary"
                  ? `Lesson Summary · ${correctCount}/${safeQuestions.length}`
                  : `${answeredCount} / ${safeQuestions.length} Answered`}
            </span>
            {instantCheck && checkedCount > 0 && (
              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800 tabular-nums">
                {correctCount}/{checkedCount} Verified
              </span>
            )}
            {instantCheck && streak >= 2 && viewMode !== "summary" && (
              <motion.span
                initial={shouldReduceMotion ? false : { scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-800 tabular-nums"
              >
                <Flame className="h-3 w-3 text-amber-600" />
                <span>{streak} streak</span>
              </motion.span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {effectiveShowSummary && checkedCount > 0 && viewMode !== "summary" && (
              <button
                type="button"
                onClick={openSummaryOrFinish}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100 transition cursor-pointer"
              >
                <Award className="h-3.5 w-3.5 text-emerald-600" />
                <span>Summary</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setViewMode((m) => (m === "focus" ? "overview" : "focus"))}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-[11px] font-bold text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition cursor-pointer"
            >
              <LayoutGrid className="h-3.5 w-3.5 text-slate-500" />
              <span>{viewMode === "focus" ? "Overview" : "Focus Mode"}</span>
            </button>
          </div>
        </div>

        {/* Clickable Segmented Progress Bar */}
        <div
          className="flex items-center gap-1.5"
          role="tablist"
          aria-label="Question progress"
        >
          {safeQuestions.map((q, idx) => {
            const fb = feedbackById[q.id];
            const hasAns = Boolean((answers[q.id] || "").trim());
            const isCurrent = viewMode === "focus" && idx === safeIndex;
            let barClass = "bg-slate-200 hover:bg-slate-300";
            if (fb) {
              barClass = fb.isCorrect ? "bg-emerald-500" : "bg-rose-500";
            } else if (isCurrent) {
              barClass = "bg-slate-900";
            } else if (hasAns) {
              barClass = "bg-[#0F4C81]";
            }

            return (
              <button
                key={q.id}
                type="button"
                role="tab"
                aria-selected={isCurrent}
                aria-label={`Jump to question ${idx + 1}`}
                onClick={() => {
                  setCurrentIndex(idx);
                  setViewMode("focus");
                }}
                className={`h-2.5 flex-1 rounded-full transition-all cursor-pointer ${barClass} ${
                  isCurrent ? "ring-2 ring-slate-900/20 scale-y-125" : ""
                }`}
              />
            );
          })}
        </div>
      </div>

      {/* OVERVIEW MODE OR CELEBRATORY MICRO-SUMMARY SCREEN */}
      {viewMode === "summary" ? (
        <motion.div
          key={`${stageKey}-summary`}
          initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.98, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: shouldReduceMotion ? 0 : 0.25, ease: "easeOut" }}
          className="rounded-3xl border border-slate-200/90 bg-white p-5 sm:p-7 shadow-[0_16px_40px_-20px_rgba(15,23,42,0.18)] space-y-6"
        >
          {/* Animated Accuracy Ring + Tier Heading */}
          <div className="flex flex-col sm:flex-row items-center gap-5 border-b border-slate-100 pb-5">
            <div className="relative flex h-28 w-28 shrink-0 items-center justify-center">
              <svg
                viewBox="0 0 112 112"
                className="h-28 w-28 -rotate-90"
                aria-label={`Lesson accuracy ${percentScore}%`}
              >
                <circle
                  cx="56"
                  cy="56"
                  r={ringRadius}
                  fill="none"
                  stroke={accuracyTier.trackColor}
                  strokeWidth="10"
                />
                <motion.circle
                  cx="56"
                  cy="56"
                  r={ringRadius}
                  fill="none"
                  stroke={accuracyTier.ringColor}
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  initial={
                    shouldReduceMotion
                      ? { strokeDashoffset: ringStrokeOffset }
                      : { strokeDashoffset: ringCircumference }
                  }
                  animate={{ strokeDashoffset: ringStrokeOffset }}
                  transition={{ duration: shouldReduceMotion ? 0 : 0.75, ease: "easeOut" }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-extrabold tracking-tight text-slate-950 tabular-nums">
                  {percentScore}%
                </span>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Accuracy
                </span>
              </div>
            </div>

            <div className="space-y-2 text-center sm:text-left">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.14em] ${accuracyTier.pillClass}`}
              >
                <Award className="h-3.5 w-3.5" />
                <span>{accuracyTier.label}</span>
              </span>
              <h3 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-950">
                {summaryTitle || "Lesson Complete!"}
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                {missedEntries.length === 0
                  ? "Every checked item is verified correct. Your muscle memory is ready for exam day."
                  : `${missedEntries.length} item${missedEntries.length === 1 ? "" : "s"} need a quick second look before moving on.`}
              </p>
            </div>
          </div>

          {/* 3 Compact Stat Cards */}
          <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3 text-center">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Score
              </p>
              <p className="mt-1 text-lg sm:text-xl font-extrabold text-slate-950 tabular-nums">
                {correctCount}/{safeQuestions.length}
              </p>
            </div>
            <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-3 text-center">
              <p className="text-[10px] font-bold uppercase tracking-wider text-amber-800">
                Best Streak
              </p>
              <p className="mt-1 inline-flex items-center justify-center gap-1 text-lg sm:text-xl font-extrabold text-amber-900 tabular-nums">
                <Flame className="h-4 w-4 text-amber-600" />
                <span>{bestStreak}</span>
              </p>
            </div>
            <div className="rounded-2xl border border-sky-200 bg-sky-50/60 p-3 text-center">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#0F4C81]">
                Checked
              </p>
              <p className="mt-1 text-lg sm:text-xl font-extrabold text-slate-950 tabular-nums">
                {checkedCount}/{safeQuestions.length}
              </p>
            </div>
          </div>

          {/* Missed Questions Quick-Jump Review OR 100% Spotlight */}
          {missedEntries.length > 0 ? (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-rose-700">
                  Missed Questions · Tap to Inspect
                </span>
                <span className="text-[11px] font-semibold text-slate-500">
                  {missedEntries.length} item{missedEntries.length === 1 ? "" : "s"}
                </span>
              </div>
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {missedEntries.map(({ q, idx, fb }) => (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => {
                      setCurrentIndex(idx);
                      setViewMode("focus");
                    }}
                    className="flex min-h-[52px] w-full items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50/60 px-3.5 py-2.5 text-left hover:bg-rose-50 transition cursor-pointer"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-rose-600 text-xs font-extrabold text-white tabular-nums">
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 truncate">
                          {q.prompt}
                        </p>
                        <p className="text-[11px] font-semibold text-emerald-800 truncate">
                          Correct: {fb?.correctText}
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50/90 to-white p-4 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.12em] text-emerald-800">
                <Sparkles className="h-4 w-4 text-emerald-600" />
                <span>Flawless Accuracy · Key Takeaway</span>
              </div>
              <p className="text-xs sm:text-sm font-medium text-slate-700 leading-relaxed">
                {topRuleSpotlight ||
                  "All questions solved cleanly. Keep locking in high-frequency rules with active recall."}
              </p>
            </div>
          )}

          {/* Thumb-Reach Summary Action Footer */}
          <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center justify-between gap-2.5 pt-2 border-t border-slate-100">
            <div className="flex flex-wrap items-center gap-2">
              {missedEntries.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setCurrentIndex(missedEntries[0].idx);
                    setViewMode("focus");
                  }}
                  className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-bold text-rose-800 hover:bg-rose-100 transition cursor-pointer"
                >
                  <AlertCircle className="h-4 w-4" />
                  <span>Review Missed ({missedEntries.length})</span>
                </button>
              )}
              {onRetryStage && (
                <button
                  type="button"
                  onClick={() => {
                    onRetryStage();
                    setCurrentIndex(0);
                    setStreak(0);
                    setBestStreak(0);
                    setRevealedHintsById({});
                    countedFeedbackRef.current = {};
                    summaryFiredRef.current = false;
                    setViewMode("focus");
                  }}
                  className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Practice Again</span>
                </button>
              )}
            </div>

            {onFinishStage && (
              <button
                type="button"
                onClick={onFinishStage}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-slate-900 px-6 py-3 text-xs font-extrabold uppercase tracking-[0.14em] text-white hover:bg-slate-800 transition shadow-sm cursor-pointer"
              >
                <span>{summaryNextLabel || finishLabel}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </motion.div>
      ) : viewMode === "overview" ? (
        <div className="rounded-3xl border border-slate-200/90 bg-white p-4 sm:p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">All Questions Overview</h3>
              <p className="text-xs text-slate-500">
                Tap any card to open it in Focus Stage.
              </p>
            </div>
            {onFinishStage && (
              <button
                type="button"
                onClick={openSummaryOrFinish}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold uppercase tracking-[0.12em] text-white hover:bg-slate-800 transition cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>{finishLabel}</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {safeQuestions.map((q, idx) => {
              const fb = feedbackById[q.id];
              const ans = (answers[q.id] || "").trim();
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => {
                    setCurrentIndex(idx);
                    setViewMode("focus");
                  }}
                  className={`flex min-h-[56px] items-start gap-3 rounded-2xl border p-3.5 text-left transition cursor-pointer ${
                    fb
                      ? fb.isCorrect
                        ? "border-emerald-300 bg-emerald-50/70"
                        : "border-rose-300 bg-rose-50/70"
                      : ans
                        ? "border-[#0F4C81]/40 bg-sky-50/50"
                        : "border-slate-200 bg-slate-50/60 hover:bg-white"
                  }`}
                >
                  <span
                    className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold tabular-nums ${
                      fb
                        ? fb.isCorrect
                          ? "bg-emerald-600 text-white"
                          : "bg-rose-600 text-white"
                        : ans
                          ? "bg-[#0F4C81] text-white"
                          : "border border-slate-200 bg-white text-slate-700"
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="text-xs font-bold text-slate-900 line-clamp-2">
                      {q.prompt}
                    </p>
                    <p className="text-[11px] font-semibold text-slate-500">
                      {fb
                        ? fb.isCorrect
                          ? "Verified Correct"
                          : `Answer: ${fb.correctText}`
                        : ans
                          ? `Selected: ${ans.toUpperCase()}`
                          : "Not answered yet"}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ) : activeQuestion ? (
        /* SINGLE-QUESTION FOCUS STAGE */
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`${stageKey}-${activeQuestion.id}`}
            initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: -8 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.2, ease: "easeOut" }}
            className="rounded-3xl border border-slate-200/90 bg-white p-5 sm:p-7 shadow-[0_14px_34px_-18px_rgba(15,23,42,0.14)] space-y-5"
          >
            {/* Question Header & Meta */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-7 min-w-[2rem] items-center justify-center rounded-xl bg-slate-900 px-2.5 text-xs font-extrabold text-white tabular-nums">
                  {safeIndex + 1}
                </span>
                {activeQuestion.label && (
                  <span className="text-xs font-bold text-slate-700">
                    {activeQuestion.label}
                  </span>
                )}
              </div>
              {activeQuestion.badge && (
                <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-600">
                  {activeQuestion.badge}
                </span>
              )}
            </div>

            {/* Question Prompt */}
            <div className="text-base sm:text-lg font-bold tracking-tight leading-relaxed text-slate-950 german-reading overflow-x-auto overflow-y-hidden py-0.5">
              {enableMath ? <MathText text={activeQuestion.prompt} /> : activeQuestion.prompt}
            </div>

            {/* Progressive Step-by-Step Derivation Hints (Studienkolleg Non-Calculator Guide) */}
            {!activeFeedback && !disabled && effectiveShowHints && activeHints.length > 0 && (
              <div className="rounded-2xl border border-indigo-200/80 bg-indigo-50/45 p-3.5 sm:p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.12em] text-indigo-800">
                    <Lightbulb className="h-3.5 w-3.5 text-indigo-600" />
                    <span>Step-by-Step Hint Guide</span>
                  </span>
                  <span className="rounded-full border border-indigo-200 bg-white px-2.5 py-0.5 text-[10px] font-bold text-indigo-700">
                    No-Spoiler Guide · {revealedHintCount}/{activeHints.length}
                  </span>
                </div>

                {revealedHintCount > 0 && (
                  <div className="space-y-2">
                    {activeHints.slice(0, revealedHintCount).map((hintText, hIdx) => (
                      <div
                        key={`${activeQuestion.id}-hint-${hIdx}`}
                        className="rounded-xl border border-indigo-200 bg-white px-3.5 py-2.5 text-xs sm:text-sm text-slate-800 flex items-start gap-2.5 shadow-2xs"
                      >
                        <span className="inline-flex h-5 min-w-[3.1rem] shrink-0 items-center justify-center rounded-lg bg-indigo-100 px-1.5 text-[10px] font-extrabold uppercase tracking-wider text-indigo-800 mt-0.5">
                          Step {hIdx + 1}
                        </span>
                        <div className="min-w-0 flex-1 font-medium leading-relaxed overflow-x-auto overflow-y-hidden py-0.5">
                          {enableMath ? <MathText text={hintText} /> : hintText}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {revealedHintCount < activeHints.length && (
                  <button
                    type="button"
                    onClick={() =>
                      setRevealedHintsById((prev) => ({
                        ...prev,
                        [activeQuestion.id]: Math.min(
                          activeHints.length,
                          (prev[activeQuestion.id] || 0) + 1,
                        ),
                      }))
                    }
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-indigo-300 bg-white px-4 py-2 text-xs font-extrabold text-indigo-900 hover:bg-indigo-100/70 transition shadow-2xs cursor-pointer"
                  >
                    <Lightbulb className="h-3.5 w-3.5 text-indigo-600" />
                    <span>
                      Show Step {revealedHintCount + 1} Hint ({revealedHintCount}/{activeHints.length})
                    </span>
                  </button>
                )}
              </div>
            )}

            {/* Tactile Answer Options or German Text Input */}
            {activeQuestion.kind === "text" ? (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500 mr-1">
                    {quickKeysLabel}
                  </span>
                  {umlauts.map((u) => (
                    <button
                      key={u}
                      type="button"
                      disabled={disabled || (instantCheck && Boolean(activeFeedback))}
                      onClick={() => onSelectAnswer(activeQuestion.id, activeAnswer + u)}
                      className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl border border-slate-200 bg-slate-50 font-mono text-sm font-bold text-slate-800 hover:bg-slate-900 hover:text-white transition shadow-[0_2px_0_0_#e2e8f0] active:translate-y-[1px] cursor-pointer disabled:opacity-50"
                    >
                      {u}
                    </button>
                  ))}
                </div>

                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="text"
                    disabled={disabled || (instantCheck && Boolean(activeFeedback))}
                    value={activeAnswer}
                    onChange={(e) => onSelectAnswer(activeQuestion.id, e.target.value)}
                    onKeyDown={(e) => {
                      if (
                        e.key === "Enter" &&
                        instantCheck &&
                        onCheckQuestion &&
                        activeAnswer.trim() &&
                        !activeFeedback
                      ) {
                        e.preventDefault();
                        void onCheckQuestion(activeQuestion.id, activeAnswer);
                      }
                    }}
                    placeholder={activeQuestion.placeholder || "Type your German answer here…"}
                    className="flex-1 min-h-[48px] rounded-2xl border-2 border-slate-200 bg-slate-50/50 px-4 py-3 text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none transition"
                  />
                  {instantCheck && onCheckQuestion && !activeFeedback && (
                    <button
                      type="button"
                      disabled={
                        disabled ||
                        !activeAnswer.trim() ||
                        checkingId === activeQuestion.id
                      }
                      onClick={() => void onCheckQuestion(activeQuestion.id, activeAnswer)}
                      className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-slate-900 px-5 py-3 text-xs font-bold uppercase tracking-[0.12em] text-white hover:bg-slate-800 transition shadow-sm disabled:opacity-45 cursor-pointer"
                    >
                      {checkingId === activeQuestion.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Send className="h-4 w-4" />
                      )}
                      <span>Check Answer</span>
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div
                className={
                  activeQuestion.kind === "richtig_falsch"
                    ? "grid grid-cols-1 sm:grid-cols-2 gap-3"
                    : "grid grid-cols-1 gap-2.5"
                }
              >
                {resolvedOptions.map((opt, optIdx) => {
                  const isSelected = activeAnswer === opt.id;
                  const isVerifiedCorrectOpt =
                    Boolean(activeFeedback) &&
                    (activeFeedback?.correctId === opt.id ||
                      (activeFeedback?.isCorrect && isSelected));
                  const isVerifiedWrongPick =
                    Boolean(activeFeedback) && !activeFeedback?.isCorrect && isSelected;
                  const isCheckingThis = checkingId === activeQuestion.id && isSelected;

                  let cardClasses =
                    "border-slate-200 bg-white text-slate-800 shadow-[0_2px_0_0_#e2e8f0] hover:border-slate-300 hover:bg-slate-50/80";
                  let badgeClasses =
                    "border-slate-200 bg-slate-100 text-slate-700";

                  if (isVerifiedCorrectOpt) {
                    cardClasses =
                      "border-emerald-500 bg-emerald-50/90 text-emerald-950 shadow-[0_2px_0_0_#10b981]";
                    badgeClasses =
                      "border-emerald-600 bg-emerald-600 text-white";
                  } else if (isVerifiedWrongPick) {
                    cardClasses =
                      "border-rose-400 bg-rose-50/90 text-rose-950 shadow-[0_2px_0_0_#f43f5e]";
                    badgeClasses = "border-rose-600 bg-rose-600 text-white";
                  } else if (isSelected) {
                    cardClasses =
                      "border-[#0F4C81] bg-sky-50/80 text-slate-950 shadow-[0_2px_0_0_#0F4C81]";
                    badgeClasses = "border-[#0F4C81] bg-[#0F4C81] text-white";
                  } else if (activeFeedback) {
                    cardClasses =
                      "border-slate-200/70 bg-slate-50/50 text-slate-500";
                  }

                  const badgeText =
                    activeQuestion.kind === "richtig_falsch"
                      ? opt.id === "richtig"
                        ? "✓"
                        : "✕"
                      : (opt.id || String.fromCharCode(65 + optIdx)).toUpperCase();

                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={disabled || (instantCheck && Boolean(activeFeedback))}
                      onClick={() => handleChoiceTap(activeQuestion.id, opt.id)}
                      className={`group relative z-20 flex min-h-[54px] w-full items-center justify-between gap-3 rounded-2xl border-2 px-4 py-3 text-left text-sm font-semibold transition-all active:translate-y-[1px] cursor-pointer disabled:cursor-default ${cardClasses}`}
                    >
                      <span className="flex min-w-0 items-center gap-3">
                        <span
                          className={`inline-flex h-8 min-w-[2rem] shrink-0 items-center justify-center rounded-xl border px-1.5 text-xs font-extrabold transition-colors ${badgeClasses}`}
                        >
                          {badgeText}
                        </span>
                        <span className="min-w-0 break-words leading-snug">
                          {enableMath ? <MathText text={opt.text} /> : opt.text}
                        </span>
                      </span>

                      <span className="shrink-0">
                        {isCheckingThis ? (
                          <Loader2 className="h-4 w-4 animate-spin text-[#0F4C81]" />
                        ) : isVerifiedCorrectOpt ? (
                          <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                        ) : isVerifiedWrongPick ? (
                          <XCircle className="h-5 w-5 text-rose-600" />
                        ) : null}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Checking Indicator for Async Practice Verification */}
            {checkingId === activeQuestion.id && !activeFeedback && (
              <div className="flex items-center gap-2 rounded-2xl border border-sky-200 bg-sky-50/70 px-4 py-3 text-xs font-semibold text-[#0F4C81]">
                <Loader2 className="h-4 w-4 animate-spin shrink-0" />
                <span>Checking your answer &amp; preparing explanation…</span>
              </div>
            )}

            {/* INTERACTIVE "WHY?" TUTOR EXPLANATION DRAWER */}
            <AnimatePresence>
              {activeFeedback && tutorBreakdown && (
                <motion.div
                  key={`tutor-${activeQuestion.id}`}
                  initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
                  transition={{ duration: shouldReduceMotion ? 0 : 0.22, ease: "easeOut" }}
                  className={`rounded-2xl border-2 p-4 sm:p-5 space-y-3.5 ${
                    activeFeedback.isCorrect
                      ? "border-emerald-300 bg-gradient-to-br from-emerald-50/90 to-white"
                      : "border-rose-300 bg-gradient-to-br from-rose-50/85 via-amber-50/40 to-white"
                  }`}
                >
                  {/* Drawer Headline */}
                  <div className="flex items-center gap-2">
                    {activeFeedback.isCorrect ? (
                      <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
                    ) : (
                      <AlertCircle className="h-5 w-5 text-rose-600 shrink-0" />
                    )}
                    <h4
                      className={`text-sm font-extrabold ${
                        activeFeedback.isCorrect ? "text-emerald-950" : "text-rose-950"
                      }`}
                    >
                      {tutorBreakdown.headline}
                    </h4>
                  </div>

                  {/* 1. Why the correct answer works */}
                  <div className="rounded-xl border border-emerald-200/90 bg-white/95 p-3.5 space-y-1">
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-700">
                      WHY THE CORRECT ANSWER WORKS
                    </p>
                    <div className="text-xs sm:text-sm font-medium text-slate-800 leading-relaxed whitespace-pre-line overflow-x-auto overflow-y-hidden py-0.5">
                      {enableMath ? (
                        <MathText text={tutorBreakdown.whyCorrect} />
                      ) : (
                        tutorBreakdown.whyCorrect
                      )}
                    </div>
                  </div>

                  {/* 2. Reusable German Grammar / Exam Rule Spotlight */}
                  {tutorBreakdown.ruleSpotlight && (
                    <div className="rounded-xl border border-indigo-200 bg-indigo-50/75 p-3.5 flex items-start gap-2.5">
                      <Lightbulb className="h-4 w-4 text-indigo-700 shrink-0 mt-0.5" />
                      <div className="space-y-0.5">
                        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-indigo-700">
                          RULE SPOTLIGHT
                        </p>
                        <p className="text-xs font-semibold text-slate-800 leading-relaxed">
                          {tutorBreakdown.ruleSpotlight}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* 3. Why chosen wrong option fails */}
                  {tutorBreakdown.whyWrong && (
                    <div className="rounded-xl border border-rose-200 bg-white/95 p-3.5 space-y-1">
                      <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-rose-700">
                        WHY YOUR CHOICE DIDN&apos;T FIT
                      </p>
                      <p className="text-xs font-medium text-slate-700 leading-relaxed">
                        {tutorBreakdown.whyWrong}
                      </p>
                    </div>
                  )}

                  {/* Thumb-reach Continue Button */}
                  <div className="pt-1 flex flex-wrap items-center justify-between gap-2.5">
                    <button
                      type="button"
                      disabled={safeIndex === 0}
                      onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                      className="inline-flex min-h-[46px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40 transition cursor-pointer"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      <span>Prev</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleAdvance}
                      className={`inline-flex flex-1 sm:flex-none min-h-[48px] items-center justify-center gap-2 rounded-2xl px-6 py-3 text-xs font-extrabold uppercase tracking-[0.14em] text-white transition active:scale-[0.99] shadow-sm cursor-pointer ${
                        activeFeedback.isCorrect
                          ? "bg-emerald-600 hover:bg-emerald-700"
                          : "bg-slate-900 hover:bg-slate-800"
                      }`}
                    >
                      <span>
                        {safeIndex < safeQuestions.length - 1
                          ? "Continue"
                          : effectiveShowSummary
                            ? "View Lesson Summary"
                            : finishLabel}
                      </span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Footer Navigation when drawer is not open */}
            {!activeFeedback && (
              <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  disabled={safeIndex === 0}
                  onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40 transition cursor-pointer"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Previous</span>
                </button>

                <div className="flex items-center gap-2">
                  {safeIndex < safeQuestions.length - 1 ? (
                    <button
                      type="button"
                      onClick={() => setCurrentIndex((i) => Math.min(safeQuestions.length - 1, i + 1))}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-slate-900 px-5 py-2 text-xs font-bold uppercase tracking-[0.12em] text-white hover:bg-slate-800 transition cursor-pointer"
                    >
                      <span>Next</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  ) : (
                    (onFinishStage || effectiveShowSummary) && (
                      <button
                        type="button"
                        onClick={openSummaryOrFinish}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-slate-900 px-5 py-2 text-xs font-bold uppercase tracking-[0.12em] text-white hover:bg-slate-800 transition cursor-pointer"
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        <span>
                          {effectiveShowSummary && checkedCount > 0
                            ? "View Lesson Summary"
                            : finishLabel}
                        </span>
                      </button>
                    )
                  )}
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      ) : null}
    </div>
  );
}
