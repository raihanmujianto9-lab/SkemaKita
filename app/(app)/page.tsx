import { Suspense } from "react";
import {
  DashboardClient,
  type DashboardAchievementItem,
  type DashboardKpiItem,
  type DashboardSubjectProgressItem,
  type PlanType,
  type StudyPlanItem,
  type SubjectOption,
} from "@/components/dashboard/DashboardClient";
import {
  GuruDashboardClient,
  type GuruRecentActivity,
} from "@/components/guru/GuruDashboardClient";
import { getAuthenticatedProfile } from "@/lib/supabase/auth-profile";

const THEME_PALETTE = ["#2563EB", "#FF6B6B", "#F59E0B", "#10B981"];

function computeIsUrgent(dueAt: string | null, nowMs: number): boolean {
  if (!dueAt) return false;
  const parsed = new Date(dueAt);
  if (Number.isNaN(parsed.getTime())) return false;
  return (parsed.getTime() - nowMs) / (1000 * 60 * 60) <= 48;
}

function normalizePlanType(raw: unknown): PlanType {
  const val = String(raw ?? "jadwal").toLowerCase();
  if (val === "tugas" || val === "ujian" || val === "reminder") {
    return val;
  }
  return "jadwal";
}

function mapStudyPlans(
  rows: Array<{
    id: string | number;
    subject_id?: number | null;
    title?: string | null;
    plan_type?: string | null;
    due_at?: string | null;
    is_completed?: boolean | null;
  }>,
  subjectMap: Map<number, string>,
  nowMs: number
): StudyPlanItem[] {
  return rows.map((row) => {
    const dueAt = row.due_at ?? null;
    const subjectId =
      typeof row.subject_id === "number" ? row.subject_id : null;
    return {
      id: String(row.id),
      subjectId,
      subjectName:
        (subjectId !== null ? subjectMap.get(subjectId) : undefined) ?? "Umum",
      title: row.title ?? "Jadwal Belajar",
      planType: normalizePlanType(row.plan_type),
      dueAt,
      isCompleted: Boolean(row.is_completed),
      isUrgent: computeIsUrgent(dueAt, nowMs),
    };
  });
}

