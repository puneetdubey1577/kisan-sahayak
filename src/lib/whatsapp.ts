import type { DiagnosisResult, SupportedLanguage, WeatherData } from "@/types/diagnosis";

export function buildWhatsAppShareUrl(
  diagnosis: DiagnosisResult,
  weather: WeatherData,
  language: SupportedLanguage
): string {
  const header =
    language === "Hindi"
      ? "🌾 *किसान सहायक - फसल रोग रिपोर्ट*"
      : language === "Hinglish"
      ? "🌾 *Kisan Sahayak - Fasal Rog Report*"
      : "🌾 *Kisan Sahayak - Crop Health Report*";

  const lines = [
    header,
    "",
    `🌱 *Crop:* ${diagnosis.crop}`,
    `🔬 *Diagnosis:* ${diagnosis.disease} (${diagnosis.confidence_percent}% confidence)`,
    `⚠️ *Severity:* ${diagnosis.severity}`,
    `🌦️ *Weather (${weather.locationName}):* ${weather.temperature}°C | ${weather.humidity}% RH | ${diagnosis.spray_weather_advice}`,
    "",
    `✅ *Immediate Steps:*`,
    ...diagnosis.immediate_steps.slice(0, 4).map((step, i) => `${i + 1}. ${step}`),
    "",
    `🌿 *Organic Remedy:* ${diagnosis.organic_remedy}`,
    `💰 *Est. Cost:* ${diagnosis.estimated_cost_inr}`,
    `🛡️ *Prevention:* ${diagnosis.prevention}`,
    "",
    "📞 Kisan Call Centre (Toll-Free): 1800-180-1551",
  ];

  const text = encodeURIComponent(lines.join("\n"));
  return `https://wa.me/?text=${text}`;
}
