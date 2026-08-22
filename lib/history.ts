"use client";

import { ExamType, SectionType, Difficulty } from "./examConfig";

export interface HistoryRecord {
  id: string;
  timestamp: number;
  section: SectionType;
  difficulty: Difficulty;
  title?: string;
  // Reading & listening (MCQ) results
  correct?: number;
  total?: number;
  // Speaking result, normalized 0-100 for chart-ability
  speakingScore?: number;
  speakingScale?: string;
}

const KEY_PREFIX = "examai:history:";

export function getHistory(exam: ExamType): HistoryRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY_PREFIX + exam);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as HistoryRecord[]) : [];
  } catch {
    return [];
  }
}

export interface MergedHistoryRecord extends HistoryRecord {
  exam: ExamType;
}

const ALL_EXAMS: ExamType[] = ["toefl", "ielts", "toeic"];

/** Combined history across TOEFL, IELTS, and TOEIC — used by the dashboard & progress page. */
export function getAllHistory(): MergedHistoryRecord[] {
  return ALL_EXAMS.flatMap((exam) => getHistory(exam).map((r) => ({ ...r, exam })));
}

export function addHistoryRecord(
  exam: ExamType,
  record: Omit<HistoryRecord, "id" | "timestamp">
): HistoryRecord | null {
  if (typeof window === "undefined") return null;
  const history = getHistory(exam);
  const newRecord: HistoryRecord = {
    ...record,
    id:
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    timestamp: Date.now(),
  };
  // Keep the last 200 sessions per exam to avoid unbounded localStorage growth.
  const updated = [...history, newRecord].slice(-200);
  window.localStorage.setItem(KEY_PREFIX + exam, JSON.stringify(updated));
  return newRecord;
}

export function clearHistory(exam: ExamType) {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(KEY_PREFIX + exam);
}
