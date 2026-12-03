import Link from "next/link";
import { ArrowLeft, ChevronRight } from "lucide-react";
import type { SubdivisionTheme } from "./SubdivisionCard";

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export interface BreadcrumbHeaderProps {
  breadcrumbs: BreadcrumbItem[];
  eyebrow?: string;
  title: string;
  subtitle?: string;
  theme?: SubdivisionTheme;
  backgroundImage?: string;
  backHref?: string;
  backLabel?: string;
  rightBadge?: React.ReactNode;
  children?: React.ReactNode;
}

export const HEADER_IMAGES = {
  a1: "/images/headers/a1-header.jpg",
  a2: "/images/headers/a2-header.jpg",
  b1: "/images/headers/b1-header.jpg",
  b2: "/images/headers/b2-header.jpg",
  c1: "/images/headers/studienkolleg-header.jpg",
  studienkolleg: "/images/headers/studienkolleg-header.jpg",
  pflege: "/images/headers/pflege-header.jpg",
  hub: "/images/headers/berlin-hub-header.jpg",
} as const;

const HEADER_THEME_BG: Record<SubdivisionTheme, string> = {
  academy: HEADER_IMAGES.b1,
  studienkolleg: HEADER_IMAGES.studienkolleg,
  pflege: HEADER_IMAGES.pflege,
  hub: HEADER_IMAGES.hub,
  grammar: HEADER_IMAGES.b1,
  audio: HEADER_IMAGES.a2,
  exam: HEADER_IMAGES.b2,
};

export function resolveHeaderImage(levelOrTheme?: string): string {
  const key = (levelOrTheme || "").toLowerCase().trim();
  if (key === "a1") return HEADER_IMAGES.a1;
  if (key === "a2") return HEADER_IMAGES.a2;
  if (key === "b1") return HEADER_IMAGES.b1;
  if (key === "b2") return HEADER_IMAGES.b2;
  if (key === "c1") return HEADER_IMAGES.c1;
  if (
    key === "studienkolleg" ||
    key === "t_kurs" ||
    key === "m_kurs" ||
    key === "w_kurs" ||
    key === "g_kurs"
  ) {
    return HEADER_IMAGES.studienkolleg;
  }
  if (
    key === "pflege" ||
    key === "fachsprache_medizin" ||
    key === "ausbildung_pflege" ||
    key.startsWith("ausbildung")
  ) {
    return HEADER_IMAGES.pflege;
  }
  if (key === "academy" || key === "grammar") {
    return HEADER_IMAGES.b1;
  }
  if (key === "audio") {
    return HEADER_IMAGES.a2;
  }
  if (key === "exam") {
    return HEADER_IMAGES.b2;
  }
  return HEADER_IMAGES.hub;
}

