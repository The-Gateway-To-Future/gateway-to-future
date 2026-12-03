"use client";

import React, { useId } from "react";
import Link from "next/link";
import { ArrowRight, Compass, Flame, GraduationCap } from "lucide-react";
import type { FitnessRingsSnapshot } from "@/lib/gamification/milestones";

export interface AppleFitnessRingsWidgetProps {
  rings: FitnessRingsSnapshot;
  variant?: "dashboard" | "milestones";
}

const DEFAULT_RINGS: FitnessRingsSnapshot = {
  dailyHabitPct: 20,
  dailyHabitDetail: "0/3 Quests · 1d Streak",
  levelMasteryPct: 0,
  levelMasteryLabel: "B1 · Durchbruch",
  levelMasteryDetail: "B1 Durchbruch · 0/4 Tiers",
  activeCefrLevel: "b1",
  examCareerReadinessPct: 12,
  examCareerDetail: "12/100 Pathway · 0/8 Docs",
};

export function AppleFitnessRingsWidget({
  rings = DEFAULT_RINGS,
  variant = "dashboard",
}: AppleFitnessRingsWidgetProps) {
  const uid = useId().replace(/:/g, "");
  const isCompact = variant === "dashboard";
  const svgSize = isCompact ? 148 : 172;
  const center = svgSize / 2;
  const stroke = isCompact ? 12 : 14;
  const gap = isCompact ? 4.5 : 5.5;

  const rOuter = center - stroke / 2 - 4;
  const rMid = rOuter - stroke - gap;
  const rInner = rMid - stroke - gap;

  const calcArc = (radius: number, pct: number) => {
    const circumference = 2 * Math.PI * radius;
    const clamped = Math.max(4, Math.min(100, Number(pct) || 0));
    const offset = circumference * (1 - clamped / 100);
    return { circumference, offset };
  };

  const outerArc = calcArc(rOuter, rings.dailyHabitPct);
  const midArc = calcArc(rMid, rings.levelMasteryPct);
  const innerArc = calcArc(rInner, rings.examCareerReadinessPct);

  const avgPct = Math.round(
    (rings.dailyHabitPct + rings.levelMasteryPct + rings.examCareerReadinessPct) / 3,
  );

  const legendItems = [
    {
      id: "habit",
      label: "DAILY HABIT",
      pct: rings.dailyHabitPct,
      headline: rings.dailyHabitDetail,
      dotClass: "bg-[#FF375F] shadow-[0_0_10px_rgba(255,55,95,0.65)]",
      textAccent: "text-[#FF6482]",
      href: variant === "dashboard" ? "/milestones" : "/dashboard",
      icon: Flame,
    },
    {
      id: "mastery",
      label: "LEVEL MASTERY",
      pct: rings.levelMasteryPct,
      headline: `${rings.levelMasteryLabel} (${rings.levelMasteryDetail.split("·")[1]?.trim() || "Tier"})`,
      dotClass: "bg-[#30D158] shadow-[0_0_10px_rgba(48,209,88,0.65)]",
      textAccent: "text-[#34D399]",
      href: `/academy/${rings.activeCefrLevel}`,
      icon: GraduationCap,
    },
    {
      id: "career",
      label: "EXAM & CAREER",
      pct: rings.examCareerReadinessPct,
      headline: rings.examCareerDetail,
      dotClass: "bg-[#0A84FF] shadow-[0_0_10px_rgba(10,132,255,0.65)]",
      textAccent: "text-[#38BDF8]",
      href: "/pathways",
      icon: Compass,
    },
  ];

  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/[0.10] bg-white/[0.04] p-4 sm:p-5 backdrop-blur-xl">
      <div
        className="pointer-events-none absolute -left-10 -top-10 h-40 w-40 rounded-full bg-[#FF375F]/10 blur-2xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -right-10 -bottom-10 h-40 w-40 rounded-full bg-[#0A84FF]/12 blur-2xl"
        aria-hidden="true"
      />

      <div className="relative z-10 flex flex-col sm:flex-row items-center gap-5 sm:gap-6">
        {/* Concentric 3-Ring SVG */}
        <div className="relative flex shrink-0 items-center justify-center">
          <svg
            width={svgSize}
            height={svgSize}
            viewBox={`0 0 ${svgSize} ${svgSize}`}
            className="-rotate-90 drop-shadow-[0_6px_22px_rgba(0,0,0,0.45)]"
            role="img"
            aria-label={`Mastery Rings: Daily Habit ${rings.dailyHabitPct}%, Level Mastery ${rings.levelMasteryPct}%, Exam and Career Readiness ${rings.examCareerReadinessPct}%`}
          >
            <defs>
              <linearGradient id={`ring-habit-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FF2D55" />
                <stop offset="100%" stopColor="#FF7A90" />
              </linearGradient>
              <linearGradient id={`ring-mastery-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#28CD41" />
                <stop offset="100%" stopColor="#6EE7B7" />
              </linearGradient>
              <linearGradient id={`ring-career-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#0A84FF" />
                <stop offset="100%" stopColor="#5AC8FA" />
              </linearGradient>
            </defs>

            {/* Background Tracks */}
            <circle
              cx={center}
              cy={center}
              r={rOuter}
              fill="none"
              stroke="rgba(255, 55, 95, 0.16)"
              strokeWidth={stroke}
            />
            <circle
              cx={center}
              cy={center}
              r={rMid}
              fill="none"
              stroke="rgba(48, 209, 88, 0.16)"
              strokeWidth={stroke}
            />
            <circle
              cx={center}
              cy={center}
              r={rInner}
              fill="none"
              stroke="rgba(10, 132, 255, 0.17)"
              strokeWidth={stroke}
            />

            {/* Animated Active Rings */}
            <circle
              cx={center}
              cy={center}
              r={rOuter}
              fill="none"
              stroke={`url(#ring-habit-${uid})`}
              strokeWidth={stroke}
              strokeLinecap="round"
              strokeDasharray={outerArc.circumference}
              strokeDashoffset={outerArc.offset}
              className="transition-[stroke-dashoffset] duration-700 ease-out motion-reduce:transition-none"
            />
            <circle
              cx={center}
              cy={center}
              r={rMid}
              fill="none"
              stroke={`url(#ring-mastery-${uid})`}
              strokeWidth={stroke}
              strokeLinecap="round"
              strokeDasharray={midArc.circumference}
              strokeDashoffset={midArc.offset}
              className="transition-[stroke-dashoffset] duration-700 ease-out motion-reduce:transition-none"
            />
            <circle
              cx={center}
              cy={center}
              r={rInner}
              fill="none"
              stroke={`url(#ring-career-${uid})`}
              strokeWidth={stroke}
              strokeLinecap="round"
              strokeDasharray={innerArc.circumference}
              strokeDashoffset={innerArc.offset}
              className="transition-[stroke-dashoffset] duration-700 ease-out motion-reduce:transition-none"
            />
          </svg>

          {/* Center Score Core */}
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-sm sm:text-base font-extrabold text-white tabular-nums leading-none">
              {avgPct}%
            </span>
            <span className="mt-0.5 text-[8px] font-bold uppercase tracking-[0.14em] text-slate-400">
              3-Ring
            </span>
          </div>
        </div>

        {/* Tappable 3-Ring Breakdown Legend */}
        <div className="w-full flex-1 grid grid-cols-1 gap-2">
          {legendItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.id}
                href={item.href}
                className="group flex min-h-[44px] items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-white/[0.04] px-3 py-2 hover:border-white/[0.20] hover:bg-white/[0.09] active:scale-[0.99] transition-all duration-150 motion-reduce:transition-none"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${item.dotClass}`} />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <Icon className={`h-3 w-3 shrink-0 ${item.textAccent}`} aria-hidden="true" />
                      <span className={`text-[10px] font-extrabold uppercase tracking-[0.12em] ${item.textAccent}`}>
                        {item.label}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-slate-100 truncate">
                      {item.headline}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="text-xs sm:text-sm font-extrabold text-white tabular-nums">
                    {item.pct}%
                  </span>
                  <ArrowRight
                    className="h-3.5 w-3.5 text-slate-400 group-hover:text-white transition-colors"
                    aria-hidden="true"
                  />
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