function buildDashboardAnalytics(params: {
  userId: string;
  streakDays: number;
  studyPlanRows: Array<{
    id: string | number;
    subject_id?: number | null;
    title?: string | null;
    plan_type?: string | null;
    due_at?: string | null;
    is_completed?: boolean | null;
    created_at?: string | null;
  }>;
  subjectRows: Array<{
    id: string | number;
    name?: string | null;
    color_hex?: string | null;
  }>;
  materialRows: Array<{ id: string | number; subject_id?: number | null }>;
  quizRows: Array<{ id: string | number; subject_id?: number | null }>;
  learningLogRows: Array<{
    subject_id?: number | null;
    material_id?: string | number | null;
    duration_minutes?: number | null;
    created_at?: string | null;
  }>;
  quizAttemptRows: Array<{
    quiz_id?: string | number | null;
    score?: number | null;
  }>;
  studyGoalRows: Array<{
    current_value?: number | null;
    target_value?: number | null;
    is_completed?: boolean | null;
  }>;
  leaderboardRows: Array<{ id: string; xp?: number | null }>;
}) {
  const nowMs = Date.now();
  const sevenDaysAgoMs = nowMs - 7 * 24 * 60 * 60 * 1000;

  const subjects: SubjectOption[] = params.subjectRows.map((row) => ({
    id: Number(row.id),
    name: String(row.name ?? "Mata Pelajaran"),
  }));
  const subjectMap = new Map<number, string>(
    subjects.map((s) => [s.id, s.name])
  );

  const initialPlans = mapStudyPlans(params.studyPlanRows, subjectMap, nowMs);

  // 1. KPI: Total Belajar (7 hari terakhir)
  const weeklyLogs = params.learningLogRows.filter((log) => {
    if (!log.created_at) return false;
    const ms = Date.parse(log.created_at);
    return !Number.isNaN(ms) && ms >= sevenDaysAgoMs;
  });
  const totalMinutes = weeklyLogs.reduce(
    (sum, log) =>
      sum + (typeof log.duration_minutes === "number" ? log.duration_minutes : 0),
    0
  );
  const studyValue =
    totalMinutes >= 60
      ? (totalMinutes / 60).toFixed(1).replace(/\.0$/, "")
      : String(totalMinutes);
  const studyUnit = totalMinutes >= 60 ? "jam / minggu" : "menit / minggu";

  // 2. KPI: Rata-rata Nilai
  const validScores = params.quizAttemptRows
    .map((a) => (typeof a.score === "number" ? a.score : null))
    .filter((s): s is number => s !== null);
  const avgScore =
    validScores.length > 0
      ? validScores.reduce((sum, s) => sum + s, 0) / validScores.length
      : 0;
  const avgScoreFormatted =
    validScores.length > 0
      ? avgScore.toFixed(1).replace(/\.0$/, "")
      : "0";

  // 3. KPI: Target Mingguan
  const activeGoals = params.studyGoalRows.filter((g) => !g.is_completed);
  let targetValueDisplay = "0";
  let targetUnitDisplay = "/ 3 Bab";
  let targetPct = 0;

  if (activeGoals.length > 0) {
    const sumCurrent = activeGoals.reduce(
      (sum, g) =>
        sum + (typeof g.current_value === "number" ? g.current_value : 0),
      0
    );
    const sumTarget = activeGoals.reduce(
      (sum, g) =>
        sum + (typeof g.target_value === "number" ? g.target_value : 1),
      0
    );
    targetValueDisplay = String(sumCurrent);
    targetUnitDisplay = `/ ${sumTarget} target`;
    targetPct =
      sumTarget > 0
        ? Math.min(100, Math.round((sumCurrent / sumTarget) * 100))
        : 0;
  } else {
    const weeklyMaterialsDone = new Set(
      weeklyLogs
        .map((l) => (l.material_id ? String(l.material_id) : null))
        .filter((id): id is string => Boolean(id))
    ).size;
    const weeklyPlansDone = params.studyPlanRows.filter((p) => {
      if (!p.is_completed) return false;
      const ms = p.created_at ? Date.parse(p.created_at) : NaN;
      return Number.isNaN(ms) || ms >= sevenDaysAgoMs;
    }).length;
    const totalDone = weeklyMaterialsDone + weeklyPlansDone;
    targetValueDisplay = String(totalDone);
    targetUnitDisplay = "/ 3 Bab";
    targetPct = Math.min(100, Math.round((totalDone / 3) * 100));
  }

  // 4. KPI: Peringkat Kelas
  const totalStudents = Math.max(1, params.leaderboardRows.length);
  const userIndex = params.leaderboardRows.findIndex(
    (r) => r.id === params.userId
  );
  const userRank = userIndex >= 0 ? userIndex + 1 : totalStudents;
  const topPercent = Math.max(1, Math.ceil((userRank / totalStudents) * 100));

  const kpis: DashboardKpiItem[] = [
    {
      id: "total-study",
      label: "TOTAL BELAJAR",
      value: studyValue,
      unit: studyUnit,
      badge: `${weeklyLogs.length} sesi`,
      badgeTone: weeklyLogs.length > 0 ? "success" : "neutral",
      accentColor: "#2563EB",
    },
    {
      id: "average-score",
      label: "RATA-RATA NILAI",
      value: avgScoreFormatted,
      unit: "/100",
      badge:
        validScores.length > 0
          ? `${validScores.length} kuis`
          : "Belum ada kuis",
      badgeTone: validScores.length > 0 ? "success" : "neutral",
      accentColor: "#FF6B6B",
    },
    {
      id: "weekly-target",
      label: "TARGET MINGGUAN",
      value: targetValueDisplay,
      unit: targetUnitDisplay,
      badge: `${targetPct}%`,
      badgeTone: targetPct >= 50 ? "success" : "warning",
      accentColor: "#FFE66D",
    },
    {
      id: "class-rank",
      label: "PERINGKAT KELAS",
      value: `#${userRank}`,
      unit: `dari ${totalStudents} siswa`,
      badge: `Top ${topPercent}%`,
      badgeTone: "success",
      accentColor: "#10B981",
    },
  ];

  // Subject Mastery Progress
  const materialToSubject = new Map<string, number>();
  const totalMaterialsPerSubject = new Map<number, number>();
  for (const m of params.materialRows) {
    if (typeof m.subject_id === "number") {
      materialToSubject.set(String(m.id), m.subject_id);
      totalMaterialsPerSubject.set(
        m.subject_id,
        (totalMaterialsPerSubject.get(m.subject_id) ?? 0) + 1
      );
    }
  }

  const quizToSubject = new Map<string, number>();
  for (const q of params.quizRows) {
    if (typeof q.subject_id === "number") {
      quizToSubject.set(String(q.id), q.subject_id);
    }
  }

  const scoresBySubject = new Map<number, number[]>();
  for (const attempt of params.quizAttemptRows) {
    if (typeof attempt.score !== "number" || !attempt.quiz_id) continue;
    const subjId = quizToSubject.get(String(attempt.quiz_id));
    if (subjId === undefined) continue;
    const arr = scoresBySubject.get(subjId) ?? [];
    arr.push(attempt.score);
    scoresBySubject.set(subjId, arr);
  }

  const completedMaterialsBySubject = new Map<number, Set<string>>();
  for (const log of params.learningLogRows) {
    const subjId =
      typeof log.subject_id === "number"
        ? log.subject_id
        : log.material_id
        ? materialToSubject.get(String(log.material_id))
        : undefined;
    if (subjId === undefined) continue;
    const set = completedMaterialsBySubject.get(subjId) ?? new Set<string>();
    set.add(
      log.material_id ? String(log.material_id) : `log-${set.size + 1}`
    );
    completedMaterialsBySubject.set(subjId, set);
  }

  const subjectProgress: DashboardSubjectProgressItem[] = params.subjectRows
    .map((subj, idx) => {
      const subjId = Number(subj.id);
      const scores = scoresBySubject.get(subjId) ?? [];
      const avgSubjQuiz =
        scores.length > 0
          ? scores.reduce((a, b) => a + b, 0) / scores.length
          : null;

      const completedCount =
        completedMaterialsBySubject.get(subjId)?.size ?? 0;
      const totalCount = Math.max(
        1,
        totalMaterialsPerSubject.get(subjId) ?? completedCount
      );
      const materialRatioPct =
        completedCount > 0
          ? Math.min(100, Math.round((completedCount / totalCount) * 100))
          : 0;

      let percentage = 0;
      if (avgSubjQuiz !== null) {
        percentage = Math.min(
          100,
          Math.round(avgSubjQuiz * 0.7 + materialRatioPct * 0.3)
        );
      } else if (completedCount > 0) {
        percentage = materialRatioPct;
      }

      const color =
        subj.color_hex || THEME_PALETTE[idx % THEME_PALETTE.length];

      return {
        id: String(subj.id),
        name: String(subj.name ?? "Mata Pelajaran"),
        percentage,
        barColor: color,
      };
    })
    .filter((item) => item.percentage > 0)
    .sort((a, b) => b.percentage - a.percentage);

  // Recent Achievements summary
  const hasHighScore = validScores.some((s) => s >= 90);
  const achievements: DashboardAchievementItem[] = [
    {
      id: "consistent",
      title: "Konsisten",
      subtitle: `${params.streakDays} / 7 Hari Streak`,
      icon: "flame",
      unlocked: params.streakDays >= 7,
    },
    {
      id: "master-quiz",
      title: "Master Quiz",
      subtitle: hasHighScore ? "Nilai >= 90 di Kuis" : "Target Nilai 90",
      icon: "target",
      unlocked: hasHighScore,
    },
    {
      id: "first-step",
      title: "Langkah Pertama",
      subtitle:
        params.learningLogRows.length > 0
          ? `${params.learningLogRows.length} Sesi Selesai`
          : "Selesaikan 1 Materi",
      icon: "zap",
      unlocked: params.learningLogRows.length > 0,
    },
  ];

  return {
    subjects,
    initialPlans,
    kpis,
    subjectProgress,
    achievements,
  };
}

