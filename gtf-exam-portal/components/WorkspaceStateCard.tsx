"use client";

import Link from "next/link";
import { AlertTriangle, Inbox, RefreshCw, WifiOff } from "lucide-react";

export function WorkspaceSkeleton({
  rows = 3,
  label = "Loading workspace…",
}: {
  rows?: number;
  label?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={label}
      className="space-y-4 rounded-3xl border border-slate-200 bg-white p-5 sm:p-7 shadow-sm"
    >
      <div className="flex items-center justify-between gap-4">
        <div className="space-y-2.5 flex-1">
          <div className="h-3.5 w-32 rounded-full gtf-skeleton" />
          <div className="h-6 w-2/3 max-w-md rounded-xl gtf-skeleton" />
        </div>
        <div className="h-10 w-24 rounded-xl gtf-skeleton shrink-0" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
        {Array.from({ length: Math.max(2, rows) }).map((_, idx) => (
          <div
            key={idx}
            className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4 space-y-2.5"
          >
            <div className="h-3 w-24 rounded-full gtf-skeleton" />
            <div className="h-4 w-5/6 rounded-lg gtf-skeleton" />
            <div className="h-3 w-3/4 rounded-lg gtf-skeleton" />
          </div>
        ))}
      </div>
      <span className="sr-only">{label}</span>
    </div>
  );
}

export function WorkspaceEmptyState({
  title,
  description,
  actionHref,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionHref?: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 text-center shadow-sm">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-slate-600">
        <Inbox className="h-6 w-6" aria-hidden="true" />
      </div>
      <h2 className="mt-4 text-lg font-extrabold text-slate-900">{title}</h2>
      <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600 leading-relaxed">
        {description}
      </p>
      {actionLabel && (actionHref || onAction) && (
        <div className="mt-5 flex justify-center">
          {actionHref ? (
            <Link
              href={actionHref}
              className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#0F4C81] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#0A3358] transition-colors"
            >
              {actionLabel}
            </Link>
          ) : (
            <button
              type="button"
              onClick={onAction}
              className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#0F4C81] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#0A3358] transition-colors"
            >
              {actionLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export function WorkspaceErrorState({
  title = "Unable to load content right now",
  description,
  isOffline = false,
  onRetry,
  fallbackHref,
  fallbackLabel,
}: {
  title?: string;
  description: string;
  isOffline?: boolean;
  onRetry?: () => void;
  fallbackHref?: string;
  fallbackLabel?: string;
}) {
  return (
    <div
      role="alert"
      className="rounded-3xl border border-rose-200 bg-white p-6 sm:p-8 text-center shadow-sm"
    >
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-rose-200 bg-rose-50 text-rose-700">
        {isOffline ? (
          <WifiOff className="h-6 w-6" aria-hidden="true" />
        ) : (
          <AlertTriangle className="h-6 w-6" aria-hidden="true" />
        )}
      </div>
      <h2 className="mt-4 text-lg font-extrabold text-slate-900">{title}</h2>
      <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600 leading-relaxed">
        {description}
      </p>
      <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0F4C81] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#0A3358] transition-colors"
          >
            <RefreshCw className="h-4 w-4" />
            Try Again
          </button>
        )}
        {fallbackHref && fallbackLabel && (
          <Link
            href={fallbackHref}
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-50 transition-colors"
          >
            {fallbackLabel}
          </Link>
        )}
      </div>
    </div>
  );
}
