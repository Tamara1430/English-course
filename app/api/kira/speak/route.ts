import { NextRequest, NextResponse } from "next/server";
import { EdgeTTS } from "edge-tts-universal";
import { requireUser } from "@/lib/serverAuth";

export const runtime = "nodejs";

// Multilingual female neural voice: reads Indonesian and English naturally in one go.
const KIRA_VOICE = "en-US-AvaMultilingualNeural";

export async function POST(req: NextRequest) {
  try {
    const auth = await requireUser();
    if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: auth.status });

    const { text } = (await req.json()) as { text?: string };
    if (!text || typeof text !== "string" || text.length > 700) {
      return NextResponse.json({ error: "Teks tidak valid." }, { status: 400 });
    }

    const tts = new EdgeTTS(text, KIRA_VOICE);
    const result = await Promise.race([
      tts.synthesize(),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error("tts timeout")), 8000)),
    ]);
    const buffer = Buffer.from(await result.audio.arrayBuffer());

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: { "Content-Type": "audio/mpeg", "Cache-Control": "no-store" },
    });
  } catch (err) {
    console.error("kira speak error:", err);
    return NextResponse.json({ error: "Suara Kira belum bisa diputar." }, { status: 502 });
  }
}
