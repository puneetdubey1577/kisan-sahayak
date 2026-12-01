import { z } from "zod";

export type SupportedLanguage = "English" | "Hindi" | "Hinglish";

export interface WeatherData {
  temperature: number;
  humidity: number;
  rainProbability: number;
  windSpeed?: number;
  condition?: string;
  locationName: string;
  latitude: number;
  longitude: number;
  isFallback: boolean;
  fetchedAt: string;
}

export const DiagnosisResultSchema = z.object({
  crop: z.string().min(1),
  disease: z.string().min(1),
  confidence_percent: z.number().min(0).max(100),
  severity: z.enum(["Low", "Medium", "High"]),
  cause: z.string().min(1),
  spray_weather_advice: z.string().min(1),
  immediate_steps: z.array(z.string().min(1)).min(1),
  organic_remedy: z.string().min(1),
  estimated_cost_inr: z.string().min(1),
  prevention: z.string().min(1),
  speech_summary: z.string().min(1),
});

export type DiagnosisResult = z.infer<typeof DiagnosisResultSchema>;

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
}

export interface DiagnosisHistoryItem {
  id: string;
  createdAt: string;
  language: SupportedLanguage;
  symptoms: string;
  imagePreview: string;
  weather: WeatherData;
  diagnosis: DiagnosisResult;
  interactionId?: string;
  chatHistory: ChatMessage[];
}

export interface SamplePreset {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  language: SupportedLanguage;
  symptoms: string;
  imagePath: string;
  weatherOverride?: Partial<WeatherData>;
}
