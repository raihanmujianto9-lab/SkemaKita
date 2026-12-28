"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowRight,
  Award,
  BookCheck,
  CalendarCheck2,
  CheckCircle2,
  Crown,
  Flame,
  Layers,
  Lock,
  Medal,
  Sparkles,
  Trophy,
  X,
  Zap,
} from "lucide-react";
import { XpGuideModal } from "@/components/ui/XpGuideModal";

export interface BadgeStatusItem {
  id: string;
  title: string;
  description: string;
  icon: "book" | "trophy" | "layers" | "calendar" | "flame";
  unlocked: boolean;
  accentBg: string;
  accentText: string;
  progressCurrent: number;
  progressTarget: number;
  progressLabel: string;
  bonusXp: number;
  steps: string[];
  ctaLabel: string;
  ctaHref: string;
}

export interface LeaderboardEntry {
  id: string;
  fullName: string;
  grade: string | null;
  xp: number;
  level: number;
  streakDays: number;
  avatarUrl: string | null;
}

interface PencapaianClientProps {
  currentUserId: string;
  studentGrade?: "10" | "11" | "12" | null;
  fullName: string;
  xp: number;
  streakDays: number;
  badges: BadgeStatusItem[];
  leaderboard: LeaderboardEntry[];
}

const LEADERBOARD_FILTERS = [
  { id: "10", label: "Kelas 10" },
  { id: "11", label: "Kelas 11" },
  { id: "12", label: "Kelas 12" },
  { id: "all", label: "Semua" },
] as const;

function renderBadgeIcon(icon: BadgeStatusItem["icon"]) {
  switch (icon) {
    case "book":
      return <BookCheck className="h-6 w-6" />;
    case "trophy":
      return <Trophy className="h-6 w-6" />;
    case "layers":
      return <Layers className="h-6 w-6" />;
    case "calendar":
      return <CalendarCheck2 className="h-6 w-6" />;
    case "flame":
      return <Flame className="h-6 w-6 fill-current" />;
  }
}

