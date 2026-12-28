"use client";

import { useMemo, useState } from "react";
import {
  Flame,
  GraduationCap,
  Search,
  Trophy,
  Users,
  X,
  Zap,
} from "lucide-react";
import type { GuruStudent } from "@/components/guru/types";

interface GuruStudentsTabProps {
  students: GuruStudent[];
}

const GRADE_FILTERS = ["Semua", "10", "11", "12"] as const;

function formatAttemptDate(raw: string | null): string {
  if (!raw) return "-";
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return raw;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(parsed);
}

export function GuruStudentsTab({ students }: GuruStudentsTabProps) {
  const [query, setQuery] = useState("");
  const [gradeFilter, setGradeFilter] = useState<string>("Semua");
  const [selectedStudent, setSelectedStudent] = useState<GuruStudent | null>(
    null
  );

  const filtered = useMemo(() => {
    return students.filter((s) => {
      if (gradeFilter !== "Semua" && s.grade !== gradeFilter) return false;
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        return (
          s.fullName.toLowerCase().includes(q) ||
          (s.targetUniversity ?? "").toLowerCase().includes(q) ||
          (s.targetMajor ?? "").toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [students, query, gradeFilter]);

  const count10 = students.filter((s) => s.grade === "10").length;
  const count11 = students.filter((s) => s.grade === "11").length;
  const count12 = students.filter((s) => s.grade === "12").length;

  return (
    <div className="space-y-5">
      {/* Grade Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        <div className="rounded-2xl border border-border bg-card p-4 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          <p className="text-[11px] font-bold uppercase text-muted">
            Total Siswa
          </p>
          <p className="mt-1 text-2xl font-extrabold text-heading">
            {students.length}
          </p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          <p className="text-[11px] font-bold uppercase text-muted">
            Kelas 10
          </p>
          <p className="mt-1 text-2xl font-extrabold text-primary">{count10}</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          <p className="text-[11px] font-bold uppercase text-muted">
            Kelas 11
          </p>
          <p className="mt-1 text-2xl font-extrabold text-success">{count11}</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          <p className="text-[11px] font-bold uppercase text-muted">
            Kelas 12
          </p>
          <p className="mt-1 text-2xl font-extrabold text-secondary">
            {count12}
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="rounded-2xl border border-border bg-card p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nama siswa atau target kampus..."
            className="w-full rounded-xl border border-border bg-background py-2 pl-10 pr-4 text-sm text-heading placeholder:text-muted focus:border-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/15"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-muted mr-1">
            <GraduationCap className="h-4 w-4" />
            Kelas:
          </span>
          {GRADE_FILTERS.map((grade) => (
            <button
              key={grade}
              type="button"
              onClick={() => setGradeFilter(grade)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                gradeFilter === grade
                  ? "border-primary bg-primary text-white"
                  : "border-border bg-background text-body hover:bg-slate-50"
              }`}
            >
              {grade === "Semua" ? "Semua" : `Kelas ${grade}`}
            </button>
          ))}
        </div>
      </div>

      {/* Students Table */}
      <div className="rounded-2xl border border-border bg-card shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="border-b border-border bg-background text-[11px] font-bold uppercase tracking-wider text-muted">
                <th className="px-4 py-3.5">Siswa</th>
                <th className="px-4 py-3.5">Kelas</th>
                <th className="px-4 py-3.5">Target Kampus / Jurusan</th>
                <th className="px-4 py-3.5">Level &amp; XP</th>
                <th className="px-4 py-3.5">Streak</th>
                <th className="px-4 py-3.5 text-center">Kuis Dikerjakan</th>
                <th className="px-4 py-3.5 text-center">Materi Selesai</th>
                <th className="px-4 py-3.5 text-right">Rata-rata Nilai</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-4 py-10 text-center text-xs text-muted"
                  >
                    <Users className="mx-auto h-8 w-8 text-muted/50 mb-2" />
                    Tidak ada data siswa yang cocok dengan filter.
                  </td>
                </tr>
              ) : (
                filtered.map((student) => {
                  const target =
                    student.targetMajor && student.targetUniversity
                      ? `${student.targetMajor} — ${student.targetUniversity}`
                      : student.targetMajor ||
                        student.targetUniversity ||
                        "Belum diatur";
                  return (
                    <tr
                      key={student.id}
                      onClick={() => setSelectedStudent(student)}
                      className="border-b border-border/60 last:border-b-0 hover:bg-primary-light/50 transition cursor-pointer"
                    >
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary text-xs font-bold text-white">
                            {student.avatarUrl ? (
                              /* eslint-disable-next-line @next/next/no-img-element */
                              <img
                                src={student.avatarUrl}
                                alt={student.fullName}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              student.fullName.charAt(0).toUpperCase()
                            )}
                          </span>
                          <span className="font-bold text-heading">
                            {student.fullName}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs font-semibold text-body">
                        {student.grade ? (
                          <span className="inline-flex rounded-full border border-blue-200 bg-primary-light px-2.5 py-0.5 text-[11px] font-bold text-primary">
                            Kelas {student.grade}
                          </span>
                        ) : (
                          "-"
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-muted max-w-[220px] truncate">
                        {target}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-xs font-bold text-warning">
                          <Zap className="h-3 w-3 fill-current" />
                          Lvl {student.level} ({student.xp} XP)
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-error">
                          <Flame className="h-3.5 w-3.5 fill-current" />
                          {student.streakDays} Hari
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-center text-xs font-bold text-heading">
                        {student.attempts.length}
                      </td>
                      <td className="px-4 py-3.5 text-center text-xs font-bold text-primary">
                        {student.completedMaterialsCount}
                      </td>
                      <td className="px-4 py-3.5 text-right text-xs font-extrabold text-heading">
                        {student.avgQuizScore !== null
                          ? `${student.avgQuizScore}/100`
                          : "Belum ada"}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Student Quiz History Modal */}
      {selectedStudent && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]"
        >
          <div className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-2xl border border-border bg-card p-6 shadow-xl space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary text-sm font-bold text-white">
                  {selectedStudent.avatarUrl ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={selectedStudent.avatarUrl}
                      alt={selectedStudent.fullName}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    selectedStudent.fullName.charAt(0).toUpperCase()
                  )}
                </span>
                <div>
                  <h3 className="text-lg font-extrabold text-heading">
                    Riwayat Kuis: {selectedStudent.fullName}
                  </h3>
                  <p className="text-xs text-muted">
                    {selectedStudent.grade
                      ? `Kelas ${selectedStudent.grade}`
                      : "Siswa"}{" "}
                    &bull; Level {selectedStudent.level} ({selectedStudent.xp}{" "}
                    XP)
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedStudent(null)}
                className="rounded-lg p-1.5 text-muted hover:bg-slate-100 cursor-pointer"
                aria-label="Tutup detail siswa"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {selectedStudent.attempts.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border bg-background p-8 text-center">
                <Trophy className="mx-auto h-8 w-8 text-muted/50 mb-2" />
                <p className="text-sm font-bold text-heading">
                  Belum ada riwayat pengerjaan kuis
                </p>
                <p className="mt-1 text-xs text-muted">
                  Siswa ini belum menyelesaikan paket latihan soal atau try out.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {selectedStudent.attempts.map((attempt) => (
                  <div
                    key={attempt.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-border bg-background p-4"
                  >
                    <div>
                      <p className="text-sm font-bold text-heading">
                        {attempt.quizTitle}
                      </p>
                      <p className="mt-0.5 text-xs text-muted">
                        Benar {attempt.correctCount} / {attempt.totalQuestions}{" "}
                        soal &bull; {formatAttemptDate(attempt.createdAt)}
                      </p>
                    </div>
                    <span
                      className={`self-start sm:self-center rounded-full px-3 py-1 text-xs font-extrabold ${
                        attempt.score >= 75
                          ? "bg-emerald-50 text-success"
                          : "bg-amber-50 text-warning"
                      }`}
                    >
                      Nilai: {attempt.score}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
