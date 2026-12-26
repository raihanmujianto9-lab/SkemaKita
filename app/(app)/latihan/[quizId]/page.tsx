import { notFound } from "next/navigation";
import { Suspense } from "react";
import {
  QuizRunnerClient,
  type OptionKey,
  type QuizQuestion,
} from "@/components/latihan/QuizRunnerClient";
import { getAuthenticatedProfile } from "@/lib/supabase/auth-profile";

function normalizeOptionKey(raw: unknown): OptionKey {
  const upper = String(raw ?? "A")
    .trim()
    .toUpperCase();
  if (
    upper === "A" ||
    upper === "B" ||
    upper === "C" ||
    upper === "D" ||
    upper === "E"
  ) {
    return upper;
  }
  return "A";
}

function mapQuestions(
  rows: Array<Record<string, unknown>>
): QuizQuestion[] {
  return rows.map((row, idx) => {
    const optsObj =
      row.options && typeof row.options === "object"
        ? (row.options as Record<string, unknown>)
        : null;

    const rawE = row.option_e ?? optsObj?.E ?? optsObj?.e;
    const options: Partial<Record<OptionKey, string>> & {
      A: string;
      B: string;
      C: string;
      D: string;
    } = {
      A: String(row.option_a ?? optsObj?.A ?? optsObj?.a ?? ""),
      B: String(row.option_b ?? optsObj?.B ?? optsObj?.b ?? ""),
      C: String(row.option_c ?? optsObj?.C ?? optsObj?.c ?? ""),
      D: String(row.option_d ?? optsObj?.D ?? optsObj?.d ?? ""),
      ...(rawE ? { E: String(rawE) } : {}),
    };

    return {
      id: String(row.id),
      orderIndex:
        typeof row.order_index === "number" ? row.order_index : idx + 1,
      questionText: String(row.question_text ?? row.question ?? ""),
      options,
      correctAnswer: normalizeOptionKey(
        row.correct_answer ?? row.correct_option
      ),
      explanation: String(row.explanation ?? ""),
    };
  });
}

async function QuizLoader({
  paramsPromise,
}: {
  paramsPromise: Promise<{ quizId: string }>;
}) {
  const [{ supabase, user, profile }, { quizId }] = await Promise.all([
    getAuthenticatedProfile(),
    paramsPromise,
  ]);

  const [{ data: quizRow }, { data: questionRows }] = await Promise.all([
    supabase.from("quizzes").select("*").eq("id", quizId).maybeSingle(),
    supabase
      .from("questions")
      .select("*")
      .eq("quiz_id", quizId)
      .order("order_index", { ascending: true }),
  ]);

  if (!quizRow) {
    notFound();
  }

  let subjectName = quizRow.subject_name ?? "Umum";
  if (quizRow.subject_id) {
    const { data: subjectRow } = await supabase
      .from("subjects")
      .select("name")
      .eq("id", quizRow.subject_id)
      .maybeSingle();
    if (subjectRow?.name) {
      subjectName = subjectRow.name;
    }
  }

  const questions = mapQuestions(
    (questionRows ?? []) as Array<Record<string, unknown>>
  );

  return (
    <QuizRunnerClient
      userId={user.id}
      currentXp={profile.xp}
      currentStreak={profile.streakDays}
      lastStreakDate={profile.lastLoginDate}
      quiz={{
        id: String(quizRow.id),
        title: quizRow.title ?? "Latihan Soal",
        subjectName,
        type: quizRow.type ?? quizRow.quiz_type ?? "Soal Harian",
        durationMinutes:
          typeof quizRow.duration_minutes === "number"
            ? quizRow.duration_minutes
            : 20,
      }}
      questions={questions}
    />
  );
}

export default function LatihanQuizPage({
  params,
}: {
  params: Promise<{ quizId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-center text-sm text-muted">
          Menyiapkan soal latihan...
        </div>
      }
    >
      <QuizLoader paramsPromise={params} />
    </Suspense>
  );
}