export function PencapaianClient({
  currentUserId,
  studentGrade = null,
  fullName,
  xp,
  streakDays,
  badges,
  leaderboard,
}: PencapaianClientProps) {
  const [selectedBadge, setSelectedBadge] = useState<BadgeStatusItem | null>(
    null
  );
  const [xpGuideOpen, setXpGuideOpen] = useState(false);
  const [gradeFilter, setGradeFilter] = useState<string>(
    studentGrade ?? "all"
  );

  const visibleLeaderboard = useMemo(() => {
    const filtered =
      gradeFilter === "all"
        ? leaderboard
        : leaderboard.filter((entry) => entry.grade === gradeFilter);
    return filtered.slice(0, 10);
  }, [gradeFilter, leaderboard]);

  const computedLevel = Math.floor(xp / 100) + 1;
  const xpInCurrentLevel = xp % 100;
  const xpRemaining = 100 - xpInCurrentLevel;
  const unlockedCount = badges.filter((b) => b.unlocked).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-[26px] font-extrabold tracking-tight text-heading">
          Pencapaian &amp; Gamifikasi
        </h1>
        <p className="mt-1 text-sm text-muted">
          Kumpulkan XP dari materi, kuis, flashcard, dan goal belajar untuk
          naik level dan puncaki peringkat!
        </p>
      </div>

      {/* Level & XP Hero Card (Clickable to open XP Guide) */}
      <section
        role="button"
        tabIndex={0}
        onClick={() => setXpGuideOpen(true)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setXpGuideOpen(true);
          }
        }}
        className="rounded-2xl bg-primary p-6 sm:p-7 text-white shadow-md shadow-primary/20 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center cursor-pointer transition hover:brightness-[1.03] hover:shadow-lg"
      >
        <div className="lg:col-span-8 space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3.5 py-1 text-xs font-extrabold text-heading">
              <Zap className="h-3.5 w-3.5 fill-current" />
              Level {computedLevel}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-1 text-xs font-bold text-white">
              <Sparkles className="h-3.5 w-3.5" />
              {xp} Total XP
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-1 text-xs font-bold text-white">
              <Flame className="h-3.5 w-3.5 text-accent fill-current" />
              {streakDays} Hari Streak
            </span>
          </div>

          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold">{fullName}</h2>
            <p className="mt-1 text-xs sm:text-sm text-blue-100">
              Butuh{" "}
              <span className="font-bold text-white">{xpRemaining} XP</span>{" "}
              lagi untuk naik ke Level {computedLevel + 1}.
            </p>
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-bold text-blue-100">
              <span>Progres Level {computedLevel}</span>
              <span>{xpInCurrentLevel} / 100 XP</span>
            </div>
            <div className="h-3 w-full overflow-hidden rounded-full bg-white/20">
              <div
                className="h-full rounded-full bg-accent transition-all duration-500"
                style={{ width: `${xpInCurrentLevel}%` }}
              />
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 rounded-2xl bg-white/10 border border-white/15 p-5 text-center space-y-2">
          <Award className="mx-auto h-9 w-9 text-accent" />
          <p className="text-2xl font-extrabold">
            {unlockedCount} / {badges.length}
          </p>
          <p className="text-xs text-blue-100">Badge Terbuka</p>
          <p className="pt-1 text-[11px] font-bold text-accent">
            Klik untuk lihat cara dapat XP &rarr;
          </p>
        </div>
      </section>

      {/* Badges Grid */}
      <section className="rounded-2xl border border-border bg-card p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Medal className="h-5 w-5 text-warning" />
            <h2 className="text-base sm:text-lg font-bold text-heading">
              Koleksi Badge Pencapaian
            </h2>
          </div>
          <span className="text-xs text-muted">
            Klik badge untuk melihat detail &amp; progres
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
          {badges.map((badge) => (
            <button
              key={badge.id}
              type="button"
              onClick={() => setSelectedBadge(badge)}
              className={`rounded-2xl border p-5 text-center flex flex-col items-center justify-between gap-3 transition cursor-pointer hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md ${
                badge.unlocked
                  ? "border-border bg-background shadow-xs"
                  : "border-dashed border-slate-300 bg-slate-50/70 opacity-75 grayscale hover:grayscale-0 hover:opacity-100"
              }`}
            >
              <div
                className={`relative flex h-14 w-14 items-center justify-center rounded-2xl ${
                  badge.unlocked
                    ? `${badge.accentBg} ${badge.accentText}`
                    : "bg-slate-200 text-slate-500"
                }`}
              >
                {renderBadgeIcon(badge.icon)}
                {!badge.unlocked && (
                  <span className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-slate-700 text-white">
                    <Lock className="h-3 w-3" />
                  </span>
                )}
              </div>

              <div>
                <h3 className="text-sm font-extrabold text-heading">
                  {badge.title}
                </h3>
                <p className="mt-1 text-xs text-muted leading-relaxed">
                  {badge.description}
                </p>
              </div>

              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                  badge.unlocked
                    ? "bg-emerald-50 text-success"
                    : "bg-slate-200 text-slate-600"
                }`}
              >
                {badge.unlocked ? "Terbuka" : "Terkunci"}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Leaderboard Table */}
      <section className="rounded-2xl border border-border bg-card p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Crown className="h-5 w-5 text-warning" />
            <h2 className="text-base sm:text-lg font-bold text-heading">
              Peringkat Kelas (Top 10 XP)
            </h2>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {LEADERBOARD_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setGradeFilter(f.id)}
                className={`rounded-lg border px-2.5 py-1 text-xs font-bold transition cursor-pointer ${
                  gradeFilter === f.id
                    ? "border-primary bg-primary text-white"
                    : "border-border bg-background text-body hover:bg-slate-50"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="border-b border-border bg-background text-xs font-bold uppercase tracking-wider text-muted">
                <th className="px-4 py-3">Peringkat</th>
                <th className="px-4 py-3">Siswa</th>
                <th className="px-4 py-3">Kelas</th>
                <th className="px-4 py-3">Level</th>
                <th className="px-4 py-3">Streak</th>
                <th className="px-4 py-3 text-right">Total XP</th>
              </tr>
            </thead>
            <tbody>
              {visibleLeaderboard.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-8 text-center text-xs text-muted"
                  >
                    Belum ada data peringkat untuk filter kelas ini.
                  </td>
                </tr>
              ) : (
                visibleLeaderboard.map((entry, idx) => {
                  const isMe = entry.id === currentUserId;
                  const rank = idx + 1;
                  return (
                    <tr
                      key={entry.id}
                      className={`border-b border-border/60 last:border-b-0 ${
                        isMe
                          ? "bg-primary-light/70 font-semibold"
                          : "hover:bg-slate-50"
                      }`}
                    >
                      <td className="px-4 py-3 font-extrabold text-heading">
                        #{rank}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full text-xs font-bold text-white ${
                              isMe ? "bg-primary" : "bg-slate-400"
                            }`}
                          >
                            {entry.avatarUrl ? (
                              /* eslint-disable-next-line @next/next/no-img-element */
                              <img
                                src={entry.avatarUrl}
                                alt={entry.fullName}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              entry.fullName.charAt(0).toUpperCase()
                            )}
                          </span>
                          <span className="text-heading font-semibold">
                            {entry.fullName}
                            {isMe && (
                              <span className="ml-2 rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-white">
                                Kamu
                              </span>
                            )}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-muted">
                        {entry.grade ? `Kelas ${entry.grade}` : "-"}
                      </td>
                      <td className="px-4 py-3 text-xs font-bold text-warning">
                        Lvl {Math.floor(entry.xp / 100) + 1}
                      </td>
                      <td className="px-4 py-3 text-xs font-bold text-error">
                        {entry.streakDays} Hari
                      </td>
                      <td className="px-4 py-3 text-right font-extrabold text-primary">
                        {entry.xp} XP
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Badge Detail Modal */}
      {selectedBadge && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]"
        >
          <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-xl space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3.5">
                <div
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${
                    selectedBadge.unlocked
                      ? `${selectedBadge.accentBg} ${selectedBadge.accentText}`
                      : "bg-slate-200 text-slate-600"
                  }`}
                >
                  {renderBadgeIcon(selectedBadge.icon)}
                </div>
                <div>
                  <h3 className="text-lg font-extrabold text-heading">
                    {selectedBadge.title}
                  </h3>
                  <div className="mt-1 flex items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        selectedBadge.unlocked
                          ? "bg-emerald-50 text-success"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {selectedBadge.unlocked ? (
                        <>
                          <CheckCircle2 className="h-3 w-3" />
                          <span>Terbuka</span>
                        </>
                      ) : (
                        <>
                          <Lock className="h-3 w-3" />
                          <span>Terkunci</span>
                        </>
                      )}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-warning">
                      <Sparkles className="h-3 w-3" />+{selectedBadge.bonusXp}{" "}
                      XP
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedBadge(null)}
                className="rounded-lg p-1.5 text-muted hover:bg-slate-100 cursor-pointer"
                aria-label="Tutup modal badge"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Progress Bar */}
            <div className="rounded-xl border border-border bg-background p-4 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-muted">Progres Capaian</span>
                <span className="text-primary">
                  {selectedBadge.progressLabel}
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    selectedBadge.unlocked ? "bg-success" : "bg-primary"
                  }`}
                  style={{
                    width: `${Math.min(
                      100,
                      Math.round(
                        (selectedBadge.progressCurrent /
                          Math.max(1, selectedBadge.progressTarget)) *
                          100
                      )
                    )}%`,
                  }}
                />
              </div>
            </div>

            {/* Step-by-step instructions */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-muted mb-2.5">
                Cara Mendapatkan Badge
              </h4>
              <ol className="space-y-2">
                {selectedBadge.steps.map((step, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2.5 text-xs sm:text-sm text-body"
                  >
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary-light text-[11px] font-bold text-primary mt-0.5">
                      {i + 1}
                    </span>
                    <span className="leading-relaxed">{step}</span>
                  </li>
                ))}
              </ol>
            </div>

            {/* CTA */}
            <div className="pt-2 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setSelectedBadge(null)}
                className="rounded-xl border border-border bg-background px-4 py-2 text-xs font-bold text-body hover:bg-slate-100 cursor-pointer"
              >
                Tutup
              </button>
              <Link
                href={selectedBadge.ctaHref}
                className="inline-flex items-center gap-1.5 rounded-xl bg-primary hover:bg-primary-hover px-4 py-2 text-xs font-bold text-white shadow-xs transition"
              >
                <span>{selectedBadge.ctaLabel}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      )}
      {/* XP Guide Modal */}
      <XpGuideModal
        open={xpGuideOpen}
        onClose={() => setXpGuideOpen(false)}
        xp={xp}
      />
    </div>
  );
}
