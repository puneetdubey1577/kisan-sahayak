import { GoogleGenAI, type Content } from "@google/genai";
import {
  DiagnosisResultSchema,
  type ChatMessage,
  type DiagnosisResult,
  type SupportedLanguage,
  type WeatherData,
} from "@/types/diagnosis";

/**
 * Ordered fallback chain using current non-deprecated Gemini models:
 * - gemini-4-hydrogen (replaces deprecated gemini-2.5-flash)
 * - gemini-3.5-flash-lite (replaces deprecated gemini-2.5-flash-lite)
 * - gemini-3.1-flash-lite (replaces deprecated gemini-2.0-flash)
 */
export const GEMINI_FALLBACK_MODELS = [
  "gemini-4-hydrogen",
  "gemini-3.5-flash-lite",
  "gemini-3.1-flash-lite",
] as const;

export const PRIMARY_GEMINI_MODEL = GEMINI_FALLBACK_MODELS[0];

export class GeminiConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GeminiConfigError";
  }
}

export class GeminiRetryableError extends Error {
  statusCode: number;

  constructor(message: string, statusCode: number = 503) {
    super(message);
    this.name = "GeminiRetryableError";
    this.statusCode = statusCode;
  }
}

export function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "your_key_here") {
    throw new GeminiConfigError(
      "GEMINI_API_KEY is not configured. Add your Gemini API key to .env.local and restart the server."
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { apiVersion: "v1beta" },
  });
}

function getErrorStatusCode(error: unknown): number | undefined {
  if (typeof error === "object" && error !== null) {
    const rec = error as Record<string, unknown>;
    if (typeof rec.status === "number") return rec.status;
    if (typeof rec.statusCode === "number") return rec.statusCode;
    if (typeof rec.code === "number") return rec.code;
  }
  return undefined;
}

export function isRetryableModelError(error: unknown): {
  retryable: boolean;
  statusCode: number;
  message: string;
} {
  const message = error instanceof Error ? error.message : String(error ?? "Unknown error");
  const lower = message.toLowerCase();
  const status = getErrorStatusCode(error);

  const is429 =
    status === 429 ||
    lower.includes("429") ||
    lower.includes("resource_exhausted") ||
    lower.includes("quota") ||
    lower.includes("rate limit");

  const is503 =
    status === 503 ||
    lower.includes("503") ||
    lower.includes("unavailable") ||
    lower.includes("overloaded") ||
    lower.includes("high demand");

  if (is429) {
    return { retryable: true, statusCode: 429, message };
  }
  if (is503) {
    return { retryable: true, statusCode: 503, message };
  }
  return { retryable: false, statusCode: status ?? 500, message };
}

async function runWithModelFallback<T>(
  operationName: string,
  fn: (model: string) => Promise<T>
): Promise<{ result: T; modelUsed: string }> {
  let lastError: unknown;
  let lastStatusCode = 503;

  for (let index = 0; index < GEMINI_FALLBACK_MODELS.length; index += 1) {
    const model = GEMINI_FALLBACK_MODELS[index];
    try {
      const result = await fn(model);
      return { result, modelUsed: model };
    } catch (error) {
      lastError = error;
      const check = isRetryableModelError(error);
      lastStatusCode = check.statusCode;

      const hasNext = index < GEMINI_FALLBACK_MODELS.length - 1;
      if (check.retryable && hasNext) {
        const nextModel = GEMINI_FALLBACK_MODELS[index + 1];
        console.warn(
          `[Kisan Sahayak] ${operationName} failed on ${model} (${check.statusCode}: ${check.message}). Retrying with ${nextModel}...`
        );
        await new Promise((resolve) => setTimeout(resolve, 300));
        continue;
      }

      if (check.retryable) {
        throw new GeminiRetryableError(
          `All Gemini models are currently busy (${check.message}). Please try again shortly.`,
          lastStatusCode
        );
      }

      throw error;
    }
  }

  throw new GeminiRetryableError(
    lastError instanceof Error ? lastError.message : "All fallback Gemini models failed.",
    lastStatusCode
  );
}

