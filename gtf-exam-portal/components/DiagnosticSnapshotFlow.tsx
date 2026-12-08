"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  WifiOff,
  XCircle,
} from "lucide-react";
import { FREE_ACCESS_MODE } from "@/lib/access";
import { WebOnly } from "@/components/ReaderAppNotice";
import { useAuth } from "@/lib/auth-context";
import { shuffleCorrectIdSequence } from "@/lib/exam/shuffle-options";
import { resolveProgressUid } from "@/lib/firebase/progress";
import { recordGamificationEvent } from "@/lib/gamification/store";
import { recordMistakeOccurrences } from "@/lib/mistake-dna/store";
import type { MistakeCode } from "@/lib/mistake-dna/taxonomy";
import {
  triageStudentProfile,
  type DiagnosticGoal,
  type SelfReportedCefr,
} from "@/lib/triage/student-triage";

interface SpotCheckItem {
  id: string;
  mistakeCode: MistakeCode;
  label: string;
  promptDe: string;
  options: { id: string; text: string }[];
  correctId: string;
  tipHinglish: string;
}

const RAW_SPOT_CHECKS: SpotCheckItem[] = [
  {
    id: "sc-weil",
    mistakeCode: "WORD_ORDER_WEIL",
    label: "Trap Check 1 · Nebensatz Verb Position",
    promptDe: "Ich lerne jeden Tag Deutsch, weil ___",
    options: [
      { id: "a", text: "ich bald in Berlin studieren möchte." },
      { id: "b", text: "ich möchte bald in Berlin studieren." },
      { id: "c", text: "möchte ich bald in Berlin studieren." },
    ],
    correctId: "a",
    tipHinglish:
      "'weil' ke baad conjugated verb ('möchte') hamesha sentence ke bilkul end mein jaata hai.",
  },
  {
    id: "sc-wechsel",
    mistakeCode: "CASE_DAT_WECHSEL",
    label: "Trap Check 2 · Wo? (Dativ) vs. Wohin? (Akkusativ)",
    promptDe: "Die Unterlagen liegen schon seit Montag ___",
    options: [
      { id: "a", text: "auf den Schreibtisch." },
      { id: "b", text: "auf dem Schreibtisch." },
      { id: "c", text: "in den Schreibtisch." },
    ],
    correctId: "b",
    tipHinglish:
      "'liegen' static position ('Wo?') dikhata hai — isliye Dativ ('auf dem Schreibtisch') lagta hai.",
  },
];

const SPOT_CHECKS: SpotCheckItem[] = shuffleCorrectIdSequence(
  RAW_SPOT_CHECKS,
  "gtf-diagnostic-spot-checks-v2",
);

const GOALS: { id: DiagnosticGoal; label: string; sub: string }[] = [
  { id: "studienkolleg_uni", label: "Studienkolleg & Uni", sub: "§ 16b · B2/C1 + C-Test" },
  { id: "ausbildung_dual", label: "Dual Ausbildung", sub: "§ 16a · B1 + IHK" },
  { id: "pflege_medizin", label: "Pflege & Medizin", sub: "§ 16d / § 81a · B2/C1" },
  { id: "german_only", label: "German Mastery", sub: "Goethe / telc A1–C1" },
];

const CEFR_LEVELS: { id: SelfReportedCefr; label: string }[] = [
  { id: "A0", label: "Beginner (A0)" },
  { id: "A1", label: "A1" },
  { id: "A2", label: "A2" },
  { id: "B1", label: "B1" },
  { id: "B2", label: "B2" },
  { id: "C1", label: "C1" },
];

