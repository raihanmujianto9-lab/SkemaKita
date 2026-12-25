"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Bot,
  CalendarDays,
  CheckCircle2,
  FileText,
  Flame,
  Loader2,
  Plus,
  Sparkles,
  Target,
  TrendingUp,
  Trophy,
  Upload,
  X,
  Zap,
} from "lucide-react";
import { DateTimePicker } from "@/components/DateTimePicker";
import type { AuthenticatedProfile } from "@/lib/supabase/auth-profile";
import { createClient } from "@/lib/supabase/client";

export type PlanType = "jadwal" | "tugas" | "ujian" | "reminder";

export interface SubjectOption {
  id: number;
  name: string;
}

export interface StudyPlanItem {
  id: string;
  subjectId: number | null;
  subjectName: string;
  title: string;
  planType: PlanType;
  dueAt: string | null;
  isCompleted: boolean;
  isUrgent?: boolean;
}

export interface DashboardKpiItem {
  id: string;
  label: string;
  value: string;
  unit: string;
  badge: string;
  badgeTone: "success" | "warning" | "neutral";
  accentColor: string;
}

export interface DashboardSubjectProgressItem {
  id: string;
  name: string;
  percentage: number;
  barColor: string;
}

export interface DashboardAchievementItem {
  id: string;
  title: string;
  subtitle: string;
  icon: "flame" | "target" | "zap";
  unlocked: boolean;
}

interface DashboardClientProps {
  userId: string;
  profile: AuthenticatedProfile;
  initialPlans: StudyPlanItem[];
  subjects: SubjectOption[];
  kpis: DashboardKpiItem[];
  subjectProgress: DashboardSubjectProgressItem[];
  achievements: DashboardAchievementItem[];
}

const PLAN_TYPE_OPTIONS: Array<{ value: PlanType; label: string }> = [
  { value: "jadwal", label: "Jadwal Belajar" },
  { value: "tugas", label: "Tugas" },
  { value: "ujian", label: "Ujian" },
  { value: "reminder", label: "Reminder" },
];

function getPlanTypeBadge(type: PlanType): { label: string; className: string } {
  switch (type) {
    case "tugas":
      return {
        label: "Tugas",
        className: "bg-red-50 text-error border-red-200",
      };
    case "ujian":
      return {
        label: "Ujian",
        className: "bg-amber-50 text-warning border-amber-200",
      };
    case "reminder":
      return {
        label: "Reminder",
        className: "bg-slate-100 text-body border-border",
      };
    default:
      return {
        label: "Jadwal",
        className: "bg-primary-light text-primary border-blue-200",
      };
  }
}

function formatDueAt(raw: string | null): string {
  if (!raw) return "Tanpa tenggat";
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return raw;
  return `${new Intl.DateTimeFormat("id-ID", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(parsed)} WIB`;
}

function isUrgentDate(raw: string | null): boolean {
  if (!raw) return false;
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return false;
  return (parsed.getTime() - Date.now()) / (1000 * 60 * 60) <= 48;
}

function getDefaultDueDate(): Date {
  const base = new Date();
  base.setDate(base.getDate() + 1);
  base.setHours(19, 0, 0, 0);
  return base;
}

const AI_CARD_STORAGE_KEY = "skemakita_hide_ai_card";

function subscribeAiCardPref(callback: () => void) {
  const onStorage = () => callback();
  window.addEventListener("storage", onStorage);
  window.addEventListener("skemakita-ai-card-change", onStorage);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener("skemakita-ai-card-change", onStorage);
  };
}

