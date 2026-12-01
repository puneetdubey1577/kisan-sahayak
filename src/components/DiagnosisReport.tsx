"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  CloudSun,
  IndianRupee,
  Leaf,
  Microscope,
  Share2,
  ShieldCheck,
  Sprout,
  Square,
  Volume2,
} from "lucide-react";
import { buildWhatsAppShareUrl } from "@/lib/whatsapp";
import type { DiagnosisResult, SupportedLanguage, WeatherData } from "@/types/diagnosis";

interface DiagnosisReportProps {
  diagnosis: DiagnosisResult;
  weather: WeatherData;
  language: SupportedLanguage;
}

const SEVERITY_STYLES: Record<
  DiagnosisResult["severity"],
  { badge: string; dot: string; label: string }
> = {
  Low: {
    badge: "bg-emerald-100 text-emerald-800 border-emerald-200",
    dot: "bg-emerald-500",
    label: "Low Severity",
  },
  Medium: {
    badge: "bg-amber-100 text-amber-900 border-amber-200",
    dot: "bg-amber-500",
    label: "Medium Severity",
  },
  High: {
    badge: "bg-rose-100 text-rose-900 border-rose-200",
    dot: "bg-rose-500",
    label: "High Severity",
  },
};

export function DiagnosisReport({
  diagnosis,
  weather,
  language,
}: DiagnosisReportProps) {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [ttsSupported, setTtsSupported] = useState(true);

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setTtsSupported(false);
      return;
    }
    return () => {
      window.speechSynthesis.cancel();
    };
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, [diagnosis]);

  const handleToggleSpeech = () => {
    if (!ttsSupported || typeof window === "undefined") return;
    const synth = window.speechSynthesis;

    if (isSpeaking) {
      synth.cancel();
      setIsSpeaking(false);
      return;
    }

    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(diagnosis.speech_summary);
    const targetLang = language === "English" ? "en-IN" : "hi-IN";
    utterance.lang = targetLang;
    utterance.rate = 0.96;

    const voices = synth.getVoices();
    const preferredVoice =
      voices.find((v) => v.lang.toLowerCase() === targetLang.toLowerCase()) ||
      voices.find((v) =>
        v.lang.toLowerCase().startsWith(language === "English" ? "en" : "hi")
      );
    if (preferredVoice) {
      utterance.voice = preferredVoice;
    }

    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    setIsSpeaking(true);
    synth.speak(utterance);
  };

  const severityMeta = SEVERITY_STYLES[diagnosis.severity] ?? SEVERITY_STYLES.Medium;
  const whatsappUrl = buildWhatsAppShareUrl(diagnosis, weather, language);
  const confidence = Math.max(0, Math.min(100, Math.round(diagnosis.confidence_percent)));

  return (
    <article className="space-y-4 rounded-2xl border border-emerald-200 bg-white p-5 shadow-sm">
      {/* Top Diagnosis Header */}
      <div className="flex flex-col gap-4 border-b border-slate-100 pb-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200">
              <Sprout className="h-3.5 w-3.5" />
              {diagnosis.crop}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${severityMeta.badge}`}
            >
              <span className={`h-2 w-2 rounded-full ${severityMeta.dot}`} />
              {severityMeta.label}
            </span>
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
              {confidence}% Confidence
            </span>
          </div>

          <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            {diagnosis.disease}
          </h2>
        </div>

        {/* Voice TTS & WhatsApp Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleToggleSpeech}
            disabled={!ttsSupported}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold shadow-xs transition ${
              isSpeaking
                ? "bg-rose-600 text-white hover:bg-rose-700"
                : "bg-emerald-600 text-white hover:bg-emerald-700"
            } disabled:cursor-not-allowed disabled:opacity-50`}
          >
            {isSpeaking ? (
              <>
                <Square className="h-3.5 w-3.5 fill-current" />
                Stop Audio
              </>
            ) : (
              <>
                <Volume2 className="h-4 w-4" />
                Listen ({language === "English" ? "en-IN" : "hi-IN"})
              </>
            )}
          </button>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100"
          >
            <Share2 className="h-4 w-4" />
            Share on WhatsApp
          </a>
        </div>
      </div>

      {/* Spoken Summary Callout */}
      <div className="rounded-xl border border-emerald-200/70 bg-emerald-50/60 p-3.5 text-sm leading-relaxed text-emerald-950">
        <span className="mr-1.5 font-bold text-emerald-800">Voice Summary:</span>
        {diagnosis.speech_summary}
      </div>

      {/* Weather-Aware Spray Advisory */}
      <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-4">
        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold text-sky-950">
            <CloudSun className="h-4 w-4 text-sky-600" />
            <span>Spray &amp; Weather Advisory ({weather.locationName})</span>
          </div>
          <span className="text-xs font-semibold text-sky-800">
            {weather.temperature}°C · {weather.humidity}% RH · {weather.rainProbability}% Rain
          </span>
        </div>
        <p className="text-sm leading-relaxed text-sky-900">
          {diagnosis.spray_weather_advice}
        </p>
      </div>

      {/* Root Cause & Cost Grid */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:col-span-2">
          <div className="mb-1.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-600">
            <Microscope className="h-4 w-4 text-emerald-600" />
            <span>Likely Cause &amp; Disease Conditions</span>
          </div>
          <p className="text-sm leading-relaxed text-slate-800">{diagnosis.cause}</p>
        </div>

        <div className="rounded-xl border border-amber-200/80 bg-amber-50/60 p-4">
          <div className="mb-1.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-amber-800">
            <IndianRupee className="h-4 w-4 text-amber-700" />
            <span>Estimated Cost</span>
          </div>
          <p className="text-base font-bold text-amber-950">
            {diagnosis.estimated_cost_inr}
          </p>
          <p className="mt-1 text-[11px] text-amber-800">
            Approximate per-acre field input cost
          </p>
        </div>
      </div>

      {/* Immediate Action Steps */}
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900">
          <AlertTriangle className="h-4 w-4 text-amber-600" />
          <span>Immediate Action Steps</span>
        </div>
        <ol className="space-y-2.5">
          {diagnosis.immediate_steps.map((step, index) => (
            <li key={`${index}-${step.slice(0, 16)}`} className="flex items-start gap-2.5">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-[11px] font-bold text-white">
                {index + 1}
              </span>
              <span className="text-sm leading-relaxed text-slate-800">{step}</span>
            </li>
          ))}
        </ol>
      </div>

      {/* Organic Remedy & Prevention */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-4">
          <div className="mb-1.5 flex items-center gap-2 text-sm font-bold text-emerald-950">
            <Leaf className="h-4 w-4 text-emerald-600" />
            <span>Organic / Desi Remedy</span>
          </div>
          <p className="text-sm leading-relaxed text-slate-800">
            {diagnosis.organic_remedy}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <div className="mb-1.5 flex items-center gap-2 text-sm font-bold text-slate-900">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            <span>Prevention for Future Crops</span>
          </div>
          <p className="text-sm leading-relaxed text-slate-800">
            {diagnosis.prevention}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 pt-1 text-[11px] text-slate-500">
        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
        <span>Diagnosis saved automatically to your local history drawer.</span>
      </div>
    </article>
  );
}
