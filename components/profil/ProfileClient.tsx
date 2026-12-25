"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  BookOpenCheck,
  Calendar,
  CheckCircle2,
  Flame,
  GraduationCap,
  Loader2,
  Save,
  Sparkles,
  University,
  User,
  Zap,
} from "lucide-react";
import type { AuthenticatedProfile } from "@/lib/supabase/auth-profile";
import { createClient } from "@/lib/supabase/client";

interface ProfileClientProps {
  profile: AuthenticatedProfile;
  email: string;
}

export function ProfileClient({ profile, email }: ProfileClientProps) {
  const router = useRouter();
  const [fullName, setFullName] = useState(profile.fullName);
  const [role, setRole] = useState<"siswa" | "guru">(
    profile.role === "guru" ? "guru" : "siswa"
  );
  const [grade, setGrade] = useState<"X" | "XI" | "XII">(
    profile.grade === "X" || profile.grade === "XI" ? profile.grade : "XII"
  );
  const [targetUniversity, setTargetUniversity] = useState(
    profile.targetUniversity ?? ""
  );
  const [targetMajor, setTargetMajor] = useState(profile.targetMajor ?? "");
  const [utbkDate, setUtbkDate] = useState(
    profile.utbkDate ? profile.utbkDate.slice(0, 10) : ""
  );

  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    setError(null);

    try {
      const supabase = createClient();
      const { error: updateError } = await supabase
        .from("profiles")
        .update({
          full_name: fullName.trim() || profile.fullName,
          role,
          grade: role === "siswa" ? grade : null,
          target_university: targetUniversity.trim() || null,
          target_major: targetMajor.trim() || null,
          utbk_date: utbkDate || null,
        })
        .eq("id", profile.id);

      if (updateError) {
        setError(updateError.message);
        return;
      }

      setSaved(true);
      router.refresh();
    } catch {
      setError("Gagal menyimpan perubahan profil.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl sm:text-[26px] font-extrabold tracking-tight text-heading">
          Profil &amp; Target UTBK
        </h1>
        <p className="mt-1 text-sm text-muted">
          Kelola data diri, target kampus impian, dan jadwal UTBK kamu.
        </p>
      </div>

      {/* Summary Header Card */}
      <div className="rounded-2xl border border-border bg-card p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-xl font-extrabold text-white shadow-sm">
            {profile.initial}
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-heading">
              {profile.fullName}
            </h2>
            <p className="text-xs text-muted">{email}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-error">
            <Flame className="h-3.5 w-3.5 fill-current" />
            {profile.streakDays} Hari Streak
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-bold text-warning">
            <Zap className="h-3.5 w-3.5 fill-current" />
            Level {profile.level} ({profile.xp} XP)
          </span>
        </div>
      </div>

      {/* Edit Form */}
      <form
        onSubmit={handleSave}
        className="rounded-2xl border border-border bg-card p-6 sm:p-8 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-5"
      >
        {error && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-error"
          >
            {error}
          </div>
        )}

        {saved && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800"
          >
            <CheckCircle2 className="h-4 w-4 text-success shrink-0" />
            <span>
              Profil berhasil diperbarui! Hitung mundur &amp; target di sidebar
              telah disinkronkan.
            </span>
          </div>
        )}

        <div>
          <label
            htmlFor="profile-fullname"
            className="block text-xs font-semibold text-heading mb-1.5"
          >
            Nama Lengkap
          </label>
          <div className="relative">
            <User className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
            <input
              id="profile-fullname"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-xl border border-border bg-background py-2.5 pl-10 pr-4 text-sm text-heading focus:border-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/15"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <span className="block text-xs font-semibold text-heading mb-1.5">
              Peran (Role)
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setRole("siswa")}
                className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-bold transition cursor-pointer ${
                  role === "siswa"
                    ? "border-primary bg-primary-light text-primary"
                    : "border-border bg-background text-body"
                }`}
              >
                <GraduationCap className="h-4 w-4" />
                <span>Siswa</span>
              </button>
              <button
                type="button"
                onClick={() => setRole("guru")}
                className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-bold transition cursor-pointer ${
                  role === "guru"
                    ? "border-primary bg-primary-light text-primary"
                    : "border-border bg-background text-body"
                }`}
              >
                <BookOpenCheck className="h-4 w-4" />
                <span>Guru</span>
              </button>
            </div>
          </div>

          {role === "siswa" && (
            <div>
              <span className="block text-xs font-semibold text-heading mb-1.5">
                Kelas
              </span>
              <div className="grid grid-cols-3 gap-2">
                {(["X", "XI", "XII"] as const).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGrade(g)}
                    className={`rounded-xl border py-2.5 text-xs font-bold transition cursor-pointer ${
                      grade === g
                        ? "border-primary bg-primary text-white"
                        : "border-border bg-background text-body"
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <hr className="border-border" />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="profile-university"
              className="block text-xs font-semibold text-heading mb-1.5"
            >
              Target Kampus Impian
            </label>
            <div className="relative">
              <University className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
              <input
                id="profile-university"
                type="text"
                value={targetUniversity}
                onChange={(e) => setTargetUniversity(e.target.value)}
                placeholder="Contoh: Institut Teknologi Bandung"
                className="w-full rounded-xl border border-border bg-background py-2.5 pl-10 pr-4 text-sm text-heading placeholder:text-muted focus:border-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/15"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="profile-major"
              className="block text-xs font-semibold text-heading mb-1.5"
            >
              Target Jurusan Impian
            </label>
            <div className="relative">
              <Sparkles className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
              <input
                id="profile-major"
                type="text"
                value={targetMajor}
                onChange={(e) => setTargetMajor(e.target.value)}
                placeholder="Contoh: Teknik Informatika"
                className="w-full rounded-xl border border-border bg-background py-2.5 pl-10 pr-4 text-sm text-heading placeholder:text-muted focus:border-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/15"
              />
            </div>
          </div>
        </div>

        <div>
          <label
            htmlFor="profile-utbk-date"
            className="block text-xs font-semibold text-heading mb-1.5"
          >
            Tanggal Jadwal UTBK / SNBT
          </label>
          <div className="relative max-w-xs">
            <Calendar className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
            <input
              id="profile-utbk-date"
              type="date"
              value={utbkDate}
              onChange={(e) => setUtbkDate(e.target.value)}
              className="w-full rounded-xl border border-border bg-background py-2.5 pl-10 pr-4 text-sm text-heading focus:border-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/15"
            />
          </div>
          <p className="mt-1 text-[11px] text-muted">
            Digunakan untuk menghitung mundur hari pada kartu Target UTBK di
            sidebar.
          </p>
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-primary hover:bg-primary-hover disabled:opacity-60 px-5 py-2.5 text-sm font-bold text-white shadow-sm shadow-primary/20 transition cursor-pointer"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            <span>{saving ? "Menyimpan..." : "Simpan Profil"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
