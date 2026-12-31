"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Mic, PhoneOff, Loader2, Hand } from "lucide-react";
import Mascot3D, { type TalkState } from "./Mascot3D";
import { BRAND } from "@/lib/brand";
import type { LearnerContext } from "@/lib/motivation";

type Phase = "connecting" | "idle" | "listening" | "thinking" | "speaking";
type Msg = { role: "user" | "assistant"; content: string };

const STATUS: Record<Phase, string> = {
  connecting: "Menghubungkan...",
  idle: "Ketuk mic untuk bicara",
  listening: "Kira mendengarkan...",
  thinking: "Kira berpikir...",
  speaking: "Kira sedang bicara",
};

function rms(analyser: AnalyserNode, buf: Uint8Array<ArrayBuffer>) {
  analyser.getByteTimeDomainData(buf);
  let sum = 0;
  for (let i = 0; i < buf.length; i++) {
    const v = (buf[i] - 128) / 128;
    sum += v * v;
  }
  return Math.sqrt(sum / buf.length);
}

function fmt(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default function VideoCall({
  context,
  onClose,
}: {
  context: LearnerContext | null;
  onClose: () => void;
}) {
  const [phase, setPhase] = useState<Phase>("connecting");
  const [kiraText, setKiraText] = useState("");
  const [userText, setUserText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [seconds, setSeconds] = useState(0);

  const phaseRef = useRef<Phase>("connecting");
  const levelRef = useRef(0);
  const talkRef = useRef<TalkState>("off");
  const aliveRef = useRef(true);
  const historyRef = useRef<Msg[]>([]);
  const ctxRef = useRef(context);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const micRef = useRef<{ stream: MediaStream; analyser: AnalyserNode } | null>(null);
  const playRef = useRef<{ audio: HTMLAudioElement; analyser: AnalyserNode } | null>(null);
  const stopListenRef = useRef<(() => void) | null>(null);
  const endSpeechRef = useRef<(() => void) | null>(null);
  const fakeSpeechRef = useRef(false);

  const go = useCallback((p: Phase) => {
    phaseRef.current = p;
    talkRef.current = p === "idle" || p === "connecting" ? "off" : p;
    setPhase(p);
  }, []);

  // --- audio plumbing -------------------------------------------------------

  const ensureMic = useCallback(async () => {
    if (micRef.current) return micRef.current;
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
    });
    const ac = audioCtxRef.current!;
    const analyser = ac.createAnalyser();
    analyser.fftSize = 1024;
    ac.createMediaStreamSource(stream).connect(analyser);
    micRef.current = { stream, analyser };
    return micRef.current;
  }, []);

  const speakWithBrowser = useCallback(
    (text: string) =>
      new Promise<void>((resolve) => {
        const synth = window.speechSynthesis;
        if (!synth) {
          resolve();
          return;
        }
        const u = new SpeechSynthesisUtterance(text);
        const indo = /\b(aku|kamu|yang|dan|untuk|ini|itu|nggak|yuk|banget|kok)\b/i.test(text);
        u.lang = indo ? "id-ID" : "en-US";
        const FEMALE = /gadis|female|wanita|perempuan|ava|aria|jenny|zira|samantha|susan|hazel|karen|victoria|fiona|moira|tessa|google bahasa indonesia|google us english/i;
        const MALE = /\bmale\b|ardi|andika|david|mark|guy|daniel|george|james|richard|alex|fred|rishi|thomas/i;
        const pool = synth.getVoices().filter((v) => v.lang.toLowerCase().startsWith(u.lang.slice(0, 2).toLowerCase()));
        const voice =
          pool.find((v) => FEMALE.test(v.name) && !MALE.test(v.name)) ??
          pool.find((v) => !MALE.test(v.name));
        if (voice) u.voice = voice;
        // Slightly higher pitch keeps even a generic voice sounding feminine.
        u.pitch = 1.2;
        const done = () => {
          fakeSpeechRef.current = false;
          endSpeechRef.current = null;
          resolve();
        };
        u.onend = done;
        u.onerror = done;
        endSpeechRef.current = () => {
          synth.cancel();
          done();
        };
        fakeSpeechRef.current = true;
        go("speaking");
        synth.speak(u);
      }),
    [go]
  );

  const speak = useCallback(
    async (text: string) => {
      let blob: Blob;
      try {
        const res = await fetch("/api/kira/speak", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text }),
        });
        if (!res.ok) throw new Error("tts");
        blob = await res.blob();
      } catch {
        if (aliveRef.current) await speakWithBrowser(text);
        return;
      }
      if (!aliveRef.current) return;

      const { audio } = playRef.current!;
      const url = URL.createObjectURL(blob);
      audio.src = url;
      go("speaking");
      await new Promise<void>((resolve) => {
        const done = () => {
          audio.removeEventListener("ended", done);
          audio.removeEventListener("error", done);
          endSpeechRef.current = null;
          URL.revokeObjectURL(url);
          resolve();
        };
        endSpeechRef.current = () => {
          audio.pause();
          done();
        };
        audio.addEventListener("ended", done);
        audio.addEventListener("error", done);
        audio.play().catch(done);
      });
    },
    [go, speakWithBrowser]
  );

  // --- conversation turns ---------------------------------------------------

  const startListeningRef = useRef<() => Promise<void>>(async () => {});

  const kiraReply = useCallback(
    async (greet: boolean) => {
      go("thinking");
      try {
        const c = ctxRef.current;
        const res = await fetch("/api/kira/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            messages: historyRef.current,
            greet,
            context: c && {
              streak: c.streak,
              level: c.level,
              todayCount: c.todayCount,
              totalSessions: c.totalSessions,
              daysAway: c.daysAway,
              xpToNext: c.xpToNext,
              lastExam: c.lastExam,
            },
          }),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Kira tidak merespons.");
        if (!aliveRef.current) return;

        const reply = json.reply as string;
        historyRef.current.push({ role: "assistant", content: reply });
        setKiraText(reply);
        await speak(reply);
        if (!aliveRef.current) return;
        void startListeningRef.current();
      } catch (e) {
        if (!aliveRef.current) return;
        setError(e instanceof Error ? e.message : "Terjadi kesalahan.");
        go("idle");
      }
    },
    [go, speak]
  );

  const handleTurn = useCallback(
    async (blob: Blob, ext: string) => {
      go("thinking");
      try {
        const fd = new FormData();
        fd.append("audio", blob, `turn.${ext}`);
        fd.append("language", "auto");
        const res = await fetch("/api/stt", { method: "POST", body: fd });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Suaramu belum terbaca.");
        if (!aliveRef.current) return;

        const text = String(json.text ?? "").trim();
        if (text.length < 2) {
          void startListeningRef.current();
          return;
        }
        setUserText(text);
        historyRef.current.push({ role: "user", content: text });
        await kiraReply(false);
      } catch (e) {
        if (!aliveRef.current) return;
        setError(e instanceof Error ? e.message : "Terjadi kesalahan.");
        go("idle");
      }
    },
    [go, kiraReply]
  );

  const startListening = useCallback(async () => {
    if (!aliveRef.current) return;
    setError(null);
    let mic;
    try {
      mic = await ensureMic();
    } catch {
      setError("Mic tidak bisa diakses. Izinkan akses mikrofon di browser, lalu coba lagi.");
      go("idle");
      return;
    }
    if (!aliveRef.current) return;

    const mimeType = MediaRecorder.isTypeSupported("audio/webm") ? "audio/webm" : "audio/mp4";
    const rec = new MediaRecorder(mic.stream, { mimeType });
    const chunks: Blob[] = [];
    rec.ondataavailable = (e) => e.data.size > 0 && chunks.push(e.data);

    let heard = false;
    let lastVoice = 0;
    let stopped = false;
    const startedAt = performance.now();
    const buf = new Uint8Array(mic.analyser.fftSize);
    let floor = 0;
    let floorSamples = 0;

    const finish = () => {
      if (stopped) return;
      stopped = true;
      clearInterval(iv);
      stopListenRef.current = null;
      if (rec.state !== "inactive") rec.stop();
    };

    const iv = window.setInterval(() => {
      const now = performance.now();
      const v = rms(mic.analyser, buf);
      // Learn the room's noise level during the first 400ms.
      if (now - startedAt < 400) {
        floor = (floor * floorSamples + v) / (floorSamples + 1);
        floorSamples++;
        return;
      }
      const threshold = Math.max(0.03, floor * 3);
      if (v > threshold) {
        heard = true;
        lastVoice = now;
      }
      if (heard && now - lastVoice > 1300) finish();
      else if (!heard && now - startedAt > 12000) finish();
      else if (now - startedAt > 30000) finish();
    }, 80);

    rec.onstop = () => {
      if (!aliveRef.current) return;
      if (!heard) {
        go("idle");
        return;
      }
      void handleTurn(new Blob(chunks, { type: mimeType }), mimeType === "audio/webm" ? "webm" : "mp4");
    };

    stopListenRef.current = finish;
    rec.start();
    go("listening");
  }, [ensureMic, go, handleTurn]);

  useEffect(() => {
    startListeningRef.current = startListening;
  }, [startListening]);

  // --- lifecycle ------------------------------------------------------------

  useEffect(() => {
    aliveRef.current = true;
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ac = new AC();
    audioCtxRef.current = ac;
    void ac.resume();

    const audio = new Audio();
    const analyser = ac.createAnalyser();
    analyser.fftSize = 1024;
    ac.createMediaElementSource(audio).connect(analyser);
    analyser.connect(ac.destination);
    playRef.current = { audio, analyser };

    const prevOverflow = document.body.style.overflow;
    window.speechSynthesis?.getVoices(); // warm up the voice list
    document.body.style.overflow = "hidden";

    // Drive Kira's 3D motion from whichever side is currently talking.
    let raf = 0;
    const buf = new Uint8Array(1024);
    const loop = () => {
      const ph = phaseRef.current;
      let raw = 0;
      if (ph === "speaking") {
        raw = fakeSpeechRef.current ? 0.05 + 0.1 * Math.abs(Math.sin(performance.now() / 130)) : rms(analyser, buf);
      } else if (ph === "listening" && micRef.current) raw = rms(micRef.current.analyser, buf);
      levelRef.current += (Math.min(1, raw * 5) - levelRef.current) * 0.25;
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    const timer = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    const connect = window.setTimeout(() => void kiraReply(true), 1400);

    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);

    return () => {
      aliveRef.current = false;
      clearTimeout(connect);
      clearInterval(timer);
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      stopListenRef.current?.();
      endSpeechRef.current?.();
      window.speechSynthesis?.cancel();
      audio.pause();
      micRef.current?.stream.getTracks().forEach((t) => t.stop());
      micRef.current = null;
      void ac.close();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function onMic() {
    if (phase === "listening") stopListenRef.current?.();
    else if (phase === "speaking") {
      endSpeechRef.current?.();
      window.speechSynthesis?.cancel();
      void startListening();
    } else if (phase === "idle") void startListening();
  }

  const listening = phase === "listening";

  return (
    <div
      className="fixed inset-0 z-[70] flex flex-col text-white anim-fade-in"
      style={{ background: "#141b2d" }}
      role="dialog"
      aria-modal="true"
      aria-label={`Videocall dengan ${BRAND.mascotName}`}
    >
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(55% 45% at 50% 48%, rgba(246,185,143,0.38) 0%, rgba(224,87,63,0.12) 55%, transparent 80%)",
        }}
      />

      {/* Top bar */}
      <div className="relative z-10 flex items-center justify-between px-5 pt-[max(1rem,env(safe-area-inset-top))]">
        <div>
          <p className="font-display text-xl font-semibold leading-tight">{BRAND.mascotName}</p>
          <p className="text-xs text-white/60">Teman belajar Skorin</p>
        </div>
        <div className="flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium tabular-nums">
          <span className={`w-2 h-2 rounded-full ${phase === "connecting" ? "bg-gold" : "bg-pine"}`} />
          {phase === "connecting" ? "Menyambung" : fmt(seconds)}
        </div>
      </div>

      {/* Kira */}
      <div className="relative z-0 flex-1 min-h-0">
        <Mascot3D
          className="absolute inset-0"
          framing="call"
          levelRef={levelRef}
          talkRef={talkRef}
          followPointer
        />
        {phase === "connecting" && (
          <div className="absolute inset-0 flex items-end justify-center pb-6 pointer-events-none">
            <p className="text-sm text-white/70 flex items-center gap-2">
              <Loader2 size={15} className="animate-spin" /> Menghubungkan ke {BRAND.mascotName}...
            </p>
          </div>
        )}
      </div>

      {/* Captions + controls */}
      <div className="relative z-10 px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] flex flex-col items-center gap-3">
        <div className="w-full max-w-md min-h-[4.5rem] rounded-2xl bg-black/35 backdrop-blur px-4 py-3 text-center">
          {error ? (
            <p className="text-sm text-[#ffb4a6]">{error}</p>
          ) : (
            <>
              {kiraText && <p className="text-[15px] leading-snug text-white">{kiraText}</p>}
              {userText && phase !== "speaking" && (
                <p className="text-xs text-white/55 mt-1.5 italic">Kamu: &ldquo;{userText}&rdquo;</p>
              )}
              {!kiraText && !userText && (
                <p className="text-sm text-white/50">Kira akan menyapa sebentar lagi...</p>
              )}
            </>
          )}
        </div>

        <p className="text-xs text-white/60 flex items-center gap-1.5 h-4">
          {phase === "thinking" && <Loader2 size={12} className="animate-spin" />}
          {STATUS[phase]}
        </p>

        <div className="flex items-center gap-6">
          <button
            onClick={onMic}
            disabled={phase === "connecting" || phase === "thinking"}
            aria-label={listening ? "Selesai bicara" : phase === "speaking" ? "Potong Kira dan bicara" : "Mulai bicara"}
            className={`relative w-[68px] h-[68px] rounded-full flex items-center justify-center transition-transform active:scale-95 disabled:opacity-40 ${
              listening ? "bg-brand" : "bg-white text-ink"
            }`}
          >
            {listening && (
              <span className="absolute inset-0 rounded-full bg-brand/50 animate-ping" aria-hidden />
            )}
            {phase === "speaking" ? <Hand size={26} /> : <Mic size={26} className="relative" />}
          </button>

          <button
            onClick={onClose}
            aria-label="Akhiri panggilan"
            className="w-[68px] h-[68px] rounded-full bg-red flex items-center justify-center transition-transform active:scale-95"
          >
            <PhoneOff size={26} />
          </button>
        </div>
      </div>
    </div>
  );
}
