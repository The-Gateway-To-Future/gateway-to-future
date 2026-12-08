"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Cloud,
  Flame,
  HardDrive,
  Lock,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { BreadcrumbHeader, HEADER_IMAGES } from "@/components/BreadcrumbHeader";
import { BottomNavigationBar } from "@/components/BottomNavigationBar";
import { AppleFitnessRingsWidget } from "@/components/AppleFitnessRingsWidget";
import {
  MetallicAwardMedallion,
  MilestoneInspectDrawer,
} from "@/components/MetallicAwardMedallion";
import { FREE_ACCESS_MODE } from "@/lib/access";
import { BRAND } from "@/lib/config";
import type {
  EvaluatedMilestone,
  MasteryRank,
  MilestoneCategory,
  MilestoneCefrLevel,
  WeeklyTier,
} from "@/lib/gamification/milestones";
import { useGamification } from "@/lib/gamification/use-gamification";

type StatusFilter = "all" | "unlocked" | "locked";
type CategoryFilter = "all" | MilestoneCategory;
type LevelFilter = "all" | MilestoneCefrLevel;

const RANK_LIGHT_BADGE: Record<MasteryRank, string> = {
  Starter: "border-slate-200 bg-slate-100 text-slate-700",
  Aufbau: "border-sky-200 bg-sky-50 text-sky-800",
  Sicher: "border-amber-200 bg-amber-50 text-amber-800",
  Prüfungsreif: "border-emerald-200 bg-emerald-50 text-emerald-800",
};

const RANK_LIGHT_BAR: Record<MasteryRank, string> = {
  Starter: "bg-slate-400",
  Aufbau: "bg-sky-600",
  Sicher: "bg-amber-500",
  Prüfungsreif: "bg-emerald-600",
};

const TIER_ORDER: WeeklyTier[] = ["Bronze", "Silber", "Gold", "Platin", "Berlin-Ready"];

const CATEGORY_LABELS: Record<MilestoneCategory, string> = {
  cefr_tiers: "CEFR Level Tiers",
  language: "Recall & Streaks",
  exams_drills: "Exams & Drills",
  germany_career: "Germany Career",
};