export const DIAGNOSIS_JSON_SCHEMA = {
  type: "object",
  properties: {
    crop: {
      type: "string",
      description: "Identified crop or plant name (e.g., Tomato / टमाटर, Wheat / गेहूँ).",
    },
    disease: {
      type: "string",
      description:
        "Identified disease, pest, nutrient deficiency, or 'Healthy Crop' if no issue is visible.",
    },
    confidence_percent: {
      type: "number",
      description: "Diagnostic confidence percentage from 0 to 100.",
    },
    severity: {
      type: "string",
      enum: ["Low", "Medium", "High"],
      description: "Severity level of the infection or stress.",
    },
    cause: {
      type: "string",
      description:
        "Concise explanation of the causal pathogen/factor (fungus, bacteria, virus, pest, or deficiency) and why weather favors it.",
    },
    spray_weather_advice: {
      type: "string",
      description:
        "Actionable spray timing and weather safety advice directly referencing the provided temperature, humidity, and rain probability.",
    },
    immediate_steps: {
      type: "array",
      items: { type: "string" },
      description:
        "3 to 5 clear, numbered-ready actionable field steps the farmer can take immediately (including safe chemical/bio dosage guidance per litre of water where applicable).",
    },
    organic_remedy: {
      type: "string",
      description:
        "Practical, low-cost organic or desi treatment (e.g., Neem oil, Trichoderma, buttermilk spray) with preparation/spray ratio.",
    },
    estimated_cost_inr: {
      type: "string",
      description:
        "Realistic estimated treatment cost in Indian Rupees per acre (e.g., '₹250–₹450 per acre').",
    },
    prevention: {
      type: "string",
      description:
        "Preventive practices for the current season and next crop cycle (seed treatment, spacing, irrigation, crop rotation).",
    },
    speech_summary: {
      type: "string",
      description:
        "A warm, clear 2-3 sentence spoken summary in the target language ready to be read aloud to a farmer via text-to-speech. Avoid markdown, asterisks, or emojis.",
    },
  },
  required: [
    "crop",
    "disease",
    "confidence_percent",
    "severity",
    "cause",
    "spray_weather_advice",
    "immediate_steps",
    "organic_remedy",
    "estimated_cost_inr",
    "prevention",
    "speech_summary",
  ],
  additionalProperties: false,
} as const;

export function parseBase64Image(
  rawImage: string,
  fallbackMimeType?: string
): { data: string; mimeType: string } {
  const trimmed = rawImage.trim();
  const dataUrlMatch = /^data:(image\/[a-zA-Z0-9.+-]+);base64,([\s\S]+)$/.exec(trimmed);
  if (dataUrlMatch) {
    return {
      mimeType: dataUrlMatch[1],
      data: dataUrlMatch[2].replace(/\s+/g, ""),
    };
  }
  return {
    mimeType: fallbackMimeType || "image/jpeg",
    data: trimmed.replace(/\s+/g, ""),
  };
}

function extractGenerateContentText(response: {
  text?: string;
  candidates?: Array<{
    content?: {
      parts?: Array<{ text?: string; thought?: boolean }>;
    };
  }>;
}): string {
  if (typeof response.text === "string" && response.text.trim().length > 0) {
    return response.text.trim();
  }
  const parts = response.candidates?.[0]?.content?.parts;
  if (Array.isArray(parts)) {
    const joined = parts
      .filter((part) => !part.thought && typeof part.text === "string")
      .map((part) => part.text as string)
      .join("\n")
      .trim();
    if (joined) {
      return joined;
    }
  }
  return "";
}

function getLanguageInstruction(language: SupportedLanguage): string {
  if (language === "Hindi") {
    return "Write ALL text fields (crop, disease, cause, spray_weather_advice, immediate_steps, organic_remedy, estimated_cost_inr, prevention, and speech_summary) in simple, natural, respectful Devanagari Hindi (हिन्दी) easily understood by Indian farmers. Keep 'severity' strictly one of 'Low', 'Medium', or 'High'.";
  }
  if (language === "Hinglish") {
    return "Write ALL text fields in natural, friendly Hinglish (Hindi written in Roman/Latin script mixed with simple everyday agricultural terms like 'Neem oil', 'spray', 'fungus') so farmers who read WhatsApp in Roman Hindi understand effortlessly. Keep 'severity' strictly one of 'Low', 'Medium', or 'High'.";
  }
  return "Write ALL text fields in clear, practical Indian English tailored for farmers and rural extension workers. Keep 'severity' strictly one of 'Low', 'Medium', or 'High'.";
}

