import { Suspense } from "react";
import type {
  PlanType,
  StudyPlanItem,
  SubjectOption,
} from "@/components/dashboard/DashboardClient";
import {
  PlannerClient,
  type StudyGoalItem,
} from "@/components/planner/PlannerClient";
import { getAuthenticatedProfile } from "@/lib/supabase/auth-profile";

function normalizePlanType(raw: unknown): PlanType {
  const val = String(raw ?? "jadwal").toLowerCase();
  if (val === "tugas" || val === "ujian" || val === "reminder") {
    return val;
  }
  return "jadwal";
}

async function PlannerLoader() {
  const { supabase, user, profile } = await getAuthenticatedProfile();

  const [
    { data: planRows },
    { data: goalRows },
    { data: subjectRows },
  ] = await Promise.all([
    supabase
      .from("study_plans")
      .select(
        "id, user_id, subject_id, title, plan_type, due_at, is_completed, created_at"
      )
      .eq("user_id", user.id)
      .order("due_at", { ascending: true }),
    supabase
      .from("study_goals")
      .select("id, title, target_value, current_value, is_completed")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("subjects")
      .select("id, name")
      .order("name", { ascending: true }),
  ]);

  const subjects: SubjectOption[] = (subjectRows ?? []).map((row) => ({
    id: Number(row.id),
    name: String(row.name ?? "Mata Pelajaran"),
  }));

  const subjectMap = new Map<number, string>(
    subjects.map((s) => [s.id, s.name])
  );

  const initialPlans: StudyPlanItem[] = (planRows ?? []).map((row) => {
    const subjectId =
      typeof row.subject_id === "number" ? row.subject_id : null;
    return {
      id: String(row.id),
      subjectId,
      subjectName:
        (subjectId !== null ? subjectMap.get(subjectId) : undefined) ?? "Umum",
      title: row.title ?? "Jadwal Belajar",
      planType: normalizePlanType(row.plan_type),
      dueAt: row.due_at ?? null,
      isCompleted: Boolean(row.is_completed),
    };
  });

  const initialGoals: StudyGoalItem[] = (goalRows ?? []).map((row) => ({
    id: String(row.id),
    title: String(row.title ?? "Goal Belajar"),
    targetValue:
      typeof row.target_value === "number" ? row.target_value : 1,
    currentValue:
      typeof row.current_value === "number" ? row.current_value : 0,
    isCompleted: Boolean(row.is_completed),
  }));

  return (
    <PlannerClient
      userId={user.id}
      currentXp={profile.xp}
      initialPlans={initialPlans}
      initialGoals={initialGoals}
      subjects={subjects}
    />
  );
}

export default function PlannerPage() {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-center text-sm text-muted">
          Memuat Study Planner &amp; Goal Belajar...
        </div>
      }
    >
      <PlannerLoader />
    </Suspense>
  );
}
