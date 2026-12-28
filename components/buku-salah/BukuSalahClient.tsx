"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  AlertCircle,
  BookX,
  BotMessageSquare,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Trash2,
  X,
} from "lucide-react";
import { MarkdownRenderer } from "@/components/MarkdownRenderer";
import { createClient } from "@/lib/supabase/client";
import {
  TUTOR_PROMPT_STORAGE_KEY,
  buildMistakeTutorPrompt,
} from "@/lib/utils/tutor-handoff";

export interface MistakeItem {
  id: string;
  quizTitle: string;
  subjectName: string;
  questionText: string;
  options: Record<string, string>;
  correctAnswer: string;
  userAnswer: string;
  explanation: string;
  isMastered: boolean;
  wrongCount: number;
  lastAttemptedAt: string | null;
}

interface BukuSalahClientProps {
  userId: string;
  initialMistakes: MistakeItem[];
}

export function BukuSalahClient({
  userId,
  initialMistakes,
}: BukuSalahClientProps) {
  const router = useRouter();
  const [mistakes, setMistakes] = useState<MistakeItem[]>(initialMistakes);
  const [subjectFilter, setSubjectFilter] = useState<string>("Semua");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "unmastered" | "mastered"
  >("all");
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const showToast = (type: "success" | "error", text: string) => {
    setToast({ type, text });
    window.setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 3500);
  };

  const subjects = useMemo(() => {
    const set = new Set<string>();
    for (const m of mistakes) {
      if (m.subjectName) set.add(m.subjectName);
    }
    return ["Semua", ...Array.from(set).sort()];
  }, [mistakes]);

  const totalCount = mistakes.length;
  const masteredCount = mistakes.filter((m) => m.isMastered).length;
  const unmasteredCount = totalCount - masteredCount;

  const filtered = useMemo(() => {
    return mistakes.filter((m) => {
      if (subjectFilter !== "Semua" && m.subjectName !== subjectFilter) {
        return false;
      }
      if (statusFilter === "unmastered" && m.isMastered) return false;
      if (statusFilter === "mastered" && !m.isMastered) return false;
      return true;
    });
  }, [mistakes, subjectFilter, statusFilter]);

  const toggleExplanation = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleToggleMastered = async (item: MistakeItem) => {
    setBusyId(item.id);
    const nextMastered = !item.isMastered;

    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("mistake_bank")
        .update({ is_mastered: nextMastered })
        .eq("id", item.id)
        .eq("user_id", userId);

      if (error) {
        showToast("error", `Gagal memperbarui status: ${error.message}`);
        return;
      }

      setMistakes((prev) =>
        prev.map((m) =>
          m.id === item.id ? { ...m, isMastered: nextMastered } : m
        )
      );
      showToast(
        "success",
        nextMastered
          ? "Soal ditandai sudah dikuasai!"
          : "Soal dikembalikan ke daftar belum dikuasai."
      );
      router.refresh();
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    setBusyId(id);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("mistake_bank")
        .delete()
        .eq("id", id)
        .eq("user_id", userId);

      if (error) {
        showToast("error", `Gagal menghapus soal: ${error.message}`);
        return;
      }

      setMistakes((prev) => prev.filter((m) => m.id !== id));
      showToast("success", "Soal berhasil dihapus dari Buku Salah.");
      router.refresh();
    } finally {
      setBusyId(null);
    }
  };

  const handleAskAiTutor = (item: MistakeItem) => {
    try {
      const prompt = buildMistakeTutorPrompt({
        questionText: item.questionText,
        correctAnswer: item.correctAnswer,
        userAnswer: item.userAnswer,
      });
      window.sessionStorage.setItem(TUTOR_PROMPT_STORAGE_KEY, prompt);
    } catch {
      // Ignore storage error
    }
    router.push("/ai-tutor");
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-[26px] font-extrabold tracking-tight text-heading">
          Buku Salah (Mistake Bank)
        </h1>
        <p className="mt-1 text-sm text-muted">
          Kumpulan otomatis soal yang pernah keliru saat latihan. Pelajari
          kembali atau tanyakan langsung ke AI Tutor!
        </p>
      </div>

      {/* Floating Toast */}
      {toast && (
        <div
          role={toast.type === "error" ? "alert" : "status"}
          className={`fixed top-20 right-4 sm:right-6 z-50 max-w-md flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs sm:text-sm font-semibold shadow-lg ${
            toast.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-red-200 bg-red-50 text-error"
          }`}
        >
          <div className="flex items-center gap-2">
            {toast.type === "success" ? (
              <CheckCircle2 className="h-4 w-4 text-success shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 text-error shrink-0" />
            )}
            <span>{toast.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="rounded-lg p-1 hover:bg-black/5 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* 3 Summary Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          <span className="absolute inset-y-0 left-0 w-1.5 bg-primary" />
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted">
            Total Soal Salah
          </p>
          <p className="mt-2 text-3xl font-extrabold text-heading">
            {totalCount}
          </p>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          <span className="absolute inset-y-0 left-0 w-1.5 bg-secondary" />
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted">
            Belum Dikuasai
          </p>
          <p className="mt-2 text-3xl font-extrabold text-error">
            {unmasteredCount}
          </p>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          <span className="absolute inset-y-0 left-0 w-1.5 bg-success" />
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted">
            Sudah Dikuasai
          </p>
          <p className="mt-2 text-3xl font-extrabold text-success">
            {masteredCount}
          </p>
        </div>
      </section>

      {/* Filters */}
      <div className="rounded-2xl border border-border bg-card p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-muted mr-1">Mapel:</span>
          {subjects.map((subj) => (
            <button
              key={subj}
              type="button"
              onClick={() => setSubjectFilter(subj)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                subjectFilter === subj
                  ? "border-primary bg-primary-light text-primary"
                  : "border-border bg-background text-body hover:bg-slate-50"
              }`}
            >
              {subj}
            </button>
          ))}
        </div>

        <div className="inline-flex rounded-xl border border-border bg-background p-1 self-start">
          {(
            [
              { id: "all", label: "Semua" },
              { id: "unmastered", label: "Belum Dikuasai" },
              { id: "mastered", label: "Sudah Dikuasai" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                statusFilter === tab.id
                  ? "bg-primary text-white"
                  : "text-muted hover:text-heading"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Mistakes List */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center">
          <BookX className="mx-auto h-10 w-10 text-muted/50 mb-3" />
          <h2 className="text-base font-bold text-heading">
            {mistakes.length === 0
              ? "Buku Salah masih kosong!"
              : "Tidak ada soal pada filter ini"}
          </h2>
          <p className="mt-1 text-xs text-muted">
            {mistakes.length === 0
              ? "Soal yang keliru saat kamu mengerjakan latihan soal akan otomatis tercatat di sini."
              : "Coba ubah filter mata pelajaran atau status penguasaan."}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((item) => {
            const isExpanded = Boolean(expandedIds[item.id]);
            const isBusy = busyId === item.id;
            const optionEntries = Object.entries(item.options).filter(([, val]) =>
              Boolean(val)
            );

            return (
              <article
                key={item.id}
                className={`rounded-2xl border bg-card p-5 sm:p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-4 ${
                  item.isMastered ? "border-emerald-200" : "border-border"
                }`}
              >
                {/* Top Meta */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-primary-light px-2.5 py-0.5 text-[11px] font-bold text-primary">
                      {item.subjectName}
                    </span>
                    <span className="rounded-full border border-border bg-background px-2.5 py-0.5 text-[11px] font-semibold text-body">
                      {item.quizTitle}
                    </span>
                    <span className="rounded-full bg-red-50 border border-red-200 px-2.5 py-0.5 text-[11px] font-bold text-error">
                      Salah {item.wrongCount}x
                    </span>
                  </div>

                  <span
                    className={`rounded-full px-3 py-0.5 text-[11px] font-bold ${
                      item.isMastered
                        ? "bg-emerald-50 text-success"
                        : "bg-amber-50 text-warning"
                    }`}
                  >
                    {item.isMastered ? "Sudah Dikuasai" : "Belum Dikuasai"}
                  </span>
                </div>

                {/* Question Text */}
                <div className="text-sm sm:text-base font-bold text-heading">
                  <MarkdownRenderer
                    content={item.questionText}
                    className="text-sm sm:text-base font-bold text-heading"
                  />
                </div>

                {/* Options */}
                {optionEntries.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {optionEntries.map(([key, val]) => {
                      const isCorrect = item.correctAnswer === key;
                      const isUserWrong = item.userAnswer === key && !isCorrect;
                      return (
                        <div
                          key={key}
                          className={`rounded-xl border px-3 py-2 text-xs flex items-start gap-2 ${
                            isCorrect
                              ? "border-success bg-emerald-50 text-emerald-900 font-semibold"
                              : isUserWrong
                              ? "border-error bg-red-50 text-red-900 font-semibold"
                              : "border-border bg-background text-body"
                          }`}
                        >
                          <span className="font-extrabold shrink-0">
                            {key}.
                          </span>
                          <MarkdownRenderer
                            content={val}
                            inline
                            className="text-xs"
                          />
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Answer Comparison */}
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <span className="rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 font-bold text-error">
                    Jawaban Kamu: {item.userAnswer || "-"}
                  </span>
                  <span className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 font-bold text-success">
                    Kunci Jawaban: {item.correctAnswer}
                  </span>
                </div>

                {/* Collapsible Explanation */}
                {isExpanded && (
                  <div className="rounded-xl border border-blue-100 bg-primary-light/60 p-4">
                    <p className="text-xs font-bold text-primary mb-1">
                      Pembahasan
                    </p>
                    <MarkdownRenderer
                      content={
                        item.explanation ||
                        "Belum ada pembahasan untuk soal ini."
                      }
                      className="text-xs sm:text-sm text-body"
                    />
                  </div>
                )}

                {/* Actions */}
                <div className="pt-3 border-t border-border/70 flex flex-wrap items-center justify-between gap-2.5">
                  <button
                    type="button"
                    onClick={() => toggleExplanation(item.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-background hover:bg-slate-100 px-3 py-2 text-xs font-bold text-heading transition cursor-pointer"
                  >
                    {isExpanded ? (
                      <>
                        <ChevronUp className="h-3.5 w-3.5" />
                        <span>Tutup Pembahasan</span>
                      </>
                    ) : (
                      <>
                        <ChevronDown className="h-3.5 w-3.5" />
                        <span>Lihat Pembahasan</span>
                      </>
                    )}
                  </button>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleAskAiTutor(item)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-primary hover:bg-primary-hover px-3.5 py-2 text-xs font-bold text-white shadow-xs transition cursor-pointer"
                    >
                      <BotMessageSquare className="h-3.5 w-3.5" />
                      <span>Tanya AI Tutor</span>
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleToggleMastered(item)}
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition cursor-pointer disabled:opacity-50 ${
                        item.isMastered
                          ? "border-amber-200 bg-amber-50 hover:bg-amber-100 text-warning"
                          : "border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-success"
                      }`}
                    >
                      {item.isMastered ? (
                        <>
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>Ulangi Lagi</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Tandai Dikuasai</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleDelete(item.id)}
                      aria-label="Hapus dari Buku Salah"
                      className="rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 p-2 text-error transition cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
