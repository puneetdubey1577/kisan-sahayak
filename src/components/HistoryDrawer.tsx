"use client";

import { Clock, History, Trash2, X } from "lucide-react";
import { formatIndianMobile, type KisanUserSession } from "@/lib/auth";
import type { DiagnosisHistoryItem } from "@/types/diagnosis";

interface HistoryDrawerProps {
  isOpen: boolean;
  items: DiagnosisHistoryItem[];
  activeId: string | null;
  user: KisanUserSession | null;
  onClose: () => void;
  onSelect: (item: DiagnosisHistoryItem) => void;
  onDelete: (id: string) => void;
  onClearAll: () => void;
}

const SEVERITY_BADGE: Record<DiagnosisHistoryItem["diagnosis"]["severity"], string> = {
  Low: "bg-emerald-100 text-emerald-800",
  Medium: "bg-amber-100 text-amber-800",
  High: "bg-rose-100 text-rose-800",
};

export function HistoryDrawer({
  isOpen,
  items,
  activeId,
  user,
  onClose,
  onSelect,
  onDelete,
  onClearAll,
}: HistoryDrawerProps) {
  if (!isOpen) return null;

  const historyTitle = user
    ? `History for ${formatIndianMobile(user.phone)}`
    : "Guest History";
  const historySubtitle = user
    ? `${user.name} · Saved locally (${items.length})`
    : `Saved locally on this device (${items.length})`;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer Panel */}
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <History className="h-5 w-5 shrink-0 text-emerald-600" />
            <div>
              <h2 className="text-base font-bold text-slate-900">{historyTitle}</h2>
              <p className="text-xs text-slate-500">{historySubtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {items.length > 0 && (
              <button
                type="button"
                onClick={onClearAll}
                className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-50"
              >
                Clear All
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
              aria-label="Close history drawer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center px-6 text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                <Clock className="h-6 w-6" />
              </div>
              <p className="text-sm font-semibold text-slate-700">
                No past diagnoses yet
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Run a crop diagnosis or try one of the 1-click demo presets to save reports here.
              </p>
            </div>
          ) : (
            <ul className="space-y-3">
              {items.map((item) => {
                const isActive = item.id === activeId;
                const formattedDate = new Date(item.createdAt).toLocaleString("en-IN", {
                  day: "numeric",
                  month: "short",
                  hour: "2-digit",
                  minute: "2-digit",
                });

                return (
                  <li
                    key={item.id}
                    className={`group relative rounded-xl border p-3 transition ${
                      isActive
                        ? "border-emerald-500 bg-emerald-50/60"
                        : "border-slate-200 bg-white hover:border-emerald-300 hover:bg-slate-50"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onSelect(item);
                        onClose();
                      }}
                      className="flex w-full items-start gap-3 text-left"
                    >
                      <img
                        src={item.imagePreview}
                        alt={item.diagnosis.crop}
                        className="h-14 w-14 shrink-0 rounded-lg border border-slate-200 object-cover"
                      />
                      <div className="min-w-0 flex-1 pr-6">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              SEVERITY_BADGE[item.diagnosis.severity]
                            }`}
                          >
                            {item.diagnosis.severity}
                          </span>
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                            {item.language}
                          </span>
                        </div>
                        <p className="mt-1 truncate text-xs font-bold text-slate-900">
                          {item.diagnosis.crop} — {item.diagnosis.disease}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          {formattedDate} · {item.weather.locationName}
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDelete(item.id);
                      }}
                      title="Delete entry"
                      className="absolute top-3 right-3 rounded-lg p-1 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                      aria-label="Delete history item"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </aside>
    </div>
  );
}
