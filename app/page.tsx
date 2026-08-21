import Link from "next/link";
import { EXAM_LABELS, ExamType } from "@/lib/examConfig";
import { BookOpenText, Headphones, Mic } from "lucide-react";

const exams: ExamType[] = ["toefl", "ielts", "toeic"];

const descriptions: Record<ExamType, string> = {
  toefl: "Persiapan akademik untuk kuliah di luar negeri (gaya Amerika).",
  ielts: "Persiapan akademik & imigrasi (gaya Inggris/Australia/Kanada).",
  toeic: "Persiapan bahasa Inggris untuk dunia kerja & bisnis.",
};

export default function Home() {
  return (
    <main className="min-h-screen bg-neutral-50">
      <div className="max-w-5xl mx-auto px-6 py-16">
        <div className="text-center mb-14">
          <h1 className="text-4xl font-bold tracking-tight text-neutral-900">
            Exam AI Generator
          </h1>
          <p className="text-neutral-500 mt-3 max-w-xl mx-auto">
            Latihan soal TOEFL, IELTS, dan TOEIC yang dibuat otomatis oleh AI —
            lengkap dengan Reading, Listening (Text-to-Speech), dan Speaking
            (Speech-to-Text) dengan penilaian instan.
          </p>
        </div>

        <div className="grid sm:grid-cols-3 gap-6">
          {exams.map((exam) => (
            <Link
              key={exam}
              href={`/exam/${exam}`}
              className="group rounded-2xl border border-neutral-200 bg-white p-6 hover:border-indigo-400 hover:shadow-lg transition flex flex-col gap-4"
            >
              <h2 className="text-xl font-semibold text-neutral-900 group-hover:text-indigo-600">
                {EXAM_LABELS[exam]}
              </h2>
              <p className="text-sm text-neutral-500">{descriptions[exam]}</p>
              <div className="flex gap-3 text-neutral-400 mt-auto pt-2">
                <BookOpenText size={18} />
                <Headphones size={18} />
                <Mic size={18} />
              </div>
            </Link>
          ))}
        </div>

        <p className="text-center text-xs text-neutral-400 mt-16">
          Ditenagai oleh Groq API (LLaMA 3.3, Whisper, PlayAI TTS)
        </p>
      </div>
    </main>
  );
}
