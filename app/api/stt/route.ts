import { NextRequest, NextResponse } from "next/server";
import { getGroqClient } from "@/lib/groqClient";
import { GROQ_STT_MODEL } from "@/lib/examConfig";
import { withGroqUsage } from "@/lib/groqUsage";
import { withGroqRetry } from "@/lib/groqRetry";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("audio") as File | null;
    // "auto" lets Whisper detect the language (Indonesian/English mixed use).
    const lang = String(formData.get("language") ?? "en");

    if (!file) {
      return NextResponse.json({ error: "File audio wajib diupload." }, { status: 400 });
    }

    const groq = getGroqClient();

    const transcription = await withGroqRetry(() =>
      withGroqUsage(
        GROQ_STT_MODEL,
        groq.audio.transcriptions.create({
          file,
          model: GROQ_STT_MODEL,
          response_format: "verbose_json",
          ...(lang !== "auto" ? { language: lang } : {}),
        })
      )
    );

    return NextResponse.json({ text: transcription.text, raw: transcription });
  } catch (err: any) {
    console.error("stt error:", err);
    const isRateLimit = err?.status === 429;
    return NextResponse.json(
      {
        error: isRateLimit
          ? "Server lagi ramai (banyak yang latihan bareng). Coba lagi beberapa detik lagi, ya."
          : err?.message ?? "Gagal transkrip audio (STT).",
      },
      { status: isRateLimit ? 429 : 500 }
    );
  }
}
