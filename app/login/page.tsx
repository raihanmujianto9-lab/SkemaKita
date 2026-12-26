"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  BadgeCheck,
  Eye,
  EyeOff,
  GraduationCap,
  Loader2,
  Lock,
  LogIn,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const [loginTab, setLoginTab] = useState<"siswa" | "guru">("siswa");
  const [email, setEmail] = useState("");
  const [nip, setNip] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const supabase = createClient();
      const targetEmail =
        loginTab === "guru"
          ? `${nip.replace(/\s+/g, "").trim()}@guru.skemakita.id`
          : email.trim();

      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: targetEmail,
        password,
      });

      if (signInError) {
        if (loginTab === "guru") {
          setError("NIP atau kata sandi salah");
          return;
        }
        const msgLower = signInError.message.toLowerCase();
        if (msgLower.includes("email not confirmed")) {
          setError(
            "Email belum di verifikasi, coba cek di inbox atau spam"
          );
        } else if (msgLower.includes("invalid login credentials")) {
          setError("Email atau password salah");
        } else {
          setError(signInError.message);
        }
        return;
      }

      router.push("/");
      router.refresh();
    } catch {
      setError("Terjadi kesalahan saat masuk. Silakan coba lagi.");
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
            Masuk ke akun belajarmu dan lanjutkan progres di SkemaKita
          </p>
        </div>

        {/* Auth Card */}
        <div className="rounded-2xl border border-border bg-card p-6 sm:p-8 shadow-[0_2px_10px_rgba(15,23,42,0.04)]">
          {/* Role Tab Switch */}
          <div className="grid grid-cols-2 gap-2 rounded-xl border border-border bg-background p-1 mb-5">
            <button
              type="button"
              onClick={() => {
                setLoginTab("siswa");
                setError(null);
              }}
              className={`flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-bold transition cursor-pointer ${
                loginTab === "siswa"
                  ? "bg-primary text-white shadow-xs"
                  : "text-body hover:text-primary"
              }`}
            >
              <GraduationCap className="h-4 w-4" />
              <span>Siswa</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setLoginTab("guru");
                setError(null);
              }}
              className={`flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-bold transition cursor-pointer ${
                loginTab === "guru"
                  ? "bg-primary text-white shadow-xs"
                  : "text-body hover:text-primary"
              }`}
            >
              <ShieldCheck className="h-4 w-4" />
              <span>Guru</span>
            </button>
          </div>

          <h1 className="text-xl font-bold text-heading">
            {loginTab === "guru" ? "Masuk Akun Guru" : "Masuk Akun Siswa"}
          </h1>
          <p className="mt-1 text-xs text-muted">
            {loginTab === "guru"
              ? "Gunakan NIP dan kata sandi guru yang sudah terdaftar."
              : "Gunakan email dan password yang sudah terdaftar."}
          </p>

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-error"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {loginTab === "siswa" ? (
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
                    placeholder="Contoh: 198501012010011001"
                    className="w-full rounded-xl border border-border bg-background py-2.5 pl-10 pr-4 text-sm text-heading placeholder:text-muted focus:border-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/15 transition"
                  />
                </div>
              </div>
            )}

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="password"
                  className="block text-xs font-semibold text-heading"
                >
                  Password
                </label>
                {loginTab === "siswa" && (
                  <Link
                    href="/lupa-password"
                    className="text-xs font-bold text-primary hover:text-primary-hover hover:underline"
                  >
                    Lupa kata sandi?
                  </Link>
                )}
              </div>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan password"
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

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-primary hover:bg-primary-hover disabled:opacity-60 py-2.5 px-4 text-sm font-bold text-white shadow-sm shadow-primary/20 transition cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Memproses...</span>
                </>
              ) : (
                <>
                  <LogIn className="h-4 w-4" />
                  <span>
                    {loginTab === "guru" ? "Masuk sebagai Guru" : "Masuk"}
                  </span>
                </>
              )}
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-muted">
            Belum punya akun SkemaKita?{" "}
            <Link
              href="/register"
              className="font-bold text-primary hover:text-primary-hover hover:underline"
            >
              Daftar sekarang
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
