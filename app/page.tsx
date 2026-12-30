import Link from "next/link";
import {
  ArrowRight,
  BookOpenCheck,
  Headphones,
  Mic,
  Flame,
  Trophy,
  BadgeCheck,
  LineChart,
  Check,
  MessageCircle,
} from "lucide-react";
import Logo from "@/components/Logo";
import HeroMascot from "@/components/landing/HeroMascot";
import { BRAND } from "@/lib/brand";

export const metadata = {
  title: { absolute: `${BRAND.name} · Latihan TOEFL, IELTS, dan TOEIC tiap hari` },
  description: BRAND.description,
};

const exams = [
  { name: "TOEFL iBT", tagline: "Reading akademik, Listening kuliah, Speaking terpadu", color: "var(--pine)" },
  { name: "IELTS Academic", tagline: "Speaking 3 bagian, Reading dan Listening gaya IELTS", color: "var(--gold)" },
  { name: "TOEIC", tagline: "Email, memo, dan percakapan kantor sehari-hari", color: "var(--sky)" },
];

const features = [
  {
    icon: BookOpenCheck,
    title: "Ribuan soal Reading",
    desc: "Soal diacak tiap kali kamu latihan, jadi kamu nggak akan ketemu soal yang sama dua kali.",
  },
  {
    icon: Headphones,
    title: "Listening dengan suara asli",
    desc: "Dialog dan monolog dibacakan dengan suara pria dan wanita sesuai karakternya. Enak didengar, mirip tes sungguhan.",
  },
  {
    icon: Mic,
    title: "Speaking langsung dinilai",
    desc: "Rekam jawabanmu, dalam beberapa detik keluar skor, kelebihan, hal yang perlu diperbaiki, dan contoh jawaban.",
  },
  {
    icon: Flame,
    title: "Streak, XP, dan lencana",
    desc: "Tiap sesi dapat XP. Jaga streak harian, naik level, dan kumpulkan lencana. Bikin latihan jadi kebiasaan.",
  },
  {
    icon: BadgeCheck,
    title: "Mode Ujian bersertifikat",
    desc: "Simulasi ujian dengan waktu terbatas dan estimasi skor skala resmi: TOEFL 0-90, IELTS band 0-9, TOEIC 10-990.",
  },
  {
    icon: LineChart,
    title: "Progress yang kelihatan",
    desc: "Semua riwayat dan skor tersimpan di akunmu. Lihat bagian mana yang naik dan mana yang masih perlu dikejar.",
  },
];

const steps = [
  { n: "01", title: "Daftar gratis", desc: "Cukup email dan kata sandi. Nggak perlu kartu kredit." },
  { n: "02", title: "Pilih ujian", desc: "TOEFL, IELTS, atau TOEIC. Fokus ke Reading, Listening, atau Speaking." },
  { n: "03", title: "Latihan tiap hari", desc: "Kira bakal ngingetin kamu. Lihat skormu naik dari minggu ke minggu." },
];

const plans = [
  {
    name: "Free",
    price: "Rp0",
    period: "selamanya",
    desc: "Buat coba-coba dulu.",
    features: ["10 soal Reading per ujian", "10 soal Listening per ujian", "3 soal Speaking per ujian", "Streak, level, dan progress"],
    cta: "Mulai gratis",
    highlight: false,
  },
  {
    name: "Premium",
    price: "Rp40.000",
    period: "/bulan per ujian",
    desc: "Latihan sepuasnya untuk satu ujian.",
    features: ["Semua bank soal, tanpa batas", "Akses mode Ujian", "Sertifikat hasil skor"],
    cta: "Pilih Premium",
    highlight: false,
  },
  {
    name: "Ultimate",
    price: "Rp100.000",
    period: "/bulan",
    original: "Rp150.000",
    desc: "Semua ujian, semua fitur.",
    features: ["Premium TOEFL, IELTS, dan TOEIC", "Latihan tanpa batas ketiganya", "Mode Ujian dan sertifikat ketiganya"],
    cta: "Pilih Ultimate",
    highlight: true,
  },
];