export function DiagnosticSnapshotFlow({
  variant = "entry",
}: {
  variant?: "entry" | "dashboard";
}) {
  const { user } = useAuth();
  const uid = useMemo(() => resolveProgressUid(user), [user]);

  const [goal, setGoal] = useState<DiagnosticGoal>("studienkolleg_uni");
  const [cefr, setCefr] = useState<SelfReportedCefr>("A2");
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const syncOnline = () => setIsOffline(!navigator.onLine);
    syncOnline();
    window.addEventListener("online", syncOnline);
    window.addEventListener("offline", syncOnline);
    return () => {
      window.removeEventListener("online", syncOnline);
      window.removeEventListener("offline", syncOnline);
    };
  }, []);

  const triggeredMistakeCodes = useMemo(() => {
    const missed: MistakeCode[] = [];
    for (const q of SPOT_CHECKS) {
      const picked = answers[q.id];
      if (picked && picked !== q.correctId) {
        missed.push(q.mistakeCode);
      }
    }
    return missed;
  }, [answers]);

  const triage = useMemo(
    () =>
      triageStudentProfile({
        goal,
        currentCefr: cefr,
        triggeredMistakeCodes,
        dueMistakesCount: triggeredMistakeCodes.length,
      }),
    [goal, cefr, triggeredMistakeCodes],
  );

  const answeredCount = Object.keys(answers).length;
  const correctCount = SPOT_CHECKS.filter((q) => answers[q.id] === q.correctId).length;

  const handleGenerateSnapshot = () => {
    setSubmitted(true);
    void recordGamificationEvent(uid, {
      type: "diagnostic_snapshot",
      correctCount,
      totalCount: SPOT_CHECKS.length,
      goal,
    });
    if (triggeredMistakeCodes.length > 0) {
      const occurrences = SPOT_CHECKS.filter(
        (q) => answers[q.id] && answers[q.id] !== q.correctId,
      ).map((q) => {
        const wrongText = q.options.find((o) => o.id === answers[q.id])?.text || "";
        const rightText = q.options.find((o) => o.id === q.correctId)?.text || "";
        return {
          errorKey: q.mistakeCode,
          source: "drill" as const,
          prompt: `Readiness Snapshot: ${q.promptDe}`,
          wrong: wrongText,
          right: rightText,
        };
      });
      if (occurrences.length > 0) {
        void recordMistakeOccurrences(uid, occurrences);
      }
    }
  };

  const handleReset = () => {
    setAnswers({});
    setSubmitted(false);
  };

  return (
    <section
      id="readiness-snapshot"
      className={
        variant === "entry"
          ? "mx-auto max-w-6xl px-4 sm:px-8 pb-12 sm:pb-16"
          : "mx-auto max-w-6xl px-4 sm:px-8 pt-6"
      }
      aria-labelledby="diagnostic-snapshot-heading"
    >
      <div className="gtf-surface-card rounded-3xl border border-slate-200 bg-white p-4 sm:p-8 space-y-6 overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-[#0F4C81]">
                <Compass className="h-3.5 w-3.5 shrink-0" />
                60-SECOND DIAGNOSTIC · ZERO SIGN-UP WALL
              </p>
              {isOffline && (
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-900">
                  <WifiOff className="h-3 w-3 shrink-0" />
                  Offline-Ready · Local Engine
                </span>
              )}
            </div>
            <h2
              id="diagnostic-snapshot-heading"
              className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 break-words"
            >
              Readiness &amp; Mistake Snapshot → Recommended Next Step
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 max-w-2xl leading-relaxed">
              Select your Germany goal, current level, and test 2 common exam traps. We map your
              starting blocker and route you straight into the highest-leverage practice step.
            </p>
          </div>
          {submitted && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex min-h-[44px] items-center gap-1.5 self-start sm:self-auto rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 transition-colors shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Retake Check
            </button>
          )}
        </div>

        {/* Step 1: Goal + CEFR */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 space-y-2.5">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
              1. Your Target Pathway
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {GOALS.map((item) => {
                const active = goal === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setGoal(item.id)}
                    className={`min-h-[56px] rounded-2xl border px-3.5 py-2.5 text-left transition-all gtf-tap ${
                      active
                        ? "border-[#0F4C81] bg-[#0F4C81] text-white shadow-sm"
                        : "border-slate-200 bg-slate-50/70 text-slate-900 hover:border-slate-300 hover:bg-white"
                    }`}
                  >
                    <p className="text-sm font-bold">{item.label}</p>
                    <p className={`text-[11px] mt-0.5 ${active ? "text-sky-100" : "text-slate-600"}`}>
                      {item.sub}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-5 space-y-2.5">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
              2. Current German Level
            </p>
            <div className="flex flex-wrap gap-2">
              {CEFR_LEVELS.map((lvl) => {
                const active = cefr === lvl.id;
                return (
                  <button
                    key={lvl.id}
                    type="button"
                    onClick={() => setCefr(lvl.id)}
                    className={`min-h-[44px] min-w-[60px] flex-1 rounded-xl border px-3 py-2 text-xs font-extrabold transition-all gtf-tap ${
                      active
                        ? "border-slate-900 bg-slate-900 text-white"
                        : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    {lvl.label}
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-slate-500 leading-relaxed pt-1">
              Not sure of your level? Pick the highest level where you can hold a 2-minute spoken
              conversation comfortably.
            </p>
          </div>
        </div>

        {/* Step 2: 2 Real Mistake-DNA Spot-Checks */}
        <div className="space-y-3">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
            3. Quick 2-Question Mistake-DNA Spot Check
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {SPOT_CHECKS.map((q) => {
              const picked = answers[q.id];
              return (
                <div
                  key={q.id}
                  className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3"
                >
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      {q.label}
                    </p>
                    <p className="mt-1 text-sm font-bold text-slate-900">{q.promptDe}</p>
                  </div>
                  <div className="space-y-2">
                    {q.options.map((opt) => {
                      const isPicked = picked === opt.id;
                      const isRight = opt.id === q.correctId;
                      let cls =
                        "border-slate-200 bg-white text-slate-800 hover:border-slate-400";
                      if (submitted) {
                        if (isRight) {
                          cls = "border-emerald-500 bg-emerald-50 text-emerald-950";
                        } else if (isPicked && !isRight) {
                          cls = "border-rose-400 bg-rose-50 text-rose-950";
                        }
                      } else if (isPicked) {
                        cls = "border-[#0F4C81] bg-sky-50 text-[#0A3358] ring-1 ring-[#0F4C81]";
                      }
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            setAnswers((prev) => ({ ...prev, [q.id]: opt.id }))
                          }
                          className={`w-full min-h-[44px] rounded-xl border px-3 py-2 text-left text-xs font-semibold flex items-center justify-between gap-2 transition-colors ${cls}`}
                        >
                          <span>{opt.text}</span>
                          {submitted && isRight && (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                          )}
                          {submitted && isPicked && !isRight && (
                            <XCircle className="h-4 w-4 shrink-0 text-rose-600" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                  {submitted && (
                    <p className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px] text-slate-700 leading-relaxed">
                      <strong className="text-[#0F4C81]">Hinglish Rule: </strong>
                      {q.tipHinglish}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Action Trigger or Result Snapshot */}
        {!submitted ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-100">
            <p className="text-xs text-slate-600">
              {answeredCount}/2 spot-checks selected · Instant recommendation calculated locally.
            </p>
            <button
              type="button"
              onClick={handleGenerateSnapshot}
              className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-2xl bg-[#0F4C81] px-6 py-2.5 text-xs font-bold uppercase tracking-[0.14em] text-white hover:bg-[#0A3358] transition-colors gtf-tap"
            >
              <Sparkles className="h-4 w-4" />
              Show My Readiness Snapshot
            </button>
          </div>
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-slate-50/90 p-5 space-y-5">
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#0F4C81] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                    {triage.divisionCode}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[10px] font-bold text-slate-700 tabular-nums">
                    Spot Check: {correctCount}/2 Clean
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800">
                    <ShieldCheck className="h-3 w-3" />
                    Target {triage.targetCefr}
                  </span>
                </div>
                <h3 className="text-base sm:text-lg font-extrabold text-slate-900">
                  {triage.headline}
                </h3>
                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                  <strong>Primary Focus: </strong>
                  {triage.primaryBlocker}
                </p>
                <p className="text-xs text-[#0F4C81] font-medium leading-relaxed">
                  <strong>Berlin Mentor Note: </strong>
                  {triage.hinglishCoachingLine}
                </p>
              </div>
            </div>

            {/* Natural Workspace Next Steps (Always First) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              <div className="rounded-2xl border border-[#0F4C81]/25 bg-white p-4 flex flex-col justify-between gap-3">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#0F4C81]">
                    RECOMMENDED FIRST STEP (FREE WORKSPACE)
                  </p>
                  <h4 className="mt-1 text-sm font-extrabold text-slate-900">
                    {triage.recommendedNextStep.title}
                  </h4>
                  <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                    {triage.recommendedNextStep.reason}
                  </p>
                </div>
                <Link
                  href={triage.recommendedNextStep.href}
                  className="inline-flex min-h-[44px] items-center justify-between rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white hover:bg-slate-800 transition-colors"
                >
                  <span>{triage.recommendedNextStep.ctaLabel}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4 flex flex-col justify-between gap-3">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    PARALLEL TRACK CHECK
                  </p>
                  <h4 className="mt-1 text-sm font-extrabold text-slate-900">
                    {triage.secondaryStep.title}
                  </h4>
                  <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                    {triage.secondaryStep.reason}
                  </p>
                </div>
                <Link
                  href={triage.secondaryStep.href}
                  className="inline-flex min-h-[44px] items-center justify-between rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-xs font-bold text-slate-900 hover:bg-slate-100 transition-colors"
                >
                  <span>{triage.secondaryStep.ctaLabel}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            {/* Calm, Non-Pushy Optional Pack Guidance (WebOnly for Play Store / App Store Compliance, hidden in Free Access Mode) */}
            {!FREE_ACCESS_MODE && (
              <WebOnly>
                <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5 min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      OPTIONAL STRUCTURED PACK FIT · {triage.recommendedPack.formattedPrice}
                    </p>
                    <p className="text-xs font-bold text-slate-900">
                      {triage.recommendedPack.title}
                    </p>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {triage.recommendedPack.calmReason}
                    </p>
                  </div>
                  <Link
                    href={triage.recommendedPack.href}
                    className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-[#0F4C81] hover:bg-slate-50 transition-colors"
                  >
                    <span>View Pack Details</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </WebOnly>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
