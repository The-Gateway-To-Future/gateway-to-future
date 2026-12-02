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
  Trophy,
  Zap,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { BreadcrumbHeader, HEADER_IMAGES } from "@/components/BreadcrumbHeader";
import { BottomNavigationBar } from "@/components/BottomNavigationBar";
import { BRAND } from "@/lib/config";
import type {
  MasteryRank,
  MilestoneCategory,
  WeeklyTier,
} from "@/lib/gamification/milestones";
import { useGamification } from "@/lib/gamification/use-gamification";

type StatusFilter = "all" | "unlocked" | "locked";
type CategoryFilter = "all" | MilestoneCategory;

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
  language: "Language & Recall",
  exams_drills: "Exams & Drills",
  germany_career: "Germany Career",
};

export default function MilestonesPage() {
  const { view, syncedFromCloud } = useGamification({ syncCloud: true });

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("all");

  const milestones = view?.milestones ?? [];
  const unlockedCount = view?.unlockedMilestonesCount ?? 0;
  const totalCount = view?.totalMilestonesCount ?? milestones.length;
  const lockedCount = Math.max(0, totalCount - unlockedCount);

  const filteredMilestones = useMemo(() => {
    return milestones.filter((m) => {
      if (statusFilter === "unlocked" && !m.unlocked) return false;
      if (statusFilter === "locked" && m.unlocked) return false;
      if (categoryFilter !== "all" && m.category !== categoryFilter) return false;
      return true;
    });
  }, [milestones, statusFilter, categoryFilter]);

  const levelInfo = view?.levelInfo;
  const weeklyTier = view?.weeklyTier;
  const summary = view?.summary;
  const subdivisionStatuses = view?.subdivisionStatuses ?? [];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Navbar />

      <main className="flex-1 pb-24 lg:pb-12">
        <BreadcrumbHeader
          breadcrumbs={[
            { label: "Home", href: "/dashboard" },
            { label: "Milestones & Mastery" },
          ]}
          eyebrow="GTF MASTERY & PROGRESSION ENGINE"
          title="Milestones & Subdivision Mastery."
          subtitle="Track your Level 1–50 XP progression, Weekly Tier league, Subdivision Mastery ranks, and all 32 concrete Language, Exam, and Germany Career milestones."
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
          {/* 1. Cinematic Top 4-Stat Mastery Strip */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Level & XP */}
            <div className="rounded-3xl border border-white/[0.08] bg-[#060B16] p-5 text-white shadow-glass-card flex flex-col justify-between gap-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                  PLAYER LEVEL (1–50)
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-[#FFD166]/35 bg-[#FFD166]/15 px-2.5 py-0.5 text-[10px] font-extrabold text-[#FFD166]">
                  <Zap className="h-3 w-3" aria-hidden="true" />
                  <span>{levelInfo?.rankTitleDe ?? "Starter"}</span>
                </span>
              </div>
              <div>
                <p className="text-3xl font-extrabold tracking-tight tabular-nums">
                  Lvl {levelInfo?.level ?? 1}
                </p>
                <p className="text-xs text-slate-300 mt-0.5 tabular-nums">
                  {(summary?.xp ?? 0).toLocaleString("en-US")} Total XP
                </p>
              </div>
              <div className="space-y-1">
                <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.10]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#F59E0B] to-[#FFD166] transition-all duration-300 motion-reduce:transition-none"
                    style={{ width: `${Math.max(4, levelInfo?.progressPct ?? 0)}%` }}
                  />
                </div>
                <p className="text-[11px] text-slate-400 tabular-nums">
                  {levelInfo?.xpNeededForNext
                    ? `${levelInfo.xpNeededForNext} XP to Level ${Math.min(50, (levelInfo.level || 1) + 1)}`
                    : "Max Level 50 Reached"}
                </p>
              </div>
            </div>

            {/* Daily Streak & Freeze */}
            <div className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs flex flex-col justify-between gap-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500">
                  DAILY STREAK
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${
                    (summary?.streakFreezeAvailable ?? 0) > 0
                      ? "border-sky-200 bg-sky-50 text-sky-800"
                      : "border-slate-200 bg-slate-100 text-slate-600"
                  }`}
                >
                  <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                  <span>
                    {(summary?.streakFreezeAvailable ?? 0) > 0
                      ? "1 Streak Freeze Armed"
                      : "Freeze Earns at 3d"}
                  </span>
                </span>
              </div>
              <div className="flex items-baseline gap-2">
                <Flame className="h-6 w-6 text-amber-500 shrink-0 self-center" aria-hidden="true" />
                <p className="text-3xl font-extrabold tracking-tight text-slate-900 tabular-nums">
                  {summary?.currentStreak ?? 1}d
                </p>
              </div>
              <p className="text-xs text-slate-600 tabular-nums">
                Longest streak: <strong className="text-slate-900">{summary?.longestStreak ?? 1} days</strong>
              </p>
            </div>

            {/* Weekly Tier */}
            <div className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs flex flex-col justify-between gap-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500">
                  WEEKLY TIER
                </span>
                <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[10px] font-bold text-indigo-800 tabular-nums">
                  {weeklyTier?.weeklyXp ?? 0} XP / wk
                </span>
              </div>
              <div>
                <p className="text-2xl font-extrabold tracking-tight text-slate-900">
                  {weeklyTier?.tier ?? "Bronze"}
                </p>
                <div className="mt-2 flex flex-wrap gap-1">
                  {TIER_ORDER.map((t) => {
                    const active = t === (weeklyTier?.tier ?? "Bronze");
                    return (
                      <span
                        key={t}
                        className={`rounded-md px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                          active
                            ? "bg-slate-900 text-white"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {t}
                      </span>
                    );
                  })}
                </div>
              </div>
              <div className="space-y-1">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-indigo-600 transition-all duration-300 motion-reduce:transition-none"
                    style={{ width: `${weeklyTier?.progressPct ?? 0}%` }}
                  />
                </div>
                <p className="text-[11px] text-slate-500 tabular-nums">
                  {weeklyTier?.nextTier && weeklyTier?.nextTarget
                    ? `Next: ${weeklyTier.nextTier} at ${weeklyTier.nextTarget} XP`
                    : "Top Tier: Berlin-Ready Unlocked!"}
                </p>
              </div>
            </div>

            {/* Milestones Summary */}
            <div className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs flex flex-col justify-between gap-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500">
                  TROPHY CABINET
                </span>
                <Award className="h-4 w-4 text-amber-600" aria-hidden="true" />
              </div>
              <div>
                <p className="text-3xl font-extrabold tracking-tight text-slate-900 tabular-nums">
                  {unlockedCount} / {totalCount}
                </p>
                <p className="text-xs text-slate-600 mt-0.5">
                  Student Milestones Unlocked
                </p>
              </div>
              <div className="space-y-1">
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-emerald-600 transition-all duration-300 motion-reduce:transition-none"
                    style={{
                      width: `${Math.round((unlockedCount / Math.max(1, totalCount)) * 100)}%`,
                    }}
                  />
                </div>
                <p className="text-[11px] text-slate-500 tabular-nums">
                  {lockedCount} remaining to unlock
                </p>
              </div>
            </div>
          </section>

          {/* 2. Live Subdivision Mastery Matrix (0–100% + Starter / Aufbau / Sicher / Prüfungsreif) */}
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

          {/* 3. Filterable 32-Milestone Grid */}
          <section className="space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200/80 pb-4">
              <div className="space-y-1">
                <p className="text-[10px] sm:text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">
                  STUDENT MILESTONE ROADMAP
                </p>
                <h2 className="gtf-section-title">
                  {filteredMilestones.length} Milestones Displayed
                </h2>
              </div>

              {/* Dual Ergonomic Filter Bars (44px min touch targets) */}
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
                      { id: "language", label: "Language" },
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
                        className={`min-h-[44px] rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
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
                  No milestones match this filter yet.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setStatusFilter("all");
                    setCategoryFilter("all");
                  }}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-bold text-white hover:bg-slate-800 transition cursor-pointer"
                >
                  Show All {totalCount} Milestones
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                {filteredMilestones.map((ms) => (
                  <article
                    key={ms.id}
                    className={`rounded-3xl border p-5 flex flex-col justify-between gap-4 transition-all ${
                      ms.unlocked
                        ? "border-emerald-300/90 bg-gradient-to-br from-emerald-50/75 via-white to-white shadow-xs"
                        : "border-slate-200/90 bg-white shadow-2xs"
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <span className="rounded-md border border-slate-200 bg-slate-900 px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                            {ms.badgeCode}
                          </span>
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                            {CATEGORY_LABELS[ms.category]}
                          </span>
                        </div>

                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold tabular-nums ${
                            ms.unlocked
                              ? "border-emerald-300 bg-emerald-100/80 text-emerald-900"
                              : "border-amber-200 bg-amber-50 text-amber-900"
                          }`}
                        >
                          {ms.unlocked ? (
                            <>
                              <CheckCircle2 className="h-3 w-3 text-emerald-700" aria-hidden="true" />
                              <span>+{ms.xpReward} XP Earned</span>
                            </>
                          ) : (
                            <>
                              <Lock className="h-3 w-3 text-amber-700" aria-hidden="true" />
                              <span>+{ms.xpReward} XP</span>
                            </>
                          )}
                        </span>
                      </div>

                      <div>
                        <h3 className="text-base font-extrabold tracking-tight text-slate-900 flex items-center gap-1.5">
                          {ms.unlocked && (
                            <Trophy
                              className="h-4 w-4 text-emerald-600 shrink-0"
                              aria-hidden="true"
                            />
                          )}
                          <span>{ms.title}</span>
                        </h3>
                        <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                          {ms.description}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-3 pt-2 border-t border-slate-100">
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs font-bold tabular-nums">
                          <span className={ms.unlocked ? "text-emerald-800" : "text-slate-800"}>
                            {ms.current} / {ms.target} {ms.unitLabel}
                          </span>
                          <span className="text-slate-500">{ms.progressPct}%</span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={`h-full rounded-full transition-all duration-300 motion-reduce:transition-none ${
                              ms.unlocked ? "bg-emerald-600" : "bg-[#0F4C81]"
                            }`}
                            style={{ width: `${ms.progressPct}%` }}
                          />
                        </div>
                      </div>

                      <Link
                        href={ms.ctaHref}
                        className={`inline-flex min-h-[44px] w-full items-center justify-between rounded-2xl px-4 py-2.5 text-xs font-bold transition-colors ${
                          ms.unlocked
                            ? "border border-emerald-200 bg-emerald-50/70 text-emerald-900 hover:bg-emerald-100"
                            : "bg-slate-900 text-white hover:bg-slate-800"
                        }`}
                      >
                        <span>{ms.unlocked ? `Unlocked · ${ms.ctaLabel}` : ms.ctaLabel}</span>
                        <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      </main>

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
              My Plan
            </Link>
          </div>
        </div>
      </footer>

      <BottomNavigationBar />
    </div>
  );
}
