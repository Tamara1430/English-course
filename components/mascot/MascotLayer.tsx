"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { usePathname, useRouter } from "next/navigation";
import { X, Phone } from "lucide-react";
import VideoCall from "./VideoCall";
import Mascot3D, { type MascotMood } from "./Mascot3D";
import MotivationModal from "./MotivationModal";
import { preloadMascot } from "./loadMascot";
import { getAllHistory } from "@/lib/history";
import { computeBadges } from "@/lib/gamification";
import {
  afterSessionLine,
  buildContext,
  dailyNudge,
  exitNudge,
  greetingLine,
  milestoneNudge,
  practiceHref,
  randomTip,
  type LearnerContext,
  type Nudge,
} from "@/lib/motivation";
import { MASCOT_EVENTS, emitNextQuestion, type SessionCompleteDetail } from "@/lib/mascotEvents";
import { BRAND } from "@/lib/brand";

type Bubble = {
  text: string;
  cta?: { label: string; action: () => void };
  ttl?: number;
};

const BADGE_LABELS = Object.fromEntries(computeBadges([]).map((b) => [b.id, b.label]));

const store = {
  today: () => new Date().toDateString(),
  get(key: string) {
    try {
      return localStorage.getItem(`skorin.${key}`);
    } catch {
      return null;
    }
  },
  set(key: string, value: string) {
    try {
      localStorage.setItem(`skorin.${key}`, value);
    } catch {}
  },
  session(key: string, value?: string) {
    try {
      if (value === undefined) return sessionStorage.getItem(`skorin.${key}`);
      sessionStorage.setItem(`skorin.${key}`, value);
    } catch {}
    return null;
  },
};

const dockListeners = new Set<() => void>();

function useDockHidden(): [boolean, (hidden: boolean) => void] {
  const hidden = useSyncExternalStore(
    (cb) => {
      dockListeners.add(cb);
      return () => dockListeners.delete(cb);
    },
    () => store.get("dockHidden") === "1",
    () => false
  );
  const set = useCallback((value: boolean) => {
    store.set("dockHidden", value ? "1" : "0");
    dockListeners.forEach((l) => l());
  }, []);
  return [hidden, set];
}

function isHiddenRoute(pathname: string) {
  return (
    pathname === "/" ||
    pathname.startsWith("/login") ||
    pathname.startsWith("/signup") ||
    pathname.startsWith("/pending") ||
    pathname.startsWith("/admin") ||
    /^\/ujian\/[^/]+$/.test(pathname)
  );
}

