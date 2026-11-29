"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Lock,
  MapPin,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  WifiOff,
} from "lucide-react";
import {
  EMPLOYER_DIRECTORY_16,
  evaluateCandidateEmployerMatches,
  type CandidateCefrLevel,
  type EmployerSector,
} from "@/lib/employers/readiness-matching";
import type { PathwayTrackId } from "@/lib/pathway-readiness";

interface EmployerReadinessMatcherProps {
  trackId: PathwayTrackId;
  inferredCefr: CandidateCefrLevel;
  readinessScore: number;
  completedDossierMilestones: number;
  overdueMistakesCount: number;
}

const SECTOR_OPTIONS: { id: EmployerSector | "all"; label: string }[] = [
  { id: "all", label: `All 16 Employers (${EMPLOYER_DIRECTORY_16.length})` },
  { id: "healthcare", label: "Healthcare & Hospitals (14)" },
  { id: "hospitality", label: "Hospitality (1)" },
  { id: "logistics", label: "Logistics (1)" },
];

const CEFR_OPTIONS: CandidateCefrLevel[] = ["A1", "A2", "B1", "B2"];

export default function EmployerReadinessMatcher({
  trackId,
  inferredCefr,
  readinessScore,
  completedDossierMilestones,
  overdueMistakesCount,
}: EmployerReadinessMatcherProps) {
  const [sector, setSector] = useState<EmployerSector | "all">(
    trackId === "pflege_medizin" ? "healthcare" : "all",
  );
  const [verifiedCefr, setVerifiedCefr] = useState<CandidateCefrLevel>(inferredCefr);
  const [manualCefrOverride, setManualCefrOverride] = useState(false);
  const [showAllLocked, setShowAllLocked] = useState(false);
  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => {
    if (!manualCefrOverride) {
      setVerifiedCefr(inferredCefr);
    }
  }, [inferredCefr, manualCefrOverride]);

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

  const summary = useMemo(
    () =>
      evaluateCandidateEmployerMatches({
        trackId,
        currentCefr: verifiedCefr,
        readinessScore,
        completedDossierMilestones,
        overdueMistakesCount,
        sectorFilter: sector,
      }),
    [trackId, verifiedCefr, readinessScore, completedDossierMilestones, overdueMistakesCount, sector],
  );

  const visibleMatches = showAllLocked ? summary.matches : summary.matches.slice(0, 6);

  return (
    <section
      id="employer-readiness"
      className="gtf-surface-card rounded-3xl border border-slate-200 bg-white p-4 sm:p-7 shadow-sm overflow-hidden"
      aria-labelledby="employer-readiness-heading"
    >
      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4 pb-5 border-b border-slate-100">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-800">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
              DIV-05 · Readiness-Gated 16-Employer Matching
            </span>
            {isOffline && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-amber-900">
                <WifiOff className="h-3 w-3 shrink-0" />
                Offline · Local Gate Check
              </span>
            )}
          </div>
          <h2
            id="employer-readiness-heading"
            className="mt-2.5 text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900"
          >
            German Employer &amp; Hospital Readiness Gate
          </h2>
          <p className="mt-1.5 text-sm text-slate-600 max-w-2xl leading-relaxed">
            GTF tracks <strong>16 verified German employer outreach targets</strong> across Berlin,
            NRW, Baden-Württemberg, and Hessen. Only candidates who clear all 4 measurable readiness
            gates are surfaced for Berlin Advisory B2B dossier review — protecting both your
            application quality and German HR trust.
          </p>
        </div>

        {/* Summary Counters */}
        <div className="grid grid-cols-3 gap-2 shrink-0">
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 px-3 py-2.5 text-center">
            <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-800">
              Unlocked
            </p>
            <p className="mt-0.5 text-xl font-black text-emerald-900 tabular-nums">
              {summary.eligibleCount}
            </p>
          </div>
          <div className="rounded-2xl border border-amber-200 bg-amber-50/70 px-3 py-2.5 text-center">
            <p className="text-[10px] font-bold uppercase tracking-wider text-amber-800">
              Near Ready
            </p>
            <p className="mt-0.5 text-xl font-black text-amber-900 tabular-nums">
              {summary.nearReadyCount}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-center">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-600">Locked</p>
            <p className="mt-0.5 text-xl font-black text-slate-800 tabular-nums">
              {summary.lockedCount}
            </p>
          </div>
        </div>
      </div>

      {/* Controls: Sector + Candidate Verified CEFR */}
      <div className="mt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter employer sector">
          {SECTOR_OPTIONS.map((opt) => {
            const active = sector === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSector(opt.id)}
                className={`min-h-[44px] rounded-xl px-3.5 py-2 text-xs font-bold transition-all border ${
                  active
                    ? "bg-[#0F4C81] text-white border-[#0F4C81] shadow-sm"
                    : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
            Certified CEFR:
          </span>
          <div className="flex items-center gap-1.5">
            {CEFR_OPTIONS.map((lvl) => {
              const active = verifiedCefr === lvl;
              return (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => {
                    setManualCefrOverride(true);
                    setVerifiedCefr(lvl);
                  }}
                  className={`min-h-[44px] min-w-[44px] rounded-lg px-2.5 text-xs font-extrabold transition-colors ${
                    active
                      ? "bg-[#0F4C81] text-white"
                      : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {lvl}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Transparent Policy Callout */}
      <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50/90 px-4 py-3 text-xs text-slate-700 flex items-start gap-2.5 leading-relaxed">
        <Sparkles className="h-4 w-4 text-[#0F4C81] shrink-0 mt-0.5" />
        <p>{summary.candidatePolicyNote}</p>
      </div>

      {/* Empty State or Gated Employer Cards */}
      {visibleMatches.length === 0 ? (
        <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-6 text-center space-y-3">
          <p className="text-sm font-bold text-slate-900">
            No employers matched this sector filter.
          </p>
          <p className="text-xs text-slate-600">
            Reset the sector filter to inspect all 16 verified German employer partners and gate requirements.
          </p>
          <button
            type="button"
            onClick={() => setSector("all")}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0F4C81] px-4 py-2 text-xs font-bold text-white hover:bg-[#0A3358] transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Show All 16 Employers
          </button>
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {visibleMatches.map((match) => {
            const { employer, status, gates, passedGates, totalGates, canRequestDossierReview } =
              match;
            const isEligible = status === "eligible";
            const isNear = status === "near_ready";
            const firstFailedGate = gates.find((g) => !g.passed);

            return (
              <article
                key={employer.id}
                className={`rounded-2xl border p-4 transition-all min-w-0 ${
                  isEligible
                    ? "border-emerald-300 bg-emerald-50/35 shadow-sm"
                    : isNear
                      ? "border-amber-200 bg-white"
                      : "border-slate-200 bg-slate-50/50"
                }`}
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 font-mono">
                        {employer.id}
                      </span>
                      <span className="inline-flex items-center rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                        {employer.relationshipStage}
                      </span>
                    </div>
                    <h3 className="mt-1 text-sm font-extrabold text-slate-900 leading-snug break-words">
                      {employer.name}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-600 flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">
                        {employer.city} · {employer.legalPathway}
                      </span>
                    </p>
                  </div>

                  <span
                    className={`shrink-0 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-extrabold tabular-nums ${
                      isEligible
                        ? "bg-emerald-600 text-white"
                        : isNear
                          ? "bg-amber-100 text-amber-900 border border-amber-200"
                          : "bg-slate-200 text-slate-700"
                    }`}
                  >
                    {isEligible ? (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    ) : (
                      <Lock className="h-3 w-3" />
                    )}
                    {passedGates}/{totalGates} Gates
                  </span>
                </div>

                {/* Roles */}
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {employer.roles.map((role) => (
                    <span
                      key={role}
                      className="rounded-lg bg-white border border-slate-200 px-2 py-0.5 text-[11px] font-semibold text-slate-700"
                    >
                      {role}
                    </span>
                  ))}
                </div>

                {/* 4 Readiness Gate Pills (1-col below 400px so 375px viewports never clip) */}
                <div className="mt-3 grid grid-cols-1 min-[400px]:grid-cols-2 gap-1.5">
                  {gates.map((gate) => (
                    <div
                      key={gate.gate}
                      className={`rounded-xl border px-2.5 py-1.5 text-[11px] min-w-0 ${
                        gate.passed
                          ? "border-emerald-200 bg-emerald-50/70 text-emerald-900"
                          : "border-slate-200 bg-white text-slate-700"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 font-bold">
                        <span className="truncate">{gate.label}</span>
                        <span className="tabular-nums shrink-0">
                          {gate.passed ? "Pass" : gate.requirementText}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-500 mt-0.5 truncate">
                        Now: {gate.currentText}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Action Footer: strictly gated */}
                <div className="mt-3.5 pt-3 border-t border-slate-200/70 flex flex-wrap items-center justify-between gap-2">
                  {canRequestDossierReview ? (
                    <>
                      <span className="text-[11px] font-semibold text-emerald-800">
                        Ready for GTF Berlin B2B Dossier Review
                      </span>
                      <Link
                        href={`/ausbildung-os?target=${encodeURIComponent(employer.id)}`}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-800 transition-colors shrink-0"
                      >
                        Prepare Dossier <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </>
                  ) : (
                    <>
                      <span className="text-[11px] text-slate-600 line-clamp-1 min-w-0">
                        Next gate: {firstFailedGate?.label} ({firstFailedGate?.requirementText})
                      </span>
                      <Link
                        href={firstFailedGate?.remediationHref || "/pathways"}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-[#0F4C81] hover:bg-slate-50 transition-colors shrink-0"
                      >
                        {firstFailedGate?.remediationLabel || "Unlock Gate"}{" "}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {summary.matches.length > 6 && (
        <div className="mt-4 flex justify-center">
          <button
            type="button"
            onClick={() => setShowAllLocked((prev) => !prev)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-50 transition-colors"
          >
            <Building2 className="h-4 w-4 text-[#0F4C81]" />
            {showAllLocked
              ? "Show Top 6 Employers"
              : `Show All ${summary.matches.length} Gated Employers`}
          </button>
        </div>
      )}
    </section>
  );
}
