"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Ban } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { BreadcrumbHeader, resolveHeaderImage } from "@/components/BreadcrumbHeader";
import { CompactTopicList } from "@/components/CompactTopicRow";
import { CefrLevelSwitcher } from "@/components/CefrLevelSwitcher";
import { BottomNavigationBar } from "@/components/BottomNavigationBar";
import {
  WorkspaceEmptyState,
  WorkspaceErrorState,
  WorkspaceSkeleton,
} from "@/components/WorkspaceStateCard";
import { useAuth } from "@/lib/auth-context";
import { BRAND } from "@/lib/config";
import {
  getLevelInfo,
  getModuleStaticMeta,
  normalizeModuleSlug,
  type SubdivisionTopicItem,
} from "@/lib/subdivisions-meta";

export default function AcademySubdivisionTopicIndexPage() {
  const params = useParams<{ level: string; module: string }>();
  const rawLevel = decodeURIComponent(params?.level || "a1");
  const rawModule = decodeURIComponent(params?.module || "01-vocabulary");

  const { user } = useAuth();
  const info = useMemo(() => getLevelInfo(rawLevel), [rawLevel]);
  const moduleSlug = useMemo(() => normalizeModuleSlug(rawModule), [rawModule]);
  const staticModuleMeta = useMemo(
    () => getModuleStaticMeta(info, moduleSlug),
    [info, moduleSlug],
  );

  const [topics, setTopics] = useState<SubdivisionTopicItem[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  useEffect(() => {
    setTopics([]);
    setLoaded(false);
    setLoadError(null);

    const cacheKey = `gtf_curr_mod_v3_${info.levelKey}_${moduleSlug}`;
    let hadCache = false;
    try {
      const cached = sessionStorage.getItem(cacheKey);
      if (cached) {
        const parsed = JSON.parse(cached) as { topics?: SubdivisionTopicItem[] };
        if (Array.isArray(parsed.topics) && parsed.topics.length > 0) {
          setTopics(parsed.topics);
          setLoaded(true);
          hadCache = true;
        }
      }
    } catch {
      // ignore
    }

    let active = true;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 7000);

    fetch(
      `/api/curriculum/${encodeURIComponent(info.levelKey)}?module=${encodeURIComponent(moduleSlug)}`,
      {
        credentials: "include",
        signal: controller.signal,
      },
    )
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        clearTimeout(timeoutId);
        if (!active) return;
        if (Array.isArray(data?.topics)) {
          setTopics(data.topics as SubdivisionTopicItem[]);
          try {
            sessionStorage.setItem(cacheKey, JSON.stringify({ topics: data.topics }));
          } catch {
            // ignore
          }
        }
        setLoaded(true);
      })
      .catch(() => {
        clearTimeout(timeoutId);
        if (!active) return;
        if (!hadCache) {
          setLoadError(
            typeof navigator !== "undefined" && navigator.onLine === false
              ? "Offline — this module index has not been cached on this device yet."
              : "Could not load topics for this module right now. Please tap Try Again.",
          );
        }
        setLoaded(true);
      });

    return () => {
      active = false;
      clearTimeout(timeoutId);
      controller.abort();
    };
  }, [info.levelKey, moduleSlug, user, reloadNonce]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Navbar activeDivision={info.divisionId} />

      <main className="flex-1 pb-24 lg:pb-12">
        <BreadcrumbHeader
          breadcrumbs={[
            { label: "Home", href: "/dashboard" },
            { label: info.divisionLabel, href: info.divisionHref },
            { label: info.label, href: `/academy/${info.levelKey}` },
            { label: staticModuleMeta.title },
          ]}
          eyebrow={staticModuleMeta.eyebrow}
          title={staticModuleMeta.title}
          subtitle={staticModuleMeta.subtitle}
          theme={staticModuleMeta.theme}
          backgroundImage={resolveHeaderImage(info.levelKey)}
          backHref={`/academy/${info.levelKey}`}
          backLabel={info.label}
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

        <CefrLevelSwitcher currentLevel={info.levelKey} moduleSlug={moduleSlug} />

        <section className="mx-auto max-w-6xl px-4 sm:px-8 pt-5 pb-10 sm:py-8 space-y-4 sm:space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3 border-b border-slate-200/80 pb-3">
            <div className="space-y-1">
              <p className="text-[10px] sm:text-xs font-semibold uppercase tracking-[0.12em] text-slate-600">
                LEVEL 04 · TOPIC &amp; EXERCISE INDEX
              </p>
              <h2 className="gtf-section-title">Select One Focused Topic</h2>
            </div>
            <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-[10px] sm:text-xs font-semibold uppercase tracking-[0.12em] text-slate-600 shadow-2xs tabular-nums">
              {loaded ? `${topics.length} Topic${topics.length === 1 ? "" : "s"}` : "Syncing…"}
            </span>
          </div>

          {!loaded ? (
            <WorkspaceSkeleton rows={4} label={`Loading ${staticModuleMeta.title}…`} />
          ) : loadError ? (
            <WorkspaceErrorState
              title="Module Index Unavailable"
              description={loadError}
              isOffline={typeof navigator !== "undefined" && navigator.onLine === false}
              onRetry={() => setReloadNonce((n) => n + 1)}
              fallbackHref={`/academy/${info.levelKey}`}
              fallbackLabel={`Back to ${info.label}`}
            />
          ) : topics.length === 0 ? (
            <WorkspaceEmptyState
              title="No Topics Published in This Folder Yet"
              description={`Return to ${info.label} subdivisions to open another active module.`}
              actionHref={`/academy/${info.levelKey}`}
              actionLabel={`Back to ${info.label}`}
            />
          ) : (
            <CompactTopicList topics={topics} />
          )}
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white py-10 pb-24 lg:pb-10 px-4 sm:px-8">
        <div className="mx-auto max-w-6xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500">
          <p className="font-semibold tracking-wide text-slate-900">
            {BRAND.name} · {BRAND.headquarters}
          </p>
          <div className="flex flex-wrap items-center gap-6 font-semibold uppercase tracking-[0.14em] text-[11px]">
            <Link href={`/academy/${info.levelKey}`} className="text-slate-600 hover:text-slate-900 transition">
              {info.label} Subdivisions
            </Link>
            <Link href={info.divisionHref} className="text-slate-600 hover:text-slate-900 transition">
              {info.divisionLabel}
            </Link>
            <Link href="/dashboard" className="text-slate-600 hover:text-slate-900 transition">
              Hub
            </Link>
          </div>
        </div>
      </footer>

      <BottomNavigationBar />
    </div>
  );
}
