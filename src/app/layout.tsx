import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Kisan Sahayak — AI Crop Doctor & Agronomist",
  description:
    "Multimodal AI crop disease diagnosis, live weather-aware spray advisory, voice-first Hindi/English controls, and agronomist follow-up chat for Indian farmers.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-gradient-to-b from-emerald-50/60 via-slate-50 to-slate-100">
        {children}
      </body>
    </html>
  );
}
