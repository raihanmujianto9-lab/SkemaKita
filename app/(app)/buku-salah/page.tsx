import { redirect } from "next/navigation";
import { Suspense } from "react";
import {
  BukuSalahClient,
  type MistakeItem,
} from "@/components/buku-salah/BukuSalahClient";
import { getAuthenticatedProfile } from "@/lib/supabase/auth-profile";

async function BukuSalahLoader() {
  const { supabase, user, profile } = await getAuthenticatedProfile();

  if (profile.role === "guru") {
    redirect("/");
  }

  const { data: rows } = await supabase
    .from("mistake_bank")
    .select("*")
    .eq("user_id", user.id)
    .order("last_attempted_at", { ascending: false });

  const initialMistakes: MistakeItem[] = (rows ?? []).map((row) => {
    const options: Record<string, string> = {};
    if (Array.isArray(row.options)) {
      const keys = ["A", "B", "C", "D", "E"];
      row.options.forEach((entry: unknown, idx: number) => {
        if (entry && typeof entry === "object") {
          const obj = entry as Record<string, unknown>;
          const k = String(obj.key ?? keys[idx] ?? "").toUpperCase();
          const v = String(obj.text ?? obj.label ?? obj.value ?? "");
          if (k && v) options[k] = v;
        } else if (typeof entry === "string" && entry.trim()) {
          const k = keys[idx];
          if (k) options[k] = entry;
        }
      });
    } else if (row.options && typeof row.options === "object") {
      const rawOpts = row.options as Record<string, unknown>;
      for (const key of ["A", "B", "C", "D", "E"]) {
        if (rawOpts[key]) options[key] = String(rawOpts[key]);
      }
    }

    return {
      id: String(row.id),
      quizTitle: String(row.quiz_title ?? "Latihan Soal"),
      subjectName: String(row.subject_name ?? "Umum"),
      questionText: String(row.question_text ?? ""),
      options,
      correctAnswer: String(row.correct_answer ?? "A"),
      userAnswer: String(row.user_answer ?? "-"),
      explanation: String(row.explanation ?? ""),
      isMastered: Boolean(row.is_mastered),
      wrongCount: typeof row.wrong_count === "number" ? row.wrong_count : 1,
      lastAttemptedAt: row.last_attempted_at ?? null,
    };
  });

  return <BukuSalahClient userId={user.id} initialMistakes={initialMistakes} />;
}

export default function BukuSalahPage() {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-center text-sm text-muted">
          Memuat Buku Salah...
        </div>
      }
    >
      <BukuSalahLoader />
    </Suspense>
  );
}
