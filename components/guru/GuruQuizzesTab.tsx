"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  CheckCircle2,
  Clock,
  Edit3,
  FileQuestion,
  ListChecks,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import { MarkdownRenderer } from "@/components/MarkdownRenderer";
import type {
  GuruQuestion,
  GuruQuiz,
  GuruSubject,
} from "@/components/guru/types";
import { createClient } from "@/lib/supabase/client";

interface GuruQuizzesTabProps {
  initialQuizzes: GuruQuiz[];
  initialQuestions: GuruQuestion[];
  subjects: GuruSubject[];
  onNotify: (type: "success" | "error", text: string) => void;
}

const OPTION_KEYS = ["A", "B", "C", "D", "E"] as const;

interface AiPreviewQuestion {
  question_text: string;
  options: { A: string; B: string; C: string; D: string; E: string };
  correct_option: "A" | "B" | "C" | "D" | "E";
  explanation: string;
}

export function GuruQuizzesTab({
  initialQuizzes,
  initialQuestions,
  subjects,
  onNotify,
}: GuruQuizzesTabProps) {
  const router = useRouter();
  const [quizzes, setQuizzes] = useState<GuruQuiz[]>(initialQuizzes);
  const [questions, setQuestions] = useState<GuruQuestion[]>(initialQuestions);

  // Quiz Modal state
  const [quizModalOpen, setQuizModalOpen] = useState(false);
  const [editingQuizId, setEditingQuizId] = useState<string | null>(null);
  const [quizSubjectId, setQuizSubjectId] = useState<number>(
    subjects[0]?.id ?? 1
  );
  const [quizTitle, setQuizTitle] = useState("");
  const [quizType, setQuizType] = useState<"harian" | "kuis" | "tryout">(
    "harian"
  );
  const [quizGrade, setQuizGrade] = useState("X");
  const [quizDuration, setQuizDuration] = useState("20");
  const [savingQuiz, setSavingQuiz] = useState(false);

  // Question Manager state
  const [activeQuizForQuestions, setActiveQuizForQuestions] =
    useState<GuruQuiz | null>(null);
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(
    null
  );
  const [orderIndex, setOrderIndex] = useState("1");
  const [questionText, setQuestionText] = useState("");
  const [optionA, setOptionA] = useState("");
  const [optionB, setOptionB] = useState("");
  const [optionC, setOptionC] = useState("");
  const [optionD, setOptionD] = useState("");
  const [optionE, setOptionE] = useState("");
  const [correctOption, setCorrectOption] = useState<
    "A" | "B" | "C" | "D" | "E"
  >("A");
  const [explanation, setExplanation] = useState("");
  const [savingQuestion, setSavingQuestion] = useState(false);

  // AI PDF Question Generator state
  const [aiPanelOpen, setAiPanelOpen] = useState(false);
  const [aiPdfFile, setAiPdfFile] = useState<File | null>(null);
  const [aiCount, setAiCount] = useState<number>(5);
  const [aiDifficulty, setAiDifficulty] = useState<
    "Mudah" | "Sedang" | "Sulit" | "UTBK"
  >("Sedang");
  const [generatingAi, setGeneratingAi] = useState(false);
  const [aiPreviewList, setAiPreviewList] = useState<AiPreviewQuestion[]>([]);
  const [savingAiBatch, setSavingAiBatch] = useState(false);

  const subjectMap = useMemo(
    () => new Map<number, string>(subjects.map((s) => [s.id, s.name])),
    [subjects]
  );

  const activeQuizQuestions = useMemo(() => {
    if (!activeQuizForQuestions) return [];
    return questions
      .filter((q) => q.quizId === activeQuizForQuestions.id)
      .sort((a, b) => a.orderIndex - b.orderIndex);
  }, [questions, activeQuizForQuestions]);

  const openCreateQuiz = () => {
    setEditingQuizId(null);
    setQuizSubjectId(subjects[0]?.id ?? 1);
    setQuizTitle("");
    setQuizType("harian");
    setQuizGrade("X");
    setQuizDuration("20");
    setQuizModalOpen(true);
  };

  const openEditQuiz = (q: GuruQuiz) => {
    setEditingQuizId(q.id);
    setQuizSubjectId(q.subjectId ?? subjects[0]?.id ?? 1);
    setQuizTitle(q.title);
    setQuizType(q.quizType);
    setQuizGrade(q.grade || "X");
    setQuizDuration(String(q.durationMinutes));
    setQuizModalOpen(true);
  };

  const handleSaveQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quizTitle.trim() || savingQuiz) return;

    setSavingQuiz(true);
    try {
      const supabase = createClient();
      const payload = {
        subject_id: quizSubjectId,
        title: quizTitle.trim(),
        quiz_type: quizType,
        grade: quizGrade,
        duration_minutes: Math.max(1, Number(quizDuration) || 20),
      };

      if (editingQuizId) {
        const { data, error } = await supabase
          .from("quizzes")
          .update(payload)
          .eq("id", editingQuizId)
          .select("*")
          .single();

        if (error) {
          onNotify("error", `Gagal memperbarui kuis: ${error.message}`);
          return;
        }

        setQuizzes((prev) =>
          prev.map((item) =>
            item.id === editingQuizId
              ? {
                  id: String(data.id),
                  subjectId: data.subject_id ?? quizSubjectId,
                  title: data.title ?? payload.title,
                  quizType: (data.quiz_type as GuruQuiz["quizType"]) ?? quizType,
                  grade: data.grade ?? quizGrade,
                  durationMinutes:
                    data.duration_minutes ?? payload.duration_minutes,
                }
              : item
          )
        );
        onNotify("success", `Kuis "${payload.title}" berhasil diperbarui.`);
      } else {
        const { data, error } = await supabase
          .from("quizzes")
          .insert(payload)
          .select("*")
          .single();

        if (error) {
          onNotify("error", `Gagal menambah kuis: ${error.message}`);
          return;
        }

        setQuizzes((prev) => [
          {
            id: String(data.id),
            subjectId: data.subject_id ?? quizSubjectId,
            title: data.title ?? payload.title,
            quizType: (data.quiz_type as GuruQuiz["quizType"]) ?? quizType,
            grade: data.grade ?? quizGrade,
            durationMinutes:
              data.duration_minutes ?? payload.duration_minutes,
          },
          ...prev,
        ]);
        onNotify("success", `Kuis "${payload.title}" berhasil ditambahkan.`);
      }

      setQuizModalOpen(false);
      router.refresh();
    } finally {
      setSavingQuiz(false);
    }
  };

  const handleDeleteQuiz = async (quiz: GuruQuiz) => {
    if (!window.confirm(`Hapus kuis "${quiz.title}" beserta soalnya?`)) return;

    const supabase = createClient();
    const { error } = await supabase.from("quizzes").delete().eq("id", quiz.id);
    if (error) {
      onNotify("error", `Gagal menghapus kuis: ${error.message}`);
      return;
    }

    setQuizzes((prev) => prev.filter((q) => q.id !== quiz.id));
    setQuestions((prev) => prev.filter((q) => q.quizId !== quiz.id));
    onNotify("success", `Kuis "${quiz.title}" berhasil dihapus.`);
    router.refresh();
  };

  const resetQuestionForm = (nextOrder: number) => {
    setEditingQuestionId(null);
    setOrderIndex(String(nextOrder));
    setQuestionText("");
    setOptionA("");
    setOptionB("");
    setOptionC("");
    setOptionD("");
    setOptionE("");
    setCorrectOption("A");
    setExplanation("");
  };

  const openQuestionsManager = (quiz: GuruQuiz) => {
    setActiveQuizForQuestions(quiz);
    const existingCount = questions.filter((q) => q.quizId === quiz.id).length;
    resetQuestionForm(existingCount + 1);
    setAiPanelOpen(false);
    setAiPdfFile(null);
    setAiPreviewList([]);
  };

  const handleGenerateAiQuestions = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiPdfFile || generatingAi) return;

    setGeneratingAi(true);
    try {
      const formData = new FormData();
      formData.append("pdf", aiPdfFile);
      formData.append("count", String(aiCount));
      formData.append("difficulty", aiDifficulty);

      const res = await fetch("/api/ai/generate-questions", {
        method: "POST",
        body: formData,
      });

      const data = (await res.json()) as {
        questions?: AiPreviewQuestion[];
        error?: string;
      };

      if (!res.ok) {
        onNotify("error", data.error ?? "Gagal membuat soal dari PDF.");
        return;
      }

      const generated = data.questions ?? [];
      if (generated.length === 0) {
        onNotify(
          "error",
          "AI tidak menghasilkan soal dari PDF tersebut. Coba file lain."
        );
        return;
      }

      setAiPreviewList(generated);
      onNotify(
        "success",
        `${generated.length} soal berhasil dibuat! Periksa dan edit di preview sebelum menyimpan.`
      );
    } catch {
      onNotify("error", "Terjadi kesalahan koneksi saat memanggil AI.");
    } finally {
      setGeneratingAi(false);
    }
  };

  const handleSaveAiBatch = async () => {
    if (!activeQuizForQuestions || aiPreviewList.length === 0 || savingAiBatch) {
      return;
    }

    setSavingAiBatch(true);
    try {
      const supabase = createClient();
      const baseOrder = activeQuizQuestions.length + 1;
      const payload = aiPreviewList.map((item, idx) => ({
        quiz_id: activeQuizForQuestions.id,
        order_index: baseOrder + idx,
        question_text: item.question_text.trim(),
        options: item.options,
        correct_option: item.correct_option,
        explanation: item.explanation.trim(),
      }));

      const { data, error } = await supabase
        .from("questions")
        .insert(payload)
        .select("*");

      if (error) {
        onNotify("error", `Gagal menyimpan soal AI: ${error.message}`);
        return;
      }

      const inserted: GuruQuestion[] = (data ?? []).map((row, idx) => ({
        id: String(row.id),
        quizId: activeQuizForQuestions.id,
        orderIndex:
          typeof row.order_index === "number"
            ? row.order_index
            : baseOrder + idx,
        questionText: String(row.question_text ?? payload[idx].question_text),
        options: payload[idx].options,
        correctOption: payload[idx].correct_option,
        explanation: payload[idx].explanation,
      }));

      setQuestions((prev) => [...prev, ...inserted]);
      setAiPreviewList([]);
      setAiPdfFile(null);
      setAiPanelOpen(false);
      resetQuestionForm(baseOrder + inserted.length);
      onNotify(
        "success",
        `${inserted.length} soal AI berhasil disimpan ke kuis!`
      );
      router.refresh();
    } finally {
      setSavingAiBatch(false);
    }
  };

  const startEditQuestion = (q: GuruQuestion) => {
    setEditingQuestionId(q.id);
    setOrderIndex(String(q.orderIndex));
    setQuestionText(q.questionText);
    setOptionA(q.options.A);
    setOptionB(q.options.B);
    setOptionC(q.options.C);
    setOptionD(q.options.D);
    setOptionE(q.options.E ?? "");
    setCorrectOption(q.correctOption);
    setExplanation(q.explanation);
  };

  const handleSaveQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeQuizForQuestions || !questionText.trim() || savingQuestion) {
      return;
    }

    setSavingQuestion(true);
    try {
      const supabase = createClient();
      const optionsPayload: {
        A: string;
        B: string;
        C: string;
        D: string;
        E?: string;
      } = {
        A: optionA.trim(),
        B: optionB.trim(),
        C: optionC.trim(),
        D: optionD.trim(),
      };
      if (optionE.trim()) {
        optionsPayload.E = optionE.trim();
      }

      const payload = {
        quiz_id: activeQuizForQuestions.id,
        order_index: Math.max(1, Number(orderIndex) || 1),
        question_text: questionText.trim(),
        options: optionsPayload,
        correct_option: correctOption,
        explanation: explanation.trim(),
      };

      if (editingQuestionId) {
        const { data, error } = await supabase
          .from("questions")
          .update(payload)
          .eq("id", editingQuestionId)
          .select("*")
          .single();

        if (error) {
          onNotify("error", `Gagal memperbarui soal: ${error.message}`);
          return;
        }

        setQuestions((prev) =>
          prev.map((item) =>
            item.id === editingQuestionId
              ? {
                  id: String(data.id),
                  quizId: activeQuizForQuestions.id,
                  orderIndex: data.order_index ?? payload.order_index,
                  questionText: data.question_text ?? payload.question_text,
                  options: optionsPayload,
                  correctOption,
                  explanation: payload.explanation,
                }
              : item
          )
        );
        onNotify("success", `Soal #${payload.order_index} berhasil diperbarui.`);
      } else {
        const { data, error } = await supabase
          .from("questions")
          .insert(payload)
          .select("*")
          .single();

        if (error) {
          onNotify("error", `Gagal menambah soal: ${error.message}`);
          return;
        }

        setQuestions((prev) => [
          ...prev,
          {
            id: String(data.id),
            quizId: activeQuizForQuestions.id,
            orderIndex: data.order_index ?? payload.order_index,
            questionText: data.question_text ?? payload.question_text,
            options: optionsPayload,
            correctOption,
            explanation: payload.explanation,
          },
        ]);
        onNotify("success", `Soal #${payload.order_index} berhasil ditambahkan.`);
      }

      resetQuestionForm(activeQuizQuestions.length + (editingQuestionId ? 1 : 2));
      router.refresh();
    } finally {
      setSavingQuestion(false);
    }
  };

  const handleDeleteQuestion = async (q: GuruQuestion) => {
    if (!window.confirm(`Hapus soal #${q.orderIndex}?`)) return;

    const supabase = createClient();
    const { error } = await supabase.from("questions").delete().eq("id", q.id);
    if (error) {
      onNotify("error", `Gagal menghapus soal: ${error.message}`);
      return;
    }

    setQuestions((prev) => prev.filter((item) => item.id !== q.id));
    onNotify("success", `Soal #${q.orderIndex} berhasil dihapus.`);
    router.refresh();
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex items-center justify-between gap-4 rounded-2xl border border-border bg-card p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
        <div>
          <h2 className="text-base font-bold text-heading">
            Paket Latihan Soal &amp; Try Out
          </h2>
          <p className="text-xs text-muted">
            Buat paket kuis lalu klik &ldquo;Kelola Soal&rdquo; untuk menginput
            butir soal beserta pembahasan otomatis.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateQuiz}
          className="inline-flex items-center gap-2 rounded-xl bg-primary hover:bg-primary-hover px-4 py-2.5 text-xs font-bold text-white shadow-xs transition cursor-pointer shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>Tambah Kuis</span>
        </button>
      </div>

      {/* Quizzes Grid */}
      {quizzes.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center">
          <FileQuestion className="mx-auto h-10 w-10 text-muted/50 mb-2" />
          <p className="text-sm font-bold text-heading">
            Belum ada paket kuis
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {quizzes.map((quiz) => {
            const count = questions.filter((q) => q.quizId === quiz.id).length;
            return (
              <div
                key={quiz.id}
                className="rounded-2xl border border-border bg-card p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-primary-light px-2.5 py-0.5 text-[11px] font-bold text-primary">
                      {quiz.subjectId !== null
                        ? subjectMap.get(quiz.subjectId) ?? "Umum"
                        : "Umum"}
                    </span>
                    <span className="rounded-full border border-border bg-background px-2.5 py-0.5 text-[11px] font-bold uppercase text-body">
                      {quiz.quizType} &bull; Kelas {quiz.grade}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] text-muted">
                      <Clock className="h-3 w-3" />
                      {quiz.durationMinutes} mnt
                    </span>
                  </div>
                  <h3 className="mt-2.5 text-base font-extrabold text-heading">
                    {quiz.title}
                  </h3>
                  <p className="mt-1 text-xs font-semibold text-muted">
                    {count} butir soal tersimpan
                  </p>
                </div>

                <div className="pt-3 border-t border-border/60 flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => openQuestionsManager(quiz)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-primary-light hover:bg-primary text-primary hover:text-white px-3.5 py-1.5 text-xs font-bold transition cursor-pointer"
                  >
                    <ListChecks className="h-3.5 w-3.5" />
                    <span>Kelola Soal ({count})</span>
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEditQuiz(quiz)}
                      className="inline-flex items-center gap-1 rounded-xl border border-border bg-background hover:bg-slate-100 px-3 py-1.5 text-xs font-bold text-body cursor-pointer"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteQuiz(quiz)}
                      className="inline-flex items-center gap-1 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 px-3 py-1.5 text-xs font-bold text-error cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Hapus</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Quiz Add/Edit Modal */}
      {quizModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]"
        >
          <div className="w-full max-w-lg rounded-2xl border border-border bg-card p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-extrabold text-heading">
                {editingQuizId ? "Edit Paket Kuis" : "Tambah Paket Kuis"}
              </h3>
              <button
                type="button"
                onClick={() => setQuizModalOpen(false)}
                className="rounded-lg p-1.5 text-muted hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveQuiz} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-heading mb-1">
                  Judul Paket Soal
                </label>
                <input
                  type="text"
                  required
                  value={quizTitle}
                  onChange={(e) => setQuizTitle(e.target.value)}
                  placeholder="Contoh: Kuis Harian Hukum Newton"
                  className="w-full rounded-xl border border-border bg-background px-3.5 py-2 text-sm text-heading"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-heading mb-1">
                    Mata Pelajaran
                  </label>
                  <select
                    value={quizSubjectId}
                    onChange={(e) => setQuizSubjectId(Number(e.target.value))}
                    className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-heading"
                  >
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-heading mb-1">
                    Tipe Kuis
                  </label>
                  <select
                    value={quizType}
                    onChange={(e) =>
                      setQuizType(e.target.value as GuruQuiz["quizType"])
                    }
                    className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-heading"
                  >
                    <option value="harian">Soal Harian</option>
                    <option value="kuis">Kuis</option>
                    <option value="tryout">Try Out</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-heading mb-1">
                    Kelas
                  </label>
                  <select
                    value={quizGrade}
                    onChange={(e) => setQuizGrade(e.target.value)}
                    className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-heading"
                  >
                    <option value="X">Kelas X</option>
                    <option value="XI">Kelas XI</option>
                    <option value="XII">Kelas XII</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-heading mb-1">
                    Durasi (Menit)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={quizDuration}
                    onChange={(e) =>
                      setQuizDuration(e.target.value.replace(/\D/g, ""))
                    }
                    placeholder="20"
                    className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-heading"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setQuizModalOpen(false)}
                  className="rounded-xl border border-border bg-background px-4 py-2 text-xs font-bold text-body cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingQuiz}
                  className="inline-flex items-center gap-2 rounded-xl bg-primary hover:bg-primary-hover disabled:opacity-60 px-4 py-2 text-xs font-bold text-white cursor-pointer"
                >
                  {savingQuiz && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>{editingQuizId ? "Simpan Perubahan" : "Tambah Kuis"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Question Manager Modal */}
      {activeQuizForQuestions && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-3 sm:p-5 backdrop-blur-[1px]"
        >
          <div className="w-full max-w-6xl max-h-[92vh] overflow-y-auto rounded-2xl border border-border bg-card p-5 sm:p-7 shadow-xl space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <span className="rounded-full bg-primary-light px-2.5 py-0.5 text-[11px] font-bold text-primary">
                  Kelola Butir Soal
                </span>
                <h3 className="mt-1.5 text-lg font-extrabold text-heading">
                  {activeQuizForQuestions.title}
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setAiPanelOpen((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-secondary hover:bg-[#ff5252] px-3.5 py-2 text-xs font-bold text-white shadow-xs transition cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>
                    {aiPanelOpen
                      ? "Tutup Panel AI"
                      : "Buat Soal dari PDF (AI)"}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveQuizForQuestions(null)}
                  className="rounded-lg p-1.5 text-muted hover:bg-slate-100 cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* AI PDF Question Generator Panel */}
            {aiPanelOpen && (
              <div className="rounded-2xl border-2 border-blue-200 bg-primary-light/40 p-5 space-y-5">
                <form
                  onSubmit={handleGenerateAiQuestions}
                  className="space-y-4"
                >
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-primary" />
                    <h4 className="text-sm font-extrabold text-heading">
                      Generate Soal Otomatis dari PDF
                    </h4>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-1">
                      <label className="block text-xs font-semibold text-heading mb-1">
                        File PDF Materi (Maks 5MB)
                      </label>
                      <label className="flex items-center gap-2 rounded-xl border border-border bg-card px-3 py-2 text-xs font-medium text-muted cursor-pointer hover:border-primary">
                        <UploadCloud className="h-4 w-4 text-primary shrink-0" />
                        <span className="truncate">
                          {aiPdfFile ? aiPdfFile.name : "Pilih file PDF..."}
                        </span>
                        <input
                          type="file"
                          accept="application/pdf,.pdf"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) setAiPdfFile(f);
                          }}
                          className="sr-only"
                        />
                      </label>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-heading mb-1">
                        Jumlah Soal
                      </label>
                      <select
                        value={aiCount}
                        onChange={(e) => setAiCount(Number(e.target.value))}
                        className="w-full rounded-xl border border-border bg-card px-3 py-2 text-xs sm:text-sm font-semibold text-heading"
                      >
                        <option value={5}>5 Soal</option>
                        <option value={10}>10 Soal</option>
                        <option value={15}>15 Soal</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-heading mb-1">
                        Tingkat Kesulitan
                      </label>
                      <select
                        value={aiDifficulty}
                        onChange={(e) =>
                          setAiDifficulty(
                            e.target.value as
                              | "Mudah"
                              | "Sedang"
                              | "Sulit"
                              | "UTBK"
                          )
                        }
                        className="w-full rounded-xl border border-border bg-card px-3 py-2 text-xs sm:text-sm font-semibold text-heading"
                      >
                        <option value="Mudah">Mudah</option>
                        <option value="Sedang">Sedang</option>
                        <option value="Sulit">Sulit</option>
                        <option value="UTBK">UTBK / HOTS</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={!aiPdfFile || generatingAi}
                      className="inline-flex items-center gap-2 rounded-xl bg-primary hover:bg-primary-hover disabled:opacity-50 px-4 py-2 text-xs font-bold text-white cursor-pointer"
                    >
                      {generatingAi ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          <span>AI Sedang Membuat Soal...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="h-3.5 w-3.5" />
                          <span>Generate Preview Soal</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>

                {/* Preview & Edit Generated Questions */}
                {aiPreviewList.length > 0 && (
                  <div className="pt-4 border-t border-blue-200 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h5 className="text-xs font-extrabold uppercase tracking-wider text-primary">
                        Preview &amp; Edit Soal ({aiPreviewList.length} Soal)
                      </h5>
                      <button
                        type="button"
                        disabled={savingAiBatch}
                        onClick={() => void handleSaveAiBatch()}
                        className="inline-flex items-center gap-2 rounded-xl bg-success hover:bg-emerald-600 disabled:opacity-60 px-4 py-2 text-xs font-bold text-white shadow-xs cursor-pointer"
                      >
                        {savingAiBatch ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        )}
                        <span>
                          Simpan Soal Terpilih ke Kuis ({aiPreviewList.length})
                        </span>
                      </button>
                    </div>

                    <div className="space-y-4 max-h-[78vh] overflow-y-auto pr-1">
                      {aiPreviewList.map((item, idx) => (
                        <div
                          key={idx}
                          className="rounded-xl border border-border bg-card p-4 sm:p-5 space-y-3"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="rounded-full bg-primary-light px-2.5 py-0.5 text-[11px] font-bold text-primary">
                              Preview Soal #{idx + 1}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setAiPreviewList((prev) =>
                                  prev.filter((_, i) => i !== idx)
                                )
                              }
                              className="inline-flex items-center gap-1 text-xs font-bold text-error hover:underline cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>Hapus</span>
                            </button>
                          </div>

                          <textarea
                            rows={2}
                            value={item.question_text}
                            onChange={(e) =>
                              setAiPreviewList((prev) =>
                                prev.map((q, i) =>
                                  i === idx
                                    ? { ...q, question_text: e.target.value }
                                    : q
                                )
                              )
                            }
                            className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs sm:text-sm font-medium text-heading"
                          />

                          {/* Live Rendered Question Preview */}
                          <div className="rounded-xl border border-blue-100 bg-primary-light/30 px-3.5 py-2.5">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-primary mb-1">
                              Pratinjau Render Rumus &amp; Soal
                            </p>
                            <MarkdownRenderer
                              content={item.question_text}
                              className="text-xs sm:text-sm font-semibold text-heading"
                            />
                          </div>

                          <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
                            {OPTION_KEYS.map((key) => (
                              <div
                                key={key}
                                className="rounded-xl border border-border/70 bg-background p-2.5 space-y-1.5"
                              >
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setAiPreviewList((prev) =>
                                        prev.map((q, i) =>
                                          i === idx
                                            ? { ...q, correct_option: key }
                                            : q
                                        )
                                      )
                                    }
                                    title={`Jadikan ${key} kunci jawaban`}
                                    className={`h-7 w-7 shrink-0 rounded-lg text-xs font-extrabold cursor-pointer ${
                                      item.correct_option === key
                                        ? "bg-success text-white"
                                        : "bg-card border border-border text-heading"
                                    }`}
                                  >
                                    {key}
                                  </button>
                                  <input
                                    type="text"
                                    value={item.options[key]}
                                    onChange={(e) =>
                                      setAiPreviewList((prev) =>
                                        prev.map((q, i) =>
                                          i === idx
                                            ? {
                                                ...q,
                                                options: {
                                                  ...q.options,
                                                  [key]: e.target.value,
                                                },
                                              }
                                            : q
                                        )
                                      )
                                    }
                                    className="flex-1 rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs text-heading"
                                  />
                                </div>
                                {item.options[key] && (
                                  <div className="pl-8 text-xs text-body">
                                    <MarkdownRenderer
                                      content={item.options[key]}
                                      inline
                                      className="text-xs"
                                    />
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>

                          <textarea
                            rows={2}
                            value={item.explanation}
                            onChange={(e) =>
                              setAiPreviewList((prev) =>
                                prev.map((q, i) =>
                                  i === idx
                                    ? { ...q, explanation: e.target.value }
                                    : q
                                )
                              )
                            }
                            placeholder="Pembahasan..."
                            className="w-full rounded-xl border border-border bg-background px-3 py-1.5 text-xs text-body"
                          />
                          {item.explanation && (
                            <div className="rounded-xl border border-border/70 bg-background px-3 py-2">
                              <MarkdownRenderer
                                content={item.explanation}
                                className="text-xs text-muted"
                              />
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Question Form */}
            <form
              onSubmit={handleSaveQuestion}
              className="rounded-2xl border border-border bg-background p-5 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-extrabold text-heading">
                  {editingQuestionId
                    ? `Edit Soal #${orderIndex}`
                    : "Tambah Soal Baru"}
                </h4>
                {editingQuestionId && (
                  <button
                    type="button"
                    onClick={() =>
                      resetQuestionForm(activeQuizQuestions.length + 1)
                    }
                    className="text-xs font-bold text-primary hover:underline cursor-pointer"
                  >
                    + Buat Soal Baru
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-heading mb-1">
                    Nomor Urut
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={orderIndex}
                    onChange={(e) =>
                      setOrderIndex(e.target.value.replace(/\D/g, ""))
                    }
                    placeholder="1"
                    className="w-full rounded-xl border border-border bg-card px-3 py-2 text-sm text-heading"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="block text-xs font-semibold text-heading mb-1">
                    Kunci Jawaban Benar
                  </label>
                  <div className="grid grid-cols-5 gap-2">
                    {OPTION_KEYS.map((key) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setCorrectOption(key)}
                        className={`rounded-xl border py-2 text-xs font-extrabold transition cursor-pointer ${
                          correctOption === key
                            ? "border-success bg-emerald-50 text-success"
                            : "border-border bg-card text-body"
                        }`}
                      >
                        Opsi {key}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-heading mb-1">
                  Teks Soal
                </label>
                <textarea
                  rows={3}
                  required
                  value={questionText}
                  onChange={(e) => setQuestionText(e.target.value)}
                  placeholder="Tulis pertanyaan soal..."
                  className="w-full rounded-xl border border-border bg-card px-3.5 py-2 text-sm text-heading"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={optionA}
                  onChange={(e) => setOptionA(e.target.value)}
                  placeholder="Pilihan A"
                  className="w-full rounded-xl border border-border bg-card px-3.5 py-2 text-xs sm:text-sm text-heading"
                />
                <input
                  type="text"
                  required
                  value={optionB}
                  onChange={(e) => setOptionB(e.target.value)}
                  placeholder="Pilihan B"
                  className="w-full rounded-xl border border-border bg-card px-3.5 py-2 text-xs sm:text-sm text-heading"
                />
                <input
                  type="text"
                  required
                  value={optionC}
                  onChange={(e) => setOptionC(e.target.value)}
                  placeholder="Pilihan C"
                  className="w-full rounded-xl border border-border bg-card px-3.5 py-2 text-xs sm:text-sm text-heading"
                />
                <input
                  type="text"
                  required
                  value={optionD}
                  onChange={(e) => setOptionD(e.target.value)}
                  placeholder="Pilihan D"
                  className="w-full rounded-xl border border-border bg-card px-3.5 py-2 text-xs sm:text-sm text-heading"
                />
                <input
                  type="text"
                  value={optionE}
                  onChange={(e) => setOptionE(e.target.value)}
                  placeholder="Pilihan E (opsional)"
                  className="w-full sm:col-span-2 rounded-xl border border-border bg-card px-3.5 py-2 text-xs sm:text-sm text-heading"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-heading mb-1">
                  Pembahasan Otomatis
                </label>
                <textarea
                  rows={2}
                  value={explanation}
                  onChange={(e) => setExplanation(e.target.value)}
                  placeholder="Penjelasan langkah demi langkah untuk siswa..."
                  className="w-full rounded-xl border border-border bg-card px-3.5 py-2 text-xs sm:text-sm text-heading"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingQuestion}
                  className="inline-flex items-center gap-2 rounded-xl bg-primary hover:bg-primary-hover disabled:opacity-60 px-4 py-2 text-xs font-bold text-white cursor-pointer"
                >
                  {savingQuestion && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  )}
                  <span>
                    {editingQuestionId ? "Update Soal" : "Simpan Soal"}
                  </span>
                </button>
              </div>
            </form>

            {/* Existing Questions List */}
            <div className="space-y-2.5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-muted">
                Daftar Soal ({activeQuizQuestions.length})
              </h4>

              {activeQuizQuestions.length === 0 ? (
                <p className="text-xs text-muted py-4 text-center">
                  Belum ada soal pada kuis ini.
                </p>
              ) : (
                activeQuizQuestions.map((q) => (
                  <div
                    key={q.id}
                    className="rounded-xl border border-border bg-background p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-2 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="rounded-full bg-primary-light px-2.5 py-0.5 text-[11px] font-bold text-primary">
                          No. {q.orderIndex}
                        </span>
                        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-success">
                          Kunci: {q.correctOption}
                        </span>
                      </div>
                      <div className="text-sm font-bold text-heading">
                        <MarkdownRenderer
                          content={q.questionText}
                          className="text-sm font-bold text-heading"
                        />
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
                        {OPTION_KEYS.filter((key) => Boolean(q.options[key])).map(
                          (key) => (
                            <div
                              key={key}
                              className={`rounded-lg border px-2.5 py-1.5 flex items-start gap-1.5 ${
                                q.correctOption === key
                                  ? "border-emerald-200 bg-emerald-50/70 text-emerald-900 font-semibold"
                                  : "border-border/70 bg-card text-body"
                              }`}
                            >
                              <span className="font-bold shrink-0">{key}.</span>
                              <MarkdownRenderer
                                content={q.options[key] ?? ""}
                                inline
                                className="text-xs"
                              />
                            </div>
                          )
                        )}
                      </div>
                      {q.explanation && (
                        <div className="text-xs text-muted pt-1">
                          <span className="font-bold text-primary">
                            Pembahasan:{" "}
                          </span>
                          <MarkdownRenderer
                            content={q.explanation}
                            inline
                            className="text-xs text-muted"
                          />
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => startEditQuestion(q)}
                        className="rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs font-bold text-body hover:text-primary cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteQuestion(q)}
                        className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-bold text-error hover:bg-red-100 cursor-pointer"
                      >
                        Hapus
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
