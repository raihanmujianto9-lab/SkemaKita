"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Clock,
  FileQuestion,
  Filter,
  GraduationCap,
  Search,
  Sparkles,
} from "lucide-react";
import { formatGradeLabel } from "@/lib/utils/grade";

export interface SubjectItem {
  id: string;
  name: string;
  slug?: string | null;
  colorHex?: string | null;
}

export interface MaterialItem {
  id: string;
  subjectId: string | null;
  subjectName: string;
  subjectColor?: string | null;
  chapterNumber?: number | null;
  title: string;
  grade: string | null;
  estimatedMinutes: number;
  summary: string;
}

export interface QuizItem {
  id: string;
  subjectId: string | null;
  subjectName: string;
  subjectColor?: string | null;
  title: string;
  grade: string | null;
  type: string;
  durationMinutes: number;
  questionCount: number | null;
}

interface MateriHubClientProps {
  subjects: SubjectItem[];
  materials: MaterialItem[];
  quizzes: QuizItem[];
  studentGrade?: "10" | "11" | "12" | null;
  initialSearch?: string;
  queryErrors?: string[];
}

const GRADE_FILTERS = [
  { id: "10", label: "Kelas 10" },
  { id: "11", label: "Kelas 11" },
  { id: "12", label: "Kelas 12" },
  { id: "Semua", label: "Semua" },
] as const;

function getQuizBadgeStyle(type: string): string {
  const normalized = type.toLowerCase();
  if (normalized.includes("try out") || normalized.includes("tryout")) {
    return "bg-red-50 text-secondary border-red-200";
  }
  if (normalized.includes("kuis")) {
    return "bg-amber-50 text-warning border-amber-200";
  }
  return "bg-primary-light text-primary border-blue-200";
}

