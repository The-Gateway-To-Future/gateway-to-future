"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { FREE_ACCESS_MODE } from "@/lib/access";
import {
  AlertCircle,
  Ban,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Headphones,
  LocateFixed,
  Lock,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { AntiPiracyShield } from "@/components/AntiPiracyShield";
import {
  FocusQuestionStage,
  type FocusStageFeedback,
  type FocusStageQuestion,
} from "@/components/FocusQuestionStage";
import { MathText } from "@/components/MathText";
import { ReaderAppNotice } from "@/components/ReaderAppNotice";
import { WorkspaceSkeleton } from "@/components/WorkspaceStateCard";
import { useAuth } from "@/lib/auth-context";
import { getActiveUserEmail } from "@/lib/client-storage";
import { BRAND } from "@/lib/config";
import { resolveProgressUid } from "@/lib/firebase/progress";
import { recordGamificationEvent } from "@/lib/gamification/store";
import { recordMistakeOccurrences } from "@/lib/mistake-dna/store";
import { classifyMistakeCodes } from "@/lib/mistake-dna/taxonomy";
import { useIsNativeApp } from "@/lib/use-native-platform";
import Link from "next/link";
import {
  findMatchingParagraphIndex,
  splitPassageParagraphs,
} from "@/lib/reading-highlight";
import type { WorkbookClientView, WorkbookContentType } from "@/lib/types";
import { getComingSoonMeta } from "@/lib/coming-soon";

const AntiPiracyPdfViewer = dynamic(
  () => import("@/components/AntiPiracyPdfViewer").then((m) => m.AntiPiracyPdfViewer),
  { ssr: false, loading: () => <WorkspaceSkeleton rows={3} label="Loading protected PDF…" /> },
);

const FlashcardEngine = dynamic(
  () => import("@/components/FlashcardEngine").then((m) => m.FlashcardEngine),
  { loading: () => <WorkspaceSkeleton rows={2} label="Loading flashcards…" /> },
);

const HoerenShadowingStudio = dynamic(
  () => import("@/components/HoerenShadowingStudio").then((m) => m.HoerenShadowingStudio),
  { loading: () => <WorkspaceSkeleton rows={2} label="Loading shadowing studio…" /> },
);

function isStudienkollegWorkbook(
  levelHint?: string,
  wb?: WorkbookClientView | null,
): boolean {
  const lvl = (levelHint || wb?.level || "").toLowerCase();
  const id = (wb?.id || "").toLowerCase();
  const slug = (wb?.productSlug || "").toLowerCase();
  const title = (wb?.title || "").toLowerCase();
  return (
    lvl === "m_kurs" ||
    lvl === "t_kurs" ||
    lvl === "w_kurs" ||
    lvl === "g_kurs" ||
    id.includes("stk-") ||
    id.includes("stk_") ||
    slug.includes("studienkolleg") ||
    slug.includes("stk-") ||
    title.includes("studienkolleg") ||
    title.startsWith("stk ")
  );
}

function resolveStrictContentType(
  wb: WorkbookClientView | null,
  moduleHint?: string,
  levelHint?: string,
): WorkbookContentType {
  if (wb?.contentType) {
    return wb.contentType;
  }
  const mod = (wb?.module || moduleHint || "").toLowerCase();
  const sk = (wb?.skill || "").toLowerCase();
  const id = (wb?.id || "").toLowerCase();
  const title = (wb?.title || "").toLowerCase();

  if (sk === "schreiben" || id.includes("schreiben")) return "exam_schreiben";
  if (sk === "sprechen" || id.includes("sprechen")) return "exam_sprechen";
  if (sk === "hoeren" || id.includes("hoeren") || title.includes("hören")) return "exam_hoeren";
  // Studienkolleg math/science/C-Test workbooks with exercises always render interactive Answer Sheet + Passage/PDF
  if (isStudienkollegWorkbook(levelHint, wb) && Array.isArray(wb?.questions) && wb.questions.length > 0) {
    return "exam_lesen";
  }
  if (
    sk === "lesen" ||
    id.includes("lesen") ||
    id.includes("sprachbausteine") ||
    id.includes("pruefungstraining") ||
    id.includes("modelltest") ||
    title.includes("lesen") ||
    title.includes("prüfungstraining") ||
    mod.includes("03-hoeren-lesen") ||
    mod.includes("04-modelltests")
  ) {
    return "exam_lesen";
  }
  if (mod.includes("02-grammar") || sk === "grammar" || id.includes("grammar") || id.includes("grammatik")) {
    return "grammar";
  }
  return "exam_lesen";
}

interface GradedWorkbookItem {
  id: string;
  label: string;
  given: string;
  isCorrect: boolean;
  correctOptionId?: string;
  correctAnswer: string;
  explanation: string;
}

interface GradedWorkbookResponse {
  score: number;
  total: number;
  percent: number;
  items: GradedWorkbookItem[];
}

const MINI_UMLAUTS = ["ä", "ö", "ü", "ß"] as const;

interface FocusedWorkbookWorkspaceProps {
  workbookId: string;
  levelHint?: string;
  moduleHint?: string;
  topicTitleHint?: string;
  topicSubtitleHint?: string;
  nextTopicHref?: string;
  nextTopicLabel?: string;
  onWorkbookLoaded?: (wb: WorkbookClientView | null) => void;
}

function FocusedWorkbookWorkspaceInner({
  workbookId,
  levelHint,
  moduleHint,
  topicTitleHint,
  topicSubtitleHint,
  nextTopicHref,
  nextTopicLabel,
  onWorkbookLoaded,
}: FocusedWorkbookWorkspaceProps) {
  const router = useRouter();
  const [isMounted, setIsMounted] = useState(false);
  const { user } = useAuth();
  const { isNative, ready: nativeReady } = useIsNativeApp();
  useEffect(() => {
    setIsMounted(true);
  }, []);

  const [workbook, setWorkbook] = useState<WorkbookClientView | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [itemFeedbackById, setItemFeedbackById] = useState<Record<string, FocusStageFeedback>>({});
  const [checkingQuestionId, setCheckingQuestionId] = useState<string | null>(null);
  const [graded, setGraded] = useState<GradedWorkbookResponse | null>(null);
  const [grading, setGrading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeAudioSrc, setActiveAudioSrc] = useState<string>("");
  const [audioError, setAudioError] = useState(false);
  const [activeFocusQ, setActiveFocusQ] = useState<{
    id: string;
    prompt: string;
    optionTexts: string[];
  } | null>(null);
  const [autoFocusPassage, setAutoFocusPassage] = useState(true);
  const paraRefs = useRef<Record<number, HTMLParagraphElement | null>>({});
  const hasUserNavigatedRef = useRef(false);

  // Keep unstable callback / hint props in refs so parent re-renders NEVER trigger infinite refetch loops
  const onWorkbookLoadedRef = useRef(onWorkbookLoaded);
  const topicTitleHintRef = useRef(topicTitleHint);
  const topicSubtitleHintRef = useRef(topicSubtitleHint);
  const fetchSeqRef = useRef(0);
  const isMountedRef = useRef(true);

  useEffect(() => {
    onWorkbookLoadedRef.current = onWorkbookLoaded;
  }, [onWorkbookLoaded]);

  useEffect(() => {
    topicTitleHintRef.current = topicTitleHint;
  }, [topicTitleHint]);

  useEffect(() => {
    topicSubtitleHintRef.current = topicSubtitleHint;
  }, [topicSubtitleHint]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const storageKey = `gtf_wb_answers_v5_${workbookId}`;

  // Reset all state when workbookId, levelHint, or moduleHint changes
  useEffect(() => {
    setWorkbook(null);
    setCurrentPage(1);
    setAnswers({});
    setItemFeedbackById({});
    setCheckingQuestionId(null);
    setGraded(null);
    setGrading(false);
    setError(null);
    setActiveAudioSrc("");
    setAudioError(false);
    setActiveFocusQ(null);
    hasUserNavigatedRef.current = false;
    setLoading(true);
  }, [workbookId, levelHint, moduleHint]);

  const readCachedWorkbook = useCallback((): WorkbookClientView | null => {
    if (typeof window === "undefined") return null;
    try {
      const cleanId = decodeURIComponent(workbookId || "").trim().toLowerCase();
      const raw = sessionStorage.getItem(`gtf_wb_view_v5_${cleanId}`);
      if (!raw) return null;
      return JSON.parse(raw) as WorkbookClientView;
    } catch {
      return null;
    }
  }, [workbookId]);

  const fetchWorkbook = useCallback(
    async (_emailOverride?: string) => {
      const seq = ++fetchSeqRef.current;
      setError(null);

      const cleanId = decodeURIComponent(workbookId || "").trim();
      const cleanLevel = (levelHint || "").toLowerCase().trim();
      const cleanModule = (moduleHint || "").toLowerCase().trim().replace(/^\d+-/, "");
      const cacheKey = `gtf_wb_view_v5_${cleanId.toLowerCase()}`;

      // 1. Instant session cache hit (<5ms on back/forward or offline revisit)
      const cachedWb = readCachedWorkbook();
      if (cachedWb) {
        setWorkbook(cachedWb);
        onWorkbookLoadedRef.current?.(cachedWb);
        setLoading(false);
      } else {
        setLoading(true);
      }

      const candidateIds = Array.from(
        new Set(
          [
            cleanId,
            cleanLevel && cleanModule ? `${cleanLevel}-${cleanModule}-${cleanId}` : "",
            cleanLevel ? `${cleanLevel}-${cleanId}` : "",
            cleanId.replace(/^(wb-|workbook-)/, ""),
            `wb-${cleanId}`,
            cleanLevel && cleanModule
              ? `${cleanLevel}-${cleanModule}-${cleanId.replace(/^(wb-|workbook-)/, "")}`
              : "",
          ].filter(Boolean),
        ),
      );

      const controller = new AbortController();
      let timeoutHandle: ReturnType<typeof setTimeout> | null = null;
      const hardTimeoutPromise = new Promise<"TIMEOUT">((resolve) => {
        timeoutHandle = setTimeout(() => {
          controller.abort();
          resolve("TIMEOUT");
        }, 8000);
      });

      const fetchFromApi = async (): Promise<WorkbookClientView | null> => {
        for (const testId of candidateIds.slice(0, 3)) {
          if (controller.signal.aborted) break;
          try {
            const res = await fetch(
              `/api/workbooks/${encodeURIComponent(testId)}`,
              { credentials: "include", signal: controller.signal },
            );
            if (res.ok) {
              const data = (await res.json()) as { workbook?: WorkbookClientView };
              if (data?.workbook) {
                try {
                  sessionStorage.setItem(cacheKey, JSON.stringify(data.workbook));
                } catch {
                  // ignore storage quota
                }
                return data.workbook;
              }
            }
          } catch {
            // aborted or network error — fall through
          }
        }
        return null;
      };

      try {
        const raceResult = await Promise.race([fetchFromApi(), hardTimeoutPromise]);
        if (!isMountedRef.current || seq !== fetchSeqRef.current) return;

        if (raceResult === "TIMEOUT") {
          if (!cachedWb) {
            setError("Zeitüberschreitung beim Laden (langsame Verbindung). Bitte erneut versuchen.");
          }
        } else if (raceResult) {
          setWorkbook(raceResult);
          onWorkbookLoadedRef.current?.(raceResult);
        } else if (!cachedWb) {
          setError(
            typeof navigator !== "undefined" && navigator.onLine === false
              ? "Offline — dieses Arbeitsheft wurde noch nicht auf diesem Gerät zwischengespeichert."
              : "Material konnte derzeit nicht geladen werden. Bitte erneut versuchen.",
          );
        }
      } catch (err) {
        if (!isMountedRef.current || seq !== fetchSeqRef.current) return;
        console.warn("[FocusedWorkbookWorkspace] Content query ended without match:", err);
        if (!cachedWb) {
          setError("Material konnte derzeit nicht geladen werden.");
        }
      } finally {
        if (timeoutHandle) clearTimeout(timeoutHandle);
        if (isMountedRef.current && seq === fetchSeqRef.current) {
          setLoading(false);
        }
      }
    },
    [workbookId, levelHint, moduleHint, readCachedWorkbook],
  );

  // Hard 8.5-second UI watchdog so loading skeleton can NEVER stay stuck on 3G
  useEffect(() => {
    if (!loading) return;
    const watchdog = setTimeout(() => {
      if (!isMountedRef.current) return;
      setWorkbook((prev) => prev ?? readCachedWorkbook());
      setLoading(false);
    }, 8500);
    return () => clearTimeout(watchdog);
  }, [loading, workbookId, readCachedWorkbook]);

  useEffect(() => {
    fetchWorkbook();
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem(storageKey);
        if (saved) setAnswers(JSON.parse(saved));
      } catch {
        // ignore
      }
    }
  }, [fetchWorkbook, storageKey]);

  const setAnswer = (qId: string, val: string) => {
    setAnswers((prev) => {
      const next = { ...prev, [qId]: val };
      if (typeof window !== "undefined") {
        try {
          localStorage.setItem(storageKey, JSON.stringify(next));
        } catch {
          // ignore
        }
      }
      return next;
    });
  };

  const feedWorkbookMistakesToDna = useCallback(
    (result: GradedWorkbookResponse) => {
      const uid = resolveProgressUid(user);
      const isHoeren =
        workbook?.contentType === "exam_hoeren" ||
        (workbook?.skill || "").toLowerCase() === "hoeren" ||
        (workbookId || "").toLowerCase().includes("hoeren");
      void recordGamificationEvent(uid, {
        type: "workbook_graded",
        workbookId,
        level: levelHint || workbook?.level,
        module: moduleHint || workbook?.module,
        percent: result.percent,
        isHoeren,
      });
      if (!uid || uid === "guest") return;
      const source = isHoeren ? "hoeren" : "workbook";
      const occurrences = (result.items || [])
        .filter((it) => !it.isCorrect && Boolean((it.given || "").trim()))
        .flatMap((it) => {
          const matchedQ = workbook?.questions?.find((q) => q.id === it.id);
          const tags = classifyMistakeCodes({
            section: isHoeren ? "hoeren" : "workbook",
            prompt: matchedQ?.prompt || it.label,
            explanation: it.explanation,
            given: it.given,
            correct: it.correctAnswer,
            explicitTags: matchedQ?.mistakeTags,
          });
          return tags.map((errorKey) => ({
            errorKey,
            source: source as "hoeren" | "workbook",
            prompt: matchedQ?.prompt || it.label,
            wrong: it.given,
            right: it.correctAnswer,
          }));
        });
      if (occurrences.length > 0) {
        void recordMistakeOccurrences(uid, occurrences);
      }
    },
    [user, workbook, workbookId],
  );

  const handleGrade = async () => {
    setGrading(true);
    try {
      // 1. Try server evaluation
      try {
        const res = await fetch(`/api/workbooks/${encodeURIComponent(workbookId)}`, {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ answers }),
        });
        if (res.ok) {
          const data = (await res.json()) as GradedWorkbookResponse;
          setGraded(data);
          const nextFb: Record<string, FocusStageFeedback> = {};
          for (const item of data.items || []) {
            nextFb[item.id] = {
              isCorrect: item.isCorrect,
              correctId: item.correctOptionId,
              correctText: item.correctAnswer,
              givenText: item.given,
              explanation: item.explanation,
            };
          }
          setItemFeedbackById((prev) => ({ ...prev, ...nextFb }));
          feedWorkbookMistakesToDna(data);
          return;
        }
      } catch {
        // Network/server failed, fall through to client-side evaluation
      }

      // 2. Client-side guaranteed local grading fallback
      if (workbook && Array.isArray(workbook.questions) && workbook.questions.length > 0) {
        const gradedItems = workbook.questions.map((q) => {
          const given = (answers[q.id] || "").trim();
          const expectedList = Array.isArray(q.answer)
            ? q.answer
            : q.answer
            ? [q.answer]
            : [];
          const isCorrect =
            given.length > 0 &&
            expectedList.some(
              (exp) =>
                exp.trim().toLowerCase().replace(/[.!?]+$/g, "") ===
                given.trim().toLowerCase().replace(/[.!?]+$/g, ""),
            );
          const displayCorrect =
            q.type === "mcq" && q.options
              ? (() => {
                  const opt = q.options.find((o) => o.id === expectedList[0]);
                  return opt ? `${opt.id.toUpperCase()}) ${opt.text}` : expectedList[0] || "";
                })()
              : expectedList[0] || "";

          return {
            id: q.id,
            label: q.label,
            given,
            isCorrect,
            correctOptionId: q.type === "mcq" ? expectedList[0] || "" : undefined,
            correctAnswer: displayCorrect,
            explanation: q.explanation || "",
          };
        });

        const correctCount = gradedItems.filter((g) => g.isCorrect).length;
        const percent = Math.round((correctCount / Math.max(1, gradedItems.length)) * 100);

        const localResult: GradedWorkbookResponse = {
          score: correctCount,
          total: gradedItems.length,
          percent,
          items: gradedItems,
        };
        setGraded(localResult);
        const nextFb: Record<string, FocusStageFeedback> = {};
        for (const item of gradedItems) {
          nextFb[item.id] = {
            isCorrect: item.isCorrect,
            correctId: item.correctOptionId,
            correctText: item.correctAnswer,
            givenText: item.given,
            explanation: item.explanation,
          };
        }
        setItemFeedbackById((prev) => ({ ...prev, ...nextFb }));
        feedWorkbookMistakesToDna(localResult);
      }
    } finally {
      setGrading(false);
    }
  };

  const handleCheckSingleQuestion = async (qId: string, val: string) => {
    const cleanVal = (val || "").trim();
    if (!cleanVal) return;
    setCheckingQuestionId(qId);
    const nextAnswers = { ...answers, [qId]: val };

    try {
      try {
        const res = await fetch(`/api/workbooks/${encodeURIComponent(workbookId)}`, {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ answers: nextAnswers, questionId: qId }),
        });
        if (res.ok) {
          const data = (await res.json()) as GradedWorkbookResponse;
          const item = (data.items || [])[0];
          if (item) {
            setItemFeedbackById((prev) => ({
              ...prev,
              [qId]: {
                isCorrect: item.isCorrect,
                correctId: item.correctOptionId,
                correctText: item.correctAnswer,
                givenText: item.given,
                explanation: item.explanation,
              },
            }));
            return;
          }
        }
      } catch {
        // Offline or network issue — fall through to client-side check if answer metadata exists
      }

      const q = (workbook?.questions || []).find((it) => it.id === qId);
      if (q && q.answer !== undefined) {
        const expectedList = Array.isArray(q.answer) ? q.answer : q.answer ? [q.answer] : [];
        const isCorrect = expectedList.some(
          (exp) =>
            exp.trim().toLowerCase().replace(/[.!?]+$/g, "") ===
            cleanVal.toLowerCase().replace(/[.!?]+$/g, ""),
        );
        const displayCorrect =
          q.type === "mcq" && q.options
            ? (() => {
                const opt = q.options.find((o) => o.id === expectedList[0]);
                return opt ? `${opt.id.toUpperCase()}) ${opt.text}` : expectedList[0] || "";
              })()
            : expectedList[0] || "";
        setItemFeedbackById((prev) => ({
          ...prev,
          [qId]: {
            isCorrect,
            correctId: q.type === "mcq" ? expectedList[0] || "" : undefined,
            correctText: displayCorrect,
            givenText: cleanVal,
            explanation: q.explanation || "",
          },
        }));
      }
    } finally {
      setCheckingQuestionId((curr) => (curr === qId ? null : curr));
    }
  };

  const normalizeAudioUrl = (url?: string | null): string => {
    if (!url) return "";
    const trimmed = url.trim();
    if (!trimmed) return "";
    if (/^(https?:\/\/|blob:|data:)/i.test(trimmed)) {
      return trimmed;
    }
    return trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  };

  const resolvedAudioUrl = normalizeAudioUrl(workbook?.audioUrl);

  useEffect(() => {
    if (resolvedAudioUrl) {
      setActiveAudioSrc(resolvedAudioUrl);
      setAudioError(false);
    } else {
      setActiveAudioSrc("");
    }
  }, [resolvedAudioUrl]);

  const handleAudioError = () => {
    setAudioError(true);
  };

  const passageParagraphs = useMemo(
    () => splitPassageParagraphs(workbook?.readingPassage || ""),
    [workbook?.readingPassage],
  );

  const highlightedParaIdx = useMemo(() => {
    if (!autoFocusPassage || !activeFocusQ || passageParagraphs.length <= 1) {
      return null;
    }
    return findMatchingParagraphIndex(
      passageParagraphs,
      activeFocusQ.prompt,
      activeFocusQ.optionTexts,
    );
  }, [autoFocusPassage, activeFocusQ, passageParagraphs]);

  useEffect(() => {
    if (typeof window === "undefined" || !hasUserNavigatedRef.current) return;
    if (highlightedParaIdx === null) return;
    const targetEl = paraRefs.current[highlightedParaIdx];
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
  }, [highlightedParaIdx, activeFocusQ?.id]);

  const handleStageQuestionChange = useCallback(
    (q: FocusStageQuestion | null, idx: number) => {
      if (idx > 0) {
        hasUserNavigatedRef.current = true;
      }
      if (!q) {
        setActiveFocusQ(null);
        return;
      }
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

  if (!isMounted) {
    return null;
  }

  const comingSoonGuard = getComingSoonMeta(workbookId, levelHint);
  if (comingSoonGuard) {
    const cleanTitle =
      topicTitleHint?.trim() ||
      decodeURIComponent(workbookId || "")
        .replace(/^(wb-factory-|wb-fc-|book-|dossier-|wb-|lab-|grammar-)/i, "")
        .replace(/[-_]+/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase());

    return (
      <div
        key={`wb-coming-soon-${workbookId}`}
        className="light-study space-y-6 text-slate-900 max-w-3xl mx-auto"
      >
        <div className="rounded-3xl border border-slate-200 bg-white p-7 sm:p-11 text-center space-y-5 shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-200 bg-amber-50 text-amber-700 shadow-xs">
            <Clock className="h-6 w-6" />
          </div>

          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3.5 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-amber-800">
              {comingSoonGuard.badge || "COMING SOON"}
            </span>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
              {cleanTitle}
            </h2>
            <p className="text-sm text-slate-600 max-w-lg mx-auto leading-relaxed pt-1">
              {comingSoonGuard.reason}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-3 border-t border-slate-100">
            <Link
              href={comingSoonGuard.recommendedHref}
              className="relative z-20 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-white hover:bg-slate-800 transition shadow-sm cursor-pointer"
            >
              <span>{comingSoonGuard.recommendedLabel}</span>
              <ChevronRight className="h-4 w-4" />
            </Link>
            <Link
              href="/academy"
              className="relative z-20 inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition shadow-xs cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>Zur Language Academy</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div key="wb-loading" className="light-study">
        <WorkspaceSkeleton rows={4} label="Lade geschütztes GTF Arbeitsheft…" />
      </div>
    );
  }

  if (error || !workbook) {
    const rawTopicName =
      topicTitleHint?.trim() ||
      decodeURIComponent(workbookId || "")
        .replace(/^(wb-factory-|wb-fc-|book-|dossier-|wb-|lab-|grammar-)/i, "")
        .replace(/[-_]+/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase());

    const levelDisplay = (levelHint || "b1").toUpperCase();
    const moduleDisplay = (moduleHint || "02-grammar")
      .replace(/^\d+-/, "")
      .replace(/[-_]+/g, " ")
      .toUpperCase();

    return (
      <div
        key={`wb-empty-${workbookId}`}
        className="light-study space-y-6 select-none text-slate-900 max-w-3xl mx-auto"
      >
        <div className="rounded-3xl border border-slate-200 bg-white p-7 sm:p-11 text-center space-y-5 shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-200 bg-amber-50 text-amber-700 shadow-xs">
            <Sparkles className="h-6 w-6" />
          </div>

          <div className="space-y-2">
            <div className="inline-flex flex-wrap items-center justify-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3.5 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-amber-800">
              <span key="empty-lvl">{levelDisplay}</span>
              <span key="empty-sep1">·</span>
              <span key="empty-mod">{moduleDisplay}</span>
              <span key="empty-sep2">·</span>
              <span key="empty-badge" className="font-bold">COMING SOON</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
              <span key={`empty-title-${workbookId}`}>{rawTopicName}</span>
            </h2>
            <p className="text-sm font-medium text-slate-700 max-w-md mx-auto leading-relaxed pt-1">
              <span key="empty-desc-1">Dieses Modul ist bald verfügbar (Coming Soon).</span>
            </p>
            <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
              <span key="empty-desc-2">
                Das Arbeitsheft befindet sich noch in der finalen redaktionellen Prüfung. Nutzen Sie in der Zwischenzeit unsere sofort verfügbaren A1–B2 Übungen, Flashcards und Modelltests.
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => void fetchWorkbook()}
              className="relative z-20 inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition shadow-xs cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Erneut prüfen</span>
            </button>

            <Link
              href={`/academy/${levelHint || "b1"}/${moduleHint || "02-grammar"}`}
              className="relative z-20 inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition shadow-xs cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>Zurück zu den Themen</span>
            </Link>

            <Link
              href={`/academy/${levelHint || "b1"}/01-vocabulary/core-deck`}
              className="relative z-20 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-white hover:bg-slate-800 transition shadow-sm cursor-pointer"
            >
              <span>Vokabel-Deck öffnen</span>
              <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!FREE_ACCESS_MODE && !workbook.unlocked) {
    return (
      <div
        key={`wb-locked-${workbook.id}`}
        className="light-study mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-8 text-center space-y-5 shadow-sm text-slate-900"
      >
        <AntiPiracyShield
          userEmail={workbook.viewerEmail}
          resourceTitle={`${workbook.title} (${workbook.level.toUpperCase()})`}
        />
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-200 bg-amber-50 text-amber-700">
          <Lock className="h-7 w-7" />
        </div>
        <div className="space-y-2">
          <span
            key="locked-badge"
            className="inline-block rounded-full border border-slate-200 bg-slate-100 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-700"
          >
            {`Level ${workbook.level.toUpperCase()} Digital Workbook · ${workbook.pages} Pages`}
          </span>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
            <span key="locked-title">{`${workbook.title} — ${workbook.subtitle}`}</span>
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            <span key="locked-desc">
              {`Includes ${(workbook.questions || []).length} interactive exercises (${(Array.isArray(workbook.topics) ? workbook.topics : []).join(" · ")}) with anti-piracy in-app PDF streaming and instant answer-sheet grading.`}
            </span>
          </p>
        </div>

        {nativeReady && isNative ? (
          <div className="pt-2">
            <ReaderAppNotice compact isAuthenticated />
          </div>
        ) : nativeReady ? (
          <>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link
                href={`/pricing?product=${encodeURIComponent(workbook.productSlug || workbook.id)}&title=${encodeURIComponent(workbook.title || "Workbook")}`}
                className="relative z-20 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-white transition hover:bg-slate-800 shadow-sm cursor-pointer"
              >
                <span>Unlock with GTF Pro (₹4,999)</span>
              </Link>

              <Link
                href="/pricing#consultation-booking"
                className="relative z-20 inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-slate-700 hover:bg-slate-50 transition shadow-xs cursor-pointer"
              >
                <span>Book Advisory Consultation</span>
              </Link>
            </div>

            <p className="text-xs text-slate-500">
              <span>Questions? Email Official GTF Support: </span>
              <a
                href={`mailto:${BRAND.supportEmail}`}
                className="font-semibold text-emerald-600 hover:underline"
              >
                <span key="locked-email">{BRAND.supportEmail}</span>
              </a>
            </p>
          </>
        ) : null}
      </div>
    );
  }

  const isStk = isStudienkollegWorkbook(levelHint, workbook);
  const effectiveContentType = resolveStrictContentType(workbook, moduleHint, levelHint);
  const isGrammarMode = effectiveContentType === "grammar";
  const isExamLesenMode = effectiveContentType === "exam_lesen";
  const isExamHoerenMode = effectiveContentType === "exam_hoeren";
  const isExamSchreibenMode = effectiveContentType === "exam_schreiben";
  const isExamSprechenMode = effectiveContentType === "exam_sprechen";

  const showAudioPlayer =
    !isGrammarMode &&
    !isExamLesenMode &&
    !isExamSchreibenMode &&
    (isExamHoerenMode || isExamSprechenMode) &&
    Boolean(activeAudioSrc && activeAudioSrc.trim() !== "");

  const showGrammarSection = isGrammarMode;
  const showFlashcardsSection = isGrammarMode;
  const showReadingSection = !isGrammarMode;
  const showAnswerSheet = !isGrammarMode;

  const flashcardsList =
    showFlashcardsSection && Array.isArray(workbook?.flashcards) ? workbook.flashcards : [];

  return (
    <div key={`wb-root-${workbook.id}-${effectiveContentType}`} className="light-study space-y-6 select-none text-slate-900">
      <AntiPiracyShield
        userEmail={workbook.viewerEmail}
        resourceTitle={`${workbook.title} (${workbook.level.toUpperCase()})`}
      />

      {isGrammarMode ? (
        /* STRICT GRAMMAR MODE: ONLY Grammar Explanations & Grammar Flashcards.
           Exam Answer Sheets, Audio Players, and Reading Comprehension Passages are hidden. */
        <div key={`wb-grammar-${workbook.id}`} className="mx-auto max-w-4xl space-y-6" data-content-type="grammar">
          {showGrammarSection && (
            <div key={`wb-grammar-notes-${workbook.id}`} className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-7 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-amber-600" />
                  <span key="gr-header-title" className="text-xs font-bold uppercase tracking-wider text-slate-800">
                    Grammar Guide &amp; Sentence Rules
                  </span>
                </div>
                <span key="gr-header-badge" className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-indigo-700">
                  Core Grammar Lesson
                </span>
              </div>

              {Array.isArray(workbook.topics) && workbook.topics.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {workbook.topics.map((topic) => (
                    <span
                      key={topic}
                      className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700"
                    >
                      {topic}
                    </span>
                  ))}
                </div>
              )}

              {workbook.grammarNotes ? (
                <div key={`gr-notes-body-${workbook.id}`} className="space-y-4">
                  <p className="text-sm text-slate-700 leading-relaxed font-medium">
                    <span key="gr-rule">
                      {isStk ? <MathText text={workbook.grammarNotes.rule} /> : workbook.grammarNotes.rule}
                    </span>
                  </p>

                  {workbook.grammarNotes.proTip && (
                    <div key="gr-protip-box" className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 space-y-1.5">
                      <span key="gr-protip-label" className="text-[10px] font-bold uppercase tracking-widest text-amber-800">
                        ⚡ GRAMMATIK-PRO-TIPP
                      </span>
                      <p className="text-xs text-amber-900 leading-relaxed">
                        <span key="gr-protip-text">
                          {isStk ? <MathText text={workbook.grammarNotes.proTip} /> : workbook.grammarNotes.proTip}
                        </span>
                      </p>
                    </div>
                  )}

                  {Array.isArray(workbook.grammarNotes.examples) &&
                    workbook.grammarNotes.examples.length > 0 && (
                      <div key="gr-examples-box" className="space-y-2 pt-1">
                        <span key="gr-examples-label" className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                          Musterbeispiele:
                        </span>
                        <ul className="list-disc list-inside text-xs sm:text-sm text-slate-700 space-y-1.5">
                          {workbook.grammarNotes.examples.map((ex, idx) => (
                            <li key={`ex-${idx}`}>
                              <span key={`ex-span-${idx}`}>
                                {isStk ? <MathText text={ex} /> : ex}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                </div>
              ) : (
                <p className="text-sm text-slate-700 leading-relaxed">
                  <span key="gr-fallback-sub">{workbook.subtitle || workbook.title}</span>
                </p>
              )}
            </div>
          )}

          {showFlashcardsSection && (
            <div key={`wb-fc-engine-${workbook.id}`}>
              <Suspense
                fallback={
                  <p className="text-sm text-slate-500 py-4">
                    Lade Trilingual Grammatik-Flashcards…
                  </p>
                }
              >
                <FlashcardEngine
                  title={`${workbook.title} — Lesson Vocabulary & Grammar Cards`}
                  deck={flashcardsList}
                  trackHint={levelHint || workbook.level}
                  nextTopicHref={
                    nextTopicHref ||
                    `/academy/${(levelHint || workbook.level || "a1").toLowerCase()}/02-grammar`
                  }
                  nextTopicLabel={nextTopicLabel || "Load Next Grammar Topic"}
                />
              </Suspense>
            </div>
          )}
        </div>
      ) : (
        /* STRICT PRÜFUNGSTRAINING MODE (exam_lesen / exam_hoeren / exam_schreiben / exam_sprechen):
           Grammar Pillars and Flashcards are hidden completely.
           exam_lesen hides the Audio Player and renders text + Answer Sheet. */
        <div key={`wb-exam-${workbook.id}-${effectiveContentType}`} className="grid gap-6 lg:grid-cols-12 min-w-0" data-content-type={effectiveContentType}>
          {/* Left Column: Audio (only Hören/Sprechen) + Reading Passage / PDF */}
          <div className="lg:col-span-7 space-y-5 min-w-0">
            {showAudioPlayer && (
              <div key={`wb-audio-${workbook.id}`} className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 text-slate-900 shadow-sm">
                <div className="flex items-center justify-between gap-3 mb-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-slate-100 text-slate-700 shrink-0">
                      <Headphones className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span key="audio-studio-label" className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">
                          Goethe / telc Studio Audio
                        </span>
                        <span key="audio-hd-badge" className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[9px] font-semibold text-emerald-700">
                          128 kbps HD
                        </span>
                      </div>
                      <h3 className="text-xs sm:text-sm font-semibold text-slate-900 truncate">
                        <span key="audio-wb-title">{workbook.title}</span>
                      </h3>
                    </div>
                  </div>
                  <span key="audio-mode-badge" className="hidden sm:inline-flex rounded-lg border border-slate-200 bg-slate-100 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-600 shrink-0">
                    Prüfungsmodus Hören
                  </span>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-2">
                  <audio
                    controls
                    preload="metadata"
                    playsInline
                    src={activeAudioSrc}
                    onError={handleAudioError}
                    onCanPlay={() => setAudioError(false)}
                    onLoadedMetadata={() => setAudioError(false)}
                    className="w-full h-10"
                  />
                  {audioError && (
                    <div key="audio-err-box" className="mt-2 rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs font-semibold text-red-600 flex items-center gap-1.5">
                      <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
                      <span>Hinweis: Lokaler Audiotrack wird für diese Übungssitzung bereitgestellt.</span>
                    </div>
                  )}
                </div>

                <p className="mt-2.5 text-[11px] text-slate-500 leading-snug">
                  <span className="text-amber-700 font-semibold uppercase tracking-wider">
                    PRÜFUNGSHINWEIS ·
                  </span>{" "}
                  <span>
                    Der Audiotext wird während der Prüfung 1x bis 2x abgespielt. Notieren Sie Ihre Antworten im Antwortblatt rechts.
                  </span>
                </p>

                {Array.isArray(workbook.hoerenTranscript) && workbook.hoerenTranscript.length > 0 && (
                  <details key={`wb-transcript-${workbook.id}`} className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <summary className="cursor-pointer text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                      Transkript anzeigen (erst nach dem Hören)
                    </summary>
                    <div className="mt-2 space-y-1.5 text-xs text-slate-700 leading-relaxed">
                      {workbook.hoerenTranscript.map((line, i) => (
                        <p key={`tr-${workbook.id}-${i}`}>
                          <span className="font-semibold text-slate-900">{line.speaker}:</span> {line.text}
                        </p>
                      ))}
                    </div>
                  </details>
                )}
              </div>
            )}

            {showAudioPlayer &&
              isExamHoerenMode &&
              Array.isArray(workbook.hoerenTranscript) &&
              workbook.hoerenTranscript.length > 0 && (
                <HoerenShadowingStudio
                  key={`wb-shadowing-${workbook.id}`}
                  audioSrc={activeAudioSrc}
                  turns={workbook.hoerenTranscript}
                  announcement={workbook.audioAnnouncement}
                  levelHint={levelHint || workbook.level}
                  title={`${workbook.title} — Shadowing & Lückendiktat`}
                />
              )}

            {showReadingSection && workbook.pdfToken ? (
              <AntiPiracyPdfViewer
                key={`wb-pdf-${workbook.id}`}
                pdfToken={workbook.pdfToken}
                viewerEmail={workbook.viewerEmail || "demo@gatewaytofuture.com"}
                workbookTitle={`${workbook.title} (${workbook.level.toUpperCase()})`}
                totalPages={workbook.pages}
                currentPage={currentPage}
                onPageChange={setCurrentPage}
              />
            ) : (
              showReadingSection && (
                <div key={`wb-reading-${workbook.id}`} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2">
                      <BookOpen className="h-4 w-4 text-slate-700" />
                      <span key={`reading-heading-${effectiveContentType}`} className="text-xs font-bold uppercase tracking-wider text-slate-800">
                        {isExamLesenMode
                          ? "Lesetext & Prüfungsaufgabe"
                          : isExamSchreibenMode
                          ? "Schreibaufgabe & Kriterien"
                          : isExamSprechenMode
                          ? "Sprechaufgabe & Redemittel-Briefing"
                          : "Hörverstehen — Aufgabenkontext"}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      {passageParagraphs.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setAutoFocusPassage((v) => !v)}
                          className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                            autoFocusPassage
                              ? "border-amber-300 bg-amber-50 text-amber-900"
                              : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                          }`}
                        >
                          <LocateFixed className="h-3.5 w-3.5" />
                          <span>Auto-Focus Passage</span>
                        </button>
                      )}
                      <span key={`reading-badge-${effectiveContentType}`} className="rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-600">
                        {effectiveContentType.replace("_", " ").toUpperCase()}
                      </span>
                    </div>
                  </div>

                  {workbook.readingPassage ? (
                    passageParagraphs.length > 1 ? (
                      <div className="space-y-3.5 text-sm text-slate-700 leading-relaxed font-normal german-reading overflow-x-auto">
                        {passageParagraphs.map((para, i) => {
                          const isMatched = highlightedParaIdx === i;
                          return (
                            <p
                              key={`wb-para-${workbook.id}-${i}`}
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
                              {isStk ? <MathText text={para} /> : para}
                            </p>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="text-sm text-slate-700 leading-relaxed whitespace-pre-line font-normal german-reading overflow-x-auto">
                        <span key={`reading-passage-${workbook.id}`}>
                          {isStk ? <MathText text={workbook.readingPassage} /> : workbook.readingPassage}
                        </span>
                      </div>
                    )
                  ) : (
                    <div key={`reading-fallback-${workbook.id}`} className="space-y-2 text-sm text-slate-600 leading-relaxed">
                      <p className="font-semibold text-slate-800">
                        <span key="reading-fb-title">{workbook.title}</span>
                      </p>
                      <p>
                        <span key="reading-fb-sub">{workbook.subtitle}</span>
                      </p>
                      {isExamHoerenMode && (
                        <p className="text-xs text-slate-500">
                          <span key="reading-fb-hoeren">
                            Hören Sie die Audioaufnahme oben aufmerksam an und markieren Sie die richtigen Antworten im Antwortblatt rechts.
                          </span>
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )
            )}
          </div>

          {/* Right Column: Interactive Answer Sheet */}
          {showAnswerSheet && (
            <div key={`wb-sheet-${workbook.id}`} className="lg:col-span-5 space-y-4 min-w-0">
              <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4 shadow-sm min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div>
                    <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">
                      Interactive Answer Sheet
                    </span>
                    <h2 className="text-base font-semibold text-slate-900 german-headline">
                      <span key="sheet-count">{`Antwortblatt (${(workbook.questions || []).length} Aufgaben)`}</span>
                    </h2>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {isStk && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-[10px] font-semibold text-slate-700">
                        <Ban className="h-3 w-3 text-slate-500 shrink-0" aria-hidden="true" />
                        <span>Prüfungsmodus: Ohne Taschenrechner</span>
                      </span>
                    )}
                    {graded && (
                      <span key="sheet-score" className="rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                        {`Score: ${graded.score}/${graded.total} (${graded.percent}%)`}
                      </span>
                    )}
                  </div>
                </div>

                {(workbook.questions || []).length > 0 ? (
                  <div className="space-y-4">
                    <FocusQuestionStage
                      stageKey={`wb-${workbook.id}`}
                      eyebrow={`${(levelHint || workbook.level || "GTF").toUpperCase()} FOCUS STAGE`}
                      questions={(workbook.questions || []).map(
                        (q): FocusStageQuestion => ({
                          id: q.id,
                          label: q.label,
                          prompt: q.prompt,
                          kind:
                            q.type === "mcq" && Array.isArray(q.options) && q.options.length > 0
                              ? "mcq"
                              : "text",
                          options: q.options,
                          badge: `Part ${q.page || 1}`,
                        }),
                      )}
                      answers={answers}
                      onSelectAnswer={setAnswer}
                      feedbackById={itemFeedbackById}
                      checkingId={checkingQuestionId}
                      onCheckQuestion={handleCheckSingleQuestion}
                      instantCheck={true}
                      enableMath={isStk}
                      showHints={isStk}
                      showSummaryOnFinish={true}
                      summaryTitle={`${workbook.title} — Complete`}
                      summaryNextLabel={
                        nextTopicHref
                          ? nextTopicLabel || "Continue to Next Lesson"
                          : "Finish & Score Lesson"
                      }
                      onActiveQuestionChange={handleStageQuestionChange}
                      onSummaryReached={() => {
                        void handleGrade();
                      }}
                      onRetryStage={() => {
                        setAnswers({});
                        setItemFeedbackById({});
                        setGraded(null);
                        try {
                          localStorage.removeItem(storageKey);
                        } catch {
                          // ignore
                        }
                      }}
                      umlauts={MINI_UMLAUTS}
                      onFinishStage={() => {
                        if (nextTopicHref) {
                          router.push(nextTopicHref);
                        } else {
                          void handleGrade();
                        }
                      }}
                      finishLabel={grading ? "Scoring Lesson…" : "Finish & Score Lesson"}
                    />

                    <button
                      type="button"
                      disabled={grading}
                      onClick={handleGrade}
                      className="relative z-20 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 py-2.5 text-xs font-bold uppercase tracking-[0.14em] text-slate-700 transition hover:bg-slate-900 hover:text-white disabled:opacity-50 cursor-pointer"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span key={`grade-btn-${grading ? "busy" : "idle"}`}>
                        {grading ? "Scoring All Answers…" : "Submit & Record Lesson Score"}
                      </span>
                    </button>
                  </div>
                ) : (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
                    Interactive practice questions for this lesson are coming soon.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function FocusedWorkbookWorkspace(props: FocusedWorkbookWorkspaceProps) {
  return (
    <Suspense fallback={<p className="text-sm text-slate-500 py-4">Loading Workspace...</p>}>
      <FocusedWorkbookWorkspaceInner {...props} />
    </Suspense>
  );
}
