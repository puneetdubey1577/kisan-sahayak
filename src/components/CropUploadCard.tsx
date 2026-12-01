"use client";

import { useEffect, useRef, useState } from "react";
import {
  Camera,
  ImagePlus,
  Loader2,
  Mic,
  MicOff,
  Sparkles,
  Trash2,
  Upload,
  Zap,
} from "lucide-react";
import { SAMPLE_PRESETS } from "@/lib/presets";
import type { SamplePreset, SupportedLanguage } from "@/types/diagnosis";

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

interface CropUploadCardProps {
  imagePreview: string | null;
  symptoms: string;
  language: SupportedLanguage;
  isDiagnosing: boolean;
  onImageFileSelected: (file: File) => void;
  onClearImage: () => void;
  onSymptomsChange: (value: string) => void;
  onDiagnose: () => void;
  onRunPreset: (preset: SamplePreset) => void;
}

export function CropUploadCard({
  imagePreview,
  symptoms,
  language,
  isDiagnosing,
  onImageFileSelected,
  onClearImage,
  onSymptomsChange,
  onDiagnose,
  onRunPreset,
}: CropUploadCardProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const symptomsRef = useRef(symptoms);
  symptomsRef.current = symptoms;

  const [isDragging, setIsDragging] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(true);
  const [voiceError, setVoiceError] = useState<string | null>(null);

  useEffect(() => {
    const win = window as unknown as {
      SpeechRecognition?: SpeechRecognitionConstructor;
      webkitSpeechRecognition?: SpeechRecognitionConstructor;
    };
    if (!win.SpeechRecognition && !win.webkitSpeechRecognition) {
      setSpeechSupported(false);
    }

    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const toggleVoiceInput = () => {
    setVoiceError(null);

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: SpeechRecognitionConstructor;
      webkitSpeechRecognition?: SpeechRecognitionConstructor;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRec) {
      setSpeechSupported(false);
      setVoiceError("Voice dictation is not supported in this browser. Please type your symptoms.");
      return;
    }

    try {
      const recognition = new SpeechRec();
      recognition.lang = language === "English" ? "en-IN" : "hi-IN";
      recognition.continuous = false;
      recognition.interimResults = true;

      const baseText = symptomsRef.current.trim();

      recognition.onresult = (event: SpeechRecognitionEventLike) => {
        let transcript = "";
        for (let i = 0; i < event.results.length; i += 1) {
          transcript += event.results[i][0]?.transcript ?? "";
        }
        const combined = baseText
          ? `${baseText} ${transcript.trim()}`
          : transcript.trim();
        onSymptomsChange(combined);
      };

      recognition.onerror = (err) => {
        setIsListening(false);
        if (err?.error === "not-allowed") {
          setVoiceError("Microphone permission denied. Allow mic access to dictate symptoms.");
        } else if (err?.error !== "aborted") {
          setVoiceError("Could not capture speech clearly. Please try again or type.");
        }
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      setIsListening(true);
      recognition.start();
    } catch {
      setIsListening(false);
      setVoiceError("Unable to start voice recognition on this device.");
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onImageFileSelected(file);
    }
    e.target.value = "";
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith("image/")) {
      onImageFileSelected(file);
    }
  };

  return (
    <section className="space-y-4">
      {/* 5-Second Live Demo Presets */}
      <div className="rounded-2xl border border-emerald-200/80 bg-white p-4 shadow-sm">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
              <Zap className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                1-Click Demo Presets (5-Second Live Test)
              </h2>
              <p className="text-xs text-slate-500">
                Instantly load sample leaf photos, symptoms &amp; weather to run AI diagnosis
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {SAMPLE_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              disabled={isDiagnosing}
              onClick={() => onRunPreset(preset)}
              className="group flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 text-left transition hover:border-emerald-400 hover:bg-emerald-50/70 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <img
                src={preset.imagePath}
                alt={preset.title}
                className="h-14 w-14 shrink-0 rounded-lg border border-slate-200 object-cover"
              />
              <div className="min-w-0 flex-1">
                <span className="inline-block rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                  {preset.badge}
                </span>
                <p className="mt-1 truncate text-xs font-bold text-slate-900 group-hover:text-emerald-900">
                  {preset.title}
                </p>
                <p className="truncate text-[11px] text-slate-500">{preset.subtitle}</p>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Main Upload & Voice Form Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Upload Crop Leaf Photo
            </h2>
            <p className="text-xs text-slate-500">
              Take a clear close-up photo of the affected leaf in daylight
            </p>
          </div>
          {imagePreview && (
            <button
              type="button"
              onClick={onClearImage}
              disabled={isDiagnosing}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear
            </button>
          )}
        </div>

        {/* Hidden Inputs */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="hidden"
        />
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleFileChange}
          className="hidden"
        />

        {/* Dropzone / Preview */}
        {!imagePreview ? (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-8 text-center transition ${
              isDragging
                ? "border-emerald-500 bg-emerald-50/70"
                : "border-slate-300 bg-slate-50/60 hover:border-emerald-400 hover:bg-emerald-50/30"
            }`}
          >
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
              <ImagePlus className="h-6 w-6" />
            </div>
            <p className="text-sm font-semibold text-slate-800">
              Drag &amp; drop a leaf photo here
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Supports JPG, PNG, WebP · Auto-compressed for rural networks
            </p>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs transition hover:border-emerald-400 hover:bg-emerald-50 hover:text-emerald-800"
              >
                <Upload className="h-4 w-4 text-emerald-600" />
                Choose File
              </button>
              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-emerald-700"
              >
                <Camera className="h-4 w-4" />
                Capture Photo
              </button>
            </div>
          </div>
        ) : (
          <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-900">
            <img
              src={imagePreview}
              alt="Selected crop leaf preview"
              className="max-h-72 w-full object-contain"
            />
            <div className="flex items-center justify-between bg-slate-900/85 px-3 py-2 text-xs text-slate-200">
              <span className="font-medium">Leaf image ready for analysis</span>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isDiagnosing}
                className="font-semibold text-emerald-400 hover:text-emerald-300 disabled:opacity-50"
              >
                Replace photo
              </button>
            </div>
          </div>
        )}

        {/* Voice-First Symptoms Input */}
        <div className="mt-5">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label
              htmlFor="crop-symptoms"
              className="text-xs font-semibold text-slate-700"
            >
              Describe Symptoms (Optional · Type or Speak)
            </label>
            <button
              type="button"
              onClick={toggleVoiceInput}
              disabled={!speechSupported || isDiagnosing}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition ${
                isListening
                  ? "animate-pulse-ring bg-rose-600 text-white"
                  : "border border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
              } disabled:cursor-not-allowed disabled:opacity-50`}
              title={
                speechSupported
                  ? `Speak symptoms in ${language === "English" ? "English (India)" : "Hindi (India)"}`
                  : "Voice input not supported in this browser"
              }
            >
              {isListening ? (
                <>
                  <MicOff className="h-3.5 w-3.5" />
                  Listening ({language === "English" ? "en-IN" : "hi-IN"})... Tap to stop
                </>
              ) : (
                <>
                  <Mic className="h-3.5 w-3.5" />
                  Speak ({language === "English" ? "EN" : "हिन्दी"})
                </>
              )}
            </button>
          </div>

          <textarea
            id="crop-symptoms"
            rows={3}
            value={symptoms}
            onChange={(e) => onSymptomsChange(e.target.value)}
            disabled={isDiagnosing}
            placeholder={
              language === "Hindi"
                ? "जैसे: पत्तियों पर भूरे धब्बे हैं और नीचे की पत्तियाँ पीली पड़ रही हैं..."
                : language === "Hinglish"
                ? "Jaise: pattiyon par bhure dhabbe hain aur niche ki pattiyan peeli pad rahi hain..."
                : "e.g., Brown spots with yellow rings on lower leaves, spreading after morning dew..."
            }
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none disabled:bg-slate-50"
          />

          {voiceError && (
            <p className="mt-1.5 text-xs font-medium text-amber-700">{voiceError}</p>
          )}
        </div>

        {/* Diagnose CTA */}
        <button
          type="button"
          onClick={onDiagnose}
          disabled={!imagePreview || isDiagnosing}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-700 px-5 py-3.5 text-sm font-bold text-white shadow-sm shadow-emerald-700/20 transition hover:from-emerald-700 hover:to-emerald-800 disabled:cursor-not-allowed disabled:from-slate-300 disabled:to-slate-300 disabled:text-slate-500 disabled:shadow-none"
        >
          {isDiagnosing ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Analyzing Leaf &amp; Local Weather with Gemini AI...
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" />
              Diagnose Crop Health
            </>
          )}
        </button>
      </div>
    </section>
  );
}