export function MateriHubClient({
  subjects,
  materials,
  quizzes,
  studentGrade = null,
  initialSearch = "",
  queryErrors = [],
}: MateriHubClientProps) {
  const [activeTab, setActiveTab] = useState<"materi" | "latihan">("materi");
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>("all");
  const [selectedGrade, setSelectedGrade] = useState<string>(
    studentGrade ?? "Semua"
  );
  const [query, setQuery] = useState<string>(initialSearch);

  const effectiveGrade = selectedGrade;

  const filteredMaterials = useMemo(() => {
    return materials.filter((item) => {
      if (
        selectedSubjectId !== "all" &&
        item.subjectId !== selectedSubjectId
      ) {
        return false;
      }
      if (
        effectiveGrade !== "Semua" &&
        item.grade !== "semua" &&
        item.grade !== effectiveGrade
      ) {
        return false;
      }
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        return (
          item.title.toLowerCase().includes(q) ||
          item.subjectName.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [materials, selectedSubjectId, effectiveGrade, query]);

  const filteredQuizzes = useMemo(() => {
    return quizzes.filter((item) => {
      if (
        selectedSubjectId !== "all" &&
        item.subjectId !== selectedSubjectId
      ) {
        return false;
      }
      if (
        effectiveGrade !== "Semua" &&
        item.grade !== "semua" &&
        item.grade !== effectiveGrade
      ) {
        return false;
      }
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        return (
          item.title.toLowerCase().includes(q) ||
          item.subjectName.toLowerCase().includes(q) ||
          item.type.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [quizzes, selectedSubjectId, effectiveGrade, query]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-[26px] font-extrabold tracking-tight text-heading">
            Materi &amp; Latihan Soal
          </h1>
          <p className="mt-1 text-sm text-muted">
            Pelajari 9 mata pelajaran SMA dan uji pemahamanmu dengan latihan
            soal otomatis.
          </p>
        </div>

        {/* Main Tabs */}
        <div className="inline-flex rounded-xl border border-border bg-card p-1 self-start">
          <button
            type="button"
            onClick={() => setActiveTab("materi")}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition cursor-pointer ${
              activeTab === "materi"
                ? "bg-primary text-white shadow-xs"
                : "text-body hover:text-primary"
            }`}
          >
            <BookOpen className="h-4 w-4" />
            <span>Materi Pembelajaran</span>
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] ${
                activeTab === "materi"
                  ? "bg-white/20 text-white"
                  : "bg-slate-100 text-muted"
              }`}
            >
              {filteredMaterials.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("latihan")}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition cursor-pointer ${
              activeTab === "latihan"
                ? "bg-primary text-white shadow-xs"
                : "text-body hover:text-primary"
            }`}
          >
            <FileQuestion className="h-4 w-4" />
            <span>Latihan Soal</span>
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] ${
                activeTab === "latihan"
                  ? "bg-white/20 text-white"
                  : "bg-slate-100 text-muted"
              }`}
            >
              {filteredQuizzes.length}
            </span>
          </button>
        </div>
      </div>

      {/* Supabase Query Error Alert (if any) */}
      {queryErrors.length > 0 && (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-900 space-y-1"
        >
          <div className="flex items-center gap-2 font-bold text-error">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>Gagal memuat sebagian data:</span>
          </div>
          <ul className="list-disc pl-6 space-y-0.5">
            {queryErrors.map((err, i) => (
              <li key={i}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Filters Card */}
      <div className="rounded-2xl border border-border bg-card p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1 max-w-sm">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter judul materi atau kuis..."
              className="w-full rounded-xl border border-border bg-background py-2 pl-10 pr-4 text-sm text-heading placeholder:text-muted focus:border-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/15"
            />
          </div>

          {/* Grade Filter */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-muted mr-1">
              <GraduationCap className="h-4 w-4" />
              Kelas:
            </span>
            {GRADE_FILTERS.map((grade) => (
              <button
                key={grade.id}
                type="button"
                onClick={() => setSelectedGrade(grade.id)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                  selectedGrade === grade.id
                    ? "border-primary bg-primary text-white"
                    : "border-border bg-background text-body hover:bg-slate-50"
                }`}
              >
                {grade.label}
              </button>
            ))}
          </div>
        </div>

        {/* Subject Filter Pills */}
        <div className="pt-3 border-t border-border/70">
          <div className="flex items-center gap-1.5 text-xs font-bold text-muted mb-2.5">
            <Filter className="h-3.5 w-3.5" />
            <span>Mata Pelajaran ({subjects.length} Mapel)</span>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedSubjectId("all")}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                selectedSubjectId === "all"
                  ? "border-primary bg-primary-light text-primary font-bold"
                  : "border-border bg-background text-body hover:bg-slate-50"
              }`}
            >
              Semua Mapel
            </button>
            {subjects.map((subject) => (
              <button
                key={subject.id}
                type="button"
                onClick={() => setSelectedSubjectId(subject.id)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  selectedSubjectId === subject.id
                    ? "border-primary bg-primary-light text-primary font-bold"
                    : "border-border bg-background text-body hover:bg-slate-50"
                }`}
              >
                {subject.name}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Content Grid */}
      {activeTab === "materi" ? (
        filteredMaterials.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center">
            <BookOpen className="mx-auto h-10 w-10 text-muted/60" />
            <h2 className="mt-3 text-base font-bold text-heading">
              Materi tidak ditemukan
            </h2>
            <p className="mt-1 text-xs text-muted">
              Coba ubah filter mata pelajaran, kelas, atau kata kunci pencarian.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {filteredMaterials.map((item) => (
              <article
                key={item.id}
                className="group rounded-2xl border border-border bg-card p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] hover:border-primary/40 hover:shadow-md transition flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center rounded-full bg-primary-light px-2.5 py-1 text-[11px] font-bold text-primary">
                      {item.subjectName}
                    </span>
                    {item.grade && (
                      <span className="inline-flex items-center rounded-full border border-border bg-background px-2.5 py-0.5 text-[11px] font-bold text-muted">
                        {formatGradeLabel(item.grade)}
                      </span>
                    )}
                  </div>

                  <h2 className="mt-3 text-base font-bold text-heading group-hover:text-primary transition line-clamp-2">
                    {item.title}
                  </h2>

                  {item.summary && (
                    <p className="mt-2 text-xs text-muted leading-relaxed line-clamp-3">
                      {item.summary}
                    </p>
                  )}
                </div>

                <div className="pt-3 border-t border-border/60 flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted">
                    <Clock className="h-3.5 w-3.5" />
                    {item.estimatedMinutes} menit
                  </span>

                  <Link
                    href={`/materi/${item.id}`}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-primary hover:bg-primary-hover px-3.5 py-2 text-xs font-bold text-white transition"
                  >
                    <span>Baca Materi</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )
      ) : filteredQuizzes.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center">
          <FileQuestion className="mx-auto h-10 w-10 text-muted/60" />
          <h2 className="mt-3 text-base font-bold text-heading">
            Paket latihan soal tidak ditemukan
          </h2>
          <p className="mt-1 text-xs text-muted">
            Coba ubah filter mata pelajaran, kelas, atau kata kunci pencarian.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredQuizzes.map((quiz) => (
            <article
              key={quiz.id}
              className="group rounded-2xl border border-border bg-card p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] hover:border-primary/40 hover:shadow-md transition flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span
                    className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${getQuizBadgeStyle(
                      quiz.type
                    )}`}
                  >
                    {quiz.type}
                  </span>
                  {quiz.grade && (
                    <span className="inline-flex items-center rounded-full border border-border bg-background px-2.5 py-0.5 text-[11px] font-bold text-muted">
                      {formatGradeLabel(quiz.grade)}
                    </span>
                  )}
                </div>

                <p className="mt-3 text-xs font-semibold text-primary">
                  {quiz.subjectName}
                </p>
                <h2 className="mt-1 text-base font-bold text-heading group-hover:text-primary transition line-clamp-2">
                  {quiz.title}
                </h2>
              </div>

              <div className="pt-3 border-t border-border/60 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 text-xs font-medium text-muted">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    {quiz.durationMinutes} mnt
                  </span>
                  {quiz.questionCount !== null && (
                    <span>{quiz.questionCount} soal</span>
                  )}
                </div>

                <Link
                  href={`/latihan/${quiz.id}`}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-secondary hover:bg-[#ff5252] px-3.5 py-2 text-xs font-bold text-white transition"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Mulai Kerjakan</span>
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
