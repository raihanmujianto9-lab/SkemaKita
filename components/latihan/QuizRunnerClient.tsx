"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BotMessageSquare,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  HelpCircle,
  Loader2,
  RotateCcw,
  Sparkles,
  Trophy,
  XCircle,
} from "lucide-react";
import { MarkdownRenderer } from "@/components/MarkdownRenderer";
import { useXpToast } from "@/components/ui/XpToastProvider";
import { createClient } from "@/lib/supabase/client";
import {
  calculateLevel,
  computeNextQuizStreak,
} from "@/lib/supabase/xp-streak";
import {
  TUTOR_PROMPT_STORAGE_KEY,
  buildMistakeTutorPrompt,
} from "@/lib/utils/tutor-handoff";

export type OptionKey = "A" | "B" | "C" | "D" | "E";

export interface QuizQuestion {
  id: string;
  orderIndex: number;
  questionText: string;
  options: Partial<Record<OptionKey, string>> & {
    A: string;
    B: string;
    C: string;
    D: string;
  };
  correctAnswer: OptionKey;
  explanation: string;
}

interface QuizRunnerClientProps {
  userId: string;
  currentXp: number;
  currentStreak: number;
  lastStreakDate: string | null;
  quiz: {
    id: string;
    title: string;
    subjectName: string;
    type: string;
    durationMinutes: number;
  };
  questions: QuizQuestion[];
}

const OPTION_KEYS: OptionKey[] = ["A", "B", "C", "D", "E"];

