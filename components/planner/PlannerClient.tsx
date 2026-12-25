"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  CalendarDays,
  Check,
  CheckCircle2,
  Circle,
  Loader2,
  Plus,
  Sparkles,
  Target,
  Trash2,
  X,
} from "lucide-react";
import { DateTimePicker } from "@/components/DateTimePicker";
import { useXpToast } from "@/components/ui/XpToastProvider";
import type {
  PlanType,
  StudyPlanItem,
  SubjectOption,
} from "@/components/dashboard/DashboardClient";
import { createClient } from "@/lib/supabase/client";
import { calculateLevel } from "@/lib/supabase/xp-streak";

export interface StudyGoalItem {
  id: string;
  title: string;
  targetValue: number;
  currentValue: number;
  isCompleted: boolean;
}

interface PlannerClientProps {
  userId: string;
  currentXp: number;
  initialPlans: StudyPlanItem[];
  initialGoals: StudyGoalItem[];
  subjects: SubjectOption[];
}

const PLAN_TYPE_FILTERS: Array<{ value: "all" | PlanType; label: string }> = [
  { value: "all", label: "Semua" },
  { value: "jadwal", label: "Jadwal" },
  { value: "tugas", label: "Tugas" },
  { value: "ujian", label: "Ujian" },
  { value: "reminder", label: "Reminder" },
];

const PLAN_TYPE_OPTIONS: Array<{ value: PlanType; label: string }> = [
  { value: "jadwal", label: "Jadwal Belajar" },
  { value: "tugas", label: "Tugas" },
  { value: "ujian", label: "Ujian" },
  { value: "reminder", label: "Reminder" },
];

function getPlanTypeBadge(type: PlanType): { label: string; className: string } {
  switch (type) {
    case "tugas":
      return {
        label: "Tugas",
        className: "bg-red-50 text-error border-red-200",
      };
    case "ujian":
      return {
        label: "Ujian",
        className: "bg-amber-50 text-warning border-amber-200",
      };
    case "reminder":
      return {
        label: "Reminder",
        className: "bg-slate-100 text-body border-border",
      };
    default:
      return {
        label: "Jadwal",
        className: "bg-primary-light text-primary border-blue-200",
      };
  }
}

function formatDueAt(raw: string | null): string {
  if (!raw) return "Tanpa tenggat";
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return raw;
  return `${new Intl.DateTimeFormat("id-ID", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(parsed)} WIB`;
}

function getDefaultDueDate(): Date {
  const base = new Date();
  base.setDate(base.getDate() + 1);
  base.setHours(19, 0, 0, 0);
  return base;
}

