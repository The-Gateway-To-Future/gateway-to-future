"use client";

import React, { useEffect, useId, useRef } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Lock,
  Sparkles,
  X,
  Zap,
} from "lucide-react";
import {
  CEFR_LEVEL_TIER_LADDERS,
  type EvaluatedMilestone,
  type MedallionMaterial,
} from "@/lib/gamification/milestones";

interface MaterialPalette {
  label: string;
  stops: [string, string, string];
  rim: string;
  glow: string;
  shape: "hexagon" | "octagon" | "starburst" | "diamond" | "crown" | "shield";
}

const MATERIAL_PALETTES: Record<MedallionMaterial, MaterialPalette> = {
  a1_copper: {
    label: "Brushed Copper · A1 Ankunft",
    stops: ["#FED7AA", "#EA580C", "#7C2D12"],
    rim: "#FDBA74",
    glow: "rgba(234, 88, 12, 0.35)",
    shape: "hexagon",
  },
  a2_silver_emerald: {
    label: "Satin Silver-Emerald · A2 Alltag",
    stops: ["#E2E8F0", "#10B981", "#064E3B"],
    rim: "#6EE7B7",
    glow: "rgba(16, 185, 129, 0.35)",
    shape: "octagon",
  },
  b1_berlin_gold: {
    label: "Berlin Gold · B1 Durchbruch",
    stops: ["#FEF08A", "#F59E0B", "#78350F"],
    rim: "#FDE047",
    glow: "rgba(245, 158, 11, 0.42)",
    shape: "starburst",
  },
  b2_sapphire_platinum: {
    label: "Sapphire Platinum · B2 Karriere",
    stops: ["#E0F2FE", "#0284C7", "#1E3A8A"],
    rim: "#7DD3FC",
    glow: "rgba(14, 165, 233, 0.40)",
    shape: "diamond",
  },
  c1_imperial_violet: {
    label: "Imperial Obsidian-Violet · C1 Akademie",
    stops: ["#F3E8FF", "#A855F7", "#4C1D95"],
    rim: "#D8B4FE",
    glow: "rgba(168, 85, 247, 0.45)",
    shape: "crown",
  },
  proctor_titanium: {
    label: "Proctor Titanium · Exam Precision",
    stops: ["#F1F5F9", "#6366F1", "#1E1B4B"],
    rim: "#A5B4FC",
    glow: "rgba(99, 102, 241, 0.38)",
    shape: "octagon",
  },
  career_crimson_gold: {
    label: "Embassy Seal · Germany Career",
    stops: ["#FDE68A", "#F43F5E", "#881337"],
    rim: "#FDA4AF",
    glow: "rgba(244, 63, 94, 0.40)",
    shape: "shield",
  },
};

function renderMedallionPolygon(shape: MaterialPalette["shape"]): string {
  switch (shape) {
    case "hexagon":
      return "50,6 88,28 88,72 50,94 12,72 12,28";
    case "octagon":
      return "32,7 68,7 93,32 93,68 68,93 32,93 7,68 7,32";
    case "starburst":
      return "50,5 63,18 82,18 82,37 95,50 82,63 82,82 63,82 50,95 37,82 18,82 18,63 5,50 18,37 18,18 37,18";
    case "diamond":
      return "50,5 93,50 50,95 7,50";
    case "crown":
      return "50,5 76,16 92,42 84,78 50,95 16,78 8,42 24,16";
    case "shield":
      return "50,6 88,18 86,56 50,94 14,56 12,18";
  }
}

