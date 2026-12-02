import Link from "next/link";
import { ArrowUpRight, Clock } from "lucide-react";
import { SubdivisionMasteryBar } from "@/components/SubdivisionMasteryBar";
import type { SubdivisionMasteryKey } from "@/lib/gamification/milestones";

export type SubdivisionTheme =
  | "academy"
  | "studienkolleg"
  | "pflege"
  | "hub"
  | "grammar"
  | "audio"
  | "exam";

export type SubdivisionAccentTone = "emerald" | "sky" | "amber" | "violet";

export interface SubdivisionCardProps {
  indexLabel: string;
  title: string;
  subtitle: string;
  href: string;
  ctaLabel?: string;
  theme?: SubdivisionTheme;
  accentTone?: SubdivisionAccentTone;
  imageUrl?: string;
  badge?: string;
  metaItems?: string[];
  aspectClassName?: string;
  comingSoon?: boolean;
  masteryKey?: SubdivisionMasteryKey;
}

const ACCENT_TONE_CONFIG: Record<
  SubdivisionAccentTone,
  { radial: string; hoverBorder: string; badgeAccent: string; dot: string }
> = {
  emerald: {
    radial:
      "radial-gradient(ellipse at 86% 14%, rgba(16, 185, 129, 0.24), transparent 58%)",
    hoverBorder: "hover:border-emerald-300/30",
    badgeAccent: "border-emerald-300/25 bg-emerald-950/55 text-emerald-100",
    dot: "bg-emerald-400",
  },
  sky: {
    radial:
      "radial-gradient(ellipse at 86% 14%, rgba(56, 189, 248, 0.24), transparent 58%)",
    hoverBorder: "hover:border-sky-300/30",
    badgeAccent: "border-sky-300/25 bg-sky-950/55 text-sky-100",
    dot: "bg-sky-400",
  },
  amber: {
    radial:
      "radial-gradient(ellipse at 86% 14%, rgba(251, 191, 36, 0.22), transparent 58%)",
    hoverBorder: "hover:border-amber-300/30",
    badgeAccent: "border-amber-300/25 bg-amber-950/55 text-amber-100",
    dot: "bg-amber-400",
  },
  violet: {
    radial:
      "radial-gradient(ellipse at 86% 14%, rgba(139, 92, 246, 0.24), transparent 58%)",
    hoverBorder: "hover:border-violet-300/30",
    badgeAccent: "border-violet-300/25 bg-violet-950/55 text-violet-100",
    dot: "bg-violet-400",
  },
};

const THEME_CONFIG: Record<
  SubdivisionTheme,
  { image: string; radial: string; accentLine: string; dot: string }
> = {
  academy: {
    image: "/backgrounds/academy.jpg",
    radial:
      "radial-gradient(ellipse at 84% 16%, rgba(255, 209, 102, 0.20), transparent 58%)",
    accentLine: "hover:border-amber-200/30",
    dot: "bg-amber-300",
  },
  studienkolleg: {
    image: "/backgrounds/studienkolleg.jpg",
    radial:
      "radial-gradient(ellipse at 84% 16%, rgba(125, 211, 252, 0.22), transparent 58%)",
    accentLine: "hover:border-sky-300/30",
    dot: "bg-sky-300",
  },
  pflege: {
    image: "/backgrounds/pflege.jpg",
    radial:
      "radial-gradient(ellipse at 84% 16%, rgba(52, 211, 153, 0.22), transparent 58%)",
    accentLine: "hover:border-emerald-300/30",
    dot: "bg-emerald-300",
  },
  hub: {
    image: "/backgrounds/hub.jpg",
    radial:
      "radial-gradient(ellipse at 84% 16%, rgba(226, 232, 240, 0.16), transparent 58%)",
    accentLine: "hover:border-white/25",
    dot: "bg-slate-200",
  },
  grammar: {
    image: "/backgrounds/grammar.jpg",
    radial:
      "radial-gradient(ellipse at 84% 16%, rgba(255, 209, 102, 0.18), transparent 58%)",
    accentLine: "hover:border-amber-200/30",
    dot: "bg-amber-300",
  },
  audio: {
    image: "/backgrounds/audio.jpg",
    radial:
      "radial-gradient(ellipse at 84% 16%, rgba(56, 189, 248, 0.22), transparent 58%)",
    accentLine: "hover:border-sky-300/30",
    dot: "bg-sky-300",
  },
  exam: {
    image: "/backgrounds/exam.jpg",
    radial:
      "radial-gradient(ellipse at 84% 16%, rgba(226, 232, 240, 0.18), transparent 58%)",
    accentLine: "hover:border-white/25",
    dot: "bg-white",
  },
};