export default function MascotLayer() {
  const pathname = usePathname();
  const router = useRouter();
  const hiddenRoute = isHiddenRoute(pathname);

  const [ctx, setCtx] = useState<LearnerContext | null>(null);
  const ctxRef = useRef<LearnerContext | null>(null);
  const [bubble, setBubble] = useState<Bubble | null>(null);
  const [modal, setModal] = useState<Nudge | null>(null);
  const modalRef = useRef<Nudge | null>(null);
  const [mood, setMood] = useState<MascotMood>("idle");
  const [pulse, setPulse] = useState(0);
  const [dockHidden, setDockHidden] = useDockHidden();
  const [callOpen, setCallOpen] = useState(false);
  const lastTip = useRef<string | undefined>(undefined);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    ctxRef.current = ctx;
  }, [ctx]);
  useEffect(() => {
    modalRef.current = modal;
  }, [modal]);

  const later = useCallback((fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  }, []);

  useEffect(() => {
    const t = timers.current;
    return () => t.forEach(clearTimeout);
  }, []);

  const animate = useCallback((m: MascotMood) => {
    setMood(m);
    setPulse((p) => p + 1);
  }, []);

  const say = useCallback(
    (b: Bubble, m: MascotMood = "wave") => {
      setBubble(b);
      animate(m);
    },
    [animate]
  );

  // Auto-dismiss bubbles.
  useEffect(() => {
    if (!bubble?.ttl) return;
    const id = window.setTimeout(() => setBubble(null), bubble.ttl);
    return () => clearTimeout(id);
  }, [bubble]);

  const snoozedToday = () => store.get("snooze") === store.today();

  const openModal = useCallback((n: Nudge) => {
    if (modalRef.current) return;
    setBubble(null);
    setModal(n);
    store.session("lastModal", String(Date.now()));
  }, []);

  const refresh = useCallback(async () => {
    const history = await getAllHistory();
    const next = buildContext(history);
    setCtx(next);
    return next;
  }, []);

  // First load: fetch progress and decide whether to greet or nudge.
  const greeted = useRef(false);
  useEffect(() => {
    if (hiddenRoute || greeted.current) return;
    greeted.current = true;
    preloadMascot();

    refresh().then((c) => {
      const nudge = dailyNudge(c, BRAND.mascotName);
      const key = nudge?.kind === "intro" ? "intro" : `daily.${nudge?.kind}`;
      const seen = nudge?.kind === "intro" ? store.get(key) === "1" : store.get(key) === store.today();

      if (nudge && !seen && !snoozedToday()) {
        store.set(key, nudge.kind === "intro" ? "1" : store.today());
        later(() => openModal(nudge), 1200);
        return;
      }
      if (!store.session("greeted")) {
        store.session("greeted", "1");
        later(() => say({ text: greetingLine(c), ttl: 7000 }), 1000);
      }
    });
  }, [hiddenRoute, refresh, later, openModal, say]);

  // React to finished practice sessions.
  useEffect(() => {
    const onDone = async (e: Event) => {
      const { score, section } = (e as CustomEvent<SessionCompleteDetail>).detail;
      const before = ctxRef.current;
      const after = await refresh();
      const milestone = before ? milestoneNudge(before, after, BADGE_LABELS) : null;

      if (milestone) {
        later(() => openModal(milestone), 1400);
        return;
      }
      later(() => {
        say(
          {
            text: afterSessionLine(score, section),
            cta: { label: "Soal berikutnya", action: () => emitNextQuestion() },
            ttl: 14000,
          },
          score !== null && score >= 60 ? "cheer" : "nod"
        );
      }, 900);
    };
    window.addEventListener(MASCOT_EVENTS.sessionComplete, onDone);
    return () => window.removeEventListener(MASCOT_EVENTS.sessionComplete, onDone);
  }, [refresh, later, openModal, say]);

  // Open the call from anywhere in the app (dashboard card, dock button).
  useEffect(() => {
    const onOpen = () => {
      setBubble(null);
      setModal(null);
      setCallOpen(true);
      void refresh();
    };
    window.addEventListener(MASCOT_EVENTS.openCall, onOpen);
    return () => window.removeEventListener(MASCOT_EVENTS.openCall, onOpen);
  }, [refresh]);

  // Desktop exit intent: pointer leaves through the top of the window.
  useEffect(() => {
    if (hiddenRoute) return;
    if (!window.matchMedia("(pointer: fine)").matches) return;
    const onLeave = (e: MouseEvent) => {
      if (e.clientY > 0 || e.relatedTarget) return;
      const c = ctxRef.current;
      if (!c || modalRef.current || snoozedToday()) return;
      if (store.get("daily.exit") === store.today()) return;
      const last = Number(store.session("lastModal") ?? 0);
      if (Date.now() - last < 5 * 60_000) return;
      const n = exitNudge(c);
      if (!n) return;
      store.set("daily.exit", store.today());
      openModal(n);
    };
    document.documentElement.addEventListener("mouseleave", onLeave);
    return () => document.documentElement.removeEventListener("mouseleave", onLeave);
  }, [hiddenRoute, openModal]);

  // Welcome back after being away from the tab for a while.
  useEffect(() => {
    if (hiddenRoute) return;
    let hiddenAt = 0;
    const onVis = () => {
      if (document.visibilityState === "hidden") {
        hiddenAt = Date.now();
        return;
      }
      if (!hiddenAt || Date.now() - hiddenAt < 3 * 60_000) return;
      if (modalRef.current || store.session("welcomeBack")) return;
      store.session("welcomeBack", "1");
      const c = ctxRef.current;
      say({
        text:
          c && c.todayCount === 0
            ? "Balik lagi! Hari ini belum latihan, mau mulai sekarang?"
            : "Balik lagi! Lanjutkan yang tadi, yuk.",
        ttl: 8000,
      });
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [hiddenRoute, say]);

  // Certificate page deserves a little celebration.
  useEffect(() => {
    if (!/^\/ujian\/[^/]+\/sertifikat\//.test(pathname)) return;
    if (store.session(`cert.${pathname}`)) return;
    store.session(`cert.${pathname}`, "1");
    later(
      () => say({ text: "Selamat, sertifikatmu sudah jadi! Simpan baik-baik, terus kejar skor yang lebih tinggi.", ttl: 9000 }, "cheer"),
      800
    );
  }, [pathname, later, say]);

  const closeModal = useCallback(() => setModal(null), []);

  const handlePrimary = useCallback(() => {
    const n = modalRef.current;
    setModal(null);
    if (!n || n.href) return;
    if (pathname.startsWith("/exam/")) emitNextQuestion();
    else router.push(ctxRef.current ? practiceHref(ctxRef.current) : "/latihan");
  }, [pathname, router]);

  const snooze = useCallback(() => {
    store.set("snooze", store.today());
    setModal(null);
  }, []);

  function onMascotTap() {
    if (bubble) {
      setBubble(null);
      return;
    }
    const tip = randomTip(lastTip.current);
    lastTip.current = tip;
    say({ text: tip, ttl: 10000 }, "nod");
  }

  function hideDock() {
    setBubble(null);
    setDockHidden(true);
  }

  function showDock() {
    setDockHidden(false);
    say({ text: "Aku balik lagi! Ketuk aku kapan aja buat dapat tips.", ttl: 6000 });
  }

  if (hiddenRoute) return null;

  return (
    <>
      {callOpen && <VideoCall context={ctx} onClose={() => setCallOpen(false)} />}

      {modal && !callOpen && (
        <MotivationModal
          nudge={modal}
          streak={ctx?.streak ?? 0}
          xpToNext={ctx?.xpToNext ?? 0}
          level={ctx?.level ?? 1}
          onPrimary={handlePrimary}
          onClose={closeModal}
          onSnooze={modal.celebrate ? undefined : snooze}
        />
      )}

      {!modal && !callOpen && dockHidden && (
        <button
          onClick={showDock}
          className="fixed right-0 z-40 bottom-[calc(env(safe-area-inset-bottom)+6.5rem)] sm:bottom-8 rounded-l-full bg-surface border border-r-0 border-rule shadow-[var(--shadow-md)] pl-2.5 pr-2 py-1.5 text-[11px] font-semibold text-ink-soft hover:text-ink flex items-center gap-1.5"
        >
          <span className="w-2 h-2 rounded-full bg-brand" /> {BRAND.mascotName}
        </button>
      )}

      {!modal && !callOpen && !dockHidden && (
        <div className="fixed right-3 sm:right-6 z-40 bottom-[calc(env(safe-area-inset-bottom)+5.75rem)] sm:bottom-6 flex items-end gap-2 pointer-events-none">
          {bubble && (
            <div className="mascot-bubble pointer-events-auto max-w-[min(250px,calc(100vw-130px))] p-3.5 pr-8 mb-6">
              <button
                onClick={() => setBubble(null)}
                aria-label="Tutup pesan"
                className="absolute top-2 right-2 text-ink-faint hover:text-ink"
              >
                <X size={14} />
              </button>
              <p className="text-[11px] font-semibold text-brand-dark mb-0.5">{BRAND.mascotName}</p>
              <p className="text-[13px] leading-snug text-ink">{bubble.text}</p>
              {bubble.cta && (
                <button
                  onClick={() => {
                    bubble.cta!.action();
                    setBubble(null);
                  }}
                  className="btn btn-primary !py-1.5 !px-3.5 !text-xs mt-2.5"
                >
                  {bubble.cta.label}
                </button>
              )}
              <button
                onClick={hideDock}
                className="block text-[10.5px] text-ink-faint hover:text-ink-soft mt-2 underline underline-offset-2"
              >
                Sembunyikan {BRAND.mascotName}
              </button>
            </div>
          )}
          <div className="relative shrink-0">
            <button
              onClick={onMascotTap}
              aria-label={`${BRAND.mascotName}, ketuk untuk tips belajar`}
              className="pointer-events-auto relative block w-[78px] h-[78px] sm:w-[96px] sm:h-[96px] rounded-full overflow-hidden border-2 border-surface shadow-[var(--shadow-lg)] transition-transform hover:scale-105 active:scale-95"
              style={{ background: "radial-gradient(circle at 50% 70%, #fbd7bb 0%, #f6b98f 55%, #ee9a7f 100%)" }}
            >
              <Mascot3D className="absolute inset-0" framing="bust" mood={mood} pulse={pulse} maxFps={30} />
            </button>
            <button
              onClick={() => window.dispatchEvent(new CustomEvent(MASCOT_EVENTS.openCall))}
              aria-label={`Telepon ${BRAND.mascotName}`}
              title={`Telepon ${BRAND.mascotName}`}
              className="pointer-events-auto absolute -top-1 -left-1 w-9 h-9 rounded-full bg-pine text-white border-2 border-surface shadow-[var(--shadow-md)] flex items-center justify-center transition-transform hover:scale-110 active:scale-95 anim-glow"
            >
              <Phone size={16} />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
