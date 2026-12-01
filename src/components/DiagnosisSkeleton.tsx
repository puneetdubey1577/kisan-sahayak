"use client";

export function DiagnosisSkeleton() {
  return (
    <div className="space-y-4 rounded-2xl border border-emerald-200/80 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-2">
          <div className="h-5 w-32 animate-pulse rounded-full bg-emerald-100" />
          <div className="h-7 w-64 animate-pulse rounded-lg bg-slate-200" />
          <div className="h-4 w-44 animate-pulse rounded bg-slate-100" />
        </div>
        <div className="flex gap-2">
          <div className="h-9 w-24 animate-pulse rounded-xl bg-emerald-100" />
          <div className="h-9 w-32 animate-pulse rounded-xl bg-emerald-100" />
        </div>
      </div>

      <div className="h-20 w-full animate-pulse rounded-xl bg-sky-50" />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="h-28 animate-pulse rounded-xl bg-slate-100" />
        <div className="h-28 animate-pulse rounded-xl bg-slate-100" />
      </div>

      <div className="space-y-2 rounded-xl bg-slate-50 p-4">
        <div className="h-4 w-40 animate-pulse rounded bg-slate-200" />
        <div className="h-4 w-full animate-pulse rounded bg-slate-200" />
        <div className="h-4 w-11/12 animate-pulse rounded bg-slate-200" />
        <div className="h-4 w-4/5 animate-pulse rounded bg-slate-200" />
      </div>
    </div>
  );
}
