"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  BadgeCheck,
  Calendar,
  Camera,
  CheckCircle2,
  Flame,
  GraduationCap,
  Loader2,
  Save,
  ShieldCheck,
  Sparkles,
  University,
  Upload,
  User,
  X,
  Zap,
} from "lucide-react";
import type { AuthenticatedProfile } from "@/lib/supabase/auth-profile";
import { createClient } from "@/lib/supabase/client";
import { normalizeGrade } from "@/lib/utils/grade";

interface ProfileClientProps {
  profile: AuthenticatedProfile;
  email: string;
}

const PRESET_AVATARS = [
  "https://api.dicebear.com/9.x/thumbs/svg?seed=SkemaAndi",
  "https://api.dicebear.com/9.x/thumbs/svg?seed=SkemaBima",
  "https://api.dicebear.com/9.x/thumbs/svg?seed=SkemaCitra",
  "https://api.dicebear.com/9.x/thumbs/svg?seed=SkemaDina",
  "https://api.dicebear.com/9.x/thumbs/svg?seed=SkemaEko",
  "https://api.dicebear.com/9.x/thumbs/svg?seed=SkemaFani",
  "https://api.dicebear.com/9.x/thumbs/svg?seed=SkemaGilang",
  "https://api.dicebear.com/9.x/thumbs/svg?seed=SkemaHana",
];

const MAX_AVATAR_BYTES = 2 * 1024 * 1024; // 2 MB

