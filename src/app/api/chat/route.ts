import { NextResponse } from "next/server";
import { z } from "zod";
import {
  GeminiConfigError,
  GeminiRetryableError,
  runAgronomistChat,
} from "@/lib/gemini";
import { DiagnosisResultSchema } from "@/types/diagnosis";

export const runtime = "nodejs";

const ChatRequestSchema = z.object({
  message: z.string().min(1, "Please enter a question.").max(1500),
  language: z.enum(["English", "Hindi", "Hinglish"]).default("English"),
  diagnosis: DiagnosisResultSchema,
  weather: z.object({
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
  }),
  history: z
    .array(
      z.object({
        id: z.string(),
        role: z.enum(["user", "assistant"]),
        content: z.string(),
        timestamp: z.string(),
      })
    )
    .default([]),
  previousInteractionId: z.string().optional(),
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

    const parsed = ChatRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message || "Invalid chat request payload.",
        },
        { status: 400 }
      );
    }

    const result = await runAgronomistChat(parsed.data);
    return NextResponse.json({
      reply: result.reply,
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

    const message = error instanceof Error ? error.message : "Failed to reach agronomist AI.";
    const lower = message.toLowerCase();

    if (lower.includes("429") || lower.includes("quota") || lower.includes("rate")) {
      return NextResponse.json(
        { error: "Rate limit reached across fallback models. Please try again in a few seconds." },
        { status: 429 }
      );
    }

    if (lower.includes("503") || lower.includes("unavailable")) {
      return NextResponse.json(
        { error: "AI Agronomist is temporarily busy (503 UNAVAILABLE). Please try again shortly." },
        { status: 503 }
      );
    }

    return NextResponse.json(
      { error: `Agronomist chat failed: ${message}` },
      { status: 500 }
    );
  }
}
