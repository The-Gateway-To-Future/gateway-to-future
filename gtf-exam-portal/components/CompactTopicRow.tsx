import Link from "next/link";
import {
  BookOpen,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Clock,
  FileText,
  GraduationCap,
  Headphones,
  Layers,
  Mic,
  PenTool,
  Sigma,
  Stethoscope,
} from "lucide-react";
import type { SubdivisionTopicItem } from "@/lib/subdivisions-meta";

export interface CompactTopicRowProps {
  topic: SubdivisionTopicItem;
  index: number;
  /** Sequential 1-based number computed by CompactTopicList (null for Coming Soon rows). */
  displayNumber?: number | null;
  isCompleted?: boolean;
}

interface PillMeta {
  label: string;
  tone: "slate" | "sky" | "amber" | "emerald" | "indigo";
  hasAudioIcon?: boolean;
}

function hasAudioSignal(topic: SubdivisionTopicItem): boolean {
  const haystack = [
    topic.badge,
    topic.indexLabel,
    ...(topic.metaItems || []),
  ]
    .join(" ")
    .toLowerCase();

  return (
    topic.examSection === "hoeren" ||
    topic.theme === "audio" && (
      haystack.includes("audio") ||
      haystack.includes("mp3") ||
      haystack.includes("hören") ||
      haystack.includes("hoeren")
    ) ||
    haystack.includes("128 kbps") ||
    haystack.includes("studio audio") ||
    haystack.includes("audio +")
  );
}

function extractQuestionCount(topic: SubdivisionTopicItem): number | null {
  const sources = [topic.badge, ...(topic.metaItems || [])];
  for (const src of sources) {
    if (!src) continue;
    const match = src.match(/(\d+)\s*(tasks?|fragen|exercises?|aufgaben)/i);
    if (match) {
      const n = Number(match[1]);
      if (Number.isFinite(n) && n > 0) return n;
    }
  }
  return null;
}

function extractCardOrPageCount(topic: SubdivisionTopicItem): string | null {
  const sources = [topic.badge, ...(topic.metaItems || [])];
  for (const src of sources) {
    if (!src) continue;
    const cardsMatch = src.match(/(\d+)\s*cards?/i);
    if (cardsMatch) return `${cardsMatch[1]} Cards`;
    const pagesMatch = src.match(/(\d+)\s*pages?/i);
    if (pagesMatch) return `${pagesMatch[1]} Pages`;
  }
  return null;
}

function derivePrimaryPill(topic: SubdivisionTopicItem, isCompleted?: boolean): PillMeta {
  if (isCompleted) {
    return { label: "Completed", tone: "emerald" };
  }

  const badgeUpper = (topic.badge || "").toUpperCase();
  if (topic.comingSoon || badgeUpper.includes("COMING SOON")) {
    return { label: "Coming Soon", tone: "amber" };
  }

  const audio = hasAudioSignal(topic);
  const qCount = extractQuestionCount(topic);

  if (qCount !== null) {
    return {
      label: `${qCount} Questions`,
      tone: audio ? "sky" : topic.theme === "grammar" ? "amber" : "slate",
      hasAudioIcon: audio,
    };
  }

  if (topic.examSection === "hoeren" || audio) {
    return { label: "Audio", tone: "sky", hasAudioIcon: true };
  }
  if (topic.examSection === "lesen") {
    return { label: "Reading", tone: "indigo" };
  }
  if (topic.examSection === "schreiben") {
    return { label: "Writing", tone: "amber" };
  }
  if (topic.examSection === "sprechen") {
    return { label: "Speaking", tone: "emerald" };
  }

  const countLabel = extractCardOrPageCount(topic);
  if (countLabel) {
    return {
      label: countLabel,
      tone: topic.kind === "flashcard-deck" ? "indigo" : "slate",
    };
  }

  if (topic.kind === "flashcard-deck" || badgeUpper.includes("CORE DECK")) {
    return { label: "30 Cards", tone: "indigo" };
  }
  if (badgeUpper.includes("WORTSCHATZ") || badgeUpper.includes("VOCAB")) {
    return { label: "Vocabulary", tone: "indigo" };
  }
  if (badgeUpper.includes("GRAMMAR") || badgeUpper.includes("122 SÄULEN") || topic.theme === "grammar") {
    return { label: "Grammar", tone: "amber" };
  }
  if (topic.kind === "pflege-tool") {
    return { label: "Clinical", tone: "emerald" };
  }
  if (topic.kind === "stk-tool") {
    return { label: "Studienkolleg", tone: "indigo" };
  }

  const trimmed = (topic.badge || "").trim();
  if (trimmed.length > 0 && trimmed.length <= 14) {
    return {
      label: trimmed.charAt(0) + trimmed.slice(1).toLowerCase(),
      tone: "slate",
    };
  }

  return { label: "Lesson", tone: "slate" };
}

