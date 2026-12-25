import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  calculateLevel,
  computeDaysUntilUtbk,
  getWibDateString,
} from "@/lib/supabase/xp-streak";

export interface AuthenticatedProfile {
  id: string;
  fullName: string;
  firstName: string;
  initial: string;
  role: string | null;
  grade: string | null;
  streakDays: number;
  level: number;
  xp: number;
  targetUniversity: string | null;
  targetMajor: string | null;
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

  let currentXp = typeof profileRow?.xp === "number" ? profileRow.xp : 0;
  let currentStreak =
    typeof profileRow?.streak_days === "number" ? profileRow.streak_days : 0;
  let currentLevel = calculateLevel(currentXp);

  // Daily login streak & +5 XP check (WIB)
  const todayWib = getWibDateString();
  const yesterdayWib = getWibDateString(new Date(Date.now() - 86_400_000));
  const lastLoginDate =
    typeof profileRow?.last_login_date === "string"
      ? profileRow.last_login_date.slice(0, 10)
      : null;

  if (profileRow && lastLoginDate !== todayWib) {
    currentStreak =
      lastLoginDate === yesterdayWib ? currentStreak + 1 : 1;
    currentXp += 5;
    currentLevel = calculateLevel(currentXp);

    await supabase
      .from("profiles")
      .update({
        streak_days: currentStreak,
        xp: currentXp,
        level: currentLevel,
        last_login_date: todayWib,
      })
      .eq("id", user.id);
  }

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
    grade:
      profileRow?.grade ??
      (typeof user.user_metadata?.grade === "string"
        ? user.user_metadata.grade
        : null),
    streakDays: currentStreak,
    level: currentLevel,
    xp: currentXp,
    targetUniversity: profileRow?.target_university ?? null,
    targetMajor: profileRow?.target_major ?? null,
    utbkDate,
    utbkCountdownDays: computeDaysUntilUtbk(utbkDate),
    utbkReadiness,
  };

  return { supabase, user, profile };
}