export function SubdivisionCard({
  indexLabel,
  title,
  subtitle,
  href,
  ctaLabel = "Open Folder",
  theme = "hub",
  accentTone,
  imageUrl,
  badge,
  metaItems,
  aspectClassName,
  comingSoon = false,
  masteryKey,
}: SubdivisionCardProps) {
  const cfg = THEME_CONFIG[theme] || THEME_CONFIG.hub;
  const toneCfg = accentTone ? ACCENT_TONE_CONFIG[accentTone] : null;
  const resolvedImage = (imageUrl && imageUrl.trim()) || cfg.image;
  const resolvedRadial = toneCfg ? toneCfg.radial : cfg.radial;
  const resolvedHoverBorder = toneCfg ? toneCfg.hoverBorder : cfg.accentLine;
  const resolvedDot = toneCfg ? toneCfg.dot : cfg.dot;
  const safeHref = href && href.trim() !== "" && href !== "#" ? href : "/academy";

  if (comingSoon) {
    return (
      <div
        aria-disabled="true"
        className={`relative z-10 flex flex-col justify-between overflow-hidden rounded-3xl border border-slate-200/90 bg-white p-5 sm:p-7 text-slate-900 shadow-xs cursor-not-allowed select-none ${
          aspectClassName || "min-h-[224px] sm:min-h-[260px]"
        }`}
      >
        <div className="flex items-center justify-between gap-3">
          <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-[0.12em] text-slate-400 truncate">
            {indexLabel}
          </span>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 sm:px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-amber-800">
            <Clock className="h-3 w-3" aria-hidden="true" />
            <span>{badge || "Coming Soon"}</span>
          </span>
        </div>

        <div className="mt-6 space-y-2.5">
          <h3 className="gtf-display text-xl sm:text-2xl font-bold tracking-[-0.03em] leading-[1.15] text-slate-700">
            {title}
          </h3>
          <p className="max-w-xl text-xs sm:text-sm text-slate-500 leading-relaxed line-clamp-2 sm:line-clamp-3">
            {subtitle}
          </p>
          {Array.isArray(metaItems) && metaItems.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              {metaItems.filter(Boolean).map((item) => (
                <span
                  key={item}
                  className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[10px] sm:text-[11px] font-medium tracking-[0.02em] text-slate-500"
                >
                  {item}
                </span>
              ))}
            </div>
          )}
          <div className="mt-3 rounded-2xl border border-slate-200/70 bg-slate-50/80 px-3.5 py-2.5 flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-[10px] sm:text-xs font-semibold uppercase tracking-[0.12em] text-amber-800">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Coming Soon · In Vorbereitung</span>
            </span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <Link
      href={safeHref}
      prefetch={true}
      className={`group relative z-20 cursor-pointer flex flex-col justify-between overflow-hidden rounded-3xl border border-white/[0.08] bg-[#060B16] p-5 sm:p-7 shadow-glass-card transition-all duration-150 ease-out hover:shadow-glass-card-hover active:scale-[0.98] ${resolvedHoverBorder} ${
        aspectClassName || "min-h-[224px] sm:min-h-[268px]"
      }`}
    >
      {/* Layer 1: High-Res Architectural / Topic Photography */}
      <div
        className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-75 saturate-[1.08] transition-transform duration-700 ease-out group-hover:scale-[1.04]"
        style={{ backgroundImage: `url('${resolvedImage}')` }}
      />

      {/* Layer 2: Subtle Architectural Grid + Ambient Directional Specular Lighting */}
      <div
        className="pointer-events-none absolute -inset-x-10 bottom-0 h-2/3 opacity-30 bmw-mesh-grid"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 transition-opacity duration-500 opacity-85 group-hover:opacity-100"
        style={{ backgroundImage: resolvedRadial }}
        aria-hidden="true"
      />

      {/* Layer 3: Dual-Layer Cinematic Navy-Slate Scrim (avoids muddy black overlays) */}
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050A15]/95 via-[#081226]/[0.62] to-[#0A1628]/[0.18]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#050A15]/80 via-[#071124]/30 to-transparent"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,0.07)_0%,transparent_26%)]"
        aria-hidden="true"
      />

      {/* Foreground Top Utility Bar */}
      <div className="relative z-10 flex items-center justify-between gap-2.5">
        <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-[0.12em] text-slate-400 truncate">
          {indexLabel}
        </span>

        {badge && (
          <span
            className={`shrink-0 inline-flex items-center gap-1.5 rounded-full border px-2.5 sm:px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] ${
              toneCfg
                ? toneCfg.badgeAccent
                : "border-white/[0.14] bg-slate-950/55 text-slate-100"
            }`}
          >
            <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${resolvedDot}`} aria-hidden="true" />
            <span>{badge}</span>
          </span>
        )}
      </div>

      {/* Foreground Content Block */}
      <div className="relative z-10 mt-6 sm:mt-8 space-y-2.5 sm:space-y-3">
        <h3 className="gtf-display text-[21px] sm:text-[26px] font-bold tracking-[-0.03em] leading-[1.13] text-white">
          {title}
        </h3>

        <p className="max-w-xl text-xs sm:text-sm text-slate-300 leading-relaxed line-clamp-2 sm:line-clamp-3">
          {subtitle}
        </p>

        {Array.isArray(metaItems) && metaItems.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            {metaItems.filter(Boolean).map((item) => (
              <span
                key={item}
                className="inline-flex items-center rounded-full border border-white/[0.14] bg-white/[0.08] px-2.5 py-0.5 sm:py-1 text-[10px] sm:text-[11px] font-medium tracking-[0.02em] text-slate-100 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] transition-colors duration-200 group-hover:border-white/[0.22] group-hover:bg-white/[0.12]"
              >
                {item}
              </span>
            ))}
          </div>
        )}

        {/* Live 0–100% Subdivision Mastery Bar + Rank Badge */}
        <SubdivisionMasteryBar href={safeHref} masteryKey={masteryKey} />

        {/* Concentric Nested Action Strip (rounded-2xl inside rounded-3xl) */}
        <div className="pt-1">
          <div className="flex items-center justify-between rounded-2xl border border-white/[0.08] bg-white/[0.05] px-3.5 py-2.5 backdrop-blur-md transition-colors duration-200 group-hover:border-white/[0.16] group-hover:bg-white/[0.10]">
            <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-[0.12em] text-white">
              {ctaLabel}
            </span>

            <span className="flex h-6 w-6 items-center justify-center rounded-xl border border-white/[0.12] bg-white/[0.08] text-slate-100 transition-all duration-200 group-hover:border-white group-hover:bg-white group-hover:text-slate-950">
              <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-[1px] group-hover:-translate-y-[1px]" />
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