function getAiCardSnapshot(): boolean {
  try {
    return window.localStorage.getItem(AI_CARD_STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

function getAiCardServerSnapshot(): boolean {
  return false;
}

export function DashboardClient({
  userId,
  profile,
  initialPlans,
  subjects,
  kpis,
  subjectProgress,
  achievements,
}: DashboardClientProps) {
  const router = useRouter();
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);
  const hideAiCard = useSyncExternalStore(
    subscribeAiCardPref,
    getAiCardSnapshot,
    getAiCardServerSnapshot
  );

  const toggleAiCardVisibility = (hide: boolean) => {
    try {
      if (hide) {
        window.localStorage.setItem(AI_CARD_STORAGE_KEY, "true");
      } else {
        window.localStorage.removeItem(AI_CARD_STORAGE_KEY);
      }
      window.dispatchEvent(new Event("skemakita-ai-card-change"));
    } catch {
      // Ignore storage quota/privacy mode errors
    }
  };

  // Study Planner state
  const [plans, setPlans] = useState<StudyPlanItem[]>(initialPlans);
  const [modalOpen, setModalOpen] = useState(false);
  const [planTitle, setPlanTitle] = useState("");
  const [planType, setPlanType] = useState<PlanType>("jadwal");
  const [planSubjectId, setPlanSubjectId] = useState<number | "">(
    subjects[0]?.id ?? ""
  );
  const [planDueAt, setPlanDueAt] = useState<Date>(getDefaultDueDate);
  const [savingPlan, setSavingPlan] = useState(false);
  const [planError, setPlanError] = useState<string | null>(null);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    setSelectedFileName(file ? file.name : null);
  };

  const handleCreatePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!planTitle.trim()) return;

    setPlanError(null);
    setSavingPlan(true);

    try {
      const supabase = createClient();
      const dueAtIso = planDueAt.toISOString();
      const resolvedSubjectId =
        planSubjectId === "" ? null : Number(planSubjectId);

      const { data, error } = await supabase
        .from("study_plans")
        .insert({
          user_id: userId,
          subject_id: resolvedSubjectId,
          title: planTitle.trim(),
          plan_type: planType,
          due_at: dueAtIso,
          is_completed: false,
        })
        .select(
          "id, user_id, subject_id, title, plan_type, due_at, is_completed, created_at"
        )
        .single();

      if (error) {
        setPlanError(error.message);
        return;
      }

      const subjectName =
        subjects.find((s) => s.id === resolvedSubjectId)?.name ?? "Umum";
      const resolvedDueAt = data.due_at ?? dueAtIso;

      const newPlan: StudyPlanItem = {
        id: String(data.id),
        subjectId:
          typeof data.subject_id === "number"
            ? data.subject_id
            : resolvedSubjectId,
        subjectName,
        title: data.title ?? planTitle.trim(),
        planType: (data.plan_type as PlanType) ?? planType,
        dueAt: resolvedDueAt,
        isCompleted: Boolean(data.is_completed),
        isUrgent: isUrgentDate(resolvedDueAt),
      };

      setPlans((prev) => [newPlan, ...prev]);
      setPlanTitle("");
      setPlanType("jadwal");
      setPlanDueAt(getDefaultDueDate());
      setModalOpen(false);
      router.refresh();
    } catch {
      setPlanError("Gagal menyimpan jadwal. Silakan coba lagi.");
    } finally {
      setSavingPlan(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Greeting */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h1 className="text-2xl sm:text-[26px] font-extrabold tracking-tight text-heading">
            Selamat Datang, {profile.firstName}! 👋
          </h1>
          <p className="mt-1 text-sm text-muted">
            {profile.targetMajor && profile.targetUniversity
              ? `Fokus targetmu: ${profile.targetMajor} — ${profile.targetUniversity}.`
              : "Pantau progres belajarmu, kerjakan latihan soal, dan raih target UTBK!"}
          </p>
        </div>

        <div className="flex items-center gap-2 self-start">
          {hideAiCard && (
            <button
              type="button"
              onClick={() => toggleAiCardVisibility(false)}
              className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-primary-light hover:bg-primary hover:text-white px-3.5 py-1.5 text-xs font-bold text-primary transition cursor-pointer"
            >
              <Bot className="h-3.5 w-3.5" />
              <span>Tampilkan AI Tutor</span>
            </button>
          )}
          {(profile.role || profile.grade) && (
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-1.5 text-xs font-semibold text-body">
              <span className="capitalize">{profile.role ?? "Siswa"}</span>
              {profile.grade && (
                <>
                  <span className="text-border">&bull;</span>
                  <span className="text-primary font-bold">
                    Kelas {profile.grade}
                  </span>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* 4 KPI Cards with Left Accent Bar */}
      <section
        aria-label="Ringkasan belajar"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
      >
        {kpis.map((kpi) => (
          <div
            key={kpi.id}
            className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]"
          >
            <span
              aria-hidden="true"
              className="absolute inset-y-0 left-0 w-1.5"
              style={{ backgroundColor: kpi.accentColor }}
            />

            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold tracking-wider text-muted uppercase">
                {kpi.label}
              </span>
              <span
                className={`inline-flex items-center gap-0.5 text-xs font-bold ${
                  kpi.badgeTone === "success"
                    ? "text-success"
                    : kpi.badgeTone === "warning"
                    ? "text-warning"
                    : "text-muted"
                }`}
              >
                {kpi.badge}
              </span>
            </div>

            <div className="mt-2.5 flex items-baseline gap-1.5">
              <span className="text-2xl sm:text-[28px] font-extrabold tracking-tight text-heading">
                {kpi.value}
              </span>
              <span className="text-xs font-medium text-muted">{kpi.unit}</span>
            </div>
          </div>
        ))}
      </section>

      {/* Middle Grid: Subject Mastery & AI Tutor */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Subject Mastery Progress Card */}
        <div
          className={`${
            hideAiCard ? "lg:col-span-12" : "lg:col-span-7 xl:col-span-8"
          } rounded-2xl border border-border bg-card p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)]`}
        >
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-light text-primary">
              <TrendingUp className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-heading">
                Perkembangan Belajar &amp; Penguasaan Materi
              </h2>
              <p className="text-xs text-muted mt-0.5">
                Dihitung otomatis dari nilai latihan soal (70%) &amp; materi
                selesai (30%) per mata pelajaran
              </p>
            </div>
          </div>

          {subjectProgress.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-dashed border-border bg-background p-8 text-center space-y-3">
              <BookOpen className="mx-auto h-9 w-9 text-muted/60" />
              <div>
                <p className="text-sm font-bold text-heading">
                  Belum ada progres mata pelajaran
                </p>
                <p className="mt-1 text-xs text-muted">
                  Selesaikan materi atau kerjakan latihan soal pertamamu untuk
                  melihat grafik penguasaan mapel.
                </p>
              </div>
              <Link
                href="/materi"
                className="inline-flex items-center gap-2 rounded-xl bg-primary hover:bg-primary-hover px-4 py-2 text-xs font-bold text-white shadow-xs transition"
              >
                <span>Mulai Belajar Sekarang</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ) : (
            <div className="mt-6 space-y-5">
              {subjectProgress.map((subject) => (
                <div key={subject.id}>
                  <div className="flex items-center justify-between text-sm mb-2">
                    <span className="font-semibold text-heading">
                      {subject.name}
                    </span>
                    <span
                      className="font-bold"
                      style={{ color: subject.barColor }}
                    >
                      {subject.percentage}%
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${subject.percentage}%`,
                        backgroundColor: subject.barColor,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* AI Tutor Card */}
        {!hideAiCard && (
          <div
            id="ai-tutor"
            className="relative lg:col-span-5 xl:col-span-4 rounded-2xl bg-primary p-6 text-white shadow-md shadow-primary/20 flex flex-col justify-between gap-5"
          >
            <button
              type="button"
              onClick={() => toggleAiCardVisibility(true)}
              aria-label="Sembunyikan kartu AI Tutor"
              title="Sembunyikan kartu AI Tutor"
              className="absolute right-4 top-4 rounded-lg p-1.5 text-blue-100 hover:bg-white/15 hover:text-white transition cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
            <div>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 backdrop-blur-sm">
                  <Bot className="h-5 w-5 text-white" />
                </div>
                <div>
                  <h2 className="text-base font-bold leading-tight">
                    AI Tutor SkemaKita
                  </h2>
                  <p className="text-xs text-blue-100">Siap membantu 24/7</p>
                </div>
              </div>

              <div className="mt-5 rounded-xl bg-white/10 p-4 border border-white/15">
                <p className="text-sm font-medium leading-relaxed text-white">
                  &ldquo;Ada materi Fisika bab Hukum Newton yang belum kamu
                  pahami?&rdquo;
                </p>
                <p className="mt-2 text-xs text-blue-100">
                  Unggah foto soal / dokumen PDF di sini 👇
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <label className="flex items-center gap-2.5 rounded-xl bg-white px-3.5 py-3 text-xs font-medium text-muted cursor-pointer hover:bg-slate-50 transition">
                <Upload className="h-4 w-4 text-primary shrink-0" />
                <span className="truncate">
                  {selectedFileName ?? "Pilih foto soal atau dokumen PDF..."}
                </span>
                <input
                  type="file"
                  accept="image/*,.pdf"
                  onChange={handleFileChange}
                  className="sr-only"
                />
              </label>

              <Link
                href="/ai-tutor"
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-secondary hover:bg-[#ff5252] py-3 px-4 text-sm font-bold text-white shadow-sm transition"
              >
                <Sparkles className="h-4 w-4" />
                <span>Tanya AI Sekarang</span>
              </Link>
            </div>
          </div>
        )}
      </section>

      {/* Bottom Grid: Study Planner & Achievements */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Study Planner & Deadline Tugas */}
        <div
          id="study-planner"
          className="lg:col-span-6 rounded-2xl border border-border bg-card p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)]"
        >
          <div className="flex items-center justify-between gap-3 mb-5">
            <div className="flex items-center gap-2.5">
              <CalendarDays className="h-5 w-5 text-primary" />
              <h2 className="text-base font-bold text-heading">
                Study Planner &amp; Deadline Tugas
              </h2>
            </div>

            <button
              type="button"
              onClick={() => {
                setPlanError(null);
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-primary-light hover:bg-primary text-primary hover:text-white px-3 py-1.5 text-xs font-bold transition cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Tambah Jadwal</span>
            </button>
          </div>

          {plans.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border bg-background p-6 text-center">
              <p className="text-sm font-semibold text-heading">
                Belum ada jadwal atau tugas
              </p>
              <p className="mt-1 text-xs text-muted">
                Klik &ldquo;+ Tambah Jadwal&rdquo; untuk menambahkan target
                belajarmu ke Supabase.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {plans.slice(0, 4).map((task) => {
                const urgent = Boolean(task.isUrgent);
                const badge = getPlanTypeBadge(task.planType);
                return (
                  <div
                    key={task.id}
                    className="flex items-center gap-3.5 rounded-xl border border-border/70 bg-background p-4"
                  >
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                        task.isCompleted
                          ? "bg-emerald-100 text-success"
                          : urgent
                          ? "bg-red-100 text-error"
                          : "bg-primary-light text-primary"
                      }`}
                    >
                      {task.isCompleted ? (
                        <CheckCircle2 className="h-5 w-5" />
                      ) : urgent ? (
                        <AlertCircle className="h-5 w-5" />
                      ) : (
                        <FileText className="h-5 w-5" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-bold text-heading truncate">
                          {task.title}
                        </p>
                        <span
                          className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-muted">
                        Mata Pelajaran: {task.subjectName} &bull;{" "}
                        <span
                          className={`font-semibold ${
                            urgent ? "text-error" : "text-primary"
                          }`}
                        >
                          {formatDueAt(task.dueAt)}
                        </span>
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Pencapaian Terbaru (Gamifikasi) */}
        <div
          id="pencapaian"
          className="lg:col-span-6 rounded-2xl border border-border bg-card p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)]"
        >
          <div className="flex items-center justify-between gap-2 mb-5">
            <div className="flex items-center gap-2.5">
              <Trophy className="h-5 w-5 text-warning" />
              <h2 className="text-base font-bold text-heading">
                Pencapaian Terbaru (Gamifikasi)
              </h2>
            </div>
            <Link
              href="/pencapaian"
              className="text-xs font-bold text-primary hover:underline"
            >
              Lihat Semua &rarr;
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {achievements.map((badge) => (
              <Link
                key={badge.id}
                href="/pencapaian"
                className={`flex flex-col items-center justify-center rounded-2xl p-4 text-center transition hover:border-primary/40 ${
                  badge.unlocked
                    ? "border border-border bg-background"
                    : "border border-dashed border-slate-300 bg-background/60 opacity-75 grayscale hover:grayscale-0"
                }`}
              >
                <div
                  className={`flex h-11 w-11 items-center justify-center rounded-full ${
                    badge.icon === "flame"
                      ? "bg-amber-100 text-warning"
                      : badge.icon === "target"
                      ? "bg-red-100 text-secondary"
                      : "bg-orange-100 text-amber-500"
                  }`}
                >
                  {badge.icon === "flame" && (
                    <Flame className="h-5 w-5 fill-current" />
                  )}
                  {badge.icon === "target" && <Target className="h-5 w-5" />}
                  {badge.icon === "zap" && (
                    <Zap className="h-5 w-5 fill-current" />
                  )}
                </div>
                <p className="mt-3 text-sm font-bold text-heading">
                  {badge.title}
                </p>
                <p className="mt-0.5 text-xs text-muted">{badge.subtitle}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Modal Tambah Jadwal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-tambah-jadwal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]"
        >
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-border bg-card p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h3
                id="modal-tambah-jadwal-title"
                className="text-lg font-bold text-heading"
              >
                Tambah Jadwal Belajar
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-muted hover:bg-slate-100 cursor-pointer"
                aria-label="Tutup modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {planError && (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-error"
              >
                {planError}
              </div>
            )}

            <form onSubmit={handleCreatePlan} className="mt-4 space-y-4">
              <div>
                <span className="block text-xs font-semibold text-heading mb-1.5">
                  Tipe Jadwal
                </span>
                <div className="flex flex-wrap gap-2">
                  {PLAN_TYPE_OPTIONS.map((option) => {
                    const isActive = planType === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => setPlanType(option.value)}
                        className={`rounded-full border px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                          isActive
                            ? "border-primary bg-primary text-white shadow-xs"
                            : "border-border bg-background text-body hover:bg-primary-light hover:text-primary"
                        }`}
                      >
                        {option.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label
                  htmlFor="plan-title"
                  className="block text-xs font-semibold text-heading mb-1.5"
                >
                  Judul Tugas / Jadwal
                </label>
                <input
                  id="plan-title"
                  type="text"
                  required
                  value={planTitle}
                  onChange={(e) => setPlanTitle(e.target.value)}
                  placeholder="Contoh: Latihan Soal Hukum Newton"
                  className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-heading placeholder:text-muted focus:border-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/15"
                />
              </div>

              <div>
                <label
                  htmlFor="plan-subject"
                  className="block text-xs font-semibold text-heading mb-1.5"
                >
                  Mata Pelajaran
                </label>
                <select
                  id="plan-subject"
                  value={planSubjectId}
                  onChange={(e) =>
                    setPlanSubjectId(
                      e.target.value === "" ? "" : Number(e.target.value)
                    )
                  }
                  className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-heading focus:border-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/15"
                >
                  {subjects.length === 0 ? (
                    <option value="">Umum</option>
                  ) : (
                    subjects.map((subj) => (
                      <option key={subj.id} value={subj.id}>
                        {subj.name}
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div>
                <span className="block text-xs font-semibold text-heading mb-1.5">
                  Tanggal &amp; Jam Tenggat (WIB)
                </span>
                <DateTimePicker value={planDueAt} onChange={setPlanDueAt} />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-border bg-background px-4 py-2 text-xs font-bold text-body hover:bg-slate-100 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingPlan}
                  className="inline-flex items-center gap-2 rounded-xl bg-primary hover:bg-primary-hover disabled:opacity-60 px-4 py-2 text-xs font-bold text-white shadow-sm cursor-pointer"
                >
                  {savingPlan && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  )}
                  <span>{savingPlan ? "Menyimpan..." : "Simpan Jadwal"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
