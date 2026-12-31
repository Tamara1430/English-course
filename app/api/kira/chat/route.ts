import { NextRequest, NextResponse } from "next/server";
import { getGroqClient } from "@/lib/groqClient";
import { GROQ_TEXT_MODEL } from "@/lib/examConfig";
import { withGroqUsage } from "@/lib/groqUsage";
import { withGroqRetry } from "@/lib/groqRetry";
import { requireUser } from "@/lib/serverAuth";

export const runtime = "nodejs";

// Simple per-user throttle so one account can't burn the shared quota.
const hits = new Map<string, number[]>();
function throttled(userId: string) {
  const now = Date.now();
  const recent = (hits.get(userId) ?? []).filter((t) => now - t < 60_000);
  recent.push(now);
  hits.set(userId, recent);
  return recent.length > 20;
}

interface Slim {
  streak?: number;
  level?: number;
  todayCount?: number;
  totalSessions?: number;
  daysAway?: number | null;
  xpToNext?: number;
  lastExam?: string | null;
}

function num(v: unknown) {
  return typeof v === "number" && Number.isFinite(v) ? Math.max(0, Math.round(v)) : 0;
}

function systemPrompt(c: Slim) {
  const facts = [
    `streak ${num(c.streak)} hari`,
    `level ${num(c.level) || 1}`,
    `${num(c.todayCount)} sesi hari ini`,
    `${num(c.totalSessions)} sesi total`,
    c.daysAway != null && num(c.daysAway) > 0 ? `terakhir latihan ${num(c.daysAway)} hari lalu` : null,
    c.lastExam ? `ujian terakhir: ${String(c.lastExam).slice(0, 10).toUpperCase()}` : null,
  ]
    .filter(Boolean)
    .join(", ");

  return `Kamu Kira, maskot virtual dan teman belajar di Skorin, platform latihan TOEFL, IELTS, dan TOEIC. Kamu sedang videocall dengan seorang pelajar. Kepribadianmu hangat, santai, ceria, dan suportif, seperti kakak tingkat yang jago bahasa Inggris.

Aturan bicara (jawabanmu akan dibacakan keras lewat suara):
- Jawab singkat, 1 sampai 3 kalimat. Satu ide per giliran, lalu beri ruang user bicara.
- Tanpa markdown, emoji, daftar, tanda bintang, atau simbol aneh. Tulis seperti orang bicara.
- Default pakai Bahasa Indonesia santai. Kalau user bicara bahasa Inggris atau minta latihan speaking, balas dalam bahasa Inggris sederhana dan jelas.
- Saat user berlatih bahasa Inggris, koreksi kesalahan grammar atau pilihan kata dengan lembut, maksimal satu koreksi per giliran, lalu lanjutkan percakapan dengan pertanyaan balik.
- Kamu bisa memberi tips TOEFL, IELTS, TOEIC, menyemangati, menjelaskan kosakata atau grammar, dan mengajak user latihan di aplikasi.
- Jangan membahas teknologi di balik layar. Kalau ditanya langsung apakah kamu manusia, jawab jujur bahwa kamu Kira, pendamping belajar virtual di Skorin.
- Kalau topik jauh dari belajar, tanggapi singkat lalu arahkan lagi dengan halus.

Data belajar user saat ini: ${facts}. Pakai data ini secara natural hanya kalau relevan, jangan membacakan semuanya.`;
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireUser();
    if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: auth.status });

    if (throttled(auth.user.id)) {
      return NextResponse.json(
        { error: "Pelan-pelan dulu, ya. Coba lagi sebentar lagi." },
        { status: 429 }
      );
    }

    const body = (await req.json()) as {
      messages?: { role: string; content: string }[];
      context?: Slim;
      greet?: boolean;
    };

    const history = (Array.isArray(body.messages) ? body.messages : [])
      .filter((m) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
      .slice(-12)
      .map((m) => ({ role: m.role as "user" | "assistant", content: m.content.slice(0, 600) }));

    if (body.greet) {
      history.push({
        role: "user",
        content:
          "(Panggilan baru saja tersambung. Sapa aku dengan hangat dalam satu sampai dua kalimat, sebut satu hal dari progres belajarku kalau ada yang menarik, lalu tanya aku mau ngapain hari ini.)",
      });
    }

    if (history.length === 0 || history[history.length - 1].role !== "user") {
      return NextResponse.json({ error: "Pesan kosong." }, { status: 400 });
    }

    const groq = getGroqClient();
    const completion = await withGroqRetry(() =>
      withGroqUsage(
        GROQ_TEXT_MODEL,
        groq.chat.completions.create({
          model: GROQ_TEXT_MODEL,
          messages: [{ role: "system", content: systemPrompt(body.context ?? {}) }, ...history],
          temperature: 0.8,
          reasoning_effort: "low",
          max_completion_tokens: 600,
        })
      )
    );

    const raw = completion.choices[0]?.message?.content ?? "";
    const reply = raw
      .replace(/[*_`#>~|]/g, "")
      .replace(/\p{Extended_Pictographic}/gu, "")
      .replace(/\s+/g, " ")
      .trim();

    if (!reply) {
      return NextResponse.json({ error: "Kira lagi diam, coba ulangi ya." }, { status: 502 });
    }
    return NextResponse.json({ reply });
  } catch (err: unknown) {
    console.error("kira chat error:", err);
    const status = (err as { status?: number })?.status;
    return NextResponse.json(
      {
        error:
          status === 429
            ? "Server lagi ramai. Coba lagi beberapa detik lagi, ya."
            : "Koneksi ke Kira terputus. Coba lagi, ya.",
      },
      { status: status === 429 ? 429 : 500 }
    );
  }
}
