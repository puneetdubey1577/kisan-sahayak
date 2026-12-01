import { NextResponse } from "next/server";
import { z } from "zod";
import {
  GeminiConfigError,
  GeminiRetryableError,
  runCropDiagnosis,
} from "@/lib/gemini";
import { getFallbackWeather } from "@/lib/weather";

export const runtime = "nodejs";

const RequestSchema = z.object({
  imageBase64: z.string().min(32, "Please upload or capture a crop leaf photo."),
  mimeType: z.string().optional(),
  symptoms: z.string().max(1500).optional().default(""),
  language: z.enum(["English", "Hindi", "Hinglish"]).default("English"),
  weather: z
    .object({
      temperature: z.number(),
      humidity: z.number(),
      rainProbability: z.number(),
      windSpeed: z.number().optional(),
      condition: z.string().optional(),
      locationName: z.string(),
      latitude: z.number(),
      longitude: z.number(),
      isFallback: z.boolean(),
      fetchedAt: z.string(),
    })
    .optional(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    if (!body) {
      return NextResponse.json(
        { error: "Invalid JSON request body." },
        { status: 400 }
      );
    }

    const parsed = RequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message || "Invalid diagnosis request payload.",
        },
        { status: 400 }
      );
    }

    const weather = parsed.data.weather ?? getFallbackWeather();
    const result = await runCropDiagnosis({
      imageBase64: parsed.data.imageBase64,
      mimeType: parsed.data.mimeType,
      symptoms: parsed.data.symptoms,
      language: parsed.data.language,
      weather,
    });

    return NextResponse.json({
      diagnosis: result.diagnosis,
      interactionId: result.interactionId,
      model: result.modelUsed,
    });
  } catch (error) {
    if (error instanceof GeminiConfigError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }

    if (error instanceof GeminiRetryableError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode }
      );
    }

    const message = error instanceof Error ? error.message : "Unexpected diagnosis failure.";
    const lower = message.toLowerCase();

    if (lower.includes("429") || lower.includes("quota") || lower.includes("rate")) {
      return NextResponse.json(
        {
          error:
            "Gemini API rate limit reached across fallback models. Please wait a few seconds and try again.",
        },
        { status: 429 }
      );
    }

    if (lower.includes("503") || lower.includes("unavailable")) {
      return NextResponse.json(
        {
          error:
            "Gemini models are temporarily busy (503 UNAVAILABLE). Please try again shortly.",
        },
        { status: 503 }
      );
    }

    if (lower.includes("api key") || lower.includes("permission") || lower.includes("401")) {
      return NextResponse.json(
        {
          error:
            "Invalid Gemini API key. Please check GEMINI_API_KEY in .env.local.",
        },
        { status: 401 }
      );
    }

    return NextResponse.json(
      {
        error: `Could not complete crop diagnosis: ${message}`,
      },
      { status: 500 }
    );
  }
}