function getToneClasses(tone: PillMeta["tone"]): string {
  switch (tone) {
    case "sky":
      return "border-sky-200/90 bg-sky-50 text-sky-800";
    case "amber":
      return "border-amber-200/90 bg-amber-50 text-amber-800";
    case "emerald":
      return "border-emerald-200/90 bg-emerald-50 text-emerald-800";
    case "indigo":
      return "border-indigo-200/90 bg-indigo-50 text-indigo-800";
    default:
      return "border-slate-200 bg-slate-100/80 text-slate-700";
  }
}

function getBadgeToneClasses(topic: SubdivisionTopicItem, isCompleted?: boolean): string {
  if (isCompleted) {
    return "border-emerald-200 bg-emerald-50 text-emerald-700";
  }
  if (hasAudioSignal(topic)) {
    return "border-sky-200/90 bg-sky-50 text-sky-700 group-hover:bg-sky-100/80";
  }
  switch (topic.theme) {
    case "grammar":
      return "border-amber-200/90 bg-amber-50 text-amber-800 group-hover:bg-amber-100/80";
    case "pflege":
      return "border-emerald-200/90 bg-emerald-50 text-emerald-700 group-hover:bg-emerald-100/80";
    case "studienkolleg":
      return "border-indigo-200/90 bg-indigo-50 text-indigo-700 group-hover:bg-indigo-100/80";
    case "exam":
      return "border-slate-300/90 bg-slate-100 text-slate-800 group-hover:bg-slate-200/70";
    case "audio":
      return "border-sky-200/90 bg-sky-50 text-sky-700 group-hover:bg-sky-100/80";
    default:
      return "border-slate-200 bg-slate-100/90 text-slate-700 group-hover:bg-slate-200/70";
  }
}

function renderTopicIcon(topic: SubdivisionTopicItem, isCompleted?: boolean) {
  if (isCompleted) {
    return <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />;
  }
  if (topic.examSection === "hoeren" || hasAudioSignal(topic)) {
    return <Headphones className="h-4 w-4" aria-hidden="true" />;
  }
  if (topic.examSection === "schreiben") {
    return <PenTool className="h-4 w-4" aria-hidden="true" />;
  }
  if (topic.examSection === "sprechen") {
    return <Mic className="h-4 w-4" aria-hidden="true" />;
  }
  if (topic.examSection === "lesen") {
    return <BookOpen className="h-4 w-4" aria-hidden="true" />;
  }
  if (topic.kind === "flashcard-deck" || topic.id.startsWith("vocab-")) {
    return <Layers className="h-4 w-4" aria-hidden="true" />;
  }
  if (topic.kind === "stk-tool") {
    return <Sigma className="h-4 w-4" aria-hidden="true" />;
  }
  if (topic.kind === "pflege-tool") {
    return <Stethoscope className="h-4 w-4" aria-hidden="true" />;
  }
  if (topic.theme === "grammar") {
    return <GraduationCap className="h-4 w-4" aria-hidden="true" />;
  }
  if (topic.theme === "exam") {
    return <ClipboardCheck className="h-4 w-4" aria-hidden="true" />;
  }
  return <FileText className="h-4 w-4" aria-hidden="true" />;
}

