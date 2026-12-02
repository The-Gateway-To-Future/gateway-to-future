"use client";

import React from "react";
import {
  getMasteryRank,
  resolveSubdivisionKeyFromHref,
  type MasteryRank,
  type SubdivisionMasteryKey,
} from "@/lib/gamification/milestones";
import { useGamification } from "@/lib/gamification/use-gamification";

const RANK_STYLE: Record<
  MasteryRank,
  { badge: string; bar: string }
> = {
  Starter: {
    badge: "border-white/[0.14] bg-white/[0.07] text-slate-200",
    bar: "bg-slate-300/80",
  },
  Aufbau: {
    badge: "border-sky-300/30 bg-sky-400/15 text-sky-200",
    bar: "bg-gradient-to-r from-sky-400 to-cyan-300",
  },
  Sicher: {
    badge: "border-amber-300/35 bg-amber-400/15 text-amber-200",
    bar: "bg-gradient-to-r from-amber-400 to-[#FFD166]",
  },
  Prüfungsreif: {
    badge: "border-emerald-300/40 bg-emerald-400/15 text-emerald-200",
    bar: "bg-gradient-to-r from-emerald-400 to-teal-300",
  },
};

export function SubdivisionMasteryBar({
  href,
  masteryKey,
}: {
  href: string;
  masteryKey?: SubdivisionMasteryKey;
}) {
  const resolvedKey = masteryKey || resolveSubdivisionKeyFromHref(href);
  const { view } = useGamification({ syncCloud: false });

  if (!resolvedKey) return null;

  const percent = view ? view.subdivisionMastery[resolvedKey] ?? 0 : 0;
  const rank = getMasteryRank(percent);
  const style = RANK_STYLE[rank];

  return (
    <div className="space-y-1.5 pt-1" aria-label={`Subdivision Mastery ${percent}% (${rank})`}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-300 tabular-nums">
          Mastery · {percent}%
        </span>
        <span
          className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[9px] sm:text-[10px] font-bold uppercase tracking-[0.1em] backdrop-blur-md ${style.badge}`}
        >
          {rank}
        </span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.10]">
        <div
          className={`h-full rounded-full transition-all duration-300 motion-reduce:transition-none ${style.bar}`}
          style={{ width: `${Math.max(percent > 0 ? 5 : 0, percent)}%` }}
        />
      </div>
    </div>
  );
}