export function ProfileClient({ profile, email }: ProfileClientProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [fullName, setFullName] = useState(profile.fullName);
  const isGuru = profile.role === "guru";
  const [grade, setGrade] = useState<"10" | "11" | "12">(
    normalizeGrade(profile.grade) ?? "12"
  );
  const [targetUniversity, setTargetUniversity] = useState(
    profile.targetUniversity ?? ""
  );
  const [targetMajor, setTargetMajor] = useState(profile.targetMajor ?? "");
  const [utbkDate, setUtbkDate] = useState(
    profile.utbkDate ? profile.utbkDate.slice(0, 10) : ""
  );
  const [avatarUrl, setAvatarUrl] = useState<string | null>(profile.avatarUrl);

  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  const handleUploadAvatar = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setError(null);
    setSaved(false);

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      setError("Format foto harus JPG, PNG, atau WebP.");
      return;
    }

    if (file.size > MAX_AVATAR_BYTES) {
      setError("Ukuran foto profil maksimal adalah 2 MB.");
      return;
    }

    setUploadingAvatar(true);
    try {
      const supabase = createClient();
      const rawExt = file.name.split(".").pop()?.toLowerCase();
      const ext =
        rawExt === "png" || rawExt === "webp" || rawExt === "jpg" || rawExt === "jpeg"
          ? rawExt
          : file.type === "image/png"
          ? "png"
          : file.type === "image/webp"
          ? "webp"
          : "jpg";

      const filePath = `${profile.id}/avatar.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(filePath, file, { upsert: true });

      if (uploadError) {
        setError(`Gagal mengunggah foto: ${uploadError.message}`);
        return;
      }

      const { data: publicUrlData } = supabase.storage
        .from("avatars")
        .getPublicUrl(filePath);

      const finalUrl = `${publicUrlData.publicUrl}?t=${Date.now()}`;
      setAvatarUrl(finalUrl);

      const { error: updateError } = await supabase
        .from("profiles")
        .update({ avatar_url: finalUrl })
        .eq("id", profile.id);

      if (updateError) {
        setError(updateError.message);
        return;
      }

      setSaved(true);
      router.refresh();
    } catch {
      setError("Terjadi kesalahan saat mengunggah foto profil.");
    } finally {
      setUploadingAvatar(false);
    }
  };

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
          ...(isGuru
            ? {}
            : {
                grade,
                target_university: targetUniversity.trim() || null,
                target_major: targetMajor.trim() || null,
                utbk_date: utbkDate || null,
              }),
          avatar_url: avatarUrl || null,
        })
        .eq("id", profile.id);

      if (updateError) {
        setError(updateError.message);
        setToast({ type: "error", text: `Gagal menyimpan: ${updateError.message}` });
        return;
      }

      setSaved(true);
      setToast({
        type: "success",
        text: "Perubahan profil berhasil disimpan!",
      });
      router.refresh();
    } catch {
      setError("Gagal menyimpan perubahan profil.");
      setToast({ type: "error", text: "Gagal menyimpan perubahan profil." });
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
          Kelola foto profil, data diri, target kampus impian, dan jadwal UTBK
          kamu.
        </p>
      </div>

      {/* Summary Header Card */}
      <div className="rounded-2xl border border-border bg-card p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-primary text-xl font-extrabold text-white shadow-sm">
            {avatarUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={avatarUrl}
                alt={profile.fullName}
                className="h-full w-full object-cover"
              />
            ) : (
              profile.initial
            )}
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-heading">
              {profile.fullName}
            </h2>
            <p className="text-xs text-muted">{email}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-primary-light px-3 py-1.5 text-xs font-bold text-primary">
            {isGuru ? (
              <ShieldCheck className="h-3.5 w-3.5" />
            ) : (
              <GraduationCap className="h-3.5 w-3.5" />
            )}
            <span>{isGuru ? "Akun Guru" : "Akun Siswa"}</span>
          </span>
          {!isGuru && (
            <>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-error">
                <Flame className="h-3.5 w-3.5 fill-current" />
                {profile.streakDays} Hari Streak
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-bold text-warning">
                <Zap className="h-3.5 w-3.5 fill-current" />
                Level {profile.level} ({profile.xp} XP)
              </span>
            </>
          )}
        </div>
      </div>

      {/* Edit Form */}
      <form
        onSubmit={handleSave}
        className="rounded-2xl border border-border bg-card p-6 sm:p-8 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-6"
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
              Profil berhasil diperbarui! Perubahan telah disinkronkan.
            </span>
          </div>
        )}

        {/* Avatar Picker Section */}
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-heading">
                <Camera className="h-4 w-4 text-primary" />
                <span>Foto / Avatar Profil</span>
              </span>
              <p className="text-[11px] text-muted mt-0.5">
                Pilih avatar preset atau unggah foto sendiri (JPG/PNG/WebP, maks
                2 MB).
              </p>
            </div>

            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleUploadAvatar}
                className="sr-only"
              />
              <button
                type="button"
                disabled={uploadingAvatar}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-primary-light hover:bg-primary hover:text-white px-3.5 py-2 text-xs font-bold text-primary transition cursor-pointer disabled:opacity-60"
              >
                {uploadingAvatar ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Upload className="h-3.5 w-3.5" />
                )}
                <span>
                  {uploadingAvatar ? "Mengunggah..." : "Unggah Foto Sendiri"}
                </span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-4 sm:grid-cols-8 gap-2.5">
            {PRESET_AVATARS.map((presetUrl, idx) => {
              const isSelected = avatarUrl === presetUrl;
              return (
                <button
                  key={presetUrl}
                  type="button"
                  onClick={() => {
                    setAvatarUrl(presetUrl);
                    setSaved(false);
                  }}
                  title={`Avatar Preset ${idx + 1}`}
                  className={`relative aspect-square overflow-hidden rounded-2xl border-2 bg-background p-1 transition cursor-pointer ${
                    isSelected
                      ? "border-primary ring-2 ring-primary/25 scale-[1.03]"
                      : "border-border hover:border-primary/50"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={presetUrl}
                    alt={`Avatar Preset ${idx + 1}`}
                    className="h-full w-full rounded-xl object-cover"
                  />
                </button>
              );
            })}
          </div>
        </div>

        <hr className="border-border" />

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
            <div className="inline-flex items-center gap-2 rounded-xl border border-border bg-background px-4 py-2.5 text-xs font-bold text-heading">
              {isGuru ? (
                <ShieldCheck className="h-4 w-4 text-primary" />
              ) : (
                <GraduationCap className="h-4 w-4 text-primary" />
              )}
              <span>{isGuru ? "Guru" : "Siswa"}</span>
            </div>
          </div>

          {isGuru ? (
            <div>
              <span className="block text-xs font-semibold text-heading mb-1.5">
                NIP Terdaftar
              </span>
              <div className="inline-flex items-center gap-2 rounded-xl border border-border bg-background px-4 py-2.5 text-xs font-bold text-heading">
                <BadgeCheck className="h-4 w-4 text-success" />
                <span>{profile.nip ?? "-"}</span>
              </div>
            </div>
          ) : (
            <div>
              <span className="block text-xs font-semibold text-heading mb-1.5">
                Kelas
              </span>
              <div className="grid grid-cols-3 gap-2">
                {(["10", "11", "12"] as const).map((g) => (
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
                    Kelas {g}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {!isGuru && (
          <>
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
          </>
        )}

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

      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-2xl border px-4 py-3 text-sm font-semibold shadow-lg transition-all ${
            toast.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-red-200 bg-red-50 text-red-800"
          }`}
        >
          {toast.type === "success" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
          )}
          <span>{toast.text}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Tutup notifikasi"
            className="ml-1 rounded-lg p-1 hover:bg-black/5 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