const faqs = [
  {
    q: "Beneran gratis?",
    a: "Iya. Akun Free langsung bisa dipakai latihan Reading, Listening, dan Speaking. Kalau nanti butuh latihan tanpa batas atau mau ikut mode Ujian bersertifikat, tinggal upgrade.",
  },
  {
    q: "Sertifikatnya resmi dari ETS, IDP, atau British Council?",
    a: "Bukan. Skor dan sertifikat di sini adalah estimasi dari simulasi latihan, bukan skor resmi lembaga penyelenggara. Pakai untuk mengukur kesiapanmu sebelum tes yang sebenarnya.",
  },
  {
    q: "Gimana jawaban Speaking dinilai?",
    a: "Rekamanmu diubah jadi teks, lalu dinilai otomatis berdasarkan isi, kelancaran, dan tata bahasa sesuai rubrik tiap ujian. Hasilnya keluar beberapa detik setelah kamu selesai bicara.",
  },
  {
    q: "Cara upgrade paketnya gimana?",
    a: "Setelah daftar, buka halaman Paket lalu chat admin lewat WhatsApp. Setelah pembayaran dikonfirmasi, akunmu langsung diaktifkan.",
  },
];

export default function LandingPage() {
  return (
    <main className="min-h-screen bg-paper">
      <header className="sticky top-0 z-40 border-b border-rule/70 bg-paper/85 backdrop-blur">
        <div className="max-w-6xl mx-auto px-5 h-16 flex items-center justify-between">
          <Logo size={30} />
          <nav className="flex items-center gap-1 sm:gap-2">
            <Link href="#harga" className="hidden sm:inline text-sm font-medium text-ink-soft hover:text-ink px-3 py-2">
              Harga
            </Link>
            <Link href="/login" className="text-sm font-medium text-ink-soft hover:text-ink px-3 py-2">
              Masuk
            </Link>
            <Link href="/signup" className="btn btn-dark !py-2 !px-4">
              Daftar
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="max-w-6xl mx-auto px-5 pt-10 pb-16 sm:pt-16 sm:pb-24 grid lg:grid-cols-[1.05fr_1fr] gap-10 lg:gap-6 items-center">
          <div className="text-center lg:text-left anim-fade-up">
            <span className="tag tag-brand mb-5">TOEFL · IELTS · TOEIC</span>
            <h1 className="font-display text-[2.4rem] leading-[1.05] sm:text-6xl font-semibold tracking-tight text-ink">
              Skor impianmu,{" "}
              <span className="italic text-brand" style={{ fontVariationSettings: '"SOFT" 100' }}>
                dicicil
              </span>{" "}
              10 menit sehari.
            </h1>
            <p className="mt-5 text-ink-soft text-base sm:text-lg max-w-xl mx-auto lg:mx-0 leading-relaxed">
              Latihan Reading, Listening, dan Speaking dengan skor dan pembahasan instan. Ditemani
              Kira yang bakal ngingetin kamu tiap hari sampai latihan jadi kebiasaan.
            </p>
            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3">
              <Link href="/signup" className="btn btn-primary !px-6 !py-3.5 w-full sm:w-auto">
                Mulai latihan gratis <ArrowRight size={16} />
              </Link>
              <Link href="/login" className="btn btn-outline !px-6 !py-3.5 w-full sm:w-auto">
                Sudah punya akun
              </Link>
            </div>
            <p className="mt-4 text-xs text-ink-faint">Tanpa kartu kredit. Bisa langsung latihan.</p>
          </div>

          <HeroMascot />
        </div>
      </section>

      {/* Exams */}
      <section className="max-w-6xl mx-auto px-5 -mt-4 pb-16">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {exams.map((e) => (
            <div key={e.name} className="card p-5 flex gap-3.5 items-start">
              <span className="w-1.5 self-stretch rounded-full" style={{ background: e.color }} />
              <div>
                <p className="font-semibold text-ink">{e.name}</p>
                <p className="text-sm text-ink-soft mt-1">{e.tagline}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="bg-surface border-y border-rule">
        <div className="max-w-6xl mx-auto px-5 py-16 sm:py-24">
          <div className="max-w-2xl mb-12">
            <p className="text-brand-dark text-sm font-semibold">Isinya apa aja?</p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-ink mt-2 leading-tight">
              Semua yang kamu perlu buat naikin skor, di satu tempat.
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-10 gap-y-10">
            {features.map((f) => (
              <div key={f.title}>
                <div className="w-11 h-11 rounded-2xl bg-peach-tint flex items-center justify-center mb-4">
                  <f.icon size={20} className="text-brand-dark" />
                </div>
                <h3 className="font-semibold text-ink mb-1.5">{f.title}</h3>
                <p className="text-sm text-ink-soft leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Habit */}
      <section className="max-w-6xl mx-auto px-5 py-16 sm:py-24 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
        <div>
          <p className="text-gold-ink text-sm font-semibold">Biar nggak berhenti di tengah jalan</p>
          <h2 className="font-display text-3xl sm:text-4xl font-semibold text-ink mt-2 mb-4 leading-tight">
            Belajar bahasa Inggris yang bikin nagih.
          </h2>
          <p className="text-ink-soft mb-6 leading-relaxed">
            Masalah terbesar persiapan tes biasanya bukan materinya, tapi konsistensinya. Makanya tiap
            sesi kasih XP, streak harian kamu dijaga, dan Kira bakal nyapa kalau kamu mulai bolos.
          </p>
          <ul className="space-y-3">
            {[
              "Pengingat harian dari Kira biar streak nggak putus",
              "Level dan XP dari setiap sesi yang kamu selesaikan",
              "Lencana pencapaian yang bisa dikoleksi",
            ].map((t) => (
              <li key={t} className="flex items-start gap-2.5 text-sm text-ink">
                <span className="w-5 h-5 rounded-full bg-pine-tint flex items-center justify-center shrink-0 mt-0.5">
                  <Check size={12} className="text-pine" strokeWidth={3} />
                </span>
                {t}
              </li>
            ))}
          </ul>
        </div>

        <div className="card p-6 sm:p-7 shadow-[var(--shadow-md)]">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-semibold text-ink">Level 7</span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-gold-tint px-3 py-1 text-xs font-semibold text-gold-ink">
              <Flame size={13} /> 12 hari
            </span>
          </div>
          <div className="h-2.5 rounded-full bg-rule overflow-hidden mb-1.5">
            <div className="h-full w-2/3 bg-brand rounded-full" />
          </div>
          <p className="text-xs text-ink-faint mb-6">146 XP lagi ke Level 8</p>
          <div className="grid grid-cols-2 gap-3">
            {[
              { t: "Seminggu Penuh", d: "Latihan 7 hari berturut-turut" },
              { t: "Percaya Diri", d: "5 sesi Speaking selesai" },
            ].map((b) => (
              <div key={b.t} className="rounded-xl border border-gold/40 bg-gold-tint p-3 flex items-start gap-2.5">
                <Trophy size={17} className="text-gold-ink mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-semibold leading-tight text-ink">{b.t}</p>
                  <p className="text-xs text-ink-soft mt-0.5">{b.d}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 rounded-xl bg-paper border border-rule p-3 flex gap-2.5 items-start">
            <MessageCircle size={16} className="text-brand mt-0.5 shrink-0" />
            <p className="text-xs text-ink-soft leading-relaxed">
              <span className="font-semibold text-ink">Kira:</span> Tinggal 146 XP lagi ke Level 8. Satu
              sesi Reading juga cukup, lho.
            </p>
          </div>
        </div>
      </section>

      {/* Steps */}
      <section className="bg-surface border-y border-rule">
        <div className="max-w-5xl mx-auto px-5 py-16 sm:py-20">
          <h2 className="font-display text-3xl sm:text-4xl font-semibold text-ink mb-10 text-center">
            Mulainya gampang.
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-8">
            {steps.map((s) => (
              <div key={s.n} className="text-center sm:text-left">
                <p className="font-display text-4xl text-brand font-semibold mb-2">{s.n}</p>
                <h3 className="font-semibold text-ink mb-1.5">{s.title}</h3>
                <p className="text-sm text-ink-soft">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="harga" className="max-w-6xl mx-auto px-5 py-16 sm:py-24 scroll-mt-16">
        <div className="text-center max-w-xl mx-auto mb-12">
          <h2 className="font-display text-3xl sm:text-4xl font-semibold text-ink">Harga yang masuk akal.</h2>
          <p className="text-ink-soft mt-3">Coba gratis dulu, upgrade kalau memang cocok.</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 max-w-4xl mx-auto">
          {plans.map((p) => (
            <div
              key={p.name}
              className={`rounded-[22px] p-6 flex flex-col relative ${
                p.highlight ? "bg-ink text-white shadow-[var(--shadow-lg)]" : "bg-surface border border-rule"
              }`}
            >
              {p.highlight && (
                <span className="absolute -top-3 left-6 bg-peach text-ink text-xs font-bold px-3 py-1 rounded-full">
                  Paling hemat
                </span>
              )}
              <h3 className={`font-semibold ${p.highlight ? "text-white" : "text-ink"}`}>{p.name}</h3>
              <div className="mt-2 mb-1 flex items-baseline gap-1.5 flex-wrap">
                <span className="font-display text-3xl font-semibold">{p.price}</span>
                <span className={`text-xs ${p.highlight ? "text-white/60" : "text-ink-faint"}`}>{p.period}</span>
                {p.original && <span className="text-xs line-through text-white/50">{p.original}</span>}
              </div>
              <p className={`text-xs mb-5 ${p.highlight ? "text-white/70" : "text-ink-soft"}`}>{p.desc}</p>
              <ul className="space-y-2.5 mb-6 flex-1">
                {p.features.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-sm">
                    <Check size={15} className={`shrink-0 mt-0.5 ${p.highlight ? "text-peach" : "text-pine"}`} />
                    <span className={p.highlight ? "text-white/90" : "text-ink"}>{f}</span>
                  </li>
                ))}
              </ul>
              <Link href="/signup" className={`btn w-full ${p.highlight ? "btn-primary" : "btn-outline"}`}>
                {p.cta}
              </Link>
            </div>
          ))}
        </div>
        <p className="text-center text-xs text-ink-faint mt-6">
          Upgrade lewat admin di WhatsApp. Cepat dan tanpa ribet.
        </p>
      </section>

      {/* FAQ */}
      <section className="max-w-3xl mx-auto px-5 pb-16 sm:pb-24">
        <h2 className="font-display text-3xl sm:text-4xl font-semibold text-ink text-center mb-10">
          Yang sering ditanyain
        </h2>
        <div className="space-y-3">
          {faqs.map((f) => (
            <details key={f.q} className="group card p-4 sm:p-5">
              <summary className="font-semibold text-ink cursor-pointer list-none flex items-center justify-between gap-4">
                {f.q}
                <span className="text-ink-faint text-xl leading-none group-open:rotate-45 transition shrink-0">+</span>
              </summary>
              <p className="text-sm text-ink-soft mt-3 leading-relaxed">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* Final CTA */}
      <section className="px-5 pb-16">
        <div className="max-w-5xl mx-auto rounded-[32px] bg-ink text-white px-6 py-14 sm:py-16 text-center relative overflow-hidden">
          <div
            className="absolute -right-24 -top-24 w-72 h-72 rounded-full opacity-30"
            style={{ background: "radial-gradient(circle, #f6b98f 0%, transparent 70%)" }}
          />
          <h2 className="font-display text-3xl sm:text-4xl font-semibold mb-3 relative">
            Mulai hari ini, lihat bedanya bulan depan.
          </h2>
          <p className="text-white/70 mb-8 relative">Daftar gratis dan kerjakan sesi pertamamu sekarang.</p>
          <Link href="/signup" className="btn btn-primary !px-7 !py-3.5 relative">
            Daftar gratis <ArrowRight size={16} />
          </Link>
        </div>
      </section>

      <footer className="border-t border-rule">
        <div className="max-w-6xl mx-auto px-5 py-8 flex flex-col sm:flex-row items-center justify-between gap-3">
          <Logo size={24} />
          <p className="text-xs text-ink-faint text-center sm:text-right max-w-md">
            © {new Date().getFullYear()} {BRAND.name}. Skor di aplikasi ini adalah estimasi dari simulasi
            latihan, bukan skor resmi ETS, IDP, atau British Council.
          </p>
        </div>
      </footer>
    </main>
  );
}
