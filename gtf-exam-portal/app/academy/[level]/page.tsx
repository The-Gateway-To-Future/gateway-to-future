"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Ban } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { BreadcrumbHeader, resolveHeaderImage } from "@/components/BreadcrumbHeader";
import { SubdivisionCard } from "@/components/SubdivisionCard";
import { CompactTopicList } from "@/components/CompactTopicRow";
import { CefrLevelSwitcher } from "@/components/CefrLevelSwitcher";
import { BottomNavigationBar } from "@/components/BottomNavigationBar";
import { WorkspaceSkeleton } from "@/components/WorkspaceStateCard";
import { useAuth } from "@/lib/auth-context";
import { FREE_ACCESS_MODE } from "@/lib/access";
import { BRAND } from "@/lib/config";
import {
  getFallbackSubdivisionsForLevel,
  getLevelInfo,
  type SubdivisionFolderItem,
  type SubdivisionTopicItem,
} from "@/lib/subdivisions-meta";

export default function AcademyLevelSubdivisionsPage() {
  const params = useParams<{ level: string }>();
  const rawLevel = decodeURIComponent(params?.level || "a1");

  const { user } = useAuth();
  const info = useMemo(() => getLevelInfo(rawLevel), [rawLevel]);
  const [subdivisions, setSubdivisions] = useState<SubdivisionFolderItem[]>(() =>
    getFallbackSubdivisionsForLevel(rawLevel),
  );
  const [dynamicChapters, setDynamicChapters] = useState<SubdivisionTopicItem[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setSubdivisions(getFallbackSubdivisionsForLevel(rawLevel));
    setDynamicChapters([]);
    setLoaded(false);

    const cacheKey = `gtf_curr_lvl_v5_${info.levelKey}`;
    try {
      const cached = sessionStorage.getItem(cacheKey);
      if (cached) {
        const parsed = JSON.parse(cached) as {
          subdivisions?: SubdivisionFolderItem[];
          dynamicChapters?: SubdivisionTopicItem[];
        };
        if (Array.isArray(parsed.subdivisions) && parsed.subdivisions.length > 0) {
          setSubdivisions(parsed.subdivisions);
        }
        if (Array.isArray(parsed.dynamicChapters)) {
          setDynamicChapters(parsed.dynamicChapters);
        }
        setLoaded(true);
      }
    } catch {
      // ignore cache parse issues
    }

    let active = true;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6000);

    fetch(`/api/curriculum/${encodeURIComponent(info.levelKey)}`, {
      credentials: "include",
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        clearTimeout(timeoutId);
        if (!active) return;
        if (data?.ok) {
          if (Array.isArray(data.subdivisions) && data.subdivisions.length > 0) {
            setSubdivisions(data.subdivisions as SubdivisionFolderItem[]);
          }
          if (Array.isArray(data.dynamicChapters)) {
            setDynamicChapters(data.dynamicChapters as SubdivisionTopicItem[]);
          }
          try {
            sessionStorage.setItem(
              cacheKey,
              JSON.stringify({
                subdivisions: data.subdivisions,
                dynamicChapters: data.dynamicChapters,
              }),
            );
          } catch {
            // ignore storage quota
          }
        }
        setLoaded(true);
      })
      .catch(() => {
        clearTimeout(timeoutId);
        if (active) setLoaded(true);
      });

    return () => {
      active = false;
      clearTimeout(timeoutId);
      controller.abort();
    };
  }, [rawLevel, info.levelKey, user]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Navbar activeDivision={info.divisionId} />

      <main className="flex-1 pb-24 lg:pb-12">
        <BreadcrumbHeader
          breadcrumbs={[
            { label: "Home", href: "/dashboard" },
            { label: info.divisionLabel, href: info.divisionHref },
            { label: info.label },
          ]}
          eyebrow={`LEVEL 03 · ${info.cefrTag.toUpperCase()} SUBDIVISIONS`}
          title={`${info.label} — Learning Subdivisions.`}
          subtitle={`${info.description} Open any subdivision folder below to focus on one module at a time.`}
          theme={info.theme}
          backgroundImage={resolveHeaderImage(info.levelKey)}
          backHref={info.divisionHref}
          backLabel={info.divisionLabel}
          rightBadge={
            info.isStudienkolleg ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.14] bg-white/[0.08] px-2.5 sm:px-3 py-1 text-[10px] sm:text-xs font-semibold uppercase tracking-[0.12em] text-slate-100 backdrop-blur-md">
                <Ban className="h-3 w-3 text-amber-300 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">Prüfungsmodus: </span>
                <span>Ohne Taschenrechner</span>
              </span>
            ) : undefined
          }
        />

        <CefrLevelSwitcher currentLevel={info.levelKey} />

        {/* Core 4 Subdivision Folders */}
        <section className="mx-auto max-w-6xl px-4 sm:px-8 pt-5 pb-10 sm:py-9 space-y-5 sm:space-y-7">
          <div className="flex items-end justify-between gap-3 border-b border-slate-200/80 pb-3 sm:pb-4">
            <div className="space-y-1">
              <p className="text-[10px] sm:text-xs font-semibold uppercase tracking-[0.12em] text-slate-600">
                01 / CORE MODULE FOLDERS
              </p>
              <h2 className="gtf-section-title">{info.label} Subdivision Index</h2>
            </div>
            <span className="hidden sm:inline-flex items-center rounded-full border border-slate-200 bg-white px-3 py-1 text-[10px] sm:text-xs font-semibold uppercase tracking-[0.12em] text-slate-600 shadow-2xs">
              4 Core Pillars
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            {(Array.isArray(subdivisions) ? subdivisions : []).map((sub) => (
              <SubdivisionCard
                key={sub.slug}
                indexLabel={sub.indexLabel}
                title={sub.title}
                subtitle={sub.subtitle}
                href={sub.href}
                ctaLabel={sub.comingSoon ? "Coming Soon" : "Open Subdivision"}
                theme={sub.theme}
                badge={sub.badge}
                metaItems={sub.metaItems}
                comingSoon={sub.comingSoon}
              />
            ))}
          </div>
        </section>

        {/* Dynamic Textbook Chapters & Factory Dossiers */}
        <section className="mx-auto max-w-6xl px-4 sm:px-8 pb-12 space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3 border-b border-slate-200/80 pb-3.5">
            <div className="space-y-1">
              <p className="text-[10px] sm:text-xs font-semibold uppercase tracking-[0.12em] text-slate-600">
                02 / COMPLETE LESSON INDEX
              </p>
              <h2 className="gtf-section-title">{info.label} Sequential Lessons</h2>
            </div>
            <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-[10px] sm:text-xs font-semibold uppercase tracking-[0.12em] text-slate-600 shadow-2xs">
              {loaded ? `${dynamicChapters.length} Available` : "Syncing Catalog…"}
            </span>
          </div>

          {!loaded ? (
            <WorkspaceSkeleton rows={2} label={`Loading ${info.label} textbook chapters…`} />
          ) : dynamicChapters.length === 0 ? (
            <div className="rounded-3xl border border-slate-200/90 bg-white p-6 text-sm text-slate-600 shadow-xs">
              All {info.label} interactive tools are organized inside the 4 subdivision folders above.
            </div>
          ) : (
            <CompactTopicList topics={dynamicChapters} />
          )}
        </section>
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
            <Link href={info.divisionHref} className="text-slate-600 hover:text-slate-900 transition">
              {info.divisionLabel}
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
