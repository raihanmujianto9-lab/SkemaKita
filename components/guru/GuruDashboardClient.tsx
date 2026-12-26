"use client";

import Link from "next/link";
import {
  ArrowRight,
  BookOpenCheck,
  ClipboardList,
  GraduationCap,
  Sparkles,
  Trophy,
  Users,
} from "lucide-react";

export interface GuruRecentActivity {
  id: string;
  studentName: string;
  quizTitle: string;
  score: number;
  correctCount: number;
  totalQuestions: number;
  createdAt: string | null;
}

interface GuruDashboardClientProps {
  firstName: string;
  nip: string | null;
  stats: {
    totalStudents: number;
    totalMaterials: number;
    totalQuizzes: number;
    totalQuestions: number;
    totalUniversities: number;
    totalMajors: number;
  };
  recentActivities: GuruRecentActivity[];
}

function formatActivityDate(raw: string | null): string {
  if (!raw) return "-";
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return raw;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(parsed);
}

export function GuruDashboardClient({
  firstName,
  nip,
  stats,
  recentActivities,
}: GuruDashboardClientProps) {
  const kpiCards = [
    {
      id: "students",
      label: "TOTAL SISWA",
      value: String(stats.totalStudents),
      unit: "akun aktif",
      accentColor: "#2563EB",
    },
    {
      id: "materials",
      label: "TOTAL MATERI",
      value: String(stats.totalMaterials),
      unit: "bab tersedia",
      accentColor: "#10B981",
    },
    {
      id: "quizzes",
      label: "KUIS & SOAL",
      value: String(stats.totalQuizzes),
      unit: `paket (${stats.totalQuestions} soal)`,
      accentColor: "#FF6B6B",
    },
    {
      id: "universities",
      label: "KAMPUS & JURUSAN",
      value: String(stats.totalUniversities),
      unit: `kampus (${stats.totalMajors} prodi)`,
      accentColor: "#F59E0B",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Greeting */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl sm:text-[26px] font-extrabold tracking-tight text-heading">
            Selamat Datang, {firstName}! 👋
          </h1>
          <p className="mt-1 text-sm text-muted">
            Kelola materi pembelajaran, buat soal AI dari PDF, dan pantau
            perkembangan siswa SkemaKita.
          </p>
        </div>

        {nip && (
          <div className="inline-flex items-center gap-2 self-start rounded-full border border-blue-200 bg-primary-light px-3.5 py-1.5 text-xs font-bold text-primary">
            <span>Guru &bull; NIP {nip}</span>
          </div>
        )}
      </div>

      {/* 4 Stat Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpiCards.map((card) => (
          <div
            key={card.id}
            className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]"
          >
            <span
              aria-hidden="true"
              className="absolute inset-y-0 left-0 w-1.5"
              style={{ backgroundColor: card.accentColor }}
            />
            <span className="text-[11px] font-bold tracking-wider text-muted uppercase">
              {card.label}
            </span>
            <div className="mt-2.5 flex items-baseline gap-1.5">
              <span className="text-2xl sm:text-[28px] font-extrabold tracking-tight text-heading">
                {card.value}
              </span>
              <span className="text-xs font-medium text-muted">
                {card.unit}
              </span>
            </div>
          </div>
        ))}
      </section>

      {/* Main Grid: Recent Quiz Activities + Quick Actions */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Recent Student Quiz Activities */}
        <div className="lg:col-span-7 xl:col-span-8 rounded-2xl border border-border bg-card p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <Trophy className="h-5 w-5 text-warning" />
              <h2 className="text-base sm:text-lg font-bold text-heading">
                Aktivitas Kuis Siswa Terbaru
              </h2>
            </div>
            <Link
              href="/guru/siswa"
              className="text-xs font-bold text-primary hover:underline"
            >
              Lihat Semua &rarr;
            </Link>
          </div>

          {recentActivities.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border bg-background p-8 text-center">
              <Users className="mx-auto h-9 w-9 text-muted/50 mb-2" />
              <p className="text-sm font-bold text-heading">
                Belum ada aktivitas pengerjaan kuis
              </p>
              <p className="mt-1 text-xs text-muted">
                Aktivitas kuis siswa akan muncul otomatis di sini setelah siswa
                mengerjakan latihan soal.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {recentActivities.map((act) => (
                <div
                  key={act.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-border/70 bg-background p-4"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-heading truncate">
                      {act.studentName}
                    </p>
                    <p className="text-xs text-muted truncate">
                      {act.quizTitle} &bull; Benar {act.correctCount}/
                      {act.totalQuestions} &bull;{" "}
                      {formatActivityDate(act.createdAt)}
                    </p>
                  </div>
                  <span
                    className={`self-start sm:self-center rounded-full px-3 py-1 text-xs font-extrabold ${
                      act.score >= 75
                        ? "bg-emerald-50 text-success"
                        : "bg-amber-50 text-warning"
                    }`}
                  >
                    Nilai: {act.score}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Quick Actions Card */}
        <div className="lg:col-span-5 xl:col-span-4 rounded-2xl bg-primary p-6 text-white shadow-md shadow-primary/20 flex flex-col justify-between gap-5">
          <div>
            <div className="flex items-center gap-2.5">
              <Sparkles className="h-5 w-5 text-accent" />
              <h2 className="text-base font-extrabold">Aksi Cepat Guru</h2>
            </div>
            <p className="mt-1.5 text-xs text-blue-100 leading-relaxed">
              Akses cepat untuk memperbarui konten belajar, membuat soal
              otomatis dari PDF dengan AI, atau mengelola info PTN/PTS.
            </p>
          </div>

          <div className="space-y-2.5">
            <Link
              href="/guru/kuis"
              className="w-full flex items-center justify-between rounded-xl bg-secondary hover:bg-[#ff5252] px-4 py-3 text-xs sm:text-sm font-bold text-white shadow-sm transition"
            >
              <span className="inline-flex items-center gap-2">
                <ClipboardList className="h-4 w-4" />
                <span>Buat Soal AI dari PDF</span>
              </span>
              <ArrowRight className="h-4 w-4" />
            </Link>

            <Link
              href="/guru/materi"
              className="w-full flex items-center justify-between rounded-xl bg-white/15 hover:bg-white/25 px-4 py-3 text-xs sm:text-sm font-bold text-white transition"
            >
              <span className="inline-flex items-center gap-2">
                <BookOpenCheck className="h-4 w-4" />
                <span>Kelola Materi</span>
              </span>
              <ArrowRight className="h-4 w-4" />
            </Link>

            <Link
              href="/guru/kampus"
              className="w-full flex items-center justify-between rounded-xl bg-white/15 hover:bg-white/25 px-4 py-3 text-xs sm:text-sm font-bold text-white transition"
            >
              <span className="inline-flex items-center gap-2">
                <GraduationCap className="h-4 w-4" />
                <span>Kelola Kampus &amp; Jurusan</span>
              </span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
