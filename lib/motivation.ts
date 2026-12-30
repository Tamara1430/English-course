import type { MergedHistoryRecord } from "./history";
import { computeBadges, computeLevel, computeStreak, computeXP, sessionsToday } from "./gamification";
import type { ExamType, SectionType } from "./examConfig";

export interface LearnerContext {
  totalSessions: number;
  streak: number;
  todayCount: number;
  level: number;
  xpToNext: number;
  daysAway: number | null;
  lastExam: ExamType | null;
  badges: string[];
}

export function buildContext(history: MergedHistoryRecord[]): LearnerContext {
  const xp = computeXP(history);
  const { level, xpIntoLevel, xpForNextLevel } = computeLevel(xp);
  const latest = history.reduce<MergedHistoryRecord | null>(
    (acc, r) => (!acc || r.timestamp > acc.timestamp ? r : acc),
    null
  );
  let daysAway: number | null = null;
  if (latest) {
    const a = new Date(latest.timestamp);
    a.setHours(0, 0, 0, 0);
    const b = new Date();
    b.setHours(0, 0, 0, 0);
    daysAway = Math.round((b.getTime() - a.getTime()) / 86_400_000);
  }
  return {
    totalSessions: history.length,
    streak: computeStreak(history),
    todayCount: sessionsToday(history),
    level,
    xpToNext: xpForNextLevel - xpIntoLevel,
    daysAway,
    lastExam: latest?.exam ?? null,
    badges: computeBadges(history)
      .filter((b) => b.achieved)
      .map((b) => b.id),
  };
}

function pick<T>(list: readonly T[]): T {
  return list[Math.floor(Math.random() * list.length)];
}

export interface Nudge {
  kind: "intro" | "streak-risk" | "comeback" | "exit" | "level-up" | "streak-up" | "badge";
  title: string;
  body: string;
  cta: string;
  href?: string;
  /** Show confetti and a cheering mascot. */
  celebrate?: boolean;
}

export function practiceHref(ctx: LearnerContext) {
  return ctx.lastExam ? `/exam/${ctx.lastExam}` : "/latihan";
}

/** What to show the first time someone opens the app today, if anything. */
export function dailyNudge(ctx: LearnerContext, mascotName: string): Nudge | null {
  if (ctx.totalSessions === 0) {
    return {
      kind: "intro",
      title: `Halo, aku ${mascotName}!`,
      body: "Aku bakal nemenin kamu latihan TOEFL, IELTS, dan TOEIC di sini. Mulai satu sesi dulu aja, nanti aku bantu ingetin biar rutin.",
      cta: "Mulai sesi pertama",
      href: "/latihan",
    };
  }
  if (ctx.todayCount > 0) return null;

  if (ctx.daysAway !== null && ctx.daysAway >= 3) {
    return {
      kind: "comeback",
      title: pick(["Lama nggak ketemu!", "Kangen, nih.", "Akhirnya balik juga!"]),
      body: `Sudah ${ctx.daysAway} hari sejak latihan terakhirmu. Kemampuan bahasa memang cepat turun kalau didiamkan, tapi baliknya juga cepat. Pelan-pelan aja, satu sesi dulu.`,
      cta: "Mulai lagi",
      href: practiceHref(ctx),
    };
  }

  if (ctx.streak > 0) {
    return {
      kind: "streak-risk",
      title: `Streak ${ctx.streak} hari kamu belum aman`,
      body: pick([
        "Hari ini belum ada latihan. Satu sesi singkat sebelum tengah malam sudah cukup buat jaga streak.",
        `Sayang kalau ${ctx.streak} hari kemarin putus di sini. Cukup satu sesi, 10 menit juga beres.`,
      ]),
      cta: "Jaga streak",
      href: practiceHref(ctx),
    };
  }

  return null;
}

/** Light greeting shown in the speech bubble. */
export function greetingLine(ctx: LearnerContext): string {
  const h = new Date().getHours();
  const hello =
    h < 11 ? "Pagi!" : h < 15 ? "Siang!" : h < 18 ? "Sore!" : "Malam!";

  if (ctx.totalSessions === 0) return `${hello} Yuk, coba satu soal dulu.`;
  if (ctx.xpToNext <= 120) {
    return `${hello} Tinggal ${ctx.xpToNext} XP lagi ke Level ${ctx.level + 1}.`;
  }
  if (ctx.todayCount >= 3) {
    return pick([
      `Sudah ${ctx.todayCount} sesi hari ini. Kamu lagi on fire.`,
      `${ctx.todayCount} sesi hari ini. Istirahat juga penting, ya.`,
    ]);
  }
  if (ctx.todayCount > 0) {
    return pick([
      "Streak hari ini sudah aman. Satu sesi lagi buat bonus?",
      `Sudah ${ctx.todayCount} sesi hari ini. Satu lagi biar makin nempel.`,
      "Hari ini sudah latihan. Coba bagian yang paling jarang kamu kerjakan.",
    ]);
  }
  return pick([
    `${hello} Target hari ini cukup satu sesi. Sisanya bonus.`,
    `${hello} Mau mulai dari Reading, Listening, atau Speaking?`,
    `${hello} 10 menit latihan hari ini lebih baik daripada 2 jam minggu depan.`,
  ]);
}

