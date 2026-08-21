import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Exam AI Generator — TOEFL, IELTS, TOEIC",
  description:
    "Latihan soal TOEFL, IELTS, dan TOEIC otomatis dengan AI: Reading, Listening (TTS), dan Speaking (STT).",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className="h-full antialiased">
      <body className="min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}