export function BreadcrumbHeader({
  breadcrumbs = [],
  eyebrow,
  title,
  subtitle,
  theme = "hub",
  backgroundImage,
  backHref,
  backLabel = "Back",
  rightBadge,
  children,
}: BreadcrumbHeaderProps) {
  const bgUrl =
    (backgroundImage && backgroundImage.trim()) ||
    (theme && HEADER_THEME_BG[theme]) ||
    HEADER_IMAGES.hub;
  const safeCrumbs = Array.isArray(breadcrumbs) ? breadcrumbs.filter(Boolean) : [];

  return (
    <section className="relative w-full overflow-hidden border-b border-white/[0.08] bg-[#060B16] py-5 sm:py-7 lg:py-8 px-4 sm:px-8 text-white">
      {/* Layer 1: Architectural Photographic Background (crisp, non-muddy) */}
      <div
        className="pointer-events-none absolute inset-0 bg-cover bg-center scale-[1.03] opacity-75 saturate-[1.06] blur-[1px]"
        style={{ backgroundImage: `url('${bgUrl}')` }}
        aria-hidden="true"
      />

      {/* Layer 2: Dual-Layer Atmospheric Navy-Slate Scrim (preserves luminance & depth) */}
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#040915]/[0.92] via-[#081326]/[0.68] to-[#061122]/[0.48]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#040915]/[0.88] via-transparent to-[#040915]/[0.32]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(148,163,184,0.14),transparent_58%)]"
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto max-w-6xl space-y-3.5 sm:space-y-4">
        {/* Single-Row Utility Bar: Back + Breadcrumb + Division Tag + Mode Badge */}
        <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] pb-2.5 sm:pb-3">
          <div className="flex items-center gap-2 min-w-0">
            {backHref && (
              <Link
                href={backHref}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.12] bg-white/[0.07] px-2.5 sm:px-3 py-1 text-[10px] sm:text-xs font-semibold uppercase tracking-[0.12em] text-slate-100 backdrop-blur-md transition-all duration-150 hover:border-white/25 hover:bg-white/[0.14] active:scale-[0.98] shrink-0"
              >
                <ArrowLeft className="h-3 w-3 text-slate-300 shrink-0" />
                <span>{backLabel}</span>
              </Link>
            )}

            <nav
              aria-label="Breadcrumb"
              className={`${
                rightBadge ? "hidden sm:flex" : "flex"
              } items-center gap-1 min-w-0 text-[10px] sm:text-xs font-semibold uppercase tracking-[0.12em] text-slate-400`}
            >
              {safeCrumbs.map((crumb, idx) => {
                const isLast = idx === safeCrumbs.length - 1;
                return (
                  <span key={`${crumb.label}-${idx}`} className="inline-flex items-center gap-1 min-w-0">
                    {idx > 0 && (
                      <ChevronRight className="h-3 w-3 text-white/35 shrink-0" aria-hidden="true" />
                    )}
                    {crumb.href && !isLast ? (
                      <Link
                        href={crumb.href}
                        className="truncate max-w-[120px] sm:max-w-[180px] text-slate-400 hover:text-white transition-colors"
                      >
                        {crumb.label}
                      </Link>
                    ) : (
                      <span
                        className={`truncate max-w-[155px] sm:max-w-[260px] ${
                          isLast ? "text-slate-100" : "text-slate-400"
                        }`}
                      >
                        {crumb.label}
                      </span>
                    )}
                  </span>
                );
              })}
            </nav>

            {rightBadge && (eyebrow || safeCrumbs.length > 0) && (
              <span className="sm:hidden truncate text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                {eyebrow
                  ? eyebrow.split("·")[0].trim()
                  : safeCrumbs[safeCrumbs.length - 1]?.label}
              </span>
            )}
          </div>

          {(eyebrow || rightBadge) && (
            <div className="flex items-center gap-2.5 shrink-0 min-w-0">
              {eyebrow && (
                <span className="hidden md:inline-flex items-center text-[10px] sm:text-xs font-semibold uppercase tracking-[0.12em] text-slate-400 truncate max-w-[280px]">
                  {eyebrow}
                </span>
              )}
              {eyebrow && rightBadge && (
                <span className="hidden md:block h-3 w-px bg-white/15 shrink-0" aria-hidden="true" />
              )}
              {rightBadge && <div className="shrink-0">{rightBadge}</div>}
            </div>
          )}
        </div>

        {/* Display Headline & High-Contrast Subtitle */}
        <div className="space-y-1.5 sm:space-y-2">
          <h1 className="gtf-display text-[26px] sm:text-4xl lg:text-[40px] font-bold tracking-[-0.03em] leading-[1.09] text-white">
            {title}
          </h1>
          {subtitle && (
            <p className="max-w-2xl text-xs sm:text-sm md:text-[15px] font-normal text-slate-300 leading-relaxed line-clamp-2 sm:line-clamp-none">
              {subtitle}
            </p>
          )}
        </div>

        {children && <div className="pt-1">{children}</div>}
      </div>
    </section>
  );
}