export function CompactTopicRow({
  topic,
  index,
  displayNumber: sequentialNumber,
  isCompleted = false,
}: CompactTopicRowProps) {
  const safeHref =
    topic.href && topic.href.trim() !== "" && topic.href !== "#"
      ? topic.href
      : "/academy";

  const isComingSoon =
    Boolean(topic.comingSoon) || (topic.badge || "").toUpperCase().includes("COMING SOON");

  // Strictly sequential Lesson 1, Lesson 2, Lesson 3 … in the visible list.
  const position = typeof sequentialNumber === "number" ? sequentialNumber : index + 1;
  const lessonLabel = `Lesson ${position}`;
  const pill = derivePrimaryPill(topic, isCompleted);
  const badgeClasses = getBadgeToneClasses(topic, isCompleted);

  if (isComingSoon) {
    return (
      <div
        aria-disabled="true"
        className="relative z-10 flex items-center gap-3 px-3 sm:px-4 py-2.5 sm:py-3 bg-slate-50/75 text-slate-500 cursor-not-allowed select-none"
        title={topic.comingSoonReason || "Coming Soon — this lesson is currently in preparation."}
      >
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-amber-200/80 bg-amber-50/80 text-amber-700">
          <Clock className="h-4 w-4" aria-hidden="true" />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 min-w-0">
            <h3 className="line-clamp-2 text-[13.5px] sm:text-sm font-semibold tracking-tight text-slate-600 leading-snug">
              {topic.title}
            </h3>
          </div>
          <p className="mt-0.5 line-clamp-2 text-[11.5px] sm:text-xs text-slate-400 leading-snug">
            {topic.comingSoonReason || topic.subtitle}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[10px] sm:text-[11px] font-semibold tracking-tight text-amber-800">
            <Clock className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
            <span>Coming Soon</span>
          </span>
        </div>
      </div>
    );
  }

  return (
    <Link
      href={safeHref}
      prefetch={true}
      className="group relative z-20 flex items-start sm:items-center gap-3 px-3.5 sm:px-5 py-3.5 sm:py-4 min-h-[68px] transition-all duration-150 hover:bg-slate-50/90 active:bg-slate-100/90 active:scale-[0.995] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-slate-900"
    >
      {/* Left: Sequential Lesson 1, Lesson 2, Lesson 3 Badge */}
      <div
        className={`flex min-h-[40px] min-w-[72px] sm:min-w-[86px] shrink-0 items-center justify-center gap-1.5 rounded-xl border px-2 sm:px-2.5 py-1.5 transition-colors ${badgeClasses}`}
      >
        {isCompleted ? (
          <>
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
            <span className="text-[11px] sm:text-xs font-bold tracking-tight tabular-nums whitespace-nowrap">
              {lessonLabel}
            </span>
          </>
        ) : (
          <span className="text-[11px] sm:text-xs font-bold tracking-tight tabular-nums whitespace-nowrap">
            {lessonLabel}
          </span>
        )}
      </div>

      {/* Center: Clear English + German Title + Plain English Explanation (+ Mobile Pills) */}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5 min-w-0">
          <h3 className="line-clamp-2 text-[13.5px] sm:text-sm font-semibold tracking-tight text-slate-900 leading-snug group-hover:text-slate-950">
            {topic.title}
          </h3>
        </div>
        <p className="mt-0.5 line-clamp-2 text-[11.5px] sm:text-xs text-slate-600 leading-snug">
          {topic.subtitle}
        </p>

        {/* Mobile Metadata Pills below title/subtitle so titles never get squeezed */}
        <div className="mt-2 flex sm:hidden flex-wrap items-center gap-1.5">
          {pill.hasAudioIcon && pill.label !== "Audio" && (
            <span
              className="inline-flex items-center gap-1 rounded-full border border-sky-200/90 bg-sky-50 px-2 py-0.5 text-[10px] font-semibold text-sky-700"
              title="Includes Studio Audio"
            >
              <Headphones className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
              <span>Audio</span>
            </span>
          )}
          <span
            className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[10px] font-semibold tracking-tight ${getToneClasses(
              pill.tone,
            )}`}
          >
            {pill.hasAudioIcon && pill.label === "Audio" && (
              <Headphones className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
            )}
            {isCompleted && (
              <CheckCircle2 className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
            )}
            <span>{pill.label}</span>
          </span>
        </div>
      </div>

      {/* Right: Desktop Compact Pill Badge(s) + Subtle Chevron */}
      <div className="flex shrink-0 items-center self-center gap-1.5 sm:gap-2">
        {pill.hasAudioIcon && pill.label !== "Audio" && (
          <span
            className="hidden sm:inline-flex items-center gap-1 rounded-full border border-sky-200/90 bg-sky-50 px-2 py-0.5 text-[10px] font-semibold text-sky-700"
            title="Includes Studio Audio"
          >
            <Headphones className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
            <span>Audio</span>
          </span>
        )}

        <span
          className={`hidden sm:inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-tight ${getToneClasses(
            pill.tone,
          )}`}
        >
          {pill.hasAudioIcon && pill.label === "Audio" && (
            <Headphones className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
          )}
          {isCompleted && (
            <CheckCircle2 className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
          )}
          <span>{pill.label}</span>
        </span>

        <ChevronRight
          className="h-4 w-4 shrink-0 text-slate-400 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-slate-700"
          aria-hidden="true"
        />
      </div>
    </Link>
  );
}

export interface CompactTopicListProps {
  topics: SubdivisionTopicItem[];
  completedIds?: ReadonlySet<string>;
}

export function CompactTopicList({ topics, completedIds }: CompactTopicListProps) {
  // De-duplicate by id (merged static + dynamic sources) and number actionable rows
  // strictly sequentially (01, 02, 03 …) — never from legacy "LAB 12/14/15" labels.
  const seen = new Set<string>();
  const safeTopics = (Array.isArray(topics) ? topics : []).filter((topic) => {
    if (!topic || !topic.id || seen.has(topic.id)) return false;
    seen.add(topic.id);
    return true;
  });

  let counter = 0;
  const numbered = safeTopics.map((topic) => {
    const comingSoon =
      Boolean(topic.comingSoon) || (topic.badge || "").toUpperCase().includes("COMING SOON");
    if (!comingSoon) counter += 1;
    return { topic, displayNumber: comingSoon ? null : counter };
  });

  return (
    <div className="overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-xs divide-y divide-slate-100">
      {numbered.map(({ topic, displayNumber }, index) => (
        <CompactTopicRow
          key={topic.id}
          topic={topic}
          index={index}
          displayNumber={displayNumber}
          isCompleted={Boolean(completedIds?.has(topic.id))}
        />
      ))}
    </div>
  );
}