async function DashboardContent() {
  const { supabase, user, profile } = await getAuthenticatedProfile();

  if (profile.role === "guru") {
    const [
      { count: totalStudents },
      { count: totalMaterials },
      { count: totalQuizzes },
      { count: totalQuestions },
      { count: totalUniversities },
      { count: totalMajors },
      { data: recentAttemptRows },
      { data: studentNameRows },
      { data: quizTitleRows },
    ] = await Promise.all([
      supabase
        .from("profiles")
        .select("id", { count: "exact", head: true })
        .eq("role", "siswa"),
      supabase.from("materials").select("id", { count: "exact", head: true }),
      supabase.from("quizzes").select("id", { count: "exact", head: true }),
      supabase.from("questions").select("id", { count: "exact", head: true }),
      supabase
        .from("universities")
        .select("id", { count: "exact", head: true }),
      supabase
        .from("university_majors")
        .select("id", { count: "exact", head: true }),
      supabase
        .from("quiz_attempts")
        .select(
          "id, user_id, quiz_id, score, correct_count, total_questions, created_at"
        )
        .order("created_at", { ascending: false })
        .limit(8),
      supabase
        .from("profiles")
        .select("id, full_name")
        .eq("role", "siswa"),
      supabase.from("quizzes").select("id, title"),
    ]);

    const studentMap = new Map<string, string>(
      (studentNameRows ?? []).map((s) => [
        String(s.id),
        String(s.full_name ?? "Siswa"),
      ])
    );
    const quizMap = new Map<string, string>(
      (quizTitleRows ?? []).map((q) => [
        String(q.id),
        String(q.title ?? "Latihan Soal"),
      ])
    );

    const recentActivities: GuruRecentActivity[] = (
      recentAttemptRows ?? []
    ).map((a) => ({
      id: String(a.id),
      studentName: a.user_id
        ? studentMap.get(String(a.user_id)) ?? "Siswa"
        : "Siswa",
      quizTitle: a.quiz_id
        ? quizMap.get(String(a.quiz_id)) ?? "Latihan Soal"
        : "Latihan Soal",
      score: typeof a.score === "number" ? a.score : 0,
      correctCount: typeof a.correct_count === "number" ? a.correct_count : 0,
      totalQuestions:
        typeof a.total_questions === "number" ? a.total_questions : 0,
      createdAt: a.created_at ?? null,
    }));

    return (
      <GuruDashboardClient
        firstName={profile.firstName}
        nip={profile.nip}
        stats={{
          totalStudents: totalStudents ?? 0,
          totalMaterials: totalMaterials ?? 0,
          totalQuizzes: totalQuizzes ?? 0,
          totalQuestions: totalQuestions ?? 0,
          totalUniversities: totalUniversities ?? 0,
          totalMajors: totalMajors ?? 0,
        }}
        recentActivities={recentActivities}
      />
    );
  }

  const [
    { data: studyPlanRows },
    { data: subjectRows },
    { data: materialRows },
    { data: quizRows },
    { data: learningLogRows },
    { data: quizAttemptRows },
    { data: studyGoalRows },
    { data: leaderboardRows },
  ] = await Promise.all([
    supabase
      .from("study_plans")
      .select(
        "id, user_id, subject_id, title, plan_type, due_at, is_completed, created_at"
      )
      .eq("user_id", user.id)
      .order("due_at", { ascending: true }),
    supabase
      .from("subjects")
      .select("id, name, color_hex")
      .order("name", { ascending: true }),
    supabase.from("materials").select("id, subject_id"),
    supabase.from("quizzes").select("id, subject_id"),
    supabase
      .from("learning_logs")
      .select("subject_id, material_id, duration_minutes, created_at")
      .eq("user_id", user.id),
    supabase
      .from("quiz_attempts")
      .select("quiz_id, score")
      .eq("user_id", user.id),
    supabase
      .from("study_goals")
      .select("current_value, target_value, is_completed")
      .eq("user_id", user.id),
    supabase
      .from("profiles")
      .select("id, xp")
      .order("xp", { ascending: false }),
  ]);

  const analytics = buildDashboardAnalytics({
    userId: user.id,
    streakDays: profile.streakDays,
    studyPlanRows: studyPlanRows ?? [],
    subjectRows: subjectRows ?? [],
    materialRows: materialRows ?? [],
    quizRows: quizRows ?? [],
    learningLogRows: learningLogRows ?? [],
    quizAttemptRows: quizAttemptRows ?? [],
    studyGoalRows: studyGoalRows ?? [],
    leaderboardRows: leaderboardRows ?? [],
  });

  return (
    <DashboardClient
      userId={user.id}
      profile={profile}
      initialPlans={analytics.initialPlans}
      subjects={analytics.subjects}
      kpis={analytics.kpis}
      subjectProgress={analytics.subjectProgress}
      achievements={analytics.achievements}
    />
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-center text-sm text-muted">
          Memuat data dashboard...
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
