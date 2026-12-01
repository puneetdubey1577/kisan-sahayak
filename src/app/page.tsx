"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertCircle, PhoneCall, ShieldAlert, Sprout } from "lucide-react";
import { AgronomistChat } from "@/components/AgronomistChat";
import { CropUploadCard } from "@/components/CropUploadCard";
import { DiagnosisReport } from "@/components/DiagnosisReport";
import { DiagnosisSkeleton } from "@/components/DiagnosisSkeleton";
import { HeaderBar } from "@/components/HeaderBar";
import { HistoryDrawer } from "@/components/HistoryDrawer";
import {
  clearSession,
  getHistoryStorageKey,
  getStoredSession,
  type KisanUserSession,
} from "@/lib/auth";
import {
  compressImageFile,
  createThumbnailDataUrl,
  urlToCompressedDataUrl,
} from "@/lib/image";
import {
  DEFAULT_COORDS,
  fetchOpenMeteoWeather,
  getFallbackWeather,
} from "@/lib/weather";
import type {
  ChatMessage,
  DiagnosisHistoryItem,
  DiagnosisResult,
  SamplePreset,
  SupportedLanguage,
  WeatherData,
} from "@/types/diagnosis";

const MAX_HISTORY_ITEMS = 20;

function readHistoryForPhone(phone?: string | null): DiagnosisHistoryItem[] {
  if (typeof window === "undefined") return [];
  try {
    const key = getHistoryStorageKey(phone);
    const saved = localStorage.getItem(key);
    if (!saved) return [];
    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function generateId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export default function HomePage() {
  const [language, setLanguage] = useState<SupportedLanguage>("English");
  const [weather, setWeather] = useState<WeatherData>(() => getFallbackWeather());
  const [weatherLoading, setWeatherLoading] = useState<boolean>(true);

  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageMimeType, setImageMimeType] = useState<string>("image/jpeg");
  const [symptoms, setSymptoms] = useState<string>("");

  const [isDiagnosing, setIsDiagnosing] = useState<boolean>(false);
  const [diagnosisError, setDiagnosisError] = useState<string | null>(null);

  const [activeDiagnosis, setActiveDiagnosis] = useState<DiagnosisResult | null>(null);
  const [activeInteractionId, setActiveInteractionId] = useState<string | undefined>(
    undefined
  );
  const [activeHistoryId, setActiveHistoryId] = useState<string | null>(null);

  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [isChatSending, setIsChatSending] = useState<boolean>(false);
  const [chatError, setChatError] = useState<string | null>(null);

  const [history, setHistory] = useState<DiagnosisHistoryItem[]>([]);
  const [historyOpen, setHistoryOpen] = useState<boolean>(false);
  const [user, setUser] = useState<KisanUserSession | null>(null);

  const activeHistoryKey = getHistoryStorageKey(user?.phone);

  const persistHistory = useCallback(
    (items: DiagnosisHistoryItem[], targetKey: string = activeHistoryKey) => {
      const trimmed = items.slice(0, MAX_HISTORY_ITEMS);
      setHistory(trimmed);
      try {
        localStorage.setItem(targetKey, JSON.stringify(trimmed));
      } catch {
        // If storage quota is tight, keep fewer items
        try {
          localStorage.setItem(targetKey, JSON.stringify(trimmed.slice(0, 8)));
        } catch {
          // Ignore storage failure
        }
      }
    },
    [activeHistoryKey]
  );

  const loadWeatherWithGeolocation = useCallback(async () => {
    setWeatherLoading(true);

    const loadFallback = async () => {
      try {
        const w = await fetchOpenMeteoWeather(
          DEFAULT_COORDS.latitude,
          DEFAULT_COORDS.longitude,
          DEFAULT_COORDS.locationName,
          true
        );
        setWeather(w);
      } catch {
        setWeather(getFallbackWeather());
      } finally {
        setWeatherLoading(false);
      }
    };

    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      await loadFallback();
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const { latitude, longitude } = position.coords;
          const w = await fetchOpenMeteoWeather(
            latitude,
            longitude,
            "Your Field (GPS)",
            false
          );
          setWeather(w);
        } catch {
          await loadFallback();
        } finally {
          setWeatherLoading(false);
        }
      },
      async () => {
        await loadFallback();
      },
      {
        enableHighAccuracy: false,
        timeout: 5000,
        maximumAge: 300000,
      }
    );
  }, []);

  useEffect(() => {
    const syncAuthAndHistory = () => {
      const currentSession = getStoredSession();
      setUser((prev) => {
        const prevPhone = prev?.phone ?? null;
        const nextPhone = currentSession?.phone ?? null;
        if (prevPhone !== nextPhone) {
          setActiveHistoryId(null);
          setActiveDiagnosis(null);
          setActiveInteractionId(undefined);
          setChatMessages([]);
          setHistory(readHistoryForPhone(nextPhone));
        }
        return currentSession;
      });
    };

    const initialSession = getStoredSession();
    setUser(initialSession);
    setHistory(readHistoryForPhone(initialSession?.phone));
    void loadWeatherWithGeolocation();

    window.addEventListener("storage", syncAuthAndHistory);
    window.addEventListener("focus", syncAuthAndHistory);
    return () => {
      window.removeEventListener("storage", syncAuthAndHistory);
      window.removeEventListener("focus", syncAuthAndHistory);
    };
  }, [loadWeatherWithGeolocation]);

  const handleLogout = () => {
    clearSession();
    setUser(null);
    setActiveHistoryId(null);
    setActiveDiagnosis(null);
    setActiveInteractionId(undefined);
    setChatMessages([]);
    setHistory(readHistoryForPhone(null));
  };

  const handleImageFileSelected = async (file: File) => {
    setDiagnosisError(null);
    try {
      const { dataUrl, mimeType } = await compressImageFile(file);
      setImagePreview(dataUrl);
      setImageMimeType(mimeType);
    } catch (err) {
      setDiagnosisError(
        err instanceof Error ? err.message : "Could not process selected image."
      );
    }
  };

  const handleClearImage = () => {
    setImagePreview(null);
    setDiagnosisError(null);
  };

  const executeDiagnosis = async (params: {
    dataUrl: string;
    mimeType: string;
    symptomsText: string;
    targetLanguage: SupportedLanguage;
    targetWeather: WeatherData;
  }) => {
    setIsDiagnosing(true);
    setDiagnosisError(null);
    setChatError(null);
    setChatMessages([]);
    setActiveDiagnosis(null);
    setActiveInteractionId(undefined);
    setActiveHistoryId(null);

    try {
      const response = await fetch("/api/diagnose", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64: params.dataUrl,
          mimeType: params.mimeType,
          symptoms: params.symptomsText,
          language: params.targetLanguage,
          weather: params.targetWeather,
        }),
      });

      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(payload?.error || `Diagnosis failed (${response.status})`);
      }

      const diagnosis: DiagnosisResult = payload.diagnosis;
      const interactionId: string | undefined = payload.interactionId;

      setActiveDiagnosis(diagnosis);
      setActiveInteractionId(interactionId);

      const thumbnail = await createThumbnailDataUrl(params.dataUrl, 320);
      const entryId = generateId();
      const newEntry: DiagnosisHistoryItem = {
        id: entryId,
        createdAt: new Date().toISOString(),
        language: params.targetLanguage,
        symptoms: params.symptomsText,
        imagePreview: thumbnail,
        weather: params.targetWeather,
        diagnosis,
        interactionId,
        chatHistory: [],
      };

      setActiveHistoryId(entryId);
      persistHistory([newEntry, ...history]);
    } catch (err) {
      setDiagnosisError(
        err instanceof Error
          ? err.message
          : "Something went wrong while analyzing the crop image."
      );
    } finally {
      setIsDiagnosing(false);
    }
  };

  const handleDiagnoseClick = async () => {
    if (!imagePreview || isDiagnosing) return;
    await executeDiagnosis({
      dataUrl: imagePreview,
      mimeType: imageMimeType,
      symptomsText: symptoms,
      targetLanguage: language,
      targetWeather: weather,
    });
  };

  const handleRunPreset = async (preset: SamplePreset) => {
    if (isDiagnosing) return;
    setDiagnosisError(null);
    setLanguage(preset.language);
    setSymptoms(preset.symptoms);

    const presetWeather: WeatherData = {
      ...weather,
      ...(preset.weatherOverride ?? {}),
    };
    setWeather(presetWeather);

    try {
      const { dataUrl, mimeType } = await urlToCompressedDataUrl(preset.imagePath);
      setImagePreview(dataUrl);
      setImageMimeType(mimeType);

      await executeDiagnosis({
        dataUrl,
        mimeType,
        symptomsText: preset.symptoms,
        targetLanguage: preset.language,
        targetWeather: presetWeather,
      });
    } catch (err) {
      setDiagnosisError(
        err instanceof Error ? err.message : "Failed to load demo preset."
      );
    }
  };

  const handleSendChatMessage = async (messageText: string) => {
    if (!activeDiagnosis || isChatSending) return;

    const userMsg: ChatMessage = {
      id: generateId(),
      role: "user",
      content: messageText,
      timestamp: new Date().toISOString(),
    };

    const nextMessages = [...chatMessages, userMsg];
    setChatMessages(nextMessages);
    setIsChatSending(true);
    setChatError(null);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: messageText,
          language,
          diagnosis: activeDiagnosis,
          weather,
          history: chatMessages,
          previousInteractionId: activeInteractionId,
        }),
      });

      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(payload?.error || `Chat failed (${response.status})`);
      }

      const assistantMsg: ChatMessage = {
        id: generateId(),
        role: "assistant",
        content: payload.reply,
        timestamp: new Date().toISOString(),
      };

      const updatedMessages = [...nextMessages, assistantMsg];
      setChatMessages(updatedMessages);
      if (payload.interactionId) {
        setActiveInteractionId(payload.interactionId);
      }

      if (activeHistoryId) {
        const updatedHistory = history.map((item) =>
          item.id === activeHistoryId
            ? {
                ...item,
                interactionId: payload.interactionId ?? item.interactionId,
                chatHistory: updatedMessages,
              }
            : item
        );
        persistHistory(updatedHistory);
      }
    } catch (err) {
      setChatError(
        err instanceof Error ? err.message : "Unable to reach AI Agronomist right now."
      );
    } finally {
      setIsChatSending(false);
    }
  };

  const handleSelectHistory = (item: DiagnosisHistoryItem) => {
    setLanguage(item.language);
    setSymptoms(item.symptoms);
    setImagePreview(item.imagePreview);
    setWeather(item.weather);
    setActiveDiagnosis(item.diagnosis);
    setActiveInteractionId(item.interactionId);
    setActiveHistoryId(item.id);
    setChatMessages(item.chatHistory ?? []);
    setDiagnosisError(null);
    setChatError(null);
  };

  const handleDeleteHistory = (id: string) => {
    const filtered = history.filter((item) => item.id !== id);
    persistHistory(filtered);
    if (activeHistoryId === id) {
      setActiveHistoryId(null);
    }
  };

  const handleClearAllHistory = () => {
    persistHistory([]);
    setActiveHistoryId(null);
  };

  return (
    <div className="flex min-h-screen flex-col">
      <HeaderBar
        language={language}
        onLanguageChange={setLanguage}
        weather={weather}
        weatherLoading={weatherLoading}
        onRefreshLocation={() => void loadWeatherWithGeolocation()}
        historyCount={history.length}
        onOpenHistory={() => setHistoryOpen(true)}
        user={user}
        onLogout={handleLogout}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* Left Column: Upload, Presets, Voice Dictation */}
          <div className="lg:col-span-5">
            <CropUploadCard
              imagePreview={imagePreview}
              symptoms={symptoms}
              language={language}
              isDiagnosing={isDiagnosing}
              onImageFileSelected={(file) => void handleImageFileSelected(file)}
              onClearImage={handleClearImage}
              onSymptomsChange={setSymptoms}
              onDiagnose={() => void handleDiagnoseClick()}
              onRunPreset={(preset) => void handleRunPreset(preset)}
            />
          </div>

          {/* Right Column: Diagnosis Output & Agronomist Chat */}
          <div className="space-y-5 lg:col-span-7">
            {diagnosisError && (
              <div
                role="alert"
                className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900"
              >
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
                <div>
                  <p className="font-bold">Diagnosis Error</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-rose-800">
                    {diagnosisError}
                  </p>
                </div>
              </div>
            )}

            {isDiagnosing && <DiagnosisSkeleton />}

            {!isDiagnosing && activeDiagnosis && (
              <>
                <DiagnosisReport
                  diagnosis={activeDiagnosis}
                  weather={weather}
                  language={language}
                />
                <AgronomistChat
                  diagnosis={activeDiagnosis}
                  weather={weather}
                  language={language}
                  messages={chatMessages}
                  onSendMessage={handleSendChatMessage}
                  isSending={isChatSending}
                  error={chatError}
                />
              </>
            )}

            {!isDiagnosing && !activeDiagnosis && (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-emerald-300/80 bg-white/80 px-6 py-14 text-center shadow-xs">
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-emerald-100 text-emerald-700">
                  <Sprout className="h-8 w-8" />
                </div>
                <h2 className="text-lg font-bold text-slate-900">
                  Ready to Inspect Your Crop
                </h2>
                <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-600">
                  Upload or capture a leaf photo on the left—or tap a{" "}
                  <span className="font-semibold text-emerald-700">
                    1-Click Demo Preset
                  </span>{" "}
                  for an instant 5-second live diagnosis with weather-aware spray timing,
                  organic remedies, voice playback, and follow-up agronomist chat.
                </p>
                <div className="mt-6 grid w-full max-w-lg grid-cols-1 gap-2.5 text-left sm:grid-cols-3">
                  <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                    <p className="text-xs font-bold text-slate-800">1. Multimodal AI</p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      Photo + voice symptoms + live Open-Meteo weather
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                    <p className="text-xs font-bold text-slate-800">2. Voice First</p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      Speak symptoms &amp; listen in Hindi or English
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                    <p className="text-xs font-bold text-slate-800">3. Field Ready</p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      INR cost, organic remedy &amp; 1-tap WhatsApp share
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Footer Disclaimer & Kisan Call Centre */}
      <footer className="mt-10 border-t border-slate-200 bg-white/90">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-5 text-xs text-slate-600 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-start gap-2">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <p className="leading-relaxed">
              <strong className="text-slate-800">Advisory Disclaimer:</strong> Kisan
              Sahayak provides AI-assisted crop guidance for informational support. Verify
              chemical dosages with your nearest{" "}
              <span className="font-semibold">Krishi Vigyan Kendra (KVK)</span> or
              licensed agro-dealer before spraying.
            </p>
          </div>

          <a
            href="tel:18001801551"
            className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 font-bold text-emerald-900 transition hover:bg-emerald-100"
          >
            <PhoneCall className="h-4 w-4 text-emerald-700" />
            <span>Kisan Call Centre: 1800-180-1551</span>
          </a>
        </div>
      </footer>

      <HistoryDrawer
        isOpen={historyOpen}
        items={history}
        activeId={activeHistoryId}
        user={user}
        onClose={() => setHistoryOpen(false)}
        onSelect={handleSelectHistory}
        onDelete={handleDeleteHistory}
        onClearAll={handleClearAllHistory}
      />
    </div>
  );
}
