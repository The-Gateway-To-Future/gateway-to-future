"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Lock,
  RefreshCw,
  ShieldAlert,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { BRAND } from "@/lib/config";

interface AntiPiracyPdfViewerProps {
  pdfToken?: string;
  viewerEmail: string;
  workbookTitle: string;
  totalPages: number;
  currentPage: number;
  onPageChange: (page: number) => void;
}

interface PdfLoadingTaskLike {
  promise: Promise<PdfDocumentLike>;
  destroy?: () => Promise<void> | void;
}

interface PdfRenderTaskLike {
  promise: Promise<void>;
  cancel: () => void;
}

interface PdfPageLike {
  getViewport: (opts: { scale: number }) => { width: number; height: number };
  render: (opts: {
    canvasContext: CanvasRenderingContext2D;
    viewport: { width: number; height: number };
    transform?: number[];
  }) => PdfRenderTaskLike;
  cleanup?: () => void;
}

interface PdfDocumentLike {
  numPages: number;
  getPage: (pageNumber: number) => Promise<PdfPageLike>;
  destroy?: () => Promise<void> | void;
  cleanup?: () => Promise<void> | void;
}

export function AntiPiracyPdfViewer({
  pdfToken,
  viewerEmail,
  workbookTitle,
  totalPages,
  currentPage,
  onPageChange,
}: AntiPiracyPdfViewerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [scale, setScale] = useState(1.2);
  const [loading, setLoading] = useState(true);
  const [renderError, setRenderError] = useState<string | null>(null);
  const [numPages, setNumPages] = useState(totalPages);
  const [reloadNonce, setReloadNonce] = useState(0);

  const pdfDocRef = useRef<PdfDocumentLike | null>(null);
  const loadingTaskRef = useRef<PdfLoadingTaskLike | null>(null);
  const renderTaskRef = useRef<PdfRenderTaskLike | null>(null);

  const cleanupPdfResources = useCallback(() => {
    try {
      renderTaskRef.current?.cancel();
    } catch {
      // ignore cancelled task
    }
    renderTaskRef.current = null;

    const activeDoc = pdfDocRef.current;
    pdfDocRef.current = null;
    if (activeDoc) {
      try {
        void activeDoc.cleanup?.();
        void activeDoc.destroy?.();
      } catch {
        // ignore cleanup warnings
      }
    }

    const activeTask = loadingTaskRef.current;
    loadingTaskRef.current = null;
    if (activeTask) {
      try {
        void activeTask.destroy?.();
      } catch {
        // ignore cleanup warnings
      }
    }
  }, []);

  // Block Ctrl+S, Ctrl+P, Cmd+S, Cmd+P inside the workbook viewer
  useEffect(() => {
    if (typeof window !== "undefined" && window.innerWidth < 640) {
      setScale(0.9);
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && ["s", "p", "u"].includes(e.key.toLowerCase())) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener("keydown", onKeyDown, { capture: true });
    return () => window.removeEventListener("keydown", onKeyDown, { capture: true });
  }, []);

  // Load PDF document via HTTP 206 Range Streaming (`/api/drive/stream-pdf?token=...`)
  // with clean `.destroy()` cleanup on token change and unmount.
  useEffect(() => {
    let cancelled = false;
    cleanupPdfResources();

    if (!pdfToken) {
      setLoading(false);
      return;
    }

    const streamUrl = `/api/drive/stream-pdf?token=${encodeURIComponent(pdfToken)}`;

    async function loadDocument() {
      setLoading(true);
      setRenderError(null);
      try {
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

        let doc: PdfDocumentLike | null = null;

        // 1. Primary path: HTTP 206 byte-range streaming (64 KB chunks — fast first page on 3G)
        try {
          const rangeTask = pdfjs.getDocument({
            url: streamUrl,
            withCredentials: true,
            rangeChunkSize: 65536,
            disableAutoFetch: true,
            disableStream: false,
          }) as unknown as PdfLoadingTaskLike;
          loadingTaskRef.current = rangeTask;
          doc = await rangeTask.promise;
        } catch (rangeErr) {
          if (cancelled) return;
          try {
            await loadingTaskRef.current?.destroy?.();
          } catch {
            // ignore
          }
          loadingTaskRef.current = null;

          // 2. Fallback path: full ArrayBuffer fetch if intermediary proxy strips Range headers
          console.warn("[gtf-pdf] Range stream fallback to buffered fetch:", rangeErr);
          const res = await fetch(streamUrl, {
            credentials: "include",
            headers: { Accept: "application/pdf" },
          });
          if (!res.ok) {
            throw new Error(`Protected PDF stream returned HTTP ${res.status}`);
          }
          const buf = await res.arrayBuffer();
          if (cancelled) return;
          const bufTask = pdfjs.getDocument({ data: buf }) as unknown as PdfLoadingTaskLike;
          loadingTaskRef.current = bufTask;
          doc = await bufTask.promise;
        }

        if (cancelled) {
          await doc?.destroy?.();
          return;
        }

        pdfDocRef.current = doc;
        setNumPages(doc.numPages || totalPages);
        setLoading(false);
      } catch (err) {
        if (cancelled) return;
        console.warn("[gtf] PDF canvas load error:", err);
        setRenderError(
          err instanceof Error ? err.message : "Could not render protected PDF stream.",
        );
        setLoading(false);
      }
    }

    void loadDocument();
    return () => {
      cancelled = true;
      cleanupPdfResources();
    };
  }, [pdfToken, totalPages, reloadNonce, cleanupPdfResources]);

  // Render active page at crisp HiDPI (`devicePixelRatio`) + bake forensic watermark
  useEffect(() => {
    let cancelled = false;

    async function renderPage() {
      const doc = pdfDocRef.current;
      const canvas = canvasRef.current;
      if (!doc || !canvas || loading || renderError) return;

      // Cancel any in-flight render before starting a new zoom/page render
      try {
        renderTaskRef.current?.cancel();
      } catch {
        // ignore
      }
      renderTaskRef.current = null;

      try {
        const pageNumber = Math.min(Math.max(1, currentPage), doc.numPages);
        const page = await doc.getPage(pageNumber);
        if (cancelled) return;

        const dpr =
          typeof window !== "undefined"
            ? Math.min(Math.max(window.devicePixelRatio || 1, 1), 2.5)
            : 1;
        const viewport = page.getViewport({ scale });
        const ctx = canvas.getContext("2d", { alpha: false });
        if (!ctx) return;

        const cssWidth = Math.floor(viewport.width);
        const cssHeight = Math.floor(viewport.height);
        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = `${cssWidth}px`;
        canvas.style.height = `${cssHeight}px`;

        const transform = dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : undefined;
        const task = page.render({ canvasContext: ctx, viewport, transform });
        renderTaskRef.current = task;
        await task.promise;
        if (cancelled) return;

        // Bake diagonal forensic watermark directly into high-DPI canvas pixels
        ctx.save();
        ctx.scale(dpr, dpr);
        ctx.translate(cssWidth / 2, cssHeight / 2);
        ctx.rotate(-Math.PI / 6);
        ctx.font = "bold 15px sans-serif";
        ctx.fillStyle = "rgba(15, 76, 129, 0.11)";
        ctx.textAlign = "center";
        const stamp = `${BRAND.name} (${BRAND.shortName}) · Licensed to ${viewerEmail} · ${BRAND.supportEmail}`;
        for (let y = -cssHeight / 2; y <= cssHeight / 2; y += 160) {
          ctx.fillText(stamp, 0, y);
        }
        ctx.restore();

        page.cleanup?.();
      } catch (err) {
        const name = (err as { name?: string })?.name || "";
        if (name !== "RenderingCancelledException") {
          console.warn("[gtf] Page render warning:", err);
        }
      }
    }

    void renderPage();
    return () => {
      cancelled = true;
      try {
        renderTaskRef.current?.cancel();
      } catch {
        // ignore
      }
    };
  }, [currentPage, scale, loading, renderError, viewerEmail]);

  return (
    <div
      className="no-print relative flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-sm select-none min-w-0"
      onContextMenu={(e) => e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}
      onCopy={(e) => e.preventDefault()}
    >
      {/* Top anti-piracy toolbar (44px ergonomic touch controls · Zero download/print buttons) */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/90 px-3 sm:px-4 py-2">
        <div className="flex items-center gap-2 text-xs min-w-0">
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-800 shrink-0">
            <Lock className="h-3 w-3 shrink-0" />
            <span>DRM View-Only</span>
          </span>
          <span className="font-semibold text-slate-700 truncate max-w-[150px] sm:max-w-[260px]">
            {workbookTitle}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => onPageChange(Math.max(1, currentPage - 1))}
            disabled={currentPage <= 1}
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-2xs transition hover:bg-slate-100 hover:text-slate-900 disabled:opacity-40 cursor-pointer"
            aria-label="Vorherige Seite"
            title="Vorherige Seite"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="px-1.5 font-mono text-xs font-semibold text-slate-800 tabular-nums">
            {currentPage} / {numPages}
          </span>
          <button
            type="button"
            onClick={() => onPageChange(Math.min(numPages, currentPage + 1))}
            disabled={currentPage >= numPages}
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-2xs transition hover:bg-slate-100 hover:text-slate-900 disabled:opacity-40 cursor-pointer"
            aria-label="Nächste Seite"
            title="Nächste Seite"
          >
            <ChevronRight className="h-4 w-4" />
          </button>

          <div className="mx-0.5 h-5 w-px bg-slate-200 hidden sm:block" />

          <button
            type="button"
            onClick={() => setScale((s) => Math.max(0.75, Number((s - 0.15).toFixed(2))))}
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-2xs transition hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
            aria-label="Verkleinern"
            title="Verkleinern"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <span className="w-11 text-center font-mono text-xs font-semibold text-slate-600 tabular-nums">
            {Math.round(scale * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setScale((s) => Math.min(2.0, Number((s + 0.15).toFixed(2))))}
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-2xs transition hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
            aria-label="Vergrößern"
            title="Vergrößern"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Light Paper Desk Canvas Stage */}
      <div className="relative flex min-h-[400px] sm:min-h-[540px] items-center justify-center overflow-auto bg-slate-100/90 p-3 sm:p-5">
        {loading && (
          <div className="flex flex-col items-center gap-2.5 text-xs font-medium text-slate-600">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-300 border-t-slate-900" />
            <span>Lade geschützte GTF Arbeitsheft-Seite…</span>
          </div>
        )}

        {renderError && (
          <div className="max-w-md rounded-2xl border border-amber-200 bg-amber-50 p-5 text-center text-xs text-amber-900 shadow-xs space-y-3">
            <ShieldAlert className="mx-auto h-6 w-6 text-amber-600" />
            <div>
              <p className="font-semibold text-slate-900">
                Geschützte Vorschau derzeit nicht verfügbar
              </p>
              <p className="mt-1 text-slate-600 leading-relaxed">{renderError}</p>
            </div>
            <button
              type="button"
              onClick={() => setReloadNonce((n) => n + 1)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 transition cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Erneut laden</span>
            </button>
          </div>
        )}

        <canvas
          ref={canvasRef}
          className={`max-w-full h-auto rounded-xl border border-slate-200 bg-white shadow-md ${
            loading || renderError ? "hidden" : "block"
          }`}
        />

        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-wrap items-center justify-between gap-2 bg-gradient-to-t from-slate-100/95 via-slate-100/70 to-transparent px-3 py-2 text-[10px] font-mono text-slate-500"
          aria-hidden="true"
        >
          <span className="truncate max-w-[65%]">GTF Anti-Piracy Stream · {viewerEmail}</span>
          <span className="shrink-0">Raw PDF download disabled</span>
        </div>
      </div>
    </div>
  );
}
