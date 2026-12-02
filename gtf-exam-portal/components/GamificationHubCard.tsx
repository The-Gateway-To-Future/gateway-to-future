"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Flame,
  ShieldCheck,
  Sparkles,
  Trophy,
  Zap,
} from "lucide-react";
import { DAILY_QUEST_SWEEP_BONUS_XP, type WeeklyTier } from "@/lib/gamification/milestones";
import { useGamification } from "@/lib/gamification/use-gamification";

const TIER_PILL_STYLE: Record<WeeklyTier, string> = {
  Bronze: "border-amber-500/30 bg-amber-500/10 text-amber-200",
  Silber: "border-slate-300/35 bg-slate-300/15 text-slate-100",
  Gold: "border-[#FFD166]/45 bg-[#FFD166]/15 text-[#FFD166]",
  Platin: "border-sky-300/40 bg-sky-400/15 text-sky-200",
  "Berlin-Ready": "border-emerald-300/45 bg-emerald-400/15 text-emerald-200",
};

function DailyGoalRing({
  completed,
  total,
}: {
  completed: number;
  total: number;
}) {
  const size = 56;
  const stroke = 5;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const frac = Math.max(0, Math.min(1, completed / Math.max(1, total)));
  const offset = circ * (1 - frac);

  return (
    <div className="relative flex h-14 w-14 shrink-0 items-center justify-center">
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        aria-hidden="true"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="rgba(255,255,255,0.12)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={completed >= total ? "#34d399" : "#FFD166"}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          className="transition-all duration-500 motion-reduce:transition-none"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-xs font-extrabold text-white tabular-nums leading-none">
          {completed}/{total}
        </span>
        <span className="text-[8px] font-semibold uppercase tracking-[0.1em] text-slate-400 mt-0.5">
          Daily
        </span>
      </div>
    </div>
  );
}

