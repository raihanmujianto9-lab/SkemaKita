"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, CheckCircle2, Loader2, Mail, Send } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function LupaPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSent(false);
    setLoading(true);

    try {
      const supabase = createClient();
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        {
          redirectTo: `${window.location.origin}/reset-password`,
        }
      );

      if (resetError) {
        setError(resetError.message);
        return;
      }

      setSent(true);
    } catch {
      setError("Terjadi kesalahan saat mengirim tautan reset kata sandi.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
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
        </div>

        <div className="rounded-2xl border border-border bg-card p-6 sm:p-8 shadow-[0_2px_10px_rgba(15,23,42,0.04)]">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-muted hover:text-primary mb-4"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Kembali ke Masuk</span>
          </Link>

          <h1 className="text-xl font-bold text-heading">Lupa Kata Sandi</h1>
          <p className="mt-1 text-xs text-muted">
            Masukkan email akunmu. Kami akan mengirimkan tautan untuk mengatur
            ulang kata sandi.
          </p>

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-error"
            >
              {error}
            </div>
          )}

          {sent && (
            <div
              role="status"
              className="mt-4 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0 text-success mt-0.5" />
              <span>
                Tautan reset kata sandi telah dikirim! Silakan cek inbox atau
                folder spam email kamu.
              </span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="reset-email"
                className="block text-xs font-semibold text-heading mb-1.5"
              >
                Email Terdaftar
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
                <input
                  id="reset-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="andi@sekolah.sch.id"
                  className="w-full rounded-xl border border-border bg-background py-2.5 pl-10 pr-4 text-sm text-heading placeholder:text-muted focus:border-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/15 transition"
                />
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
                  <span>Mengirim...</span>
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  <span>Kirim Tautan Reset</span>
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
