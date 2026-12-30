"use client";

import { useEffect, useState } from "react";
import { Flame, TrendingUp } from "lucide-react";
import Mascot3D, { type MascotMood } from "@/components/mascot/Mascot3D";
import { BRAND } from "@/lib/brand";

const LINES = [
  "Halo! Aku Kira. Yuk latihan bareng.",
  "Satu sesi cuma 10 menit, kok.",
  "Streak-mu aku jagain tiap hari.",
  "Salah itu wajar. Ada pembahasannya.",
];

export default function HeroMascot() {
  const [i, setI] = useState(0);
  const [mood, setMood] = useState<MascotMood>("wave");
  const [pulse, setPulse] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => setI((v) => (v + 1) % LINES.length), 4200);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="relative w-full max-w-[440px] mx-auto aspect-[4/5]">
      <div
        className="absolute inset-x-[6%] top-[14%] bottom-[4%] rounded-[44%_56%_48%_52%/55%_45%_55%_45%]"
        style={{ background: "radial-gradient(circle at 50% 60%, #fbd8bd 0%, #f6b98f 60%, #ef9d83 100%)" }}
      />
      <button
        type="button"
        aria-label={`Sapa ${BRAND.mascotName}`}
        className="absolute inset-0 cursor-pointer"
        onClick={() => {
          setMood("cheer");
          setPulse((p) => p + 1);
        }}
      >
        <Mascot3D className="absolute inset-0" framing="full" mood={mood} pulse={pulse} />
      </button>

      <div
        key={i}
        className="mascot-bubble absolute z-10 left-0 sm:-left-6 top-[2%] max-w-[190px] sm:max-w-[210px] px-4 py-3 text-sm text-ink pointer-events-none"
        style={{ borderRadius: "18px 18px 18px 6px" }}
      >
        {LINES[i]}
      </div>

      <div className="absolute z-10 right-0 sm:-right-4 top-[64%] sm:top-[38%] card px-3.5 py-2.5 flex items-center gap-2.5 anim-float pointer-events-none">
        <span className="w-8 h-8 rounded-full bg-gold-tint flex items-center justify-center">
          <Flame size={16} className="text-gold-ink" />
        </span>
        <span>
          <span className="block stat-num text-sm leading-none">12 hari</span>
          <span className="block text-[11px] text-ink-soft mt-1">streak latihan</span>
        </span>
      </div>

      <div
        className="absolute z-10 left-0 sm:-left-2 bottom-[4%] sm:bottom-[14%] card px-3.5 py-2.5 flex items-center gap-2.5 anim-float pointer-events-none"
        style={{ animationDelay: "1.2s" }}
      >
        <span className="w-8 h-8 rounded-full bg-pine-tint flex items-center justify-center">
          <TrendingUp size={16} className="text-pine" />
        </span>
        <span>
          <span className="block stat-num text-sm leading-none">Reading 87%</span>
          <span className="block text-[11px] text-ink-soft mt-1">naik 14% minggu ini</span>
        </span>
      </div>
    </div>
  );
}
