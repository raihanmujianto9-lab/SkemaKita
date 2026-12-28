"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  Eye,
  FileText,
  GraduationCap,
  Loader2,
  Sparkles,
} from "lucide-react";
import { MarkdownRenderer } from "@/components/MarkdownRenderer";
import { useXpToast } from "@/components/ui/XpToastProvider";
import { createClient } from "@/lib/supabase/client";
import { calculateLevel } from "@/lib/supabase/xp-streak";

interface MaterialDetailClientProps {
  userId: string;
  currentXp: number;
  material: {
    id: string;
    subjectId: number | null;
    title: string;
    subjectName: string;
    grade: string | null;
    estimatedMinutes: number;
    content: string;
    pdfUrl: string | null;
    pdfName: string | null;
  };
  alreadyCompleted: boolean;
}

export function MaterialDetailClient({
  userId,
  currentXp,
  material,
  alreadyCompleted,
}: MaterialDetailClientProps) {
  const router = useRouter();
  const { showXpToast } = useXpToast();
  const [completed, setCompleted] = useState(alreadyCompleted);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // PDF viewer & AI Summary state
  const [showPdfPreview, setShowPdfPreview] = useState(false);
  const [summarizingPdf, setSummarizingPdf] = useState(false);
  const [pdfSummaryError, setPdfSummaryError] = useState<string | null>(null);
  const [pdfSummary, setPdfSummary] = useState<{
    summary: string;
    key_points: string[];
  } | null>(null);

  const handleSummarizePdf = async () => {
    if (!material.pdfUrl || summarizingPdf) return;
    setSummarizingPdf(true);
    setPdfSummaryError(null);

    try {
      const res = await fetch("/api/ai/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pdfUrl: material.pdfUrl,
          title: material.title,
          mode: "material_summary",
        }),
      });

      const data = (await res.json()) as {
        summary?: string;
        key_points?: string[];
        error?: string;
      };

      if (!res.ok) {
        setPdfSummaryError(data.error ?? "Gagal merangkum dokumen PDF.");
        return;
      }

      setPdfSummary({
        summary: data.summary ?? "",
        key_points: Array.isArray(data.key_points) ? data.key_points : [],
      });
    } catch {
      setPdfSummaryError("Koneksi gagal saat merangkum PDF.");
    } finally {
      setSummarizingPdf(false);
    }
  };

  const handleMarkComplete = async () => {
    setError(null);
    setSuccessMessage(null);
    setLoading(true);

    try {
      const supabase = createClient();

      const { error: logError } = await supabase.from("learning_logs").insert({
        user_id: userId,
        material_id: material.id,
        subject_id: material.subjectId,
        duration_minutes: material.estimatedMinutes,
      });

      if (logError) {
        setError(logError.message);
        return;
      }

      const nextXp = currentXp + 10;
      const { error: profileError } = await supabase
        .from("profiles")
        .update({ xp: nextXp, level: calculateLevel(nextXp) })
        .eq("id", userId);

      if (profileError) {
        setError(profileError.message);
        return;
      }

      setCompleted(true);
      setSuccessMessage(
        `Materi selesai dipelajari! Log belajar (${material.estimatedMinutes} menit) tersimpan dan kamu mendapatkan +10 XP.`
      );
      showXpToast("+10 XP! Materi selesai dipelajari", {
        prevXp: currentXp,
        nextXp,
      });
      router.refresh();
    } catch {
      setError("Gagal menyimpan progres belajar. Silakan coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Back Link */}
      <Link
        href="/materi"
        className="inline-flex items-center gap-2 text-xs font-bold text-muted hover:text-primary transition"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Kembali ke Materi &amp; Soal</span>
      </Link>

      {/* Main Material Card */}
      <article className="rounded-2xl border border-border bg-card p-6 sm:p-8 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
        {/* Badges */}
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-light px-3 py-1 text-xs font-bold text-primary">
            <BookOpen className="h-3.5 w-3.5" />
            {material.subjectName}
          </span>
          {material.grade && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1 text-xs font-bold text-body">
              <GraduationCap className="h-3.5 w-3.5 text-muted" />
              Kelas {material.grade}
            </span>
          )}
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1 text-xs font-semibold text-muted">
            <Clock className="h-3.5 w-3.5" />
            Estimasi {material.estimatedMinutes} menit
          </span>
        </div>

        {/* Title */}
        <h1 className="mt-4 text-2xl sm:text-3xl font-extrabold tracking-tight text-heading">
          {material.title}
        </h1>

        <hr className="my-6 border-border" />

        {/* Content */}
        {material.content.trim() ? (
          <MarkdownRenderer content={material.content} />
        ) : (
          <p className="text-sm text-muted italic">
            Konten materi belum tersedia.
          </p>
        )}

        {/* PDF Document Card */}
        {material.pdfUrl && (
          <div className="mt-8 rounded-2xl border border-blue-200 bg-primary-light/40 p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary text-white shadow-xs">
                  <FileText className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold uppercase tracking-wider text-primary">
                    Dokumen Materi (PDF)
                  </p>
                  <p className="text-sm font-extrabold text-heading truncate">
                    {material.pdfName || "Lampiran Materi.pdf"}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowPdfPreview((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card hover:bg-slate-50 px-3.5 py-2 text-xs font-bold text-heading transition cursor-pointer"
                >
                  <Eye className="h-3.5 w-3.5 text-primary" />
                  <span>{showPdfPreview ? "Tutup PDF" : "Baca PDF"}</span>
                </button>

                <a
                  href={material.pdfUrl}
                  download={material.pdfName || "materi.pdf"}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card hover:bg-slate-50 px-3.5 py-2 text-xs font-bold text-heading transition"
                >
                  <Download className="h-3.5 w-3.5 text-primary" />
                  <span>Download PDF</span>
                </a>

                <button
                  type="button"
                  disabled={summarizingPdf}
                  onClick={() => void handleSummarizePdf()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-secondary hover:bg-[#ff5252] disabled:opacity-60 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition cursor-pointer"
                >
                  {summarizingPdf ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Merangkum...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>Rangkum dengan AI</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {showPdfPreview && (
              <div className="space-y-2 pt-2 border-t border-blue-200/70">
                <div className="flex justify-end">
                  <a
                    href={material.pdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline"
                  >
                    <span>Buka di Tab Baru</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
                <iframe
                  src={material.pdfUrl}
                  title={material.pdfName || "Preview PDF Materi"}
                  className="w-full h-[540px] rounded-xl border border-border bg-white"
                />
              </div>
            )}

            {pdfSummaryError && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-error"
              >
                {pdfSummaryError}
              </div>
            )}

            {pdfSummary && (
              <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-primary" />
                  <h2 className="text-sm font-extrabold text-heading">
                    Ringkasan AI dari Dokumen PDF
                  </h2>
                </div>
                <MarkdownRenderer content={pdfSummary.summary} />

                {pdfSummary.key_points.length > 0 && (
                  <div className="pt-3 border-t border-border/70">
                    <p className="text-xs font-bold uppercase tracking-wider text-muted mb-2.5">
                      Poin Penting &amp; Konsep Kunci
                    </p>
                    <ul className="space-y-2">
                      {pdfSummary.key_points.map((pt, idx) => (
                        <li
                          key={idx}
                          className="flex items-start gap-2.5 text-xs sm:text-sm text-body"
                        >
                          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary-light text-[11px] font-bold text-primary mt-0.5">
                            {idx + 1}
                          </span>
                          <MarkdownRenderer
                            content={pt}
                            className="text-xs sm:text-sm"
                          />
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Feedback Banners */}
        {error && (
          <div
            role="alert"
            className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-error"
          >
            {error}
          </div>
        )}

        {successMessage && (
          <div
            role="status"
            className="mt-6 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-success mt-0.5" />
            <span>{successMessage}</span>
          </div>
        )}

        {/* Action Footer */}
        <div className="mt-8 pt-6 border-t border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="text-xs text-muted">
            {completed
              ? "Kamu sudah menandai bab ini selesai dipelajari."
              : "Selesaikan membaca bab ini untuk mencatat waktu belajar dan meraih +10 XP."}
          </div>

          <button
            type="button"
            onClick={handleMarkComplete}
            disabled={loading || completed}
            className={`inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold transition cursor-pointer ${
              completed
                ? "bg-emerald-50 text-success border border-emerald-200 cursor-default"
                : "bg-primary hover:bg-primary-hover text-white shadow-sm shadow-primary/20 disabled:opacity-60"
            }`}
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Menyimpan...</span>
              </>
            ) : completed ? (
              <>
                <CheckCircle2 className="h-4 w-4" />
                <span>Selesai Dipelajari</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                <span>Tandai Selesai Belajar (+10 XP)</span>
              </>
            )}
          </button>
        </div>
      </article>
    </div>
  );
}