export function PlannerClient({
  userId,
  currentXp,
  initialPlans,
  initialGoals,
  subjects,
}: PlannerClientProps) {
  const router = useRouter();
  const { showXpToast } = useXpToast();

  // Plans state
  const [plans, setPlans] = useState<StudyPlanItem[]>(initialPlans);
  const [typeFilter, setTypeFilter] = useState<"all" | PlanType>("all");
  const [statusFilter, setStatusFilter] = useState<"active" | "completed">(
    "active"
  );
  const [busyPlanId, setBusyPlanId] = useState<string | null>(null);

  // Add Plan modal
  const [planModalOpen, setPlanModalOpen] = useState(false);
  const [planTitle, setPlanTitle] = useState("");
  const [planType, setPlanType] = useState<PlanType>("jadwal");
  const [planSubjectId, setPlanSubjectId] = useState<number | "">(
    subjects[0]?.id ?? ""
  );
  const [planDueAt, setPlanDueAt] = useState<Date>(getDefaultDueDate);
  const [savingPlan, setSavingPlan] = useState(false);
  const [planError, setPlanError] = useState<string | null>(null);

  // Goals state
  const [goals, setGoals] = useState<StudyGoalItem[]>(initialGoals);
  const [xp, setXp] = useState(currentXp);
  const [goalTitle, setGoalTitle] = useState("");
  const [goalTarget, setGoalTarget] = useState(3);
  const [savingGoal, setSavingGoal] = useState(false);
  const [busyGoalId, setBusyGoalId] = useState<string | null>(null);
  const [goalNotice, setGoalNotice] = useState<string | null>(null);
  const [goalError, setGoalError] = useState<string | null>(null);

  const filteredPlans = useMemo(() => {
    return plans.filter((plan) => {
      if (typeFilter !== "all" && plan.planType !== typeFilter) return false;
      if (statusFilter === "active" && plan.isCompleted) return false;
      if (statusFilter === "completed" && !plan.isCompleted) return false;
      return true;
    });
  }, [plans, typeFilter, statusFilter]);

  const handleTogglePlan = async (plan: StudyPlanItem) => {
    setBusyPlanId(plan.id);
    const nextCompleted = !plan.isCompleted;
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("study_plans")
        .update({ is_completed: nextCompleted })
        .eq("id", plan.id)
        .eq("user_id", userId);

      if (!error) {
        if (nextCompleted) {
          const nextXp = xp + 10;
          await supabase
            .from("profiles")
            .update({ xp: nextXp, level: calculateLevel(nextXp) })
            .eq("id", userId);
          setXp(nextXp);
          setGoalNotice(
            `Jadwal "${plan.title}" selesai! Kamu mendapatkan +10 XP.`
          );
          showXpToast("+10 XP! Jadwal selesai", { prevXp: xp, nextXp });
        }
        setPlans((prev) =>
          prev.map((p) =>
            p.id === plan.id ? { ...p, isCompleted: nextCompleted } : p
          )
        );
        router.refresh();
      }
    } finally {
      setBusyPlanId(null);
    }
  };

  const handleDeletePlan = async (planId: string) => {
    setBusyPlanId(planId);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("study_plans")
        .delete()
        .eq("id", planId)
        .eq("user_id", userId);

      if (!error) {
        setPlans((prev) => prev.filter((p) => p.id !== planId));
        router.refresh();
      }
    } finally {
      setBusyPlanId(null);
    }
  };

  const handleCreatePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!planTitle.trim()) return;

    setPlanError(null);
    setSavingPlan(true);

    try {
      const supabase = createClient();
      const dueAtIso = planDueAt.toISOString();
      const resolvedSubjectId =
        planSubjectId === "" ? null : Number(planSubjectId);

      const { data, error } = await supabase
        .from("study_plans")
        .insert({
          user_id: userId,
          subject_id: resolvedSubjectId,
          title: planTitle.trim(),
          plan_type: planType,
          due_at: dueAtIso,
          is_completed: false,
        })
        .select(
          "id, user_id, subject_id, title, plan_type, due_at, is_completed"
        )
        .single();

      if (error) {
        setPlanError(error.message);
        return;
      }

      const subjectName =
        subjects.find((s) => s.id === resolvedSubjectId)?.name ?? "Umum";
      const newPlan: StudyPlanItem = {
        id: String(data.id),
        subjectId: resolvedSubjectId,
        subjectName,
        title: data.title ?? planTitle.trim(),
        planType: (data.plan_type as PlanType) ?? planType,
        dueAt: data.due_at ?? dueAtIso,
        isCompleted: Boolean(data.is_completed),
      };

      setPlans((prev) => [newPlan, ...prev]);
      setPlanTitle("");
      setPlanType("jadwal");
      setPlanDueAt(getDefaultDueDate());
      setPlanModalOpen(false);
      router.refresh();
    } catch {
      setPlanError("Gagal menyimpan jadwal.");
    } finally {
      setSavingPlan(false);
    }
  };

  const handleCreateGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!goalTitle.trim() || savingGoal) return;

    setGoalError(null);
    setGoalNotice(null);
    setSavingGoal(true);

    try {
      const supabase = createClient();
      const safeTarget = Math.max(1, Number(goalTarget) || 1);

      const { data, error } = await supabase
        .from("study_goals")
        .insert({
          user_id: userId,
          title: goalTitle.trim(),
          target_value: safeTarget,
          current_value: 0,
          is_completed: false,
        })
        .select("id, title, target_value, current_value, is_completed")
        .single();

      if (error) {
        setGoalError(error.message);
        return;
      }

      setGoals((prev) => [
        {
          id: String(data.id),
          title: String(data.title ?? goalTitle.trim()),
          targetValue:
            typeof data.target_value === "number"
              ? data.target_value
              : safeTarget,
          currentValue:
            typeof data.current_value === "number" ? data.current_value : 0,
          isCompleted: Boolean(data.is_completed),
        },
        ...prev,
      ]);
      setGoalTitle("");
      setGoalTarget(3);
      router.refresh();
    } catch {
      setGoalError("Gagal menambahkan goal belajar.");
    } finally {
      setSavingGoal(false);
    }
  };

  const handleIncrementGoal = async (goal: StudyGoalItem) => {
    if (goal.isCompleted || busyGoalId) return;
    setBusyGoalId(goal.id);
    setGoalError(null);
    setGoalNotice(null);

    try {
      const supabase = createClient();
      const nextValue = Math.min(goal.targetValue, goal.currentValue + 1);
      const completedNow = nextValue >= goal.targetValue;

      const { error } = await supabase
        .from("study_goals")
        .update({
          current_value: nextValue,
          is_completed: completedNow,
        })
        .eq("id", goal.id)
        .eq("user_id", userId);

      if (error) {
        setGoalError(error.message);
        return;
      }

      if (completedNow) {
        const nextXp = xp + 15;
        await supabase
          .from("profiles")
          .update({ xp: nextXp, level: calculateLevel(nextXp) })
          .eq("id", userId);
        setXp(nextXp);
        setGoalNotice(
          `Goal "${goal.title}" tercapai! Kamu mendapatkan +15 XP.`
        );
        showXpToast("+15 XP! Goal belajar tercapai", { prevXp: xp, nextXp });
      }

      setGoals((prev) =>
        prev.map((g) =>
          g.id === goal.id
            ? { ...g, currentValue: nextValue, isCompleted: completedNow }
            : g
        )
      );
      router.refresh();
    } finally {
      setBusyGoalId(null);
    }
  };

  const handleCompleteGoal = async (goal: StudyGoalItem) => {
    if (goal.isCompleted || busyGoalId) return;
    setBusyGoalId(goal.id);
    setGoalError(null);
    setGoalNotice(null);

    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("study_goals")
        .update({
          current_value: goal.targetValue,
          is_completed: true,
        })
        .eq("id", goal.id)
        .eq("user_id", userId);

      if (error) {
        setGoalError(error.message);
        return;
      }

      const nextXp = xp + 15;
      await supabase
        .from("profiles")
        .update({ xp: nextXp, level: calculateLevel(nextXp) })
        .eq("id", userId);
      setXp(nextXp);
      setGoalNotice(`Goal "${goal.title}" tercapai! Kamu mendapatkan +15 XP.`);
      showXpToast("+15 XP! Goal belajar tercapai", { prevXp: xp, nextXp });

      setGoals((prev) =>
        prev.map((g) =>
          g.id === goal.id
            ? { ...g, currentValue: goal.targetValue, isCompleted: true }
            : g
        )
      );
      router.refresh();
    } finally {
      setBusyGoalId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-[26px] font-extrabold tracking-tight text-heading">
            Study Planner &amp; Goal Belajar
          </h1>
          <p className="mt-1 text-sm text-muted">
            Atur jadwal belajar, deadline tugas, dan target mingguanmu.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setPlanError(null);
            setPlanModalOpen(true);
          }}
          className="inline-flex items-center gap-2 self-start rounded-xl bg-primary hover:bg-primary-hover px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-sm shadow-primary/20 transition cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>Tambah Jadwal</span>
        </button>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Study Plans */}
        <section className="lg:col-span-7 rounded-2xl border border-border bg-card p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <CalendarDays className="h-5 w-5 text-primary" />
              <h2 className="text-base font-bold text-heading">
                Daftar Jadwal &amp; Tugas
              </h2>
            </div>

            {/* Active / Completed Toggle */}
            <div className="inline-flex rounded-xl border border-border bg-background p-1 self-start">
              <button
                type="button"
                onClick={() => setStatusFilter("active")}
                className={`rounded-lg px-3 py-1 text-xs font-bold transition cursor-pointer ${
                  statusFilter === "active"
                    ? "bg-primary text-white"
                    : "text-muted hover:text-heading"
                }`}
              >
                Aktif
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter("completed")}
                className={`rounded-lg px-3 py-1 text-xs font-bold transition cursor-pointer ${
                  statusFilter === "completed"
                    ? "bg-success text-white"
                    : "text-muted hover:text-heading"
                }`}
              >
                Selesai
              </button>
            </div>
          </div>

          {/* Type Filter Pills */}
          <div className="flex flex-wrap gap-2">
            {PLAN_TYPE_FILTERS.map((f) => (
              <button
                key={f.value}
                type="button"
                onClick={() => setTypeFilter(f.value)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                  typeFilter === f.value
                    ? "border-primary bg-primary-light text-primary"
                    : "border-border bg-background text-body hover:bg-slate-50"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Plans List */}
          {filteredPlans.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border bg-background p-8 text-center">
              <p className="text-sm font-bold text-heading">
                Tidak ada jadwal pada filter ini
              </p>
              <p className="mt-1 text-xs text-muted">
                Klik &ldquo;Tambah Jadwal&rdquo; untuk membuat jadwal baru.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredPlans.map((plan) => {
                const badge = getPlanTypeBadge(plan.planType);
                const isBusy = busyPlanId === plan.id;

                return (
                  <div
                    key={plan.id}
                    className={`flex items-center justify-between gap-3 rounded-xl border p-4 transition ${
                      plan.isCompleted
                        ? "border-emerald-200/70 bg-emerald-50/40"
                        : "border-border bg-background"
                    }`}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleTogglePlan(plan)}
                        aria-label={
                          plan.isCompleted
                            ? "Tandai belum selesai"
                            : "Tandai selesai"
                        }
                        className="mt-0.5 text-primary hover:scale-105 transition cursor-pointer disabled:opacity-50"
                      >
                        {plan.isCompleted ? (
                          <CheckCircle2 className="h-5 w-5 text-success" />
                        ) : (
                          <Circle className="h-5 w-5 text-muted hover:text-primary" />
                        )}
                      </button>

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p
                            className={`text-sm font-bold truncate ${
                              plan.isCompleted
                                ? "line-through text-muted"
                                : "text-heading"
                            }`}
                          >
                            {plan.title}
                          </p>
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${badge.className}`}
                          >
                            {badge.label}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-muted">
                          {plan.subjectName} &bull;{" "}
                          <span className="font-semibold text-primary">
                            {formatDueAt(plan.dueAt)}
                          </span>
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleDeletePlan(plan.id)}
                      aria-label="Hapus jadwal"
                      className="rounded-lg p-2 text-muted hover:bg-red-50 hover:text-error transition cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Right: Study Goals */}
        <section className="lg:col-span-5 rounded-2xl border border-border bg-card p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-5 h-fit">
          <div className="flex items-center gap-2">
            <Target className="h-5 w-5 text-secondary" />
            <h2 className="text-base font-bold text-heading">Goal Belajar</h2>
          </div>

          {goalNotice && (
            <div
              role="status"
              className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800 flex items-center gap-2"
            >
              <Sparkles className="h-4 w-4 text-success shrink-0" />
              <span>{goalNotice}</span>
            </div>
          )}

          {goalError && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-error"
            >
              {goalError}
            </div>
          )}

          {/* Add Goal Form */}
          <form
            onSubmit={handleCreateGoal}
            className="rounded-xl border border-border bg-background p-4 space-y-3"
          >
            <input
              type="text"
              required
              value={goalTitle}
              onChange={(e) => setGoalTitle(e.target.value)}
              placeholder="Contoh: Selesaikan 3 bab Fisika minggu ini"
              className="w-full rounded-xl border border-border bg-card px-3.5 py-2 text-xs sm:text-sm text-heading placeholder:text-muted focus:border-primary focus:outline-none"
            />
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <label
                  htmlFor="goal-target"
                  className="text-xs font-semibold text-muted"
                >
                  Target:
                </label>
                <input
                  id="goal-target"
                  type="number"
                  min={1}
                  max={100}
                  value={goalTarget}
                  onChange={(e) => setGoalTarget(Number(e.target.value))}
                  className="w-16 rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs font-bold text-heading focus:border-primary focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={savingGoal}
                className="inline-flex items-center gap-1.5 rounded-xl bg-primary hover:bg-primary-hover disabled:opacity-60 px-3.5 py-2 text-xs font-bold text-white cursor-pointer"
              >
                {savingGoal ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Plus className="h-3.5 w-3.5" />
                )}
                <span>Tambah Goal</span>
              </button>
            </div>
          </form>

          {/* Goals List */}
          {goals.length === 0 ? (
            <p className="text-xs text-muted text-center py-4">
              Belum ada goal belajar. Tambahkan target pertamamu di atas!
            </p>
          ) : (
            <div className="space-y-3">
              {goals.map((goal) => {
                const pct = Math.min(
                  100,
                  Math.round((goal.currentValue / Math.max(1, goal.targetValue)) * 100)
                );
                const isBusy = busyGoalId === goal.id;

                return (
                  <div
                    key={goal.id}
                    className={`rounded-xl border p-4 space-y-3 ${
                      goal.isCompleted
                        ? "border-emerald-200 bg-emerald-50/40"
                        : "border-border bg-background"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-bold text-heading">
                        {goal.title}
                      </p>
                      <span className="text-xs font-extrabold text-primary shrink-0">
                        {goal.currentValue}/{goal.targetValue}
                      </span>
                    </div>

                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          goal.isCompleted ? "bg-success" : "bg-primary"
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>

                    {!goal.isCompleted ? (
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleIncrementGoal(goal)}
                          className="rounded-lg border border-blue-200 bg-primary-light hover:bg-primary hover:text-white px-2.5 py-1 text-xs font-bold text-primary transition cursor-pointer"
                        >
                          +1 Progres
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleCompleteGoal(goal)}
                          className="inline-flex items-center gap-1 rounded-lg bg-success hover:bg-emerald-600 px-2.5 py-1 text-xs font-bold text-white transition cursor-pointer"
                        >
                          <Check className="h-3.5 w-3.5" />
                          <span>Tercapai (+15 XP)</span>
                        </button>
                      </div>
                    ) : (
                      <p className="text-xs font-bold text-success inline-flex items-center gap-1">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Goal Tercapai</span>
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Modal Tambah Jadwal */}
      {planModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]"
        >
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-border bg-card p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-heading">
                Tambah Jadwal Belajar
              </h3>
              <button
                type="button"
                onClick={() => setPlanModalOpen(false)}
                className="rounded-lg p-1.5 text-muted hover:bg-slate-100 cursor-pointer"
                aria-label="Tutup modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {planError && (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-error"
              >
                {planError}
              </div>
            )}

            <form onSubmit={handleCreatePlan} className="mt-4 space-y-4">
              <div>
                <span className="block text-xs font-semibold text-heading mb-1.5">
                  Tipe Jadwal
                </span>
                <div className="flex flex-wrap gap-2">
                  {PLAN_TYPE_OPTIONS.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setPlanType(option.value)}
                      className={`rounded-full border px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                        planType === option.value
                          ? "border-primary bg-primary text-white shadow-xs"
                          : "border-border bg-background text-body hover:bg-primary-light hover:text-primary"
                      }`}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="planner-title"
                  className="block text-xs font-semibold text-heading mb-1.5"
                >
                  Judul Tugas / Jadwal
                </label>
                <input
                  id="planner-title"
                  type="text"
                  required
                  value={planTitle}
                  onChange={(e) => setPlanTitle(e.target.value)}
                  placeholder="Contoh: Try Out UTBK Biologi"
                  className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-heading placeholder:text-muted focus:border-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/15"
                />
              </div>

              <div>
                <label
                  htmlFor="planner-subject"
                  className="block text-xs font-semibold text-heading mb-1.5"
                >
                  Mata Pelajaran
                </label>
                <select
                  id="planner-subject"
                  value={planSubjectId}
                  onChange={(e) =>
                    setPlanSubjectId(
                      e.target.value === "" ? "" : Number(e.target.value)
                    )
                  }
                  className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-heading focus:border-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/15"
                >
                  {subjects.length === 0 ? (
                    <option value="">Umum</option>
                  ) : (
                    subjects.map((subj) => (
                      <option key={subj.id} value={subj.id}>
                        {subj.name}
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div>
                <span className="block text-xs font-semibold text-heading mb-1.5">
                  Tanggal &amp; Jam Tenggat (WIB)
                </span>
                <DateTimePicker value={planDueAt} onChange={setPlanDueAt} />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setPlanModalOpen(false)}
                  className="rounded-xl border border-border bg-background px-4 py-2 text-xs font-bold text-body hover:bg-slate-100 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingPlan}
                  className="inline-flex items-center gap-2 rounded-xl bg-primary hover:bg-primary-hover disabled:opacity-60 px-4 py-2 text-xs font-bold text-white shadow-sm cursor-pointer"
                >
                  {savingPlan && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  )}
                  <span>{savingPlan ? "Menyimpan..." : "Simpan Jadwal"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
