"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  BadgeCheck,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  User,
  UserPlus,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type GradeLevel = "X" | "XI" | "XII";

export default function RegisterPage() {
  const router = useRouter();
  const [registerTab, setRegisterTab] = useState<"siswa" | "guru">("siswa");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [nip, setNip] = useState("");
  const [password, setPassword] = useState("");
  const [grade, setGrade] = useState<GradeLevel>("XII");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);
    setLoading(true);

    try {
      const supabase = createClient();

      if (registerTab === "guru") {
        const cleanNip = nip.replace(/\s+/g, "").trim();
        const res = await fetch("/api/auth/register-guru", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            nip: cleanNip,
            full_name: fullName.trim(),
            password,
          }),
        });

        const data = (await res.json()) as {
          success?: boolean;
          email?: string;
          error?: string;
        };

        if (!res.ok) {
          setError(data.error ?? "Gagal mendaftarkan akun guru.");
          return;
        }

        // Auto-login as guru
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: data.email ?? `${cleanNip}@guru.skemakita.id`,
          password,
        });

        if (signInError) {
          setSuccessMessage(
            "Akun guru berhasil dibuat! Silakan masuk melalui tab Guru di halaman Masuk."
          );
          return;
        }

        router.push("/");
        router.refresh();
        return;
      }

      // Siswa registration
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: fullName.trim(),
            role: "siswa",
            grade,
          },
        },
      });

      if (signUpError) {
        if (signUpError.message.toLowerCase().includes("already registered")) {
          setError(
            "Email ini sudah terdaftar. Silakan masuk (login) atau gunakan fitur Lupa Kata Sandi."
          );
        } else {
          setError(signUpError.message);
        }
        return;
      }

      if (data?.user?.identities && data.user.identities.length === 0) {
        setError(
          "Email ini sudah terdaftar. Silakan masuk (login) atau gunakan fitur Lupa Kata Sandi."
        );
        return;
      }

      if (data.session) {
        router.push("/");
        router.refresh();
        return;
      }

      setSuccessMessage(
        "Pendaftaran berhasil! Silakan cek kotak masuk email kamu untuk verifikasi sebelum masuk."
      );
    } catch {
      setError("Terjadi kesalahan saat mendaftar. Silakan coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center mb-7">
          <div className="flex items-center gap-3">
            <div className="relative h-11 w-11 overflow-hidden rounded-xl border border-border bg-white shadow-xs">
              <Image
                src="/images/logo-icon.jpg"
                alt="Logo SkemaKita"
                fill
                sizes="44px"
                className="object-cover"
                priority
              />
            </div>
            <span className="text-2xl font-extrabold tracking-tight text-heading">
              Skema<span className="text-primary">Kita</span>
            </span>
          </div>
          <p className="mt-2 text-sm text-muted">
            Buat akun baru dan mulai perjalanan belajarmu
          </p>
        </div>

        {/* Auth Card */}
        <div className="rounded-2xl border border-border bg-card p-6 sm:p-8 shadow-[0_2px_10px_rgba(15,23,42,0.04)]">
          {/* Tab Switch */}
          <div className="grid grid-cols-2 gap-2 rounded-xl border border-border bg-background p-1 mb-5">
            <button
              type="button"
              onClick={() => {
                setRegisterTab("siswa");
                setError(null);
                setSuccessMessage(null);
              }}
              className={`flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-bold transition cursor-pointer ${
                registerTab === "siswa"
                  ? "bg-primary text-white shadow-xs"
                  : "text-body hover:text-primary"
              }`}
            >
              <GraduationCap className="h-4 w-4" />
              <span>Daftar Siswa</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setRegisterTab("guru");
                setError(null);
                setSuccessMessage(null);
              }}
              className={`flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-bold transition cursor-pointer ${
                registerTab === "guru"
                  ? "bg-primary text-white shadow-xs"
                  : "text-body hover:text-primary"
              }`}
            >
              <ShieldCheck className="h-4 w-4" />
              <span>Daftar Guru</span>
            </button>
          </div>

          <h1 className="text-xl font-bold text-heading">
            {registerTab === "guru" ? "Daftar Akun Guru" : "Daftar Akun Siswa"}
          </h1>
          <p className="mt-1 text-xs text-muted">
            {registerTab === "guru"
              ? "Masukkan NIP resmi yang terdaftar untuk membuat akun Guru."
              : "Lengkapi data di bawah untuk membuat akun siswa SkemaKita."}
          </p>

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-error"
            >
              {error}
            </div>
          )}

          {successMessage && (
            <div
              role="status"
              className="mt-4 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0 text-success mt-0.5" />
              <div>
                <p>{successMessage}</p>
                <Link
                  href="/login"
                  className="mt-1.5 inline-block font-bold text-primary hover:underline"
                >
                  Ke halaman Masuk &rarr;
                </Link>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {/* Full Name */}
            <div>
              <label
                htmlFor="full_name"
                className="block text-xs font-semibold text-heading mb-1.5"
              >
                Nama Lengkap
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
                <input
                  id="full_name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={
                    registerTab === "guru"
                      ? "Budi Santoso, S.Pd."
                      : "Andi Pratama"
                  }
                  className="w-full rounded-xl border border-border bg-background py-2.5 pl-10 pr-4 text-sm text-heading placeholder:text-muted focus:border-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/15 transition"
                />
              </div>
            </div>

            {registerTab === "siswa" ? (
              <div>
                <label
                  htmlFor="email"
                  className="block text-xs font-semibold text-heading mb-1.5"
                >
                  Email
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
                  <input
                    id="email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="andi@sekolah.sch.id"
                    className="w-full rounded-xl border border-border bg-background py-2.5 pl-10 pr-4 text-sm text-heading placeholder:text-muted focus:border-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/15 transition"
                  />
                </div>
              </div>
            ) : (
              <div>
                <label
                  htmlFor="nip"
                  className="block text-xs font-semibold text-heading mb-1.5"
                >
                  NIP Guru
                </label>
                <div className="relative">
                  <BadgeCheck className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
                  <input
                    id="nip"
                    type="text"
                    required
                    value={nip}
                    onChange={(e) => setNip(e.target.value)}
                    placeholder="198501012010011001"
                    className="w-full rounded-xl border border-border bg-background py-2.5 pl-10 pr-4 text-sm text-heading placeholder:text-muted focus:border-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/15 transition"
                  />
                </div>
              </div>
            )}

            {/* Password */}
            <div>
              <label
                htmlFor="password"
                className="block text-xs font-semibold text-heading mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className="w-full rounded-xl border border-border bg-background py-2.5 pl-10 pr-10 text-sm text-heading placeholder:text-muted focus:border-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/15 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-heading cursor-pointer"
                  aria-label={
                    showPassword
                      ? "Sembunyikan password"
                      : "Tampilkan password"
                  }
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {/* Grade Selector (when Siswa) */}
            {registerTab === "siswa" && (
              <div>
                <span className="block text-xs font-semibold text-heading mb-1.5">
                  Kelas
                </span>
                <div className="grid grid-cols-3 gap-2.5">
                  {(["X", "XI", "XII"] as GradeLevel[]).map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setGrade(item)}
                      className={`rounded-xl border py-2 text-xs font-bold transition cursor-pointer ${
                        grade === item
                          ? "border-primary bg-primary text-white"
                          : "border-border bg-background text-body hover:bg-slate-50"
                      }`}
                    >
                      Kelas {item}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-primary hover:bg-primary-hover disabled:opacity-60 py-2.5 px-4 text-sm font-bold text-white shadow-sm shadow-primary/20 transition cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Mendaftarkan...</span>
                </>
              ) : (
                <>
                  <UserPlus className="h-4 w-4" />
                  <span>
                    {registerTab === "guru"
                      ? "Daftar sebagai Guru"
                      : "Daftar Sekarang"}
                  </span>
                </>
              )}
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-muted">
            Sudah punya akun?{" "}
            <Link
              href="/login"
              className="font-bold text-primary hover:text-primary-hover hover:underline"
            >
              Masuk di sini
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
