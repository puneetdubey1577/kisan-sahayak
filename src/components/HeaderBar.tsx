"use client";

import Link from "next/link";
import {
  CloudRain,
  Droplets,
  History,
  Languages,
  LogIn,
  LogOut,
  MapPin,
  Phone,
  RefreshCw,
  Sprout,
  Thermometer,
} from "lucide-react";
import { formatIndianMobile, type KisanUserSession } from "@/lib/auth";
import type { SupportedLanguage, WeatherData } from "@/types/diagnosis";

interface HeaderBarProps {
  language: SupportedLanguage;
  onLanguageChange: (lang: SupportedLanguage) => void;
  weather: WeatherData;
  weatherLoading: boolean;
  onRefreshLocation: () => void;
  historyCount: number;
  onOpenHistory: () => void;
  user: KisanUserSession | null;
  onLogout: () => void;
}

const LANGUAGES: Array<{ value: SupportedLanguage; label: string }> = [
  { value: "English", label: "English" },
  { value: "Hindi", label: "हिन्दी" },
  { value: "Hinglish", label: "Hinglish" },
];

export function HeaderBar({
  language,
  onLanguageChange,
  weather,
  weatherLoading,
  onRefreshLocation,
  historyCount,
  onOpenHistory,
  user,
  onLogout,
}: HeaderBarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-emerald-200/70 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        {/* Brand + Mobile Actions */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-600 to-emerald-800 text-white shadow-sm shadow-emerald-700/20">
              <Sprout className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
                  Kisan Sahayak
                </h1>
                <span className="hidden rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 sm:inline-block">
                  AI Crop Doctor
                </span>
              </div>
              <p className="text-xs text-slate-500">
                किसान सहायक · Instant Leaf Diagnosis &amp; Weather-Smart Advice
              </p>
            </div>
          </div>

          {/* Mobile Auth + History */}
          <div className="flex items-center gap-1.5 lg:hidden">
            {user ? (
              <button
                type="button"
                onClick={onLogout}
                title={`Logged in as ${user.name} (${formatIndianMobile(user.phone)})`}
                className="inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-2.5 py-2 text-[11px] font-semibold text-emerald-900 transition hover:bg-rose-50 hover:text-rose-700"
              >
                <Phone className="h-3.5 w-3.5 text-emerald-600" />
                <span className="hidden sm:inline">{formatIndianMobile(user.phone)}</span>
                <LogOut className="h-3.5 w-3.5" />
              </button>
            ) : (
              <Link
                href="/login"
                className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-2.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-emerald-700"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Login</span>
              </Link>
            )}

            <button
              type="button"
              onClick={onOpenHistory}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700 shadow-xs transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800"
              aria-label="Open diagnosis history"
            >
              <History className="h-4 w-4 text-emerald-600" />
              <span className="hidden sm:inline">History</span>
              {historyCount > 0 && (
                <span className="rounded-full bg-emerald-600 px-1.5 py-0.2 text-[10px] font-bold text-white">
                  {historyCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Weather Pill + Language + Desktop History & Auth */}
        <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-2.5 lg:justify-end">
          {/* Live Weather Chip */}
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-emerald-200/80 bg-emerald-50/70 px-3 py-1.5 text-xs text-slate-700">
            <div className="flex items-center gap-1 font-semibold text-emerald-900">
              <MapPin className="h-3.5 w-3.5 text-emerald-600" />
              <span className="max-w-[140px] truncate">{weather.locationName}</span>
              {weather.isFallback && (
                <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-800">
                  Default
                </span>
              )}
            </div>
            <span className="text-slate-300">|</span>
            <div className="flex items-center gap-1 font-medium">
              <Thermometer className="h-3.5 w-3.5 text-amber-600" />
              <span>{weather.temperature}°C</span>
            </div>
            <div className="flex items-center gap-1 font-medium">
              <Droplets className="h-3.5 w-3.5 text-sky-600" />
              <span>{weather.humidity}%</span>
            </div>
            <div className="flex items-center gap-1 font-medium">
              <CloudRain className="h-3.5 w-3.5 text-indigo-600" />
              <span>{weather.rainProbability}% rain</span>
            </div>
            <button
              type="button"
              onClick={onRefreshLocation}
              disabled={weatherLoading}
              title="Refresh GPS & live weather"
              className="ml-0.5 rounded-lg p-1 text-emerald-700 transition hover:bg-emerald-200/60 disabled:opacity-50"
              aria-label="Refresh weather location"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${weatherLoading ? "animate-spin" : ""}`} />
            </button>
          </div>

          {/* Language Selector */}
          <div
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-100/80 p-1"
            role="group"
            aria-label="Select response language"
          >
            <Languages className="ml-1.5 h-3.5 w-3.5 text-slate-500" />
            {LANGUAGES.map((item) => {
              const active = language === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => onLanguageChange(item.value)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                    active
                      ? "bg-emerald-600 text-white shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          {/* Desktop History Button */}
          <button
            type="button"
            onClick={onOpenHistory}
            className="hidden items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-xs transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800 lg:inline-flex"
          >
            <History className="h-4 w-4 text-emerald-600" />
            <span>History</span>
            {historyCount > 0 && (
              <span className="rounded-full bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                {historyCount}
              </span>
            )}
          </button>

          {/* Desktop Mobile OTP Auth Control */}
          {user ? (
            <div className="hidden items-center gap-1.5 lg:inline-flex">
              <span
                title={`Signed in as ${user.name}`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-900"
              >
                <Phone className="h-3.5 w-3.5 text-emerald-600" />
                <span>{formatIndianMobile(user.phone)}</span>
              </span>
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700 shadow-xs transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Logout</span>
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="hidden items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-emerald-700 lg:inline-flex"
            >
              <LogIn className="h-4 w-4" />
              <span>Mobile Login</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
