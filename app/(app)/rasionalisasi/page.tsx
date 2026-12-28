import { redirect } from "next/navigation";
import { Suspense } from "react";
import {
  RasionalisasiClient,
  type PtnMajorItem,
  type PtnUniversityItem,
  type RationalizationHistoryItem,
} from "@/components/rasionalisasi/RasionalisasiClient";
import { getAuthenticatedProfile } from "@/lib/supabase/auth-profile";

async function RasionalisasiLoader({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<{ univ?: string; major?: string }>;
}) {
  const [{ supabase, user, profile }, resolvedParams] = await Promise.all([
    getAuthenticatedProfile(),
    searchParamsPromise,
  ]);

  if (profile.role === "guru") {
    redirect("/");
  }

  const [
    { data: universityRows },
    { data: majorRows },
    { data: attemptRows },
    { data: historyRows },
  ] = await Promise.all([
    supabase
      .from("universities")
      .select("*")
      .eq("type", "PTN")
      .order("name", { ascending: true }),
    supabase
      .from("university_majors")
      .select("*")
      .order("name", { ascending: true }),
    supabase.from("quiz_attempts").select("score").eq("user_id", user.id),
    supabase
      .from("rationalization_history")
      .select(
        "id, user_id, pathway, university_id, major_id, university_name, major_name, user_score, target_score, chance_percent, status_label, notes, created_at"
      )
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
  ]);

  const universities: PtnUniversityItem[] = (universityRows ?? []).map((u) => ({
    id: String(u.id),
    name: String(u.name ?? "PTN"),
    shortName: String(u.short_name ?? ""),
    city: String(u.city ?? "Indonesia"),
    avgUtbkEstimate:
      typeof u.avg_utbk_estimate === "number"
        ? u.avg_utbk_estimate
        : typeof u.estimated_utbk_score === "number"
        ? u.estimated_utbk_score
        : null,
    avgSnbpEstimate:
      typeof u.avg_snbp_estimate === "number"
        ? u.avg_snbp_estimate
        : typeof u.estimated_snbp_grade === "number"
        ? u.estimated_snbp_grade
        : null,
  }));

  const ptnMap = new Map<string, string>(
    universities.map((u) => [u.id, u.name])
  );

  const majors: PtnMajorItem[] = (majorRows ?? [])
    .filter((m) => ptnMap.has(String(m.university_id)))
    .map((m) => {
      const uniId = String(m.university_id);
      return {
        id: String(m.id),
        universityId: uniId,
        universityName: ptnMap.get(uniId) ?? "PTN",
        name: String(m.name ?? "Program Studi"),
        facultyGroup: String(m.faculty_group ?? m.category ?? "Saintek"),
        utbkScoreEstimate:
          typeof m.utbk_score_estimate === "number"
            ? m.utbk_score_estimate
            : typeof m.estimated_utbk_score === "number"
            ? m.estimated_utbk_score
            : null,
        snbpAvgEstimate:
          typeof m.snbp_avg_estimate === "number"
            ? m.snbp_avg_estimate
            : typeof m.estimated_snbp_grade === "number"
            ? m.estimated_snbp_grade
            : null,
        capacity:
          typeof m.capacity === "number"
            ? m.capacity
            : typeof m.daya_tampung === "number"
            ? m.daya_tampung
            : null,
        applicants:
          typeof m.applicants === "number"
            ? m.applicants
            : typeof m.peminat === "number"
            ? m.peminat
            : null,
      };
    });

  const validScores = (attemptRows ?? [])
    .map((r) => (typeof r.score === "number" ? r.score : null))
    .filter((s): s is number => s !== null);
  const avgQuizScore =
    validScores.length > 0
      ? validScores.reduce((sum, s) => sum + s, 0) / validScores.length
      : null;

  const initialHistory: RationalizationHistoryItem[] = (historyRows ?? []).map(
    (h) => ({
      id: String(h.id),
      pathway: h.pathway === "SNBT" ? "SNBT" : "SNBP",
      universityName: String(h.university_name ?? "PTN"),
      majorName: String(h.major_name ?? "Jurusan"),
      userScore:
        typeof h.user_score === "number" ? h.user_score : 0,
      targetScore: typeof h.target_score === "number" ? h.target_score : 0,
      chancePercent:
        typeof h.chance_percent === "number" ? h.chance_percent : 0,
      statusLabel: String(h.status_label ?? "Kompetitif"),
      notes: h.notes ? String(h.notes) : null,
      createdAt: h.created_at ?? null,
    })
  );

  return (
    <RasionalisasiClient
      userId={user.id}
      universities={universities}
      majors={majors}
      avgQuizScore={avgQuizScore}
      initialHistory={initialHistory}
      initialUnivId={resolvedParams.univ}
      initialMajorId={resolvedParams.major}
    />
  );
}

export default function RasionalisasiPage({
  searchParams,
}: {
  searchParams: Promise<{ univ?: string; major?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-center text-sm text-muted">
          Memuat Kalkulator Rasionalisasi SNBP/SNBT...
        </div>
      }
    >
      <RasionalisasiLoader searchParamsPromise={searchParams} />
    </Suspense>
  );
}