const SECTION_NAME: Record<SectionType, string> = {
  reading: "Reading",
  listening: "Listening",
  speaking: "Speaking",
};

/** Reaction right after a practice session is finished. */
export function afterSessionLine(score: number | null, section: SectionType): string {
  if (score === null) {
    return `Sesi ${SECTION_NAME[section]} selesai. Lanjut satu lagi?`;
  }
  if (score >= 85) {
    return pick([
      `${score}%! Rapi banget. Lanjut soal berikutnya mumpung lagi panas?`,
      `Skor ${score}%, hampir sempurna. Pertahankan ritmenya.`,
      `Keren, ${score}%. Coba level yang sama sekali lagi buat memastikan.`,
    ]);
  }
  if (score >= 60) {
    return pick([
      `${score}%, lumayan solid. Cek pembahasan yang salah, biasanya poin tambahannya di situ.`,
      `Dapat ${score}%. Satu sesi lagi biar polanya makin kebaca.`,
      `${score}% itu modal bagus. Baca penjelasannya, lalu gas soal berikutnya.`,
    ]);
  }
  return pick([
    "Nggak apa-apa. Dari soal yang salah kamu justru belajar paling banyak. Baca pembahasannya dulu, ya.",
    "Skor bukan segalanya. Yang penting kamu muncul hari ini. Coba satu lagi, pasti lebih enak.",
    "Soal kali ini memang tricky. Pelajari penjelasannya, terus coba lagi.",
  ]);
}

/** Bigger moments that deserve the popup after a session. */
export function milestoneNudge(
  before: LearnerContext,
  after: LearnerContext,
  badgeLabels: Record<string, string>
): Nudge | null {
  if (after.level > before.level) {
    return {
      kind: "level-up",
      title: `Naik ke Level ${after.level}!`,
      body: "Hasil latihanmu mulai kelihatan. Kumpulkan XP lagi buat level berikutnya.",
      cta: "Lanjut latihan",
      celebrate: true,
    };
  }
  const newBadge = after.badges.find((b) => !before.badges.includes(b));
  if (newBadge) {
    return {
      kind: "badge",
      title: `Lencana baru: ${badgeLabels[newBadge] ?? "Pencapaian"}`,
      body: "Satu lagi masuk koleksi. Lihat semua lencanamu di Beranda.",
      cta: "Lanjut latihan",
      celebrate: true,
    };
  }
  if (before.todayCount === 0 && after.streak >= 2) {
    return {
      kind: "streak-up",
      title: `Streak ${after.streak} hari!`,
      body: "Streak hari ini sudah aman. Kalau masih ada waktu, satu sesi lagi bakal bikin materinya makin nempel.",
      cta: "Satu sesi lagi",
      celebrate: true,
    };
  }
  return null;
}

export function exitNudge(ctx: LearnerContext): Nudge | null {
  if (ctx.todayCount > 0 || ctx.totalSessions === 0) return null;
  return {
    kind: "exit",
    title: "Eh, sebentar...",
    body:
      ctx.streak > 0
        ? `Streak ${ctx.streak} hari kamu bakal putus kalau hari ini kosong. Satu soal aja sebelum pergi?`
        : "Hari ini belum latihan sama sekali. Satu soal aja sebelum pergi, lima menit juga cukup.",
    cta: "Oke, satu soal",
    href: practiceHref(ctx),
  };
}

export const STUDY_TIPS = [
  "Reading TOEFL: baca kalimat pertama tiap paragraf dulu. Ide utamanya sering ada di situ.",
  "Listening: catat kata kunci aja, jangan kalimat lengkap. Telingamu harus tetap ikut audio.",
  "IELTS Speaking: jawab, kasih alasan, kasih contoh. Tiga langkah itu bikin jawabanmu lebih panjang dan natural.",
  "TOEIC Part 7: baca pertanyaannya dulu, baru cari jawabannya di teks.",
  "Lihat soal yang sering kamu salahkan. Biasanya polanya sama terus.",
  "15 menit tiap hari lebih ampuh daripada 2 jam seminggu sekali.",
  "Speaking: jeda sebentar itu wajar. \"Well, let me think...\" lebih baik daripada diam.",
  "Ketemu kosakata baru? Pakai dalam satu kalimat hari ini juga biar nempel.",
  "Hati-hati sama pilihan jawaban yang terdengar benar tapi nggak disebut di teks.",
  "Coba shadowing: tiru audio Listening kalimat per kalimat. Bagus buat pelafalan dan intonasi.",
  "Kata penghubung seperti however, as a result, on the other hand bikin jawaban Speaking lebih terstruktur.",
  "Waktu mepet? Kerjakan yang gampang dulu, tandai yang susah, balik lagi nanti.",
  "Di Listening, perhatikan kata seperti but, actually, dan however. Jawabannya sering muncul setelahnya.",
  "Sebelum Speaking, tarik napas dan pikirkan 2 poin utama. Sisanya tinggal dikembangkan.",
] as const;

export function randomTip(exclude?: string) {
  const pool = STUDY_TIPS.filter((t) => t !== exclude);
  return pick(pool);
}
