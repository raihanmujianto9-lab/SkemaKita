import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  calculateLevel,
  computeDaysUntilUtbk,
} from "@/lib/supabase/xp-streak";

export interface AuthenticatedProfile {
  id: string;
  fullName: string;
  firstName: string;
  initial: string;
  role: string | null;
  nip: string | null;
  grade: string | null;
  streakDays: number;
  lastLoginDate: string | null;
  level: number;
  xp: number;
  targetUniversity: string | null;
  targetMajor: string | null;
  avatarUrl: string | null;
  utbkDate: string | null;
  utbkCountdownDays: number | null;
  utbkReadiness: number;
}

export async function getAuthenticatedProfile() {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [
    { data: profileRow },
    { data: quizRows },
    { count: logsCount },
    { data: planRows },
    { data: goalRows },
  ] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    supabase.from("quiz_attempts").select("score").eq("user_id", user.id),
    supabase
      .from("learning_logs")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id),
    supabase
      .from("study_plans")
      .select("is_completed")
      .eq("user_id", user.id),
    supabase
      .from("study_goals")
      .select("is_completed")
      .eq("user_id", user.id),
  ]);

  const currentXp = typeof profileRow?.xp === "number" ? profileRow.xp : 0;
  const currentStreak =
    typeof profileRow?.streak_days === "number" ? profileRow.streak_days : 0;
  const currentLevel = calculateLevel(currentXp);
  const lastLoginDate =
    typeof profileRow?.last_login_date === "string"
      ? profileRow.last_login_date.slice(0, 10)
      : null;

  // Automatic UTBK Readiness (0-100%):
  // 40% avg quiz score + 30% learning logs (target 9 subjects) + 30% completed plans & goals ratio
  const validScores = (quizRows ?? [])
    .map((r) => (typeof r.score === "number" ? r.score : null))
    .filter((s): s is number => s !== null);
  const avgQuizScore =
    validScores.length > 0
      ? validScores.reduce((acc, s) => acc + s, 0) / validScores.length
      : 0;

  const materialProgress = Math.min(100, ((logsCount ?? 0) / 9) * 100);

  const allTasks = [...(planRows ?? []), ...(goalRows ?? [])];
  const completedTasks = allTasks.filter((t) => Boolean(t.is_completed)).length;
  const taskRatio =
    allTasks.length > 0 ? (completedTasks / allTasks.length) * 100 : 0;

  const utbkReadiness = Math.min(
    100,
    Math.max(
      0,
      Math.round(avgQuizScore * 0.4 + materialProgress * 0.3 + taskRatio * 0.3)
    )
  );

  const rawFullName =
    profileRow?.full_name ||
    (typeof user.user_metadata?.full_name === "string"
      ? user.user_metadata.full_name
      : null) ||
    user.email?.split("@")[0] ||
    "Siswa";

  const fullName = String(rawFullName).trim();
  const firstName = fullName.split(/\s+/)[0] || "Siswa";
  const initial = firstName.charAt(0).toUpperCase() || "S";
  const utbkDate =
    typeof profileRow?.utbk_date === "string" ? profileRow.utbk_date : null;

  const profile: AuthenticatedProfile = {
    id: user.id,
    fullName,
    firstName,
    initial,
    role:
      profileRow?.role ??
      (typeof user.user_metadata?.role === "string"
        ? user.user_metadata.role
        : null),
    nip:
      typeof profileRow?.nip === "string" && profileRow.nip
        ? profileRow.nip
        : typeof user.user_metadata?.nip === "string"
        ? user.user_metadata.nip
        : null,
    grade:
      profileRow?.grade ??
      (typeof user.user_metadata?.grade === "string"
        ? user.user_metadata.grade
        : null),
    streakDays: currentStreak,
    lastLoginDate,
    level: currentLevel,
    xp: currentXp,
    targetUniversity: profileRow?.target_university ?? null,
    targetMajor: profileRow?.target_major ?? null,
    avatarUrl:
      typeof profileRow?.avatar_url === "string" && profileRow.avatar_url
        ? profileRow.avatar_url
        : null,
    utbkDate,
    utbkCountdownDays: computeDaysUntilUtbk(utbkDate),
    utbkReadiness,
  };

  return { supabase, user, profile };
}