export function MetallicAwardMedallion({
  material,
  badgeCode,
  unlocked,
  progressPct = 0,
  tierStep,
  size = "md",
}: {
  material: MedallionMaterial;
  badgeCode: string;
  unlocked: boolean;
  progressPct?: number;
  tierStep?: 1 | 2 | 3 | 4;
  size?: "sm" | "md" | "lg";
}) {
  const uid = useId().replace(/:/g, "");
  const palette = MATERIAL_PALETTES[material] || MATERIAL_PALETTES.b1_berlin_gold;
  const px = size === "lg" ? 124 : size === "sm" ? 56 : 72;
  const polyPoints = renderMedallionPolygon(palette.shape);

  const ringR = 46;
  const ringCirc = 2 * Math.PI * ringR;
  const clampedPct = Math.max(0, Math.min(100, Math.round(progressPct)));
  const ringOffset = ringCirc * (1 - clampedPct / 100);

  return (
    <div
      className="relative inline-flex shrink-0 items-center justify-center select-none"
      style={{
        width: px,
        height: px,
        filter: unlocked ? `drop-shadow(0 8px 18px ${palette.glow})` : undefined,
      }}
      aria-hidden="true"
    >
      <svg width={px} height={px} viewBox="0 0 100 100">
        <defs>
          <linearGradient id={`med-fill-${uid}`} x1="12%" y1="8%" x2="88%" y2="92%">
            <stop offset="0%" stopColor={palette.stops[0]} />
            <stop offset="48%" stopColor={palette.stops[1]} />
            <stop offset="100%" stopColor={palette.stops[2]} />
          </linearGradient>
          <linearGradient id={`med-sheen-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="rgba(255,255,255,0.65)" />
            <stop offset="38%" stopColor="rgba(255,255,255,0.08)" />
            <stop offset="100%" stopColor="rgba(255,255,255,0)" />
          </linearGradient>
          <linearGradient id={`med-locked-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#1E293B" />
            <stop offset="100%" stopColor="#090F1D" />
          </linearGradient>
        </defs>

        {/* Locked Progress Halo */}
        {!unlocked && clampedPct > 0 && (
          <circle
            cx="50"
            cy="50"
            r={ringR}
            fill="none"
            stroke={palette.rim}
            strokeOpacity="0.45"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray={ringCirc}
            strokeDashoffset={ringOffset}
            transform="rotate(-90 50 50)"
          />
        )}

        {/* Outer Medallion Body */}
        <polygon
          points={polyPoints}
          fill={unlocked ? `url(#med-fill-${uid})` : `url(#med-locked-${uid})`}
          stroke={unlocked ? palette.rim : "rgba(148, 163, 184, 0.28)"}
          strokeWidth={unlocked ? "2.6" : "1.8"}
          strokeLinejoin="round"
        />

        {/* Inner Engraved Bevel */}
        <circle
          cx="50"
          cy="50"
          r="30"
          fill={unlocked ? "rgba(6, 11, 22, 0.42)" : "rgba(15, 23, 42, 0.65)"}
          stroke={unlocked ? "rgba(255, 255, 255, 0.45)" : "rgba(148, 163, 184, 0.18)"}
          strokeWidth="1.4"
        />

        {/* Specular Glass Highlight on Unlocked Medallions */}
        {unlocked && (
          <polygon
            points={polyPoints}
            fill={`url(#med-sheen-${uid})`}
            opacity="0.55"
          />
        )}

        {/* Center Badge Code */}
        <text
          x="50"
          y={tierStep ? "48" : "53"}
          textAnchor="middle"
          fill={unlocked ? "#FFFFFF" : "rgba(148, 163, 184, 0.65)"}
          fontSize={badgeCode.length > 6 ? "10.5" : "12"}
          fontWeight="800"
          letterSpacing="0.06em"
        >
          {badgeCode}
        </text>

        {/* Tier Pips (1..4) for CEFR Level Medallions */}
        {tierStep && (
          <g transform="translate(50, 62)">
            {[1, 2, 3, 4].map((idx) => {
              const cx = (idx - 2.5) * 7.5;
              const lit = idx <= tierStep;
              return (
                <circle
                  key={idx}
                  cx={cx}
                  cy={0}
                  r={2.1}
                  fill={
                    unlocked
                      ? lit
                        ? "#FFFFFF"
                        : "rgba(255,255,255,0.28)"
                      : lit
                        ? "rgba(148,163,184,0.55)"
                        : "rgba(148,163,184,0.18)"
                  }
                />
              );
            })}
          </g>
        )}
      </svg>

      {!unlocked && (
        <span className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full border border-slate-700 bg-[#0B1220] text-slate-300 shadow-xs">
          <Lock className="h-2.5 w-2.5" />
        </span>
      )}
    </div>
  );
}

export function MilestoneInspectDrawer({
  milestone,
  onClose,
}: {
  milestone: EvaluatedMilestone | null;
  onClose: () => void;
}) {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    if (!milestone) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const previouslyFocused =
      typeof document !== "undefined" ? (document.activeElement as HTMLElement | null) : null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    const focusTimer = window.setTimeout(() => closeBtnRef.current?.focus(), 0);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
      previouslyFocused?.focus?.();
    };
  }, [milestone, onClose]);

  if (!milestone) return null;

  const palette = MATERIAL_PALETTES[milestone.material] || MATERIAL_PALETTES.b1_berlin_gold;
  const ladder = milestone.cefrLevel
    ? CEFR_LEVEL_TIER_LADDERS.find((l) => l.level === milestone.cefrLevel) || null
    : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/75 p-0 sm:p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gtf-medallion-drawer-title"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-lg overflow-hidden rounded-t-3xl sm:rounded-3xl border border-white/[0.14] bg-[#060B16] p-6 sm:p-7 text-white shadow-2xl space-y-5"
      >
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-40 opacity-60"
          style={{
            background: `radial-gradient(ellipse at 50% 0%, ${palette.glow}, transparent 70%)`,
          }}
          aria-hidden="true"
        />

        {/* Top Bar */}
        <div className="relative z-10 flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.14] bg-white/[0.06] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-200">
            <Sparkles className="h-3 w-3 text-[#FFD166]" aria-hidden="true" />
            <span>{palette.label}</span>
          </span>

          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close award details"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/[0.14] bg-white/[0.06] text-slate-200 hover:bg-white/[0.14] transition cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Showcase Medallion + Title */}
        <div className="relative z-10 flex flex-col items-center text-center space-y-3 pt-1">
          <MetallicAwardMedallion
            material={milestone.material}
            badgeCode={milestone.badgeCode}
            unlocked={milestone.unlocked}
            progressPct={milestone.progressPct}
            tierStep={milestone.tierStep}
            size="lg"
          />

          <div className="flex flex-wrap items-center justify-center gap-2">
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.12em] ${
                milestone.unlocked
                  ? "border-emerald-400/40 bg-emerald-400/15 text-emerald-200"
                  : "border-white/[0.15] bg-white/[0.06] text-slate-300"
              }`}
            >
              {milestone.unlocked ? (
                <>
                  <CheckCircle2 className="h-3 w-3" />
                  <span>Unlocked Award</span>
                </>
              ) : (
                <>
                  <Lock className="h-3 w-3" />
                  <span>Locked Silhouette</span>
                </>
              )}
            </span>

            <span className="inline-flex items-center gap-1 rounded-full border border-[#FFD166]/35 bg-[#FFD166]/15 px-2.5 py-0.5 text-[10px] font-extrabold text-[#FFD166] tabular-nums">
              <Zap className="h-3 w-3" />
              <span>+{milestone.xpReward} XP</span>
            </span>
          </div>

          <h3
            id="gtf-medallion-drawer-title"
            className="text-xl sm:text-2xl font-extrabold tracking-tight text-white"
          >
            {milestone.title}
          </h3>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-md">
            {milestone.description}
          </p>
        </div>

        {/* Progress Counter Bar */}
        <div className="relative z-10 rounded-2xl border border-white/[0.10] bg-white/[0.04] p-4 space-y-2">
          <div className="flex items-center justify-between text-xs font-bold tabular-nums">
            <span className="text-slate-300">
              Progress: {milestone.current} / {milestone.target} {milestone.unitLabel}
            </span>
            <span className={milestone.unlocked ? "text-emerald-300" : "text-[#FFD166]"}>
              {milestone.progressPct}%
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.10]">
            <div
              className={`h-full rounded-full transition-all duration-500 motion-reduce:transition-none ${
                milestone.unlocked
                  ? "bg-gradient-to-r from-emerald-400 to-teal-300"
                  : "bg-gradient-to-r from-[#F59E0B] to-[#FFD166]"
              }`}
              style={{ width: `${Math.max(4, milestone.progressPct)}%` }}
            />
          </div>
        </div>

        {/* CEFR Level 4-Step Tier Ladder Preview (when inspecting an A1–C1 milestone) */}
        {ladder && (
          <div className="relative z-10 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-3.5 space-y-2">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
              {ladder.upperLabel} ({ladder.themeDe}) · 4-Tier Progression Ladder
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {ladder.steps.map((st) => {
                const isThisStep = st.milestoneId === milestone.id;
                return (
                  <div
                    key={st.milestoneId}
                    className={`rounded-xl border px-2.5 py-2 text-left ${
                      isThisStep
                        ? "border-[#FFD166]/60 bg-[#FFD166]/15 text-white"
                        : "border-white/[0.08] bg-white/[0.03] text-slate-300"
                    }`}
                  >
                    <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                      Tier {st.step} · {st.thresholdPct}%
                    </p>
                    <p className="text-[11px] font-extrabold truncate mt-0.5">{st.title}</p>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Direct Deep-Link Action CTA */}
        <div className="relative z-10 flex items-center gap-3 pt-1">
          <Link
            href={milestone.ctaHref}
            onClick={onClose}
            className="flex-1 inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-[#FFD166] px-5 py-3 text-xs sm:text-sm font-extrabold uppercase tracking-[0.12em] text-slate-950 hover:bg-amber-300 active:scale-[0.99] transition"
          >
            <span>{milestone.unlocked ? "Practice Again" : milestone.ctaLabel}</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