export async function runCropDiagnosis(params: {
  imageBase64: string;
  mimeType?: string;
  symptoms?: string;
  language: SupportedLanguage;
  weather: WeatherData;
}): Promise<{ diagnosis: DiagnosisResult; modelUsed: string; interactionId?: string }> {
  const ai = getGeminiClient();
  const { data, mimeType } = parseBase64Image(params.imageBase64, params.mimeType);

  if (!data || data.length < 32) {
    throw new Error("Invalid or empty image payload provided.");
  }

  const systemInstruction = [
    "You are Kisan Sahayak, a senior Indian agricultural scientist and Krishi Vigyan Kendra (KVK) crop pathologist.",
    "Analyze the provided crop leaf/plant photo, farmer-reported symptoms, and live local weather conditions.",
    getLanguageInstruction(params.language),
    "Always inspect the actual image carefully. If the image does not show a plant/leaf or is unclear, state that honestly with lower confidence and guide the farmer to retake a clear close-up photo.",
    "Make spray_weather_advice explicitly factor in the live temperature, humidity, wind, and rain probability (e.g., warn against spraying if rain probability >= 50% or wind is high; suggest early morning/late evening spraying).",
    "Include practical Indian dosage units (ml per litre of water or grams per litre) and realistic Indian Rupee (INR) estimates per acre.",
    "Never include markdown formatting inside JSON string values.",
  ].join("\n");

  const weatherSummary = [
    `Location: ${params.weather.locationName} (${params.weather.latitude.toFixed(2)}, ${params.weather.longitude.toFixed(2)})`,
    `Temperature: ${params.weather.temperature}°C`,
    `Relative Humidity: ${params.weather.humidity}%`,
    `Rain Probability: ${params.weather.rainProbability}%`,
    params.weather.windSpeed !== undefined ? `Wind Speed: ${params.weather.windSpeed} km/h` : null,
    params.weather.condition ? `Condition: ${params.weather.condition}` : null,
  ]
    .filter(Boolean)
    .join(" | ");

  const promptText = [
    `Target Response Language: ${params.language}`,
    `Live Local Weather: ${weatherSummary}`,
    `Farmer Reported Symptoms: ${params.symptoms?.trim() || "None provided — rely primarily on visual leaf inspection."}`,
    "Return a single JSON object strictly matching the requested schema.",
  ].join("\n\n");

  const { result: response, modelUsed } = await runWithModelFallback(
    "/api/diagnose",
    (model) =>
      ai.models.generateContent({
        model,
        contents: [
          {
            role: "user",
            parts: [
              { text: promptText },
              { inlineData: { mimeType, data } },
            ],
          },
        ],
        config: {
          systemInstruction,
          responseMimeType: "application/json",
          responseJsonSchema: DIAGNOSIS_JSON_SCHEMA,
        },
      })
  );

  const rawText = extractGenerateContentText(response);
  if (!rawText) {
    throw new Error("Gemini returned an empty response. Please try again.");
  }

  const cleanedJson = rawText
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();

  const parsed = JSON.parse(cleanedJson);
  const validated = DiagnosisResultSchema.parse(parsed);

  return {
    diagnosis: validated,
    modelUsed,
  };
}

export async function runAgronomistChat(params: {
  message: string;
  diagnosis: DiagnosisResult;
  weather: WeatherData;
  language: SupportedLanguage;
  history: ChatMessage[];
  previousInteractionId?: string;
}): Promise<{ reply: string; modelUsed: string; interactionId?: string }> {
  const ai = getGeminiClient();

  const languageRule =
    params.language === "Hindi"
      ? "Reply in warm, clear Devanagari Hindi (हिन्दी) suited for Indian farmers."
      : params.language === "Hinglish"
      ? "Reply in friendly, practical Hinglish (Hindi in Roman script)."
      : "Reply in clear, practical Indian English.";

  const systemInstruction = [
    "You are Kisan Sahayak's AI Agronomist following up with a farmer right after diagnosing their crop.",
    languageRule,
    "Keep answers concise (3-6 sentences or short bullet points), practical, safe, and tailored to small/marginal Indian farmers.",
    "Always remind about safe spray intervals, protective gear when using fungicides/pesticides, and never invent chemical names or dosages you aren't confident about.",
    `Diagnosis Context: ${JSON.stringify(params.diagnosis)}`,
    `Local Weather Context: ${params.weather.locationName}, ${params.weather.temperature}°C, ${params.weather.humidity}% humidity, ${params.weather.rainProbability}% rain probability.`,
  ].join("\n");

  const recentHistory = params.history.slice(-10);
  const contents: Content[] = [
    ...recentHistory.map((m) => ({
      role: m.role === "user" ? "user" : "model",
      parts: [{ text: m.content }],
    })),
    {
      role: "user",
      parts: [{ text: params.message.trim() }],
    },
  ];

  const { result: response, modelUsed } = await runWithModelFallback(
    "/api/chat",
    (model) =>
      ai.models.generateContent({
        model,
        contents,
        config: {
          systemInstruction,
        },
      })
  );

  const reply = extractGenerateContentText(response);
  if (!reply) {
    throw new Error("No response received from the agronomist model.");
  }

  return {
    reply,
    modelUsed,
  };
}
