"use client";

import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState, type ChangeEvent } from "react";
import { motion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  FileText,
  Headphones,
  Lock,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Volume2,
} from "lucide-react";
import { ExamHeader } from "@/components/ExamHeader";
import {
  FocusQuestionStage,
  type FocusStageFeedback,
  type FocusStageQuestion,
} from "@/components/FocusQuestionStage";
import { HoerenShadowingStudio } from "@/components/HoerenShadowingStudio";
import {
  WorkspaceErrorState,
  WorkspaceSkeleton,
} from "@/components/WorkspaceStateCard";
import { getHoerenComprehensionGuide } from "@/lib/content-expansion/hoeren-comprehension";
import {
  getNaturalProsodyProfile,
  getNaturalSpeakingRateForLevel,
} from "@/lib/audio/german-prosody";
import {
  loadExamState,
  resetExamSection,
  saveExamState,
  type ExamMode,
} from "@/lib/client-storage";
import { isLevel, type Level } from "@/lib/config";
import { recordGamificationEvent } from "@/lib/gamification/store";
import type { ExamTest, HoerenTeil } from "@/lib/types";

function formatAudioTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

function HoerenExamPageInner() {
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
  const [playCounts, setPlayCounts] = useState<Record<string, number>>({});
  const [sectionExpired, setSectionExpired] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [progressPct, setProgressPct] = useState(0);
  const [showTranscript, setShowTranscript] = useState(false);
  const [showTrapGuide, setShowTrapGuide] = useState(false);
  const [feedbackById, setFeedbackById] = useState<Record<string, FocusStageFeedback>>({});
  const [checkingId, setCheckingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const passCountedRef = useRef<boolean>(false);

  const isExamMode = examMode === "exam";
  const comprehensionGuide = getHoerenComprehensionGuide(level);
  const naturalProsody = getNaturalProsodyProfile(level);
  const [practiceRate, setPracticeRate] = useState<number>(() =>
    getNaturalSpeakingRateForLevel(level),
  );

  useEffect(() => {
    setPracticeRate(getNaturalSpeakingRateForLevel(level));
  }, [level]);

  useEffect(() => {
    setActiveTeilIdx(0);
    setShowTranscript(false);
    setFeedbackById({});
    setCheckingId(null);
    setLoading(true);
    setFetchError(null);
    const state = loadExamState(level, undefined, testId);
    setAnswers(state.hoerenAnswers || {});
    setExamMode(state.examMode || "practice");
    setPlayCounts(state.hoerenPlayCounts || {});
    setSectionExpired(
      state.examMode === "exam" && (state.expiredSections || []).includes("hoeren"),
    );

    const cacheKey = `gtf_exam_test_v5_${level}_${testId}`;
    let hadCache = false;
    // 1. Instant cache load for <100ms tab switching
    try {
      const cached = sessionStorage.getItem(cacheKey);
      if (cached) {
        const parsed = JSON.parse(cached) as ExamTest;
        if (parsed?.sections?.hoeren?.teile?.length) {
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
          if (data?.test?.sections?.hoeren?.teile?.length) {
            setTest(data.test);
            setFetchError(null);
            try {
              sessionStorage.setItem(cacheKey, JSON.stringify(data.test));
            } catch {
              // ignore
            }
          }
        } else if (!hadCache) {
          setFetchError("Höraufgaben konnten nicht geladen werden. Bitte erneut versuchen.");
        }
      } catch (err) {
        console.warn("[gtf] Error loading hoeren test:", err);
        if (!hadCache) {
          setFetchError(
            typeof navigator !== "undefined" && navigator.onLine === false
              ? "Offline — dieser Hören-Modelltest wurde noch nicht zwischengespeichert."
              : "Netzwerkfehler beim Laden von Modul 2 (Hören). Bitte erneut versuchen.",
          );
        }
      } finally {
        setLoading(false);
      }
    }
    fetchTest();
  }, [level, testId, reloadNonce]);

  const teile: HoerenTeil[] = test?.sections?.hoeren?.teile || [];
  const currentTeil: HoerenTeil | undefined = teile[activeTeilIdx] || teile[0];

  const normalizeAudioUrl = (url?: string | null): string => {
    if (!url) return "";
    const trimmed = url.trim();
    if (!trimmed) return "";
    if (/^(https?:\/\/|blob:|data:)/i.test(trimmed)) {
      return trimmed;
    }
    return trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  };

  // The ONLY legitimate fallback is the SAME teil's own token stream. Never fall back to a
  // level + teil-index file name: that played a different exercise's recording
  // (e.g. Modelltest 2/3 or Studienkolleg teile fell back to Modelltest-1 audio).
  const fallbackAudioSrc =
    currentTeil?.audioUrl && currentTeil?.audioToken
      ? `/api/drive/stream-audio?token=${encodeURIComponent(currentTeil.audioToken)}`
      : "";

  // Resolve direct static MP3 audio URL bound to this exact teil
  const rawAudioSrc =
    currentTeil?.audioUrl ||
    (currentTeil?.audioToken
      ? `/api/drive/stream-audio?token=${encodeURIComponent(currentTeil.audioToken)}`
      : "");
  const resolvedAudioSrc = normalizeAudioUrl(rawAudioSrc);

  const [activeAudioSrc, setActiveAudioSrc] = useState(resolvedAudioSrc);
  const [audioError, setAudioError] = useState(false);
  const [triedFallback, setTriedFallback] = useState(false);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = isExamMode ? 1.0 : practiceRate;
    }
  }, [isExamMode, practiceRate, activeAudioSrc]);

  // Stop playback and reset pass counter when switching Teil
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    passCountedRef.current = false;
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setProgressPct(0);
    setActiveAudioSrc(resolvedAudioSrc);
    setAudioError(false);
    setTriedFallback(false);
  }, [activeTeilIdx, resolvedAudioSrc]);

  // Force transcript closed whenever Prüfungsmodus is activated
  useEffect(() => {
    if (isExamMode) {
      setShowTranscript(false);
    } else {
      setSectionExpired(false);
    }
  }, [isExamMode]);

  const currentMaxPlays: number = currentTeil?.maxPlays === 1 ? 1 : 2;
  const currentPlaysUsed: number = currentTeil ? playCounts[currentTeil.id] || 0 : 0;
  const isAudioLocked =
    isExamMode && (sectionExpired || (!isPlaying && currentPlaysUsed >= currentMaxPlays && !passCountedRef.current));

  const incrementPlayCount = (teilId: string) => {
    setPlayCounts((prev) => {
      const next = { ...prev, [teilId]: (prev[teilId] || 0) + 1 };
      saveExamState(level, (st) => ({ ...st, hoerenPlayCounts: next }), undefined, testId);
      return next;
    });
  };

  const handleTimeExpired = () => {
    setSectionExpired(true);
    if (audioRef.current) {
      audioRef.current.pause();
    }
    setIsPlaying(false);
    window.setTimeout(() => {
      router.push(`/exam/${level}/schreiben${testQuery}`);
    }, 1800);
  };

  const handleAudioError = () => {
    if (!triedFallback && fallbackAudioSrc && activeAudioSrc !== fallbackAudioSrc) {
      console.warn("[ExamHoeren] Primary audio failed, retrying this teil's own token stream:", currentTeil?.id);
      setTriedFallback(true);
      setActiveAudioSrc(fallbackAudioSrc);
      setAudioError(false);
    } else {
      setAudioError(true);
      setIsPlaying(false);
    }
  };

  const setAnswer = (qId: string, val: string) => {
    if (isExamMode && sectionExpired) return;
    setAnswers((prev) => {
      const next = { ...prev, [qId]: val };
      saveExamState(level, (st) => ({ ...st, hoerenAnswers: next }), undefined, testId);
      return next;
    });
  };

  const handleTogglePlayPause = () => {
    const el = audioRef.current;
    if (!el || !currentTeil) return;
    if (isExamMode && sectionExpired) return;

    if (isPlaying) {
      // In authentic Prüfungsmodus, pausing mid-track is disabled so audio runs like an exam CD
      if (isExamMode) return;
      el.pause();
    } else {
      if (isExamMode && !passCountedRef.current && currentPlaysUsed >= currentMaxPlays) {
        return;
      }
      let restarted = false;
      if (el.duration && el.currentTime >= el.duration - 0.25) {
        el.currentTime = 0;
        restarted = true;
      }
      // Call .play() synchronously inside onClick before any state updates (iOS user-gesture lock)
      const playPromise = el.play();
      if (restarted) {
        setCurrentTime(0);
      }
      if (isExamMode && !passCountedRef.current) {
        passCountedRef.current = true;
        incrementPlayCount(currentTeil.id);
      }
      if (playPromise !== undefined) {
        playPromise.catch((err) => {
          console.warn("Audio play prevented:", err);
          setIsPlaying(false);
        });
      }
    }
  };

  const handleRestartAudio = () => {
    if (isExamMode) return;
    const el = audioRef.current;
    if (!el || !currentTeil) return;
    el.currentTime = 0;
    // Call .play() synchronously inside onClick before any state updates (iOS user-gesture lock)
    const playPromise = el.play();
    setCurrentTime(0);
    setProgressPct(0);
    if (playPromise !== undefined) {
      playPromise.catch((err) => {
        console.warn("Audio play prevented:", err);
        setIsPlaying(false);
      });
    }
  };

  const handleSkip = (deltaSeconds: number) => {
    if (isExamMode) return;
    const el = audioRef.current;
    if (!el) return;
    const maxDur = el.duration && Number.isFinite(el.duration) ? el.duration : duration || 300;
    const next = Math.max(0, Math.min(maxDur, (el.currentTime || 0) + deltaSeconds));
    el.currentTime = next;
    setCurrentTime(next);
    if (maxDur > 0) {
      setProgressPct(Math.min(100, Math.max(0, Math.round((next / maxDur) * 100))));
    }
  };

  const handleSeekSlider = (e: ChangeEvent<HTMLInputElement>) => {
    if (isExamMode) return;
    const val = Number(e.target.value);
    const el = audioRef.current;
    if (el) {
      el.currentTime = val;
    }
    setCurrentTime(val);
    const maxDur = el?.duration && Number.isFinite(el.duration) ? el.duration : duration || 100;
    if (maxDur > 0) {
      setProgressPct(Math.min(100, Math.max(0, Math.round((val / maxDur) * 100))));
    }
  };

  const handleReset = () => {
    if (
      typeof window !== "undefined" &&
      !window.confirm("Alle Antworten und Wiedergabezähler in „Hören“ zurücksetzen? Ihre anderen Prüfungsteile bleiben erhalten.")
    ) {
      return;
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    passCountedRef.current = false;
    const fresh = resetExamSection(level, "hoeren", undefined, testId);
    setAnswers(fresh.hoerenAnswers);
    setPlayCounts(fresh.hoerenPlayCounts);
    setFeedbackById({});
    setCheckingId(null);
    setSectionExpired(false);
    setIsPlaying(false);
    setCurrentTime(0);
    setProgressPct(0);
  };

  const handleCheckHoerenItem = async (itemId: string, given: string) => {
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
          section: "hoeren",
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
      // keep answer saved cleanly offline
    } finally {
      setCheckingId((curr) => (curr === itemId ? null : curr));
    }
  };

  const answeredInSection = Object.keys(answers).length;
  const totalInSection = teile.reduce((acc, t) => acc + t.questions.length, 0);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 light-study">
      {/* Focus Mode Exam Header */}
      <ExamHeader
        level={level}
        activeSection="hoeren"
        durationMinutes={test?.sections?.hoeren?.durationMinutes || 40}
        testTitle={test?.title}
        testId={testId}
        onResetExam={handleReset}
        answeredCount={answeredInSection}
        totalQuestions={totalInSection}
        examMode={examMode}
        onModeChange={setExamMode}
        onTimeExpired={handleTimeExpired}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 pt-4 pb-36 sm:px-6 sm:pt-6 sm:pb-32">
        {loading && !currentTeil ? (
          <WorkspaceSkeleton rows={4} label="Lade Prüfungsmodul Hören…" />
        ) : !currentTeil ? (
          <WorkspaceErrorState
            title="Prüfungsmodul Hören nicht verfügbar"
            description={
              fetchError ||
              "Keine Höraufgaben für diesen Prüfungsteil verfügbar. Bitte erneut laden oder zurück zur Übersicht."
            }
            isOffline={typeof navigator !== "undefined" && navigator.onLine === false}
            onRetry={() => setReloadNonce((n) => n + 1)}
            fallbackHref={`/academy/${level}`}
            fallbackLabel="Zurück zur Übersicht"
          />
        ) : (
          <div className="space-y-5">
            {/* Clean Horizontal 4-Pill Switcher across Hören Teile */}
            <div className="grid grid-cols-4 gap-2 sm:inline-flex rounded-2xl bg-white p-1.5 border border-slate-200 shadow-xs">
              {(teile || []).map((t, idx) => {
                const active = idx === activeTeilIdx;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTeilIdx(idx)}
                    className={`relative z-20 flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition-all select-none whitespace-nowrap cursor-pointer ${
                      active
                        ? "bg-slate-900 text-white shadow-sm"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                    }`}
                  >
                    <Headphones className={`h-3.5 w-3.5 shrink-0 hidden sm:inline ${active ? "text-white" : "text-slate-400"}`} />
                    <span>Teil {idx + 1}</span>
                  </button>
                );
              })}
            </div>

            {/* Instructions card with active Teil Title & Mode-Aware Transcript + Comprehension Guide */}
            <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3.5 text-xs text-slate-700 shadow-sm space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-bold text-slate-900">
                      {currentTeil.title}
                    </p>
                    {isExamMode && (
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                          currentPlaysUsed >= currentMaxPlays && !isPlaying
                            ? "border-rose-300 bg-rose-50 text-rose-700"
                            : "border-amber-300 bg-amber-50 text-amber-800"
                        }`}
                      >
                        <Lock className="h-3 w-3" />
                        <span>
                          Wiedergabe {Math.min(currentPlaysUsed, currentMaxPlays)} / {currentMaxPlays}
                        </span>
                      </span>
                    )}
                  </div>
                  <p className="font-medium leading-relaxed text-slate-600">
                    {currentTeil.instructions}
                  </p>
                </div>
                {isExamMode ? (
                  <span className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-800 shrink-0">
                    <Lock className="h-3.5 w-3.5" />
                    <span>Transkript im Prüfungsmodus gesperrt</span>
                  </span>
                ) : (
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setShowTrapGuide((prev) => !prev)}
                      className={`relative z-20 inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition cursor-pointer ${
                        showTrapGuide
                          ? "border-[#0F4C81] bg-[#0F4C81] text-white"
                          : "border-indigo-200 bg-indigo-50 text-indigo-900 hover:bg-indigo-100"
                      }`}
                    >
                      <span>Hören-Fallen ({comprehensionGuide.level.toUpperCase()})</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowTranscript((prev) => !prev)}
                      className={`relative z-20 inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                        showTranscript
                          ? "border-slate-900 bg-slate-900 text-white shadow-xs"
                          : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 hover:text-slate-900"
                      }`}
                    >
                      <FileText className="h-3.5 w-3.5" />
                      <span>Transcript (Hörtext anzeigen)</span>
                    </button>
                  </div>
                )}
              </div>

              {!isExamMode && showTrapGuide && (
                <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-3.5 space-y-2.5 text-xs">
                  <p className="font-bold text-slate-900">{comprehensionGuide.examFormat}</p>
                  <p className="text-slate-700 leading-relaxed">{comprehensionGuide.playbackRule}</p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {comprehensionGuide.distractorRules.map((rule) => (
                      <div
                        key={rule.id}
                        className="rounded-xl border border-indigo-100 bg-white p-3 space-y-1"
                      >
                        <p className="font-extrabold text-slate-900">{rule.labelDe}</p>
                        <p className="italic text-slate-700">{rule.exampleTrapDe}</p>
                        <p className="text-[#0F4C81] font-medium leading-relaxed">
                          {rule.hinglishDecode}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Collapsible German Dialogue Transcript (Strictly Übungsmodus only) */}
            {!isExamMode && showTranscript && (
              <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 shadow-sm text-slate-900">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                    <FileText className="h-4 w-4 text-amber-600" />
                    Transkript — {currentTeil.title}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowTranscript(false)}
                    className="relative z-20 text-xs font-bold text-slate-500 hover:text-slate-900 cursor-pointer"
                  >
                    Schließen
                  </button>
                </div>
                {currentTeil.script && currentTeil.script.length > 0 ? (
                  <div className="space-y-3 text-xs sm:text-sm leading-relaxed text-slate-800 german-reading">
                    {(currentTeil.script || []).map((line, i) => (
                      <div key={i} className="rounded-xl bg-slate-50 p-3.5 border border-slate-200">
                        <span className="block text-[11px] font-bold uppercase tracking-wider text-emerald-700 mb-1">
                          {line.speaker}
                        </span>
                        <p>{line.text}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">
                    Für diesen Prüfungsteil ist kein separates Texttranskript hinterlegt. Nutzen Sie den Audio-Player unten zum freien Abhören.
                  </p>
                )}
              </div>
            )}

            {/* Smart Audio + Transcript Shadowing & Cloze Dictation (Strictly Übungsmodus only) */}
            {!isExamMode &&
              currentTeil.script &&
              currentTeil.script.length > 0 &&
              Boolean(activeAudioSrc) && (
                <HoerenShadowingStudio
                  key={`exam-shadow-${currentTeil.id}`}
                  audioSrc={activeAudioSrc}
                  turns={currentTeil.script}
                  levelHint={level}
                  title={`${currentTeil.title} — Shadowing & Lückendiktat`}
                  defaultCollapsed={true}
                />
              )}

            {/* FOCUS STAGE QUESTIONS FOR ACTIVE HÖREN TEIL */}
            <div className="mx-auto w-full max-w-3xl">
              <FocusQuestionStage
                stageKey={`hoeren-${testId}-${currentTeil.id}-${isExamMode ? "exam" : "practice"}`}
                eyebrow={isExamMode ? "EXAM MODE · HÖREN" : "PRACTICE FOCUS STAGE · HÖREN"}
                questions={(currentTeil.questions || []).map(
                  (q): FocusStageQuestion => ({
                    id: q.id,
                    label: currentTeil.title,
                    prompt: q.prompt,
                    kind: q.type === "richtig_falsch" ? "richtig_falsch" : "mcq",
                    options: q.type === "mcq" ? q.options : undefined,
                    badge: q.type === "richtig_falsch" ? "Richtig / Falsch" : "Listening MCQ",
                  }),
                )}
                answers={answers}
                onSelectAnswer={setAnswer}
                feedbackById={isExamMode ? undefined : feedbackById}
                checkingId={isExamMode ? null : checkingId}
                onCheckQuestion={isExamMode ? undefined : handleCheckHoerenItem}
                instantCheck={!isExamMode}
                disabled={isExamMode && sectionExpired}
                onFinishStage={() => {
                  if (activeTeilIdx < teile.length - 1) {
                    setActiveTeilIdx((idx) => idx + 1);
                  } else {
                    router.push(`/exam/${level}/schreiben${testQuery}`);
                  }
                }}
                finishLabel={
                  activeTeilIdx < teile.length - 1
                    ? "Next Listening Part"
                    : "Continue to Schreiben"
                }
              />
            </div>

            {/* Bottom Navigation & Progression Footer */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-4 border-t border-slate-200">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={activeTeilIdx === 0}
                  onClick={() => setActiveTeilIdx((idx) => Math.max(0, idx - 1))}
                  className="relative z-10 inline-flex flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 hover:text-slate-900 disabled:opacity-40 transition shadow-xs cursor-pointer"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Vorheriger Teil</span>
                </button>
                <button
                  type="button"
                  disabled={activeTeilIdx >= teile.length - 1}
                  onClick={() => setActiveTeilIdx((idx) => Math.min(teile.length - 1, idx + 1))}
                  className="relative z-10 inline-flex flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 hover:text-slate-900 disabled:opacity-40 transition shadow-xs cursor-pointer"
                >
                  <span>Nächster Teil</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <Link
                href={`/exam/${level}/schreiben${testQuery}`}
                onClick={() => {
                  if (answeredInSection > 0) {
                    void recordGamificationEvent(undefined, {
                      type: "exam_module",
                      section: "hoeren",
                      level,
                      testId,
                    });
                  }
                }}
                className="relative z-10 inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 text-white px-5 py-3 text-xs sm:text-sm font-bold shadow-sm hover:bg-slate-800 transition cursor-pointer"
              >
                <span>Weiter zu Modul 3: Schreiben</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        )}
      </main>

      {/* STICKY BOTTOM UNLOCKED AUDIO PLAYER (Clean Light Theme) */}
      {currentTeil && (
        <div className="fixed bottom-0 inset-x-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-2xl shadow-xl px-3 py-3 sm:px-6 pb-safe text-slate-900">
          <div className="mx-auto max-w-7xl flex flex-col gap-2.5">
            {/* Row 1: Play/Pause, Skip Controls, Seekable Slider, Time, Transcript Toggle */}
            <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 sm:gap-4">
              {/* Left Playback Controls */}
              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                <motion.button
                  whileTap={isAudioLocked ? undefined : { scale: 0.95 }}
                  type="button"
                  disabled={isAudioLocked || (isExamMode && isPlaying)}
                  onClick={handleTogglePlayPause}
                  className={`relative z-10 inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold shadow-sm transition cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
                    isAudioLocked
                      ? "bg-rose-100 text-rose-800 border border-rose-300"
                      : isPlaying
                        ? "bg-emerald-600 text-white"
                        : "bg-slate-900 text-white hover:bg-slate-800"
                  }`}
                >
                  {isAudioLocked ? (
                    <>
                      <Lock className="h-3.5 w-3.5" />
                      <span>Limit ({currentPlaysUsed}/{currentMaxPlays})</span>
                    </>
                  ) : isPlaying ? (
                    <>
                      {isExamMode ? (
                        <Volume2 className="h-4 w-4 animate-pulse" />
                      ) : (
                        <Pause className="h-4 w-4 fill-current" />
                      )}
                      <span>{isExamMode ? "Läuft…" : "Pause"}</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4 fill-current" />
                      <span>
                        {isExamMode
                          ? `Play (${currentPlaysUsed + 1}/${currentMaxPlays})`
                          : "Play"}
                      </span>
                    </>
                  )}
                </motion.button>

                {!isExamMode && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleSkip(-10)}
                      className="relative z-10 inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-[11px] font-bold text-slate-700 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                      title="10 Sekunden zurück"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>-10s</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSkip(10)}
                      className="relative z-10 inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-[11px] font-bold text-slate-700 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                      title="10 Sekunden vor"
                    >
                      <span>+10s</span>
                      <RotateCw className="h-3.5 w-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={handleRestartAudio}
                      className="relative z-10 hidden xs:inline-flex items-center justify-center rounded-xl border border-slate-200 bg-slate-50 p-2 text-slate-700 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                      title="Neu starten"
                    >
                      <Volume2 className="h-4 w-4 text-slate-700" />
                    </button>
                  </>
                )}
              </div>

              {/* Center Timeline (seekable only in Übungsmodus; read-only progress in Prüfungsmodus) */}
              <div className="w-full sm:flex-1 order-last sm:order-none flex items-center gap-2.5">
                <span className="font-mono text-[11px] font-bold text-slate-700 shrink-0 w-10 text-right">
                  {formatAudioTime(currentTime)}
                </span>
                <input
                  type="range"
                  aria-label="Audio-Zeitleiste"
                  disabled={isExamMode}
                  min={0}
                  max={duration > 0 ? duration : 165}
                  step={0.1}
                  value={Math.min(currentTime, duration > 0 ? duration : 165)}
                  onChange={handleSeekSlider}
                  className={`relative z-10 w-full h-2 rounded-lg accent-slate-900 bg-slate-200 ${
                    isExamMode ? "cursor-not-allowed opacity-75" : "cursor-pointer"
                  }`}
                />
                <span className="font-mono text-[11px] font-bold text-slate-500 shrink-0 w-10">
                  {formatAudioTime(duration > 0 ? duration : 165)}
                </span>
              </div>

              {/* Right: Transcript Toggle (hidden in Prüfungsmodus) */}
              {isExamMode ? (
                <span className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-bold text-amber-900 shrink-0">
                  <Lock className="h-3.5 w-3.5" />
                  <span>{currentPlaysUsed}/{currentMaxPlays} Plays</span>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowTranscript((prev) => !prev)}
                  className={`relative z-10 inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-[11px] font-bold transition shrink-0 cursor-pointer ${
                    showTranscript
                      ? "border-slate-900 bg-slate-900 text-white"
                      : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  <FileText className="h-3.5 w-3.5" />
                  <span className="hidden md:inline">Transcript (Hörtext anzeigen)</span>
                  <span className="md:hidden">Transcript</span>
                </button>
              )}
            </div>

            {/* Subtle Track Subtitle Row */}
            <div className="hidden sm:flex items-center justify-between gap-3 text-[11px] text-slate-500">
              <span className="font-semibold truncate">
                {isExamMode
                  ? `${currentTeil.title} · Prüfungsmodus (Strikte ${currentMaxPlays}× Wiedergabe · 1.0× Originaltempo)`
                  : `${currentTeil.title} · Übungsmodus · ${naturalProsody.paceLabel}`}
              </span>
              <div className="flex items-center gap-2 shrink-0">
                {!isExamMode && (
                  <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-1.5 py-0.5">
                    {(
                      [
                        { label: "Natürlich", rate: naturalProsody.speakingRate },
                        { label: "0.85×", rate: 0.85 },
                        { label: "1.0×", rate: 1.0 },
                        { label: "1.1×", rate: 1.1 },
                      ] as const
                    ).map((opt) => {
                      const active = Math.abs(practiceRate - opt.rate) < 0.01;
                      return (
                        <button
                          key={opt.label}
                          type="button"
                          onClick={() => setPracticeRate(opt.rate)}
                          className={`rounded px-1.5 py-0.5 text-[10px] font-bold transition cursor-pointer ${
                            active
                              ? "bg-slate-900 text-white"
                              : "text-slate-600 hover:text-slate-900"
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                )}
                <span className="font-mono font-bold text-slate-700">{progressPct}%</span>
              </div>
            </div>
          </div>

          {/* Hidden HTML5 audio element driven strictly by the compact custom player (no duplicate native bar or download button) */}
          <audio
            ref={audioRef}
            key={activeAudioSrc}
            src={activeAudioSrc}
            preload="metadata"
            playsInline
            controlsList="nodownload noplaybackrate"
            className="sr-only"
            onError={handleAudioError}
            onCanPlay={() => setAudioError(false)}
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
            onLoadedMetadata={(e) => {
              setAudioError(false);
              const d = e.currentTarget.duration;
              if (Number.isFinite(d) && d > 0) setDuration(d);
            }}
            onDurationChange={(e) => {
              const d = e.currentTarget.duration;
              if (Number.isFinite(d) && d > 0) setDuration(d);
            }}
            onTimeUpdate={(e) => {
              const el = e.currentTarget;
              setCurrentTime(el.currentTime || 0);
              if (el.duration && Number.isFinite(el.duration) && el.duration > 0) {
                setDuration(el.duration);
                const pct = Math.round((el.currentTime / el.duration) * 100);
                setProgressPct(Math.min(100, Math.max(0, pct)));
              }
            }}
            onEnded={() => {
              passCountedRef.current = false;
              setIsPlaying(false);
              setProgressPct(100);
            }}
          />
          {audioError && (
            <div className="mt-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800 flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5">
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
                <span>
                  Audio konnte bei langsamer Verbindung nicht geladen werden.
                </span>
              </span>
              <button
                type="button"
                onClick={() => {
                  setAudioError(false);
                  setTriedFallback(false);
                  audioRef.current?.load();
                }}
                className="min-h-[44px] rounded-xl border border-rose-300 bg-white px-3.5 py-2 text-xs font-bold text-rose-800 hover:bg-rose-100 transition cursor-pointer"
              >
                Neu laden
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function HoerenExamPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-600 text-sm">
          Lade Prüfungsmodul Hören…
        </div>
      }
    >
      <HoerenExamPageInner />
    </Suspense>
  );
}
