"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import type { MascotMood, TalkState } from "./MascotCanvas";
import { LogoMark } from "@/components/Logo";

const MascotCanvas = dynamic(() => import("./MascotCanvas"), { ssr: false });

type Props = {
  mood?: MascotMood;
  pulse?: number;
  framing?: "full" | "bust" | "call";
  followPointer?: boolean;
  maxFps?: number;
  levelRef?: { current: number };
  talkRef?: { current: TalkState };
  className?: string;
};

export type { MascotMood, TalkState };

/** Lazy 3D mascot with a soft placeholder while loading and a 2D fallback. */
export default function Mascot3D({ className = "", ...props }: Props) {
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");

  return (
    <div className={className || "relative w-full h-full"}>
      {state !== "ready" && (
        <div className="absolute inset-0 flex items-center justify-center">
          {state === "loading" ? (
            <div className="w-1/2 aspect-square rounded-full bg-peach-tint animate-pulse" />
          ) : (
            <div className="w-1/2 max-w-24 aspect-square rounded-full bg-peach-tint flex items-center justify-center">
              <LogoMark size={36} />
            </div>
          )}
        </div>
      )}
      {state !== "failed" && (
        <MascotCanvas
          {...props}
          className="absolute inset-0"
          onReady={() => setState("ready")}
          onError={() => setState("failed")}
        />
      )}
    </div>
  );
}
