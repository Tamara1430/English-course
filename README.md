# Exam AI Generator — TOEFL, IELTS, TOEIC

Webapp gaya **e-course/aplikasi belajar** untuk latihan **TOEFL, IELTS, dan TOEIC** menggunakan AI (Groq API), dioptimalkan untuk dipakai sendiri lewat HP. Lengkap dengan:

- **Dashboard** — level & XP, streak harian, statistik cepat, aktivitas terbaru, achievement/badge
- **Menu Latihan** — pilih exam, lalu Reading (soal biasa), Listening (multi-speaker TTS), Speaking (STT + feedback AI)
- **Menu Progress** — grafik perkembangan skor per exam dari waktu ke waktu, dengan filter per exam
- **Bottom navigation** ala aplikasi mobile: Beranda / Latihan / Progress

Dibangun dengan **Next.js 16** (App Router) + **Tailwind CSS**, siap deploy ke **Vercel**.

## ⚠️ Penting soal API Key

**Jangan pernah** menaruh API key Groq langsung di kode atau meng-commit-nya ke Git.
- Untuk development lokal: taruh di file `.env.local` (sudah otomatis di-ignore oleh `.gitignore`)
- Untuk production: taruh sebagai **Environment Variable** di dashboard Vercel

Kalau kamu pernah menempel/share API key di tempat lain (chat, dokumen, dll), **generate ulang (rotate) key tersebut** di [console.groq.com/keys](https://console.groq.com/keys) supaya key lama tidak bisa dipakai orang lain.

## 1. Setup Lokal

```bash
# install dependencies
npm install

# salin env example lalu isi API key kamu
cp .env.example .env.local
```

Edit `.env.local`:

```
GROQ_API_KEY=gsk_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

Jalankan:

```bash
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000).

## 2. Push ke GitHub

```bash
git init
git add .
git commit -m "Initial commit: Exam AI Generator"
git branch -M main
git remote add origin https://github.com/USERNAME/NAMA-REPO.git
git push -u origin main
```

`.env.local` **tidak akan ikut ter-push** karena sudah ada di `.gitignore` — aman.

## 3. Deploy ke Vercel

1. Buka [vercel.com](https://vercel.com) → **Add New Project** → import repo GitHub kamu.
2. Saat konfigurasi, buka bagian **Environment Variables**, tambahkan:
   - `GROQ_API_KEY` = (API key Groq kamu)
3. Klik **Deploy**.
4. Setelah selesai, Vercel akan kasih domain gratis (`nama-project.vercel.app`). Kamu bisa tambahkan custom domain nanti di tab **Domains** pada project settings.

Setiap kali kamu push ke branch `main`, Vercel otomatis build & deploy ulang.

## Struktur Proyek

```
app/
  page.tsx                     → Dashboard: level/XP, streak, stats, aktivitas terbaru, badge
  layout.tsx                   → root layout, render BottomNav global
  latihan/page.tsx             → menu pilih exam (TOEFL/IELTS/TOEIC)
  progress/page.tsx            → progress gabungan lintas exam, dengan tab per exam
  exam/[exam]/page.tsx         → validasi tipe exam (toefl/ielts/toeic)
  exam/[exam]/ExamPractice.tsx → UI latihan: tab section (reading/listening/speaking)
  api/generate/route.ts        → generate soal (LLM Groq)
  api/tts/route.ts             → text-to-speech per giliran bicara (Groq Orpheus TTS)
  api/stt/route.ts             → speech-to-text (Groq Whisper)
  api/feedback/route.ts        → penilaian jawaban speaking (LLM Groq)
components/
  BottomNav.tsx                 → navigasi bawah ala mobile app (Beranda/Latihan/Progress)
  McqQuestions.tsx               → render soal pilihan ganda + skor
  DialoguePlayer.tsx             → putar percakapan listening, 1 suara TTS berbeda per speaker
  AudioRecorder.tsx              → rekam mic → kirim ke STT
  SpeakingSession.tsx            → alur speaking lengkap + feedback AI
  SessionHistory.tsx             → grafik & daftar riwayat sesi (dipakai di halaman Progress)
lib/
  examConfig.ts                  → konfigurasi exam, section, model Groq
  groqClient.ts                  → inisialisasi Groq SDK client
  history.ts                     → simpan/ambil riwayat sesi di localStorage browser
  gamification.ts                → hitung streak, XP/level, dan achievement/badge
```

## Model Groq yang dipakai

Didefinisikan di `lib/examConfig.ts`, silakan ganti kalau ada model baru/lebih murah dari Groq:

- **Generate soal & feedback**: `openai/gpt-oss-120b`
- **Speech-to-Text**: `whisper-large-v3-turbo`
- **Text-to-Speech**: `canopylabs/orpheus-v1-english` (voice default `autumn`; pilihan lain: `diana`, `hannah`, `austin`, `daniel`, `troy`)

Groq cukup sering mempensiunkan model lama (misalnya `llama-3.3-70b-versatile` dan `playai-tts` sudah dipensiunkan per pertengahan 2026). Kalau suatu saat muncul error `model_not_found` atau `model_decommissioned`, cek daftar model aktif terbaru di [console.groq.com/docs/models](https://console.groq.com/docs/models) dan ganti string model-nya di `lib/examConfig.ts`.

**Catatan khusus TTS (Orpheus):** model `canopylabs/orpheus-v1-english` kadang mewajibkan kamu menyetujui term model tersebut dulu di [Groq Playground](https://console.groq.com/playground?model=canopylabs%2Forpheus-v1-english) sebelum bisa dipakai lewat API. Kalau fitur Listening error saat generate audio, coba buka link itu dan klik accept terlebih dulu.

## Catatan tentang Riwayat & Progress

Data histori sesi (skor Reading/Listening/Speaking, tanggal, tingkat kesulitan) disimpan di **localStorage browser**, per exam (TOEFL/IELTS/TOEIC terpisah). Artinya:
- Riwayat **tidak tersinkron** antar perangkat atau browser
- Kalau kamu clear data/cache browser, riwayat akan hilang
- Cocok untuk pemakaian personal; kalau nanti mau multi-device atau multi-user, riwayat perlu dipindah ke database (misalnya Vercel Postgres/Supabase) + sistem login

## Catatan Biaya & Rate Limit

Groq API punya rate limit & tier gratis terbatas. Kalau webapp ini akan dipakai publik dan trafiknya tinggi, pertimbangkan:
- Menambahkan rate-limiting per user/IP di API routes
- Cache soal yang sudah pernah digenerate (misalnya pakai database) supaya tidak generate ulang tiap kali
- Menambahkan autentikasi supaya API key tidak "dijebol" lewat pemakaian berlebihan
