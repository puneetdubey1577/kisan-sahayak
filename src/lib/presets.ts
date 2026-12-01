import type { SamplePreset } from "@/types/diagnosis";

export const SAMPLE_PRESETS: SamplePreset[] = [
  {
    id: "tomato-early-blight-en",
    title: "Tomato Early Blight",
    subtitle: "Brown concentric rings on lower leaves · English",
    badge: "Demo Preset 1 · English",
    language: "English",
    symptoms:
      "Lower tomato leaves have dark brown circular spots with concentric rings and yellow borders. Spreading slowly after warm humid mornings.",
    imagePath: "/samples/tomato-early-blight.jpg",
    weatherOverride: {
      temperature: 29,
      humidity: 76,
      rainProbability: 35,
      windSpeed: 8.4,
      condition: "Warm & Humid",
    },
  },
  {
    id: "wheat-yellow-rust-hi",
    title: "गेहूँ पीला रतुआ (Wheat Yellow Rust)",
    subtitle: "पत्तियों पर पीली धारीदार फफूंद · Hindi",
    badge: "Demo Preset 2 · हिन्दी",
    language: "Hindi",
    symptoms:
      "गेहूँ की पत्तियों पर सीधी लाइनों में पीला-नारंगी पाउडर जैसा रतुआ दिख रहा है। सुबह की ओस और ठंड के बाद तेजी से फैल रहा है।",
    imagePath: "/samples/wheat-yellow-rust.jpg",
    weatherOverride: {
      temperature: 17,
      humidity: 82,
      rainProbability: 15,
      windSpeed: 6.2,
      condition: "Cool & Dewy",
    },
  },
];
