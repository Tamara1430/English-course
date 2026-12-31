"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { loadMascotTemplate } from "./loadMascot";

export type MascotMood = "idle" | "wave" | "cheer" | "nod" | "think";
export type TalkState = "off" | "listening" | "thinking" | "speaking";

type Props = {
  mood?: MascotMood;
  /** Bump this to replay the current mood animation. */
  pulse?: number;
  /** "full" shows the whole body, "bust" frames head and shoulders, "call" is a close videocall framing. */
  framing?: "full" | "bust" | "call";
  /** Live voice level 0..1 and conversation state, updated every frame by a parent. */
  levelRef?: { current: number };
  talkRef?: { current: TalkState };
  /** Follow the pointer with the head/body. */
  followPointer?: boolean;
  /** Frame cap; small docked mascots don't need 60fps. */
  maxFps?: number;
  className?: string;
  onReady?: () => void;
  onError?: () => void;
};

const MOOD_DURATION: Record<MascotMood, number> = {
  idle: 0,
  wave: 1.6,
  cheer: 1.5,
  nod: 1.1,
  think: 2.4,
};

function easeOutCubic(x: number) {
  return 1 - Math.pow(1 - x, 3);
}

function makeShadowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "rgba(29,42,68,0.35)");
  grad.addColorStop(0.6, "rgba(29,42,68,0.12)");
  grad.addColorStop(1, "rgba(29,42,68,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export default function MascotCanvas({
  mood = "idle",
  pulse = 0,
  framing = "full",
  levelRef,
  talkRef,
  followPointer = true,
  maxFps = 60,
  className = "",
  onReady,
  onError,
}: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const moodRef = useRef<{ mood: MascotMood; startedAt: number }>({ mood, startedAt: -1 });
  const [ready, setReady] = useState(false);

  const onReadyRef = useRef(onReady);
  const onErrorRef = useRef(onError);
  useEffect(() => {
    onReadyRef.current = onReady;
    onErrorRef.current = onError;
  });

  // Queue a mood change; the render loop picks it up on the next frame.
  useEffect(() => {
    moodRef.current = { mood, startedAt: -1 };
  }, [mood, pulse]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let disposed = false;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
    } catch {
      queueMicrotask(() => onErrorRef.current?.());
      return;
    }

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(framing === "bust" ? 24 : 26, 1, 0.05, 20);
    const target = new THREE.Vector3();
    if (framing === "bust") {
      camera.position.set(0, 0.8, 1.35);
      target.set(0, 0.74, 0);
    } else if (framing === "call") {
      camera.position.set(0, 0.58, 2.15);
      target.set(0, 0.5, 0);
    } else {
      camera.position.set(0, 0.6, 3.05);
      target.set(0, 0.48, 0);
    }
    camera.lookAt(target);

    scene.add(new THREE.HemisphereLight(0xfff3e8, 0x2a3350, 1.15));
    const key = new THREE.DirectionalLight(0xffffff, 1.5);
    key.position.set(1.4, 2.4, 2.2);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0xffc4a3, 1.3);
    rim.position.set(-2, 1.6, -1.6);
    scene.add(rim);

    const rig = new THREE.Group();
    scene.add(rig);

    let shadow: THREE.Mesh | null = null;
    if (framing === "full") {
      shadow = new THREE.Mesh(
        new THREE.PlaneGeometry(0.9, 0.9),
        new THREE.MeshBasicMaterial({ map: makeShadowTexture(), transparent: true, depthWrite: false })
      );
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.y = 0.001;
      scene.add(shadow);
    }

    const resize = () => {
      const { width, height } = host.getBoundingClientRect();
      if (!width || !height) return;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(host);

    // Pointer tracking, relative to the canvas center.
    const look = { x: 0, y: 0, tx: 0, ty: 0 };
    const onPointer = (e: PointerEvent) => {
      if (!followPointer) return;
      const r = host.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height * 0.35;
      look.tx = THREE.MathUtils.clamp((e.clientX - cx) / (window.innerWidth * 0.5), -1, 1);
      look.ty = THREE.MathUtils.clamp((e.clientY - cy) / (window.innerHeight * 0.5), -1, 1);
    };
    window.addEventListener("pointermove", onPointer, { passive: true });

    let visible = true;
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) kick();
    });
    io.observe(host);
    const onVisibility = () => {
      if (document.visibilityState === "visible") kick();
    };
    document.addEventListener("visibilitychange", onVisibility);

    const clock = new THREE.Clock();
    let raf = 0;
    let lastFrame = 0;
    const minDelta = 1 / maxFps;

    function animate(t: number) {
      const m = moodRef.current;
      if (m.startedAt < 0) m.startedAt = t;
      const dur = MOOD_DURATION[m.mood];
      const p = dur ? Math.min(1, (t - m.startedAt) / dur) : 0;
      if (dur && p >= 1 && m.mood !== "think") {
        moodRef.current = { mood: "idle", startedAt: t };
      }

      look.x += (look.tx - look.x) * 0.06;
      look.y += (look.ty - look.y) * 0.06;

      const breathe = Math.sin(t * 1.9);
      let y = reducedMotion ? 0 : breathe * 0.008;
      let rotY = reducedMotion ? 0 : Math.sin(t * 0.55) * 0.1;
      let rotX = 0;
      let rotZ = 0;
      let sy = 1 + (reducedMotion ? 0 : breathe * 0.006);

      rotY += look.x * 0.55;
      rotX += look.y * 0.12;

      if (!reducedMotion && dur) {
        const fade = 1 - p;
        switch (m.mood) {
          case "wave":
            rotZ += Math.sin(p * Math.PI * 5) * 0.11 * fade;
            y += Math.abs(Math.sin(p * Math.PI * 2)) * 0.03 * fade;
            break;
          case "cheer": {
            const hop = Math.abs(Math.sin(p * Math.PI * 2));
            y += hop * 0.16 * (1 - p * 0.4);
            sy *= 1 + (hop - 0.5) * 0.06 * fade;
            rotY += easeOutCubic(p) * Math.PI * 2;
            break;
          }
          case "nod":
            rotX += Math.sin(p * Math.PI * 3) * 0.12 * fade;
            break;
          case "think":
            rotZ += 0.07 * Math.min(1, p * 4);
            rotY += Math.sin(t * 0.8) * 0.12;
            break;
        }
      }

      const talk = talkRef?.current ?? "off";
      const lvl = levelRef?.current ?? 0;
      let zLean = 0;
      if (!reducedMotion) {
        if (talk === "speaking") {
          y += lvl * 0.03;
          sy *= 1 + lvl * 0.025;
          rotY += Math.sin(t * 2.1) * 0.1 * (0.4 + lvl * 3);
          rotZ += Math.sin(t * 3.3) * 0.04 * (0.3 + lvl * 2);
          rotX += Math.sin(t * 5.2) * 0.03 * lvl * 2;
          zLean = lvl * 0.1;
        } else if (talk === "listening") {
          rotZ += 0.06;
          rotX += Math.sin(t * 2.4) * 0.02 + lvl * 0.06;
        } else if (talk === "thinking") {
          rotZ -= 0.07;
          rotY += Math.sin(t * 0.9) * 0.1;
          rotX -= 0.03;
        }
      }

      rig.position.y = y;
      rig.position.z = zLean;
      rig.rotation.set(rotX, rotY, rotZ);
      rig.scale.set(1 / Math.sqrt(sy), sy, 1 / Math.sqrt(sy));
      if (shadow) {
        const s = 1 - Math.min(0.45, y * 2.5);
        shadow.scale.setScalar(s);
        (shadow.material as THREE.MeshBasicMaterial).opacity = s;
      }
    }

    function frame() {
      raf = 0;
      if (disposed) return;
      const t = clock.getElapsedTime();
      if (t - lastFrame >= minDelta) {
        lastFrame = t;
        animate(t);
        renderer.render(scene, camera);
      }
      if (visible && document.visibilityState === "visible" && !reducedMotion) {
        raf = requestAnimationFrame(frame);
      }
    }

    function kick() {
      if (!raf && !disposed) raf = requestAnimationFrame(frame);
    }

    loadMascotTemplate()
      .then((template) => {
        if (disposed) return;
        rig.add(template.clone(true));
        setReady(true);
        onReadyRef.current?.();
        kick();
      })
      .catch(() => {
        if (disposed) return;
        onErrorRef.current?.();
      });

    // Reduced motion: re-render on pointer moves only.
    const onPointerStatic = () => reducedMotion && kick();
    window.addEventListener("pointermove", onPointerStatic, { passive: true });

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("pointermove", onPointerStatic);
      document.removeEventListener("visibilitychange", onVisibility);
      if (shadow) {
        shadow.geometry.dispose();
        const mat = shadow.material as THREE.MeshBasicMaterial;
        mat.map?.dispose();
        mat.dispose();
      }
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    };
  }, [framing, followPointer, maxFps, levelRef, talkRef]);

  return (
    <div
      ref={hostRef}
      className={className || "relative w-full h-full"}
      style={{ opacity: ready ? 1 : 0, transition: "opacity 0.5s ease" }}
      aria-hidden="true"
    />
  );
}
