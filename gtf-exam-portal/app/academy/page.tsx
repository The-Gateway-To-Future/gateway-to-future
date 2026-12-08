import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { BreadcrumbHeader, HEADER_IMAGES, resolveHeaderImage } from "@/components/BreadcrumbHeader";
import { SubdivisionCard, type SubdivisionAccentTone } from "@/components/SubdivisionCard";
import { BottomNavigationBar } from "@/components/BottomNavigationBar";
import { PreferredLevelRedirect } from "@/components/CefrLevelSwitcher";
import { FREE_ACCESS_MODE } from "@/lib/access";
import { BRAND, CEFR_LEVELS, LEVEL_META, type CefrLevel } from "@/lib/config";

const LEVEL_CARDS: {
  level: CefrLevel;
  indexLabel: string;
  badge: string;
  accentTone: SubdivisionAccentTone;
  metaItems: string[];
}[] = [
  {
    level: "a1",
    indexLabel: "LEVEL 01 · ANFÄNGER",
    badge: "START DEUTSCH 1",
    accentTone: "sky",
    metaItems: ["4 Subdivisions", "Foundations", "Audio Lab"],
  },
  {
    level: "a2",
    indexLabel: "LEVEL 02 · GRUNDLAGEN",
    badge: "ELEMENTAR A2",
    accentTone: "emerald",
    metaItems: ["4 Subdivisions", "Alltag & Beruf", "Modelltests"],
  },
  {
    level: "b1",
    indexLabel: "LEVEL 03 · MITTELSTUFE",
    badge: "VISA & AUSBILDUNG",
    accentTone: "amber",
    metaItems: ["4 Subdivisions", "Goethe / telc B1", "AI Sprechen"],
  },
  {
    level: "b2",
    indexLabel: "LEVEL 04 · GUTE MITTELSTUFE",
    badge: "PROFESSIONAL B2",
    accentTone: "violet",
    metaItems: ["4 Subdivisions", "Workplace & Recognition", "Goethe / telc B2"],
  },
  {
    level: "c1",
    indexLabel: "LEVEL 05 · OBERSTUFE & HOCHSCHULE",
    badge: "TELC C1 HOCHSCHULE",
    accentTone: "sky",
    metaItems: ["4 Subdivisions", "Nominalstil & Konj. I", "Goethe / telc C1"],
  },
];

export default function AcademyPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Navbar activeDivision="sprachakademie" />

      <main className="flex-1 pb-24 lg:pb-12">
        <PreferredLevelRedirect />
        <BreadcrumbHeader
          breadcrumbs={[
            { label: "Home", href: "/dashboard" },
            { label: "Language Academy" },
          ]}
          eyebrow="DIVISION 01 · GERMAN LANGUAGE ACADEMY"
          title="Select Your CEFR Level."
          subtitle="Choose your German level to open sequential Lessons 1, 2, 3… across Core Vocabulary, Step-by-Step Grammar, Listening & Reading, and Full Practice Exams."
          theme="academy"
          backgroundImage={HEADER_IMAGES.b1}
          backHref="/dashboard"
          backLabel="Hub"
        />

        <section className="mx-auto max-w-6xl px-4 sm:px-8 pt-5 pb-10 sm:py-9 space-y-5 sm:space-y-7">
          <div className="flex items-end justify-between gap-3 border-b border-slate-200/80 pb-3 sm:pb-4">
            <div className="space-y-1">
              <p className="text-[10px] sm:text-xs font-semibold uppercase tracking-[0.12em] text-slate-400">
                LEVEL 02 · CEFR TRACK SELECTION
              </p>
              <h2 className="gtf-section-title">
                {CEFR_LEVELS.length} Certified Language Levels
              </h2>
            </div>
            <span className="hidden sm:inline-flex items-center rounded-full border border-slate-200 bg-white px-3 py-1 text-[10px] sm:text-xs font-semibold uppercase tracking-[0.12em] text-slate-500 shadow-2xs">
              Goethe · telc · TestDaF
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            {(LEVEL_CARDS || []).map((item) => {
              const meta = LEVEL_META[item.level];
              return (
                <SubdivisionCard
                  key={item.level}
                  indexLabel={item.indexLabel}
                  title={`German ${meta.label} — ${meta.cefr}`}
                  subtitle={`${meta.description}. Exam alignment: ${meta.exams}.`}
                  href={`/academy/${item.level}`}
                  ctaLabel={`Open ${meta.label} Subdivisions`}
                  theme="academy"
                  accentTone={item.accentTone}
                  imageUrl={resolveHeaderImage(item.level)}
                  badge={item.badge}
                  metaItems={item.metaItems}
                />
              );
            })}
          </div>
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
            <Link href="/studienkolleg" className="text-slate-600 hover:text-slate-900 transition">
              Studienkolleg
            </Link>
            <Link href="/pflege" className="text-slate-600 hover:text-slate-900 transition">
              Pflege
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