function formatSeconds(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function QuizRunnerClient({
  userId,
  currentXp,
  currentStreak,
  lastStreakDate,
  quiz,
  questions,
}: QuizRunnerClientProps) {
  const router = useRouter();
  const { showXpToast } = useXpToast();
  const totalSeconds = Math.max(1, quiz.durationMinutes) * 60;

  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, OptionKey>>({});
  const [secondsLeft, setSecondsLeft] = useState(totalSeconds);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const answeredCount = Object.keys(answers).length;
  const currentQuestion = questions[currentIndex];

  const gradingResult = useMemo(() => {
    let correctCount = 0;
    for (const q of questions) {
      if (answers[q.id] === q.correctAnswer) {
        correctCount += 1;
      }
    }
    const total = questions.length;
    const score = total > 0 ? Math.round((correctCount / total) * 100) : 0;
    return { correctCount, total, score };
  }, [answers, questions]);

  const handleFinishQuiz = useCallback(async () => {
    if (submitted || submitting) return;
    setSubmitting(true);
    setSaveError(null);

    try {
      const supabase = createClient();
      const elapsedSeconds = Math.max(60, totalSeconds - secondsLeft);
      const elapsedMinutes = Math.max(1, Math.round(elapsedSeconds / 60));

      const { error: attemptError } = await supabase
        .from("quiz_attempts")
        .insert({
          user_id: userId,
          quiz_id: quiz.id,
          score: gradingResult.score,
          correct_count: gradingResult.correctCount,
          total_questions: gradingResult.total,
          answers,
        });

      if (attemptError) {
        setSaveError(attemptError.message);
      }

      const { error: logError } = await supabase.from("learning_logs").insert({
        user_id: userId,
        quiz_id: quiz.id,
        duration_minutes: elapsedMinutes,
        quiz_score: gradingResult.score,
      });

      if (logError && !attemptError) {
        setSaveError(logError.message);
      }

      const nextXp = currentXp + 20;
      const { nextStreak, todayWib } = computeNextQuizStreak(
        lastStreakDate,
        currentStreak
      );

      const { error: profileError } = await supabase
        .from("profiles")
        .update({
          xp: nextXp,
          level: calculateLevel(nextXp),
          streak_days: nextStreak,
          last_login_date: todayWib,
        })
        .eq("id", userId);

      if (profileError && !attemptError && !logError) {
        setSaveError(profileError.message);
      } else {
        showXpToast("+20 XP! Latihan soal selesai", {
          prevXp: currentXp,
          nextXp,
        });
      }

      // Save wrong answers to mistake_bank (check existing by user_id + question_text, update or insert)
      const wrongQuestions = questions.filter((q) => {
        const userAns = String(answers[q.id] ?? "").trim().toUpperCase();
        const correctAns = String(q.correctAnswer ?? "").trim().toUpperCase();
        return userAns !== correctAns;
      });

      if (wrongQuestions.length > 0) {
        const nowIso = new Date().toISOString();
        const mistakeErrors: string[] = [];

        for (const q of wrongQuestions) {
          const userAns = String(answers[q.id] ?? "").trim().toUpperCase() || "-";
          const correctAns = String(q.correctAnswer ?? "").trim().toUpperCase();
          const optionsArray = OPTION_KEYS.filter((k) =>
            Boolean(q.options[k])
          ).map((k) => ({
            key: k,
            text: q.options[k] ?? "",
          }));

          const { data: existingRow, error: selectErr } = await supabase
            .from("mistake_bank")
            .select("id, wrong_count")
            .eq("user_id", userId)
            .eq("question_text", q.questionText)
            .maybeSingle();

          if (selectErr) {
            console.error("Error checking mistake_bank:", selectErr);
            mistakeErrors.push(selectErr.message);
            continue;
          }

          if (existingRow?.id) {
            const nextWrongCount =
              (typeof existingRow.wrong_count === "number"
                ? existingRow.wrong_count
                : 1) + 1;
            const { error: updateErr } = await supabase
              .from("mistake_bank")
              .update({
                quiz_id: String(quiz.id),
                question_id: String(q.id),
                quiz_title: quiz.title,
                subject_name: quiz.subjectName,
                options: optionsArray,
                correct_answer: correctAns,
                user_answer: userAns,
                explanation: q.explanation,
                is_mastered: false,
                wrong_count: nextWrongCount,
                last_attempted_at: nowIso,
              })
              .eq("id", existingRow.id);

            if (updateErr) {
              console.error("Error updating mistake_bank:", updateErr);
              mistakeErrors.push(updateErr.message);
            }
          } else {
            const { error: insertErr } = await supabase
              .from("mistake_bank")
              .insert({
                user_id: userId,
                quiz_id: String(quiz.id),
                question_id: String(q.id),
                quiz_title: quiz.title,
                subject_name: quiz.subjectName,
                question_text: q.questionText,
                options: optionsArray,
                correct_answer: correctAns,
                user_answer: userAns,
                explanation: q.explanation,
                is_mastered: false,
                wrong_count: 1,
                last_attempted_at: nowIso,
              });

            if (insertErr) {
              console.error("Error inserting mistake_bank:", insertErr);
              mistakeErrors.push(insertErr.message);
            }
          }
        }

        if (mistakeErrors.length > 0) {
          setSaveError((prev) =>
            prev
              ? `${prev} | Buku Salah: ${mistakeErrors[0]}`
              : `Gagal menyimpan ke Buku Salah: ${mistakeErrors[0]}`
          );
        }
      }

      setSubmitted(true);
      router.refresh();
    } catch {
      setSaveError(
        "Nilai dihitung, namun terjadi kendala saat menyimpan ke database."
      );
      setSubmitted(true);
    } finally {
      setSubmitting(false);
    }
  }, [
    answers,
    currentStreak,
    currentXp,
    gradingResult.correctCount,
    gradingResult.score,
    gradingResult.total,
    lastStreakDate,
    quiz.id,
    quiz.subjectName,
    quiz.title,
    questions,
    router,
    secondsLeft,
    showXpToast,
    submitted,
    submitting,
    totalSeconds,
    userId,
  ]);

  const finishQuizRef = useRef<() => Promise<void>>(handleFinishQuiz);

  useEffect(() => {
    finishQuizRef.current = handleFinishQuiz;
  }, [handleFinishQuiz]);

  // Countdown timer
  useEffect(() => {
    if (submitted || questions.length === 0) return;

    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          void finishQuizRef.current();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [submitted, questions.length]);

  const handleRetry = () => {
    setAnswers({});
    setCurrentIndex(0);
    setSecondsLeft(totalSeconds);
    setSubmitted(false);
    setSaveError(null);
  };

  if (questions.length === 0) {
    return (
      <div className="max-w-3xl mx-auto space-y-5">
        <Link
          href="/materi"
          className="inline-flex items-center gap-2 text-xs font-bold text-muted hover:text-primary"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Kembali ke Materi &amp; Soal</span>
        </Link>
        <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center">
          <HelpCircle className="mx-auto h-10 w-10 text-muted/60" />
          <h1 className="mt-3 text-lg font-bold text-heading">
            Belum ada soal pada paket ini
          </h1>
          <p className="mt-1 text-xs text-muted">
            Silakan pilih paket latihan soal lain di halaman Materi &amp; Soal.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Top Breadcrumb & Timer Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-border bg-card p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
        <div>
          <Link
            href="/materi"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-muted hover:text-primary transition"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Kembali ke Materi &amp; Soal</span>
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-primary-light px-2.5 py-0.5 text-[11px] font-bold text-primary">
              {quiz.subjectName}
            </span>
            <span className="rounded-full border border-border bg-background px-2.5 py-0.5 text-[11px] font-bold text-body">
              {quiz.type}
            </span>
          </div>
          <h1 className="mt-1.5 text-lg sm:text-xl font-extrabold text-heading">
            {quiz.title}
          </h1>
        </div>

        {!submitted && (
          <div className="flex items-center gap-3 self-start sm:self-center">
            <div
              className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-extrabold tabular-nums ${
                secondsLeft <= 60
                  ? "border-red-200 bg-red-50 text-error"
                  : "border-blue-200 bg-primary-light text-primary"
              }`}
            >
              <Clock className="h-4 w-4" />
              <span>{formatSeconds(secondsLeft)}</span>
            </div>
          </div>
        )}
      </div>

      {/* Submitted View: Score Summary + Automatic Explanations */}
      {submitted ? (
        <div className="space-y-6">
          {saveError && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-error"
            >
              Catatan penyimpanan: {saveError}
            </div>
          )}

          {/* Score Summary Card */}
          <div className="rounded-2xl border border-border bg-card p-6 sm:p-8 shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-center gap-5">
              <div
                className={`flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl ${
                  gradingResult.score >= 75
                    ? "bg-emerald-50 text-success border border-emerald-200"
                    : "bg-amber-50 text-warning border border-amber-200"
                }`}
              >
                <Trophy className="h-10 w-10" />
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-muted">
                  Hasil Pengerjaan
                </p>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="text-4xl sm:text-5xl font-extrabold text-heading">
                    {gradingResult.score}
                  </span>
                  <span className="text-sm font-semibold text-muted">
                    / 100
                  </span>
                </div>
                <p className="mt-1.5 text-sm text-body">
                  Benar{" "}
                  <span className="font-bold text-success">
                    {gradingResult.correctCount}
                  </span>{" "}
                  dari{" "}
                  <span className="font-bold text-heading">
                    {gradingResult.total}
                  </span>{" "}
                  soal &bull;{" "}
                  <span className="font-bold text-primary">+20 XP</span>{" "}
                  ditambahkan!
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleRetry}
                className="inline-flex items-center gap-2 rounded-xl border border-border bg-background hover:bg-slate-100 px-4 py-2.5 text-xs font-bold text-heading transition cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Kerjakan Ulang</span>
              </button>
              <Link
                href="/materi"
                className="inline-flex items-center gap-2 rounded-xl bg-primary hover:bg-primary-hover px-4 py-2.5 text-xs font-bold text-white transition"
              >
                <span>Pilih Latihan Lain</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* Automatic Explanations per Question */}
          <div className="space-y-4">
            <h2 className="text-lg font-extrabold text-heading">
              Pembahasan Otomatis ({questions.length} Soal)
            </h2>

            {questions.map((q, idx) => {
              const userAnswer = answers[q.id];
              const isCorrect = userAnswer === q.correctAnswer;

              return (
                <div
                  key={q.id}
                  className={`rounded-2xl border bg-card p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] ${
                    isCorrect ? "border-emerald-200" : "border-red-200"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-background border border-border px-3 py-1 text-xs font-bold text-heading">
                      Soal #{idx + 1}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                        isCorrect
                          ? "bg-emerald-50 text-success"
                          : "bg-red-50 text-error"
                      }`}
                    >
                      {isCorrect ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Benar</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="h-3.5 w-3.5" />
                          <span>
                            {userAnswer ? "Salah" : "Tidak Dijawab"}
                          </span>
                        </>
                      )}
                    </span>
                  </div>

                  <div className="mt-3 text-sm sm:text-[15px] font-semibold text-heading leading-relaxed">
                    <MarkdownRenderer
                      content={q.questionText}
                      className="text-sm sm:text-[15px] font-semibold text-heading"
                    />
                  </div>

                  <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {OPTION_KEYS.filter((key) => Boolean(q.options[key])).map(
                      (key) => {
                      const isUserChoice = userAnswer === key;
                      const isRightKey = q.correctAnswer === key;

                      let style =
                        "border-border bg-background text-body";
                      if (isRightKey) {
                        style =
                          "border-success bg-emerald-50 text-emerald-900 font-semibold";
                      } else if (isUserChoice && !isRightKey) {
                        style =
                          "border-error bg-red-50 text-red-900 font-semibold";
                      }

                      return (
                        <div
                          key={key}
                          className={`rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm flex items-start gap-2.5 ${style}`}
                        >
                          <span className="font-extrabold shrink-0">
                            {key}.
                          </span>
                          <div className="flex-1 min-w-0">
                            <MarkdownRenderer
                              content={q.options[key] ?? ""}
                              inline
                              className="text-xs sm:text-sm"
                            />
                          </div>
                        </div>
                      );
                    }
                    )}
                  </div>

                  {/* Explanation Box + Tanya AI Tutor */}
                  <div className="mt-4 rounded-xl border border-blue-100 bg-primary-light/60 p-4 space-y-3">
                    <div>
                      <p className="text-xs font-bold text-primary">
                        Pembahasan (Kunci Jawaban: {q.correctAnswer})
                      </p>
                      <div className="mt-1.5">
                        <MarkdownRenderer
                          content={
                            q.explanation ||
                            "Tidak ada catatan pembahasan tambahan untuk soal ini."
                          }
                          className="text-xs sm:text-sm text-body"
                        />
                      </div>
                    </div>

                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          try {
                            const prompt = buildMistakeTutorPrompt({
                              questionText: q.questionText,
                              correctAnswer: q.correctAnswer,
                              userAnswer,
                            });
                            window.sessionStorage.setItem(
                              TUTOR_PROMPT_STORAGE_KEY,
                              prompt
                            );
                          } catch {
                            // Ignore storage error
                          }
                          router.push("/ai-tutor");
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-primary hover:bg-primary-hover px-3.5 py-2 text-xs font-bold text-white shadow-xs transition cursor-pointer"
                      >
                        <BotMessageSquare className="h-3.5 w-3.5" />
                        <span>Tanya AI Tutor</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* Active Quiz View */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Question Card */}
          <div className="lg:col-span-8 rounded-2xl border border-border bg-card p-6 sm:p-7 shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex flex-col justify-between gap-6">
            <div>
              <div className="flex items-center justify-between text-xs font-bold text-muted">
                <span>
                  Soal {currentIndex + 1} dari {questions.length}
                </span>
                <span>
                  Terjawab: {answeredCount}/{questions.length}
                </span>
              </div>

              <div className="mt-4 text-base sm:text-lg font-bold text-heading leading-relaxed">
                <MarkdownRenderer
                  content={currentQuestion.questionText}
                  className="text-base sm:text-lg font-bold text-heading"
                />
              </div>

              <div className="mt-6 space-y-3">
                {OPTION_KEYS.filter((key) =>
                  Boolean(currentQuestion.options[key])
                ).map((key) => {
                  const selected = answers[currentQuestion.id] === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() =>
                        setAnswers((prev) => ({
                          ...prev,
                          [currentQuestion.id]: key,
                        }))
                      }
                      className={`w-full text-left rounded-xl border p-4 transition flex items-start gap-3.5 cursor-pointer ${
                        selected
                          ? "border-primary bg-primary-light text-heading ring-2 ring-primary/15"
                          : "border-border bg-background text-body hover:border-primary/40 hover:bg-slate-50"
                      }`}
                    >
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-extrabold ${
                          selected
                            ? "bg-primary text-white"
                            : "bg-card border border-border text-heading"
                        }`}
                      >
                        {key}
                      </span>
                      <div className="text-sm font-medium leading-relaxed pt-0.5 flex-1 min-w-0">
                        <MarkdownRenderer
                          content={currentQuestion.options[key] ?? ""}
                          inline
                          className="text-sm font-medium text-heading"
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Navigation Buttons */}
            <div className="pt-4 border-t border-border flex items-center justify-between gap-3">
              <button
                type="button"
                disabled={currentIndex === 0}
                onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-background hover:bg-slate-100 disabled:opacity-40 px-4 py-2.5 text-xs font-bold text-heading transition cursor-pointer disabled:cursor-not-allowed"
              >
                <ChevronLeft className="h-4 w-4" />
                <span>Sebelumnya</span>
              </button>

              {currentIndex < questions.length - 1 ? (
                <button
                  type="button"
                  onClick={() =>
                    setCurrentIndex((i) =>
                      Math.min(questions.length - 1, i + 1)
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl bg-primary hover:bg-primary-hover px-4 py-2.5 text-xs font-bold text-white transition cursor-pointer"
                >
                  <span>Selanjutnya</span>
                  <ChevronRight className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void handleFinishQuiz()}
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-xl bg-secondary hover:bg-[#ff5252] disabled:opacity-60 px-5 py-2.5 text-xs font-bold text-white shadow-sm transition cursor-pointer"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Menghitung Nilai...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" />
                      <span>Selesai &amp; Lihat Nilai</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>

          {/* Question Navigator Sidebar */}
          <aside className="lg:col-span-4 rounded-2xl border border-border bg-card p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] h-fit space-y-5">
            <div>
              <h3 className="text-sm font-bold text-heading">Navigasi Soal</h3>
              <p className="mt-0.5 text-xs text-muted">
                {answeredCount} dari {questions.length} soal terjawab
              </p>
            </div>

            <div className="grid grid-cols-5 gap-2">
              {questions.map((q, idx) => {
                const isCurrent = idx === currentIndex;
                const isAnswered = Boolean(answers[q.id]);

                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setCurrentIndex(idx)}
                    className={`h-10 rounded-xl text-xs font-bold transition cursor-pointer ${
                      isCurrent
                        ? "bg-primary text-white ring-2 ring-primary/25"
                        : isAnswered
                        ? "bg-emerald-50 border border-emerald-200 text-success"
                        : "bg-background border border-border text-body hover:bg-slate-100"
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => void handleFinishQuiz()}
              disabled={submitting}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-secondary hover:bg-[#ff5252] disabled:opacity-60 py-3 px-4 text-xs font-bold text-white shadow-sm transition cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Menghitung Nilai...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  <span>Selesai &amp; Lihat Nilai (+20 XP)</span>
                </>
              )}
            </button>
          </aside>
        </div>
      )}
    </div>
  );
}
