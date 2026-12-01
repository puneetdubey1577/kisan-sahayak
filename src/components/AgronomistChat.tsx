"use client";

import { useState } from "react";
import { Bot, Loader2, Send, User } from "lucide-react";
import type { ChatMessage, DiagnosisResult, SupportedLanguage, WeatherData } from "@/types/diagnosis";

interface AgronomistChatProps {
  diagnosis: DiagnosisResult;
  weather: WeatherData;
  language: SupportedLanguage;
  messages: ChatMessage[];
  onSendMessage: (messageText: string) => Promise<void>;
  isSending: boolean;
  error: string | null;
}

const STARTER_PROMPTS: Record<SupportedLanguage, string[]> = {
  English: [
    "What is the safest time of day to spray given today's weather?",
    "Can I use only the organic remedy first?",
    "How many days until I should re-check the crop?",
  ],
  Hindi: [
    "आज के मौसम के हिसाब से छिड़काव का सबसे सही समय क्या है?",
    "क्या मैं पहले सिर्फ जैविक उपाय अपना सकता हूँ?",
    "फसल की दोबारा जाँच कितने दिन बाद करनी चाहिए?",
  ],
  Hinglish: [
    "Aaj ke mausam ke hisaab se spray karne ka best time kya hai?",
    "Kya main pehle sirf organic/desi upay use kar sakta hoon?",
    "Kitne din baad fasal ko dobara check karna chahiye?",
  ],
};

export function AgronomistChat({
  diagnosis,
  weather,
  language,
  messages,
  onSendMessage,
  isSending,
  error,
}: AgronomistChatProps) {
  const [input, setInput] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isSending) return;
    setInput("");
    await onSendMessage(trimmed);
  };

  const handleQuickPrompt = async (prompt: string) => {
    if (isSending) return;
    await onSendMessage(prompt);
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
            <Bot className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Ask AI Agronomist (Follow-Up Chat)
            </h3>
            <p className="text-xs text-slate-500">
              Context-aware for <span className="font-semibold">{diagnosis.crop}</span> ·{" "}
              {diagnosis.disease} ({weather.temperature}°C, {weather.rainProbability}% rain)
            </p>
          </div>
        </div>
        <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
          {language}
        </span>
      </div>

      {/* Starter Chips */}
      {messages.length === 0 && (
        <div className="mb-4 flex flex-wrap gap-2">
          {STARTER_PROMPTS[language].map((prompt) => (
            <button
              key={prompt}
              type="button"
              disabled={isSending}
              onClick={() => handleQuickPrompt(prompt)}
              className="rounded-full border border-emerald-200 bg-emerald-50/70 px-3 py-1.5 text-left text-xs font-medium text-emerald-900 transition hover:bg-emerald-100 disabled:opacity-50"
            >
              {prompt}
            </button>
          ))}
        </div>
      )}

      {/* Messages Thread */}
      {messages.length > 0 && (
        <div className="mb-4 max-h-80 space-y-3 overflow-y-auto pr-1">
          {messages.map((msg) => {
            const isUser = msg.role === "user";
            return (
              <div
                key={msg.id}
                className={`flex items-start gap-2.5 ${isUser ? "flex-row-reverse" : ""}`}
              >
                <div
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                    isUser
                      ? "bg-slate-800 text-white"
                      : "bg-emerald-100 text-emerald-700"
                  }`}
                >
                  {isUser ? <User className="h-3.5 w-3.5" /> : <Bot className="h-3.5 w-3.5" />}
                </div>
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                    isUser
                      ? "bg-emerald-600 text-white"
                      : "border border-slate-200 bg-slate-50 text-slate-800"
                  }`}
                >
                  {msg.content}
                </div>
              </div>
            );
          })}

          {isSending && (
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
              <span>Agronomist is preparing a response...</span>
            </div>
          )}
        </div>
      )}

      {error && (
        <p className="mb-3 rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
          {error}
        </p>
      )}

      {/* Input Bar */}
      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={isSending}
          placeholder={
            language === "Hindi"
              ? "दवा की मात्रा, छिड़काव या जैविक उपाय के बारे में पूछें..."
              : language === "Hinglish"
              ? "Dawai ki matra, spray timing ya desi upay ke baare mein poochein..."
              : "Ask about dosage per litre, safe harvest interval, or organic options..."
          }
          className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none disabled:bg-slate-50"
        />
        <button
          type="submit"
          disabled={!input.trim() || isSending}
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          {isSending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Send className="h-4 w-4" />
          )}
          <span className="hidden sm:inline">Ask</span>
        </button>
      </form>
    </section>
  );
}
