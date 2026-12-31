import type { ExamType, SectionType } from "./examConfig";

export const MASCOT_EVENTS = {
  sessionComplete: "skorin:session-complete",
  nextQuestion: "skorin:next-question",
  openCall: "skorin:open-call",
} as const;

export function emitOpenCall() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(MASCOT_EVENTS.openCall));
}

export interface SessionCompleteDetail {
  exam: ExamType;
  section: SectionType;
  score: number | null;
}

export function emitSessionComplete(detail: SessionCompleteDetail) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(MASCOT_EVENTS.sessionComplete, { detail }));
}

export function emitNextQuestion() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(MASCOT_EVENTS.nextQuestion));
}
