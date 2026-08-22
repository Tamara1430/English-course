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

export default function ExamPractice({ exam }: { exam: ExamType }) {
  const [section, setSection] = useState<SectionType>("reading");
  const [difficulty, setDifficulty] = useState<Difficulty>("intermediate");
  const [data, setData] = useState<GeneratedData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleGenerate() {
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

  function changeSection(s: SectionType) {
    setSection(s);
    setData(null);
    setError(null);
  }

  return (
    <main className="min-h-screen bg-neutral-50 pb-24">
      <div className="max-w-3xl mx-auto px-5 pt-8">
        <div className="flex items-center justify-between mb-4">
          <Link
            href="/latihan"
            className="inline-flex items-center gap-1.5 text-sm text-neutral-500 hover:text-neutral-800"
          >
            <ArrowLeft size={16} /> Kembali ke Latihan
          </Link>
          <Link
            href={`/progress?exam=${exam}`}
            className="inline-flex items-center gap-1.5 text-sm text-indigo-600 font-medium hover:text-indigo-800"
          >
            <BarChart3 size={16} /> Progress
          </Link>
        </div>

        <h1 className="text-2xl font-bold text-neutral-900 mb-1">{EXAM_LABELS[exam]}</h1>
        <p className="text-neutral-500 mb-6 text-sm">Latihan soal otomatis dengan bantuan AI</p>

        {/* Section tabs */}
        <div className="flex gap-2 mb-4 flex-wrap">
          {sections.map((s) => (
            <button
              key={s}
              onClick={() => changeSection(s)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition border ${
                section === s
                  ? "bg-neutral-900 text-white border-neutral-900"
                  : "bg-white text-neutral-600 border-neutral-200 hover:border-neutral-400"
              }`}
            >
              {SECTION_LABELS[s]}
            </button>
          ))}
        </div>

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
            {loading ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} />}
            {loading ? "Membuat soal..." : "Generate Soal Baru"}
          </button>
        </div>

        {error && (
          <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg p-3 mb-6">
            {error}
          </p>
        )}

        {!data && !loading && (
          <p className="text-neutral-400 text-sm">
            Klik &ldquo;Generate Soal Baru&rdquo; untuk membuat soal{" "}
            {SECTION_LABELS[section].toLowerCase()}.
          </p>
        )}

        {data && section === "reading" && (
          <ReadingView data={data as ReadingData} exam={exam} difficulty={difficulty} />
        )}
        {data && section === "listening" && (
          <ListeningView data={data as ListeningData} exam={exam} difficulty={difficulty} />
        )}
        {data && section === "speaking" && (
          <SpeakingSession exam={exam} difficulty={difficulty} task={data as SpeakingTask} />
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
