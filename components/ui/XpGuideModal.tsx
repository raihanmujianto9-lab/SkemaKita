"use client";

import Link from "next/link";
import {
  ArrowRight,
  BookOpenCheck,
  CalendarCheck2,
  FileQuestion,
  Flame,
  Layers3,
  Sparkles,
  Target,
  X,
  Zap,
} from "lucide-react";

interface XpGuideModalProps {
  open: boolean;
  onClose: () => void;
  xp: number;
}

const XP_TASKS = [
  {
    id: "quiz",
    title: "Selesaikan Latihan Soal / Kuis",
    reward: "+20 XP",
    extraReward: "+1 Hari Streak",
    href: "/materi",
    cta: "Kerjakan Soal",
    icon: FileQuestion,
    iconBg: "bg-red-50 text-secondary",
  },
  {
    id: "flashcard",
    title: "Buat Ringkasan AI & Flashcard (PDF/Foto)",
    reward: "+15 XP",
    href: "/flashcard",
    cta: "Buat Flashcard",
    icon: Layers3,
    iconBg: "bg-primary-light text-primary",
  },
  {
    id: "goal",
    title: "Capai Goal Belajar",
    reward: "+15 XP",
    href: "/planner",
    cta: "Buka Goal",
    icon: Target,
    iconBg: "bg-emerald-50 text-success",
  },
  {
    id: "material",
    title: "Selesaikan Baca 1 Materi Pelajaran",
    reward: "+10 XP",
    href: "/materi",
    cta: "Baca Materi",
    icon: BookOpenCheck,
    iconBg: "bg-blue-50 text-primary",
  },
  {
    id: "planner",
    title: "Selesaikan Jadwal / Tugas di Study Planner",
    reward: "+10 XP",
    href: "/planner",
    cta: "Lihat Jadwal",
    icon: CalendarCheck2,
    iconBg: "bg-amber-50 text-warning",
  },
] as const;

export function XpGuideModal({ open, onClose, xp }: XpGuideModalProps) {
  if (!open) return null;

  const safeXp = Math.max(0, xp);
  const currentLevel = Math.floor(safeXp / 100) + 1;
  const xpInLevel = safeXp % 100;
  const xpRemaining = 100 - xpInLevel;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="xp-guide-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px]"
    >
      <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl border border-border bg-card shadow-2xl">
        {/* Top Blue Summary Header */}
        <div className="relative bg-primary p-6 text-white">
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panduan XP"
            className="absolute right-4 top-4 rounded-xl p-1.5 text-blue-100 hover:bg-white/15 hover:text-white transition cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="flex flex-wrap items-center gap-2.5 pr-8">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-xs font-extrabold text-heading">
              <Zap className="h-3.5 w-3.5 fill-current" />
              Level {currentLevel}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-white">
              <Sparkles className="h-3.5 w-3.5" />
              {safeXp} Total XP
            </span>
          </div>

          <h2
            id="xp-guide-modal-title"
            className="mt-3 text-lg sm:text-xl font-extrabold"
          >
            Panduan Tugas XP &amp; Naik Level
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-blue-100 leading-relaxed">
            Butuh <span className="font-extrabold text-white">{xpRemaining} XP</span>{" "}
            lagi untuk naik ke{" "}
            <span className="font-extrabold text-accent">
              Level {currentLevel + 1}
            </span>{" "}
            (setiap 100 XP naik 1 level).
          </p>

          <div className="mt-4 space-y-1.5">
            <div className="flex justify-between text-[11px] font-bold text-blue-100">
              <span>Progres Level {currentLevel}</span>
              <span>{xpInLevel} / 100 XP</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/20">
              <div
                className="h-full rounded-full bg-accent transition-all duration-500"
                style={{ width: `${xpInLevel}%` }}
              />
            </div>
          </div>
        </div>

        {/* Body: List of XP Tasks */}
        <div className="p-5 sm:p-6 space-y-3">
          <p className="text-xs font-bold uppercase tracking-wider text-muted">
            Aktivitas Penghasil XP
          </p>

          <div className="space-y-2.5">
            {XP_TASKS.map((task) => {
              const Icon = task.icon;
              return (
                <div
                  key={task.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-border bg-background p-3.5 hover:border-primary/40 transition"
                >
                  <div className="flex items-start sm:items-center gap-3 min-w-0">
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${task.iconBg}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-bold text-heading">
                        {task.title}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[11px] font-extrabold text-warning">
                          <Zap className="h-3 w-3 fill-current" />
                          {task.reward}
                        </span>
                        {"extraReward" in task && task.extraReward && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-red-50 border border-red-200 px-2.5 py-0.5 text-[11px] font-bold text-error">
                            <Flame className="h-3 w-3 fill-current" />
                            {task.extraReward}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <Link
                    href={task.href}
                    onClick={onClose}
                    className="inline-flex items-center justify-center gap-1.5 self-end sm:self-center rounded-xl bg-primary hover:bg-primary-hover px-3.5 py-2 text-xs font-bold text-white shadow-xs transition shrink-0"
                  >
                    <span>{task.cta}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