export default function MilestonesPage() {
  const { view, syncedFromCloud } = useGamification({ syncCloud: true });

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("all");
  const [levelFilter, setLevelFilter] = useState<LevelFilter>("all");
  const [inspectedMilestone, setInspectedMilestone] =
    useState<EvaluatedMilestone | null>(null);

  const milestones = view?.milestones ?? [];
  const unlockedCount = view?.unlockedMilestonesCount ?? 0;
  const totalCount = view?.totalMilestonesCount ?? milestones.length;
  const lockedCount = Math.max(0, totalCount - unlockedCount);

  const filteredMilestones = useMemo(() => {
    return milestones.filter((m) => {
      if (statusFilter === "unlocked" && !m.unlocked) return false;
      if (statusFilter === "locked" && m.unlocked) return false;
      if (categoryFilter !== "all" && m.category !== categoryFilter) return false;
      if (levelFilter !== "all" && m.cefrLevel !== levelFilter) return false;
      return true;
    });
  }, [milestones, statusFilter, categoryFilter, levelFilter]);

  const levelInfo = view?.levelInfo;
  const weeklyTier = view?.weeklyTier;
  const summary = view?.summary;
  const subdivisionStatuses = view?.subdivisionStatuses ?? [];
  const cefrTierStatuses = view?.cefrTierStatuses ?? [];
  const fitnessRings = view?.fitnessRings;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Navbar />

      <main className="flex-1 pb-24 lg:pb-12">
        <BreadcrumbHeader
          breadcrumbs={[
            { label: "Home", href: "/dashboard" },
            { label: "Milestones & Mastery" },
          ]}
          eyebrow="GTF MASTERY & COLLECTIBLE AWARD CABINET"
          title="3-Ring Mastery & A1–C1 Award Medallions."
          subtitle="Close your Daily Habit, Level Mastery, and Exam/Career Readiness rings and collect custom metallic German tier medallions from A1 Ankunft through C1-Koryphäe."
          theme="hub"
          backgroundImage={HEADER_IMAGES.hub}
          backHref="/dashboard"
          backLabel="Hub"
          rightBadge={
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.18] bg-white/[0.10] px-3 py-1 text-[10px] sm:text-xs font-bold uppercase tracking-[0.12em] text-white backdrop-blur-md">
              {syncedFromCloud ? (
                <>
                  <Cloud className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                  <span>Firestore Synced</span>
                </>
              ) : (
                <>
                  <HardDrive className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                  <span>Local Instant Sync</span>
                </>
              )}
            </span>
          }
        />

        <div className="mx-auto max-w-6xl px-4 sm:px-8 py-7 sm:py-10 space-y-8 sm:space-y-10">
          {/* 1. Dark Obsidian Apple Fitness 3-Ring Showcase + 4-Stat Mastery Strip */}
          <section className="rounded-3xl border border-white/[0.08] bg-[#060B16] p-5 sm:p-7 text-white shadow-glass-card space-y-6">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-white/[0.08] pb-4">
              <div className="space-y-1">
                <p className="text-[10px] sm:text-xs font-bold uppercase tracking-[0.14em] text-[#FFD166]">
                  APPLE FITNESS-GRADE MASTERY TELEMETRY
                </p>
                <h2 className="gtf-display text-xl sm:text-2xl font-bold tracking-tight text-white">
                  Concentric Readiness Rings
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1 rounded-full border border-[#FFD166]/35 bg-[#FFD166]/15 px-3 py-1 font-extrabold text-[#FFD166] tabular-nums">
                  <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    Lvl {levelInfo?.level ?? 1} · {levelInfo?.rankTitleDe ?? "Starter"}
                  </span>
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-white/[0.14] bg-white/[0.06] px-3 py-1 font-bold text-slate-200 tabular-nums">
                  <Flame className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                  <span>{summary?.currentStreak ?? 1}d Streak</span>
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/35 bg-emerald-400/15 px-3 py-1 font-bold text-emerald-200 tabular-nums">
                  <Award className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {unlockedCount} / {totalCount} Unlocked
                  </span>
                </span>
              </div>
            </div>

            {fitnessRings && (
              <AppleFitnessRingsWidget rings={fitnessRings} variant="milestones" />
            )}

            {/* Compact 3-Tile League, Streak Freeze & XP Bar */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 pt-1">
              <div className="rounded-2xl border border-white/[0.09] bg-white/[0.04] p-4 space-y-2">
                <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
                  <span>PLAYER XP CURVE</span>
                  <span className="text-[#FFD166] tabular-nums">
                    {(summary?.xp ?? 0).toLocaleString("en-US")} XP
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.10]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#F59E0B] to-[#FFD166] transition-all duration-300 motion-reduce:transition-none"
                    style={{ width: `${Math.max(4, levelInfo?.progressPct ?? 0)}%` }}
                  />
                </div>
                <p className="text-[11px] text-slate-300 tabular-nums">
                  {levelInfo?.xpNeededForNext
                    ? `${levelInfo.xpNeededForNext} XP to Level ${Math.min(50, (levelInfo.level || 1) + 1)}`
                    : "Max Level 50 Reached"}
                </p>
              </div>

              <div className="rounded-2xl border border-white/[0.09] bg-white/[0.04] p-4 space-y-2">
                <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
                  <span>WEEKLY LEAGUE</span>
                  <span className="text-sky-300 tabular-nums">
                    {weeklyTier?.weeklyXp ?? 0} XP / wk
                  </span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {TIER_ORDER.map((t) => {
                    const active = t === (weeklyTier?.tier ?? "Bronze");
                    return (
                      <span
                        key={t}
                        className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase ${
                          active
                            ? "bg-[#FFD166] text-slate-950"
                            : "bg-white/[0.06] text-slate-400"
                        }`}
                      >
                        {t}
                      </span>
                    );
                  })}
                </div>
                <p className="text-[11px] text-slate-300 tabular-nums">
                  {weeklyTier?.nextTier && weeklyTier?.nextTarget
                    ? `Next: ${weeklyTier.nextTier} at ${weeklyTier.nextTarget} XP`
                    : "Top League: Berlin-Ready Unlocked!"}
                </p>
              </div>

              <div className="rounded-2xl border border-white/[0.09] bg-white/[0.04] p-4 space-y-2">
                <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
                  <span>STREAK PROTECTION</span>
                  <ShieldCheck className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
                </div>
                <p className="text-sm font-extrabold text-white">
                  {(summary?.streakFreezeAvailable ?? 0) > 0
                    ? "1 Streak Freeze Armed"
                    : "Freeze Re-arms Every 3d Streak"}
                </p>
                <p className="text-[11px] text-slate-300 tabular-nums">
                  Best Streak: <strong className="text-white">{summary?.longestStreak ?? 1} days</strong>
                </p>
              </div>
            </div>
          </section>

          {/* 2. Level-Specific German CEFR Tier Ladders (A1 Ankunft -> C1 Akademie) */}
          <section className="rounded-3xl border border-slate-200/90 bg-white p-5 sm:p-7 shadow-xs space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-3 border-b border-slate-100 pb-4">
              <div className="space-y-1">
                <p className="text-[10px] sm:text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">
                  A1 – C1 LEVEL-SPECIFIC GERMAN TIER LADDERS
                </p>
                <h2 className="gtf-section-title text-xl sm:text-2xl">
                  5 Distinct CEFR Progression Ladders
                </h2>
              </div>
              <span className="text-xs font-semibold text-slate-500">
                Tap any level pill below to filter its collectible medallions
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3.5">
              {cefrTierStatuses.map((lad) => {
                const isLevelSelected = levelFilter === lad.level;
                return (
                  <div
                    key={lad.level}
                    className={`rounded-2xl border p-4 flex flex-col justify-between gap-3.5 transition-all ${
                      isLevelSelected
                        ? "border-[#0F4C81] bg-sky-50/40 ring-1 ring-[#0F4C81]"
                        : "border-slate-200 bg-slate-50/70 hover:bg-white"
                    }`}
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <MetallicAwardMedallion
                          material={lad.material}
                          badgeCode={lad.upperLabel}
                          unlocked={lad.unlockedStepsCount > 0}
                          progressPct={lad.masteryPct}
                          tierStep={
                            lad.unlockedStepsCount > 0
                              ? (lad.unlockedStepsCount as 1 | 2 | 3 | 4)
                              : 1
                          }
                          size="sm"
                        />
                        <div className="text-right">
                          <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                            {lad.upperLabel} ({lad.themeDe})
                          </span>
                          <span className="text-lg font-extrabold text-slate-900 tabular-nums">
                            {lad.masteryPct}%
                          </span>
                        </div>
                      </div>

                      <div>
                        <p className="text-xs font-extrabold text-slate-900">
                          {lad.currentTierTitle}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {lad.nextTierTitle
                            ? `Next: ${lad.nextTierTitle} (${lad.nextThresholdPct}%)`
                            : "All 4 Tiers Mastered ✓"}
                        </p>
                      </div>

                      <ol className="space-y-1 pt-1 border-t border-slate-200/80">
                        {lad.steps.map((st) => (
                          <li
                            key={st.milestoneId}
                            className={`flex items-center justify-between gap-1.5 text-[11px] font-semibold ${
                              st.unlocked ? "text-emerald-800" : "text-slate-500"
                            }`}
                          >
                            <span className="truncate">
                              {st.unlocked ? "✓ " : `${st.step}. `}
                              {st.title}
                            </span>
                            <span className="tabular-nums text-[10px] opacity-75">
                              {st.thresholdPct}%
                            </span>
                          </li>
                        ))}
                      </ol>
                    </div>

                    <div className="flex items-center gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          setLevelFilter((prev) => (prev === lad.level ? "all" : lad.level))
                        }
                        className={`flex-1 min-h-[40px] rounded-xl border px-2.5 py-1.5 text-[11px] font-bold transition cursor-pointer ${
                          isLevelSelected
                            ? "border-[#0F4C81] bg-[#0F4C81] text-white"
                            : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        {isLevelSelected ? "Filtered" : `${lad.upperLabel} Badges`}
                      </button>
                      <Link
                        href={lad.academyHref}
                        className="inline-flex min-h-[40px] items-center justify-center rounded-xl bg-slate-900 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-slate-800 transition"
                      >
                        Train
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* 3. Live Subdivision Mastery Matrix (A1–C1 + Studienkolleg + Mistake-DNA + Pathways) */}
          <section className="rounded-3xl border border-slate-200/90 bg-white p-5 sm:p-7 shadow-xs space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-3 border-b border-slate-100 pb-4">
              <div className="space-y-1">
                <p className="text-[10px] sm:text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">
                  LIVE SUBDIVISION MASTERY (0–100%)
                </p>
                <h2 className="gtf-section-title text-xl sm:text-2xl">
                  Rank Progression Across Tracks
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold">
                {(["Starter", "Aufbau", "Sicher", "Prüfungsreif"] as MasteryRank[]).map((rk) => (
                  <span
                    key={rk}
                    className={`rounded-full border px-2.5 py-0.5 ${RANK_LIGHT_BADGE[rk]}`}
                  >
                    {rk}
                  </span>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {subdivisionStatuses.map((sub) => (
                <Link
                  key={sub.key}
                  href={sub.href}
                  className="group flex min-h-[72px] flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50/70 p-4 hover:border-slate-300 hover:bg-white active:scale-[0.99] transition-all duration-150 motion-reduce:transition-none"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs sm:text-sm font-bold text-slate-900 group-hover:text-[#0F4C81] transition-colors truncate">
                      {sub.label}
                    </span>
                    <span
                      className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold ${RANK_LIGHT_BADGE[sub.rank]}`}
                    >
                      {sub.rank}
                    </span>
                  </div>

                  <div className="mt-3 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600 tabular-nums">
                      <span>{sub.percent}% Mastery</span>
                      <span className="inline-flex items-center gap-1 text-slate-800 group-hover:text-[#0F4C81]">
                        <span>Open</span>
                        <ArrowRight className="h-3 w-3" aria-hidden="true" />
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                      <div
                        className={`h-full rounded-full transition-all duration-300 motion-reduce:transition-none ${RANK_LIGHT_BAR[sub.rank]}`}
                        style={{ width: `${Math.max(sub.percent > 0 ? 4 : 0, sub.percent)}%` }}
                      />
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </section>

          {/* 4. Filterable Collectible Metallic Medallion Grid (Tap to Inspect) */}
          <section className="space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200/80 pb-4">
              <div className="space-y-1">
                <p className="text-[10px] sm:text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">
                  COLLECTIBLE AWARD MEDALLIONS · TAP ANY BADGE TO INSPECT
                </p>
                <h2 className="gtf-section-title">
                  {filteredMilestones.length} Awards Displayed
                  {levelFilter !== "all" ? ` (${levelFilter.toUpperCase()})` : ""}
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded-2xl border border-slate-200 bg-white p-1 shadow-2xs">
                  {(
                    [
                      { id: "all", label: `All (${totalCount})` },
                      { id: "unlocked", label: `Unlocked (${unlockedCount})` },
                      { id: "locked", label: `Locked (${lockedCount})` },
                    ] as { id: StatusFilter; label: string }[]
                  ).map((tab) => {
                    const active = statusFilter === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setStatusFilter(tab.id)}
                        className={`min-h-[44px] rounded-xl px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
                          active
                            ? "bg-slate-900 text-white"
                            : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { id: "all", label: "All Pillars" },
                      { id: "cefr_tiers", label: "A1–C1 Tiers" },
                      { id: "language", label: "Recall" },
                      { id: "exams_drills", label: "Exams & Drills" },
                      { id: "germany_career", label: "Germany Career" },
                    ] as { id: CategoryFilter; label: string }[]
                  ).map((cat) => {
                    const active = categoryFilter === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setCategoryFilter(cat.id)}
                        className={`min-h-[44px] rounded-xl border px-3 py-2 text-xs font-bold transition-colors cursor-pointer ${
                          active
                            ? "border-[#0F4C81] bg-[#0F4C81] text-white"
                            : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        {cat.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {filteredMilestones.length === 0 ? (
              <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center space-y-3">
                <Sparkles className="h-7 w-7 text-amber-500 mx-auto" aria-hidden="true" />
                <p className="text-sm font-bold text-slate-900">
                  No awards match this filter combination yet.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setStatusFilter("all");
                    setCategoryFilter("all");
                    setLevelFilter("all");
                  }}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-bold text-white hover:bg-slate-800 transition cursor-pointer"
                >
                  Show All {totalCount} Awards
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                {filteredMilestones.map((ms) => (
                  <article
                    key={ms.id}
                    className={`rounded-3xl border p-5 flex flex-col justify-between gap-4 transition-all ${
                      ms.unlocked
                        ? "border-emerald-300/90 bg-gradient-to-br from-slate-950 via-[#091224] to-[#0E1B33] text-white shadow-md"
                        : "border-slate-200/90 bg-white text-slate-900 shadow-2xs"
                    }`}
                  >
                    {/* Tappable Medallion Inspection Area (44px+ ergonomics) */}
                    <button
                      type="button"
                      onClick={() => setInspectedMilestone(ms)}
                      className="group w-full text-left flex items-start gap-4 min-h-[76px] cursor-pointer focus:outline-none"
                    >
                      <MetallicAwardMedallion
                        material={ms.material}
                        badgeCode={ms.badgeCode}
                        unlocked={ms.unlocked}
                        progressPct={ms.progressPct}
                        tierStep={ms.tierStep}
                        size="md"
                      />

                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <span
                            className={`text-[10px] font-bold uppercase tracking-wider ${
                              ms.unlocked ? "text-slate-300" : "text-slate-500"
                            }`}
                          >
                            {ms.levelThemeDe || CATEGORY_LABELS[ms.category]}
                          </span>

                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-extrabold tabular-nums ${
                              ms.unlocked
                                ? "border-emerald-400/40 bg-emerald-400/15 text-emerald-200"
                                : "border-amber-200 bg-amber-50 text-amber-900"
                            }`}
                          >
                            {ms.unlocked ? (
                              <>
                                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                                <span>+{ms.xpReward} XP</span>
                              </>
                            ) : (
                              <>
                                <Lock className="h-3 w-3 text-amber-700" aria-hidden="true" />
                                <span>+{ms.xpReward} XP</span>
                              </>
                            )}
                          </span>
                        </div>

                        <h3
                          className={`text-base font-extrabold tracking-tight group-hover:underline ${
                            ms.unlocked ? "text-white" : "text-slate-900"
                          }`}
                        >
                          {ms.title}
                        </h3>

                        <p
                          className={`text-xs leading-relaxed line-clamp-2 ${
                            ms.unlocked ? "text-slate-300" : "text-slate-600"
                          }`}
                        >
                          {ms.description}
                        </p>
                      </div>
                    </button>

                    <div
                      className={`space-y-3 pt-3 border-t ${
                        ms.unlocked ? "border-white/[0.10]" : "border-slate-100"
                      }`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs font-bold tabular-nums">
                          <span className={ms.unlocked ? "text-emerald-300" : "text-slate-800"}>
                            {ms.current} / {ms.target} {ms.unitLabel}
                          </span>
                          <span className={ms.unlocked ? "text-slate-300" : "text-slate-500"}>
                            {ms.progressPct}%
                          </span>
                        </div>
                        <div
                          className={`h-2 w-full overflow-hidden rounded-full ${
                            ms.unlocked ? "bg-white/[0.12]" : "bg-slate-100"
                          }`}
                        >
                          <div
                            className={`h-full rounded-full transition-all duration-300 motion-reduce:transition-none ${
                              ms.unlocked
                                ? "bg-gradient-to-r from-emerald-400 to-teal-300"
                                : "bg-[#0F4C81]"
                            }`}
                            style={{ width: `${ms.progressPct}%` }}
                          />
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setInspectedMilestone(ms)}
                          className={`min-h-[44px] rounded-2xl border px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                            ms.unlocked
                              ? "border-white/[0.18] bg-white/[0.08] text-white hover:bg-white/[0.15]"
                              : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                          }`}
                        >
                          Inspect
                        </button>

                        <Link
                          href={ms.ctaHref}
                          className={`flex-1 inline-flex min-h-[44px] items-center justify-between rounded-2xl px-4 py-2.5 text-xs font-bold transition-colors ${
                            ms.unlocked
                              ? "bg-[#FFD166] text-slate-950 hover:bg-amber-300"
                              : "bg-slate-900 text-white hover:bg-slate-800"
                          }`}
                        >
                          <span className="truncate">{ms.ctaLabel}</span>
                          <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      </main>

      <MilestoneInspectDrawer
        milestone={inspectedMilestone}
        onClose={() => setInspectedMilestone(null)}
      />

      <footer className="border-t border-slate-200 bg-white py-10 pb-24 lg:pb-10 px-4 sm:px-8">
        <div className="mx-auto max-w-6xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500">
          <p className="font-semibold tracking-wide text-slate-900">
            {BRAND.name} · {BRAND.headquarters}
          </p>
          <div className="flex flex-wrap items-center gap-6 font-semibold uppercase tracking-[0.14em] text-[11px]">
            <Link href="/dashboard" className="text-slate-600 hover:text-slate-900 transition">
              Hub
            </Link>
            <Link href="/academy" className="text-slate-600 hover:text-slate-900 transition">
              Academy
            </Link>
            <Link href="/studienkolleg" className="text-slate-600 hover:text-slate-900 transition">
              Studienkolleg
            </Link>
            <Link href="/pathways" className="text-slate-600 hover:text-slate-900 transition">
              {FREE_ACCESS_MODE ? "Roadmap" : "My Plan"}
            </Link>
          </div>
        </div>
      </footer>

      <BottomNavigationBar />
    </div>
  );
}