export function GamificationHubCard({ uid }: { uid?: string }) {
  const { view } = useGamification({ uidOverride: uid, syncCloud: true });

  const level = view?.levelInfo.level ?? 1;
  const rankDe = view?.levelInfo.rankTitleDe ?? "Starter";
  const xp = view?.summary.xp ?? 0;
  const levelPct = view?.levelInfo.progressPct ?? 0;
  const xpInto = view?.levelInfo.xpIntoLevel ?? 0;
  const xpSpan = xpInto + (view?.levelInfo.xpNeededForNext ?? 100);
  const streak = view?.summary.currentStreak ?? 1;
  const freezeReady = (view?.summary.streakFreezeAvailable ?? 0) > 0;
  const tier = view?.weeklyTier.tier ?? "Bronze";
  const weeklyXp = view?.weeklyTier.weeklyXp ?? 0;
  const quests = view?.dailyQuests ?? [];
  const completedQuests = view?.completedQuestsCount ?? 0;
  const unlockedCount = view?.unlockedMilestonesCount ?? 0;
  const totalMilestones = view?.totalMilestonesCount ?? 32;
  const bonusClaimed = view?.summary.dailyBonusClaimed ?? false;

  return (
    <section
      aria-labelledby="gtf-gamification-hub-heading"
      className="mx-auto max-w-6xl px-4 sm:px-8 pt-5 sm:pt-7"
    >
      <div className="relative overflow-hidden rounded-3xl border border-white/[0.08] bg-[#060B16] p-5 sm:p-7 text-white shadow-glass-card space-y-5">
        {/* Cinematic Ambient Lighting */}
        <div
          className="pointer-events-none absolute -inset-x-10 bottom-0 h-2/3 opacity-25 bmw-mesh-grid"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_85%_12%,rgba(255,209,102,0.16),transparent_56%)]"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,0.06)_0%,transparent_24%)]"
          aria-hidden="true"
        />

        {/* Row 1: Daily Ring + Level XP Bar + Tier/Streak + Milestones Trigger */}
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-white/[0.08] pb-4">
          <div className="flex items-center gap-3.5 sm:gap-4 min-w-0 flex-1">
            <DailyGoalRing completed={completedQuests} total={3} />

            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full border border-[#FFD166]/35 bg-[#FFD166]/15 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#FFD166] tabular-nums">
                  <Zap className="h-3 w-3" aria-hidden="true" />
                  <span>Level {level} · {rankDe}</span>
                </span>

                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] ${TIER_PILL_STYLE[tier]}`}
                >
                  <span>{tier} League</span>
                  <span className="opacity-75 tabular-nums">· {weeklyXp} XP/wk</span>
                </span>

                <span className="inline-flex items-center gap-1 rounded-full border border-white/[0.14] bg-white/[0.06] px-2.5 py-0.5 text-[10px] font-semibold text-slate-200 tabular-nums">
                  <Flame className="h-3 w-3 text-amber-400" aria-hidden="true" />
                  <span>{streak}d Streak</span>
                  {freezeReady && (
                    <span className="ml-1 inline-flex items-center gap-0.5 text-sky-300" title="1 Earned Streak Freeze Armed">
                      <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                      <span className="hidden sm:inline">Freeze Ready</span>
                    </span>
                  )}
                </span>
              </div>

              <h2
                id="gtf-gamification-hub-heading"
                className="gtf-display text-base sm:text-xl font-bold tracking-[-0.025em] text-white"
              >
                Daily Momentum &amp; Milestone Progression
              </h2>

              {/* Level XP Progress Bar */}
              <div className="max-w-md space-y-1">
                <div className="flex items-center justify-between text-[11px] font-semibold text-slate-300 tabular-nums">
                  <span>{xp.toLocaleString("en-US")} Total XP</span>
                  <span>
                    {xpInto} / {xpSpan} XP to Lvl {Math.min(50, level + 1)}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.10]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#F59E0B] via-[#FFD166] to-emerald-300 transition-all duration-300 motion-reduce:transition-none"
                    style={{ width: `${Math.max(4, levelPct)}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Milestones Unlocked Trigger */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link
              href="/milestones"
              className="inline-flex min-h-[44px] items-center justify-between gap-2.5 rounded-2xl border border-white/[0.16] bg-white/[0.08] px-4 py-2.5 text-xs font-bold uppercase tracking-[0.12em] text-white backdrop-blur-md hover:border-[#FFD166]/55 hover:bg-white/[0.14] active:scale-[0.98] transition-all duration-150 motion-reduce:transition-none"
            >
              <Trophy className="h-4 w-4 text-[#FFD166] shrink-0" aria-hidden="true" />
              <span className="tabular-nums">
                {unlockedCount} / {totalMilestones} Milestones Unlocked
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-slate-300 shrink-0" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {/* Row 2: 3 Rotating Daily Quests */}
        <div className="relative z-10 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <span className="inline-flex items-center gap-1.5 font-semibold uppercase tracking-[0.12em] text-slate-300">
              <Sparkles className="h-3.5 w-3.5 text-[#FFD166]" aria-hidden="true" />
              <span>Today&apos;s 3 Rotating Quests</span>
            </span>
            <span
              className={`font-semibold tabular-nums ${
                bonusClaimed ? "text-emerald-300" : "text-amber-200/90"
              }`}
            >
              {bonusClaimed
                ? `✓ +${DAILY_QUEST_SWEEP_BONUS_XP} XP Daily Sweep Bonus Claimed`
                : `Complete all 3 for +${DAILY_QUEST_SWEEP_BONUS_XP} XP Bonus`}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {quests.map((quest) => (
              <Link
                key={quest.id}
                href={quest.href}
                className={`group flex min-h-[84px] flex-col justify-between rounded-2xl border p-3.5 backdrop-blur-md active:scale-[0.98] transition-all duration-150 motion-reduce:transition-none ${
                  quest.completed
                    ? "border-emerald-400/35 bg-emerald-500/[0.12] hover:border-emerald-300/50"
                    : "border-white/[0.10] bg-white/[0.05] hover:border-white/[0.22] hover:bg-white/[0.09]"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-xs sm:text-sm font-bold text-white leading-snug">
                      {quest.title}
                    </p>
                    <p className="text-[11px] text-slate-300 line-clamp-1">
                      {quest.subtitle}
                    </p>
                  </div>

                  <span
                    className={`shrink-0 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-extrabold tabular-nums ${
                      quest.completed
                        ? "border-emerald-300/40 bg-emerald-400/20 text-emerald-200"
                        : "border-[#FFD166]/35 bg-[#FFD166]/15 text-[#FFD166]"
                    }`}
                  >
                    {quest.completed ? (
                      <>
                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                        <span>Done</span>
                      </>
                    ) : (
                      <span>+{quest.xpReward} XP</span>
                    )}
                  </span>
                </div>

                <div className="mt-3 space-y-1.5">
                  <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-300 tabular-nums">
                    <span>
                      {quest.current} / {quest.target}
                    </span>
                    <span className="inline-flex items-center gap-1 text-white group-hover:text-[#FFD166] transition-colors">
                      <span>{quest.completed ? "Completed" : quest.ctaLabel}</span>
                      <ArrowRight className="h-3 w-3" aria-hidden="true" />
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.10]">
                    <div
                      className={`h-full rounded-full transition-all duration-300 motion-reduce:transition-none ${
                        quest.completed ? "bg-emerald-400" : "bg-[#FFD166]"
                      }`}
                      style={{ width: `${quest.progressPct}%` }}
                    />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
