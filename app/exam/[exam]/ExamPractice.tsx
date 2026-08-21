"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ExamType,
  SectionType,
  Difficulty,
  EXAM_LABELS,
  SECTION_LABELS,
  DIFFICULTY_LABELS,
} from "@/lib/examConfig";
import { addHistoryRecord } from "@/lib/history";
import McqQuestions, { McqQuestion } from "@/components/McqQuestions";
import DialoguePlayer from "@/components/DialoguePlayer";
import SpeakingSession, { SpeakingTask } from "@/components/SpeakingSession";
import SessionHistory from "@/components/SessionHistory";
import { ArrowLeft, Loader2, Sparkles, BarChart3 } from "lucide-react";

interface ReadingData {
  title: string;
  passage: string;
  questions: McqQuestion[];
}

interface ListeningData {
  title: string;
  turns: { speaker: string; text: string }[];
  questions: McqQuestion[];
}

type GeneratedData = ReadingData | ListeningData | SpeakingTask;

const sections: SectionType[] = ["reading", "listening", "speaking"];
const difficulties: Difficulty[] = ["beginner", "intermediate", "advanced"];

type TabType = SectionType | "history";

export default function ExamPractice({ exam }: { exam: ExamType }) {
  const [tab, setTab] = useState<TabType>("reading");
  const [difficulty, setDifficulty] = useState<Difficulty>("intermediate");
  const [data, setData] = useState<GeneratedData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isHistoryTab = tab === "history";
  const section = isHistoryTab ? null : (tab as SectionType);

  async function handleGenerate() {
    if (!section) return;
    setLoading(true);
    setError(null);
    setData(null);
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ exam, section, difficulty }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal generate soal.");
      setData(json.data);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  function changeTab(t: TabType) {
    setTab(t);
    setData(null);
    setError(null);
  }

  return (
    <main className="min-h-screen bg-neutral-50">
      <div className="max-w-3xl mx-auto px-6 py-10">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm text-neutral-500 hover:text-neutral-800 mb-6"
        >
          <ArrowLeft size={16} /> Kembali
        </Link>

        <h1 className="text-3xl font-bold text-neutral-900 mb-1">{EXAM_LABELS[exam]}</h1>
        <p className="text-neutral-500 mb-6">Latihan soal otomatis dengan bantuan AI</p>

        {/* Tabs: sections + history */}
        <div className="flex gap-2 mb-4 flex-wrap">
          {sections.map((s) => (
            <button
              key={s}
              onClick={() => changeTab(s)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition border ${
                tab === s
                  ? "bg-neutral-900 text-white border-neutral-900"
                  : "bg-white text-neutral-600 border-neutral-200 hover:border-neutral-400"
              }`}
            >
              {SECTION_LABELS[s]}
            </button>
          ))}
          <button
            onClick={() => changeTab("history")}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-medium transition border ${
              tab === "history"
                ? "bg-indigo-600 text-white border-indigo-600"
                : "bg-white text-indigo-600 border-indigo-200 hover:border-indigo-400"
            }`}
          >
            <BarChart3 size={15} /> Riwayat & Progress
          </button>
        </div>

        {isHistoryTab ? (
          <SessionHistory exam={exam} />
        ) : (
          <>
            {/* Difficulty + generate */}
            <div className="flex flex-wrap items-center gap-3 mb-8">
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as Difficulty)}
                className="rounded-lg border border-neutral-200 px-3 py-2 text-sm bg-white"
              >
                {difficulties.map((d) => (
                  <option key={d} value={d}>
                    {DIFFICULTY_LABELS[d]}
                  </option>
                ))}
              </select>

              <button
                onClick={handleGenerate}
                disabled={loading}
                className="flex items-center gap-2 rounded-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white px-5 py-2.5 font-medium transition"
              >
                {loading ? (
                  <Loader2 size={18} className="animate-spin" />
                ) : (
                  <Sparkles size={18} />
                )}
                {loading ? "Membuat soal..." : "Generate Soal Baru"}
              </button>
            </div>

            {error && (
              <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg p-3 mb-6">
                {error}
              </p>
            )}

            {!data && !loading && section && (
              <p className="text-neutral-400 text-sm">
                Klik &ldquo;Generate Soal Baru&rdquo; untuk membuat soal{" "}
                {SECTION_LABELS[section].toLowerCase()}.
              </p>
            )}

            {data && section === "reading" && (
              <ReadingView
                data={data as ReadingData}
                exam={exam}
                difficulty={difficulty}
              />
            )}
            {data && section === "listening" && (
              <ListeningView
                data={data as ListeningData}
                exam={exam}
                difficulty={difficulty}
              />
            )}
            {data && section === "speaking" && (
              <SpeakingSession exam={exam} difficulty={difficulty} task={data as SpeakingTask} />
            )}
          </>
        )}
      </div>
    </main>
  );
}

function ReadingView({
  data,
  exam,
  difficulty,
}: {
  data: ReadingData;
  exam: ExamType;
  difficulty: Difficulty;
}) {
  return (
    <div>
      <h2 className="text-xl font-semibold mb-3">{data.title}</h2>
      <div className="rounded-xl border border-neutral-200 bg-white p-4 leading-relaxed whitespace-pre-wrap">
        {data.passage}
      </div>
      <McqQuestions
        questions={data.questions}
        onComplete={(correct, total) =>
          addHistoryRecord(exam, {
            section: "reading",
            difficulty,
            title: data.title,
            correct,
            total,
          })
        }
      />
    </div>
  );
}

function ListeningView({
  data,
  exam,
  difficulty,
}: {
  data: ListeningData;
  exam: ExamType;
  difficulty: Difficulty;
}) {
  return (
    <div>
      <h2 className="text-xl font-semibold mb-3">{data.title}</h2>
      <div className="rounded-xl border border-neutral-200 bg-white p-4">
        <DialoguePlayer turns={data.turns} />
      </div>
      <McqQuestions
        questions={data.questions}
        onComplete={(correct, total) =>
          addHistoryRecord(exam, {
            section: "listening",
            difficulty,
            title: data.title,
            correct,
            total,
          })
        }
      />
    </div>
  );
}
