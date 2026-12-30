"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Flame, X, Zap } from "lucide-react";
import Mascot3D from "./Mascot3D";
import type { Nudge } from "@/lib/motivation";

const CONFETTI_COLORS = ["#e0573f", "#f6b98f", "#2b8f7f", "#1d2a44", "#d9961f"];

// Deterministic pseudo-random so renders stay pure.
function rand(n: number) {
  const x = Math.sin(n * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

const PIECES = Array.from({ length: 28 }, (_, i) => ({
  left: rand(i + 1) * 100,
  delay: rand(i + 101) * 0.35,
  dx: (rand(i + 201) - 0.5) * 120,
  rot: 360 + rand(i + 301) * 540,
  color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
}));

function Confetti() {
  const pieces = PIECES;
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {pieces.map((p, i) => (
        <span
          key={i}
          className="confetti-piece"
          style={{
            left: `${p.left}%`,
            background: p.color,
            animationDelay: `${p.delay}s`,
            ["--dx" as string]: `${p.dx}px`,
            ["--rot" as string]: `${p.rot}deg`,
          }}
        />
      ))}
    </div>
  );
}

type Props = {
  nudge: Nudge;
  streak: number;
  xpToNext: number;
  level: number;
  onPrimary: () => void;
  onClose: () => void;
  onSnooze?: () => void;
};

export default function MotivationModal({
  nudge,
  streak,
  xpToNext,
  level,
  onPrimary,
  onClose,
  onSnooze,
}: Props) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  const primaryClass = "btn btn-primary w-full !py-3";

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="motivation-title"
    >
      <button
        aria-label="Tutup"
        onClick={onClose}
        className="absolute inset-0 bg-[rgba(29,42,68,0.45)] backdrop-blur-[2px] anim-fade-in cursor-default"
      />

      <div className="motivation-sheet relative w-full sm:max-w-sm bg-surface rounded-t-[28px] sm:rounded-[28px] shadow-[var(--shadow-lg)] overflow-hidden pb-[env(safe-area-inset-bottom)]">
        <button
          onClick={onClose}
          aria-label="Tutup"
          className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-surface/80 backdrop-blur flex items-center justify-center text-ink-soft hover:text-ink"
        >
          <X size={16} />
        </button>

        <div className="mascot-stage relative h-56 sm:h-60">
          {nudge.celebrate && <Confetti />}
          <Mascot3D
            className="absolute inset-0"
            framing="full"
            mood={nudge.celebrate ? "cheer" : "wave"}
            followPointer
          />
        </div>

        <div className="px-6 pt-1 pb-6">
          <h2 id="motivation-title" className="font-display text-[1.6rem] leading-tight font-semibold text-ink">
            {nudge.title}
          </h2>
          <p className="text-sm text-ink-soft mt-2 leading-relaxed">{nudge.body}</p>

          {(streak > 0 || nudge.kind !== "intro") && (
            <div className="flex gap-2 mt-4">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-gold-tint text-gold-ink px-3 py-1 text-xs font-semibold">
                <Flame size={13} /> {streak} hari
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-tint text-brand-dark px-3 py-1 text-xs font-semibold">
                <Zap size={13} /> {xpToNext} XP ke Lv {level + 1}
              </span>
            </div>
          )}

          <div className="mt-5 flex flex-col gap-2">
            {nudge.href ? (
              <Link href={nudge.href} onClick={onPrimary} className={primaryClass}>
                {nudge.cta}
              </Link>
            ) : (
              <button onClick={onPrimary} className={primaryClass}>
                {nudge.cta}
              </button>
            )}
            <button onClick={onClose} className="btn btn-ghost w-full">
              Nanti dulu
            </button>
          </div>

          {onSnooze && (
            <button
              onClick={onSnooze}
              className="block mx-auto mt-2 text-[11px] text-ink-faint hover:text-ink-soft underline underline-offset-2"
            >
              Jangan ingatkan lagi hari ini
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
