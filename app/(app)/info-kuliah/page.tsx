import { Suspense } from "react";
import {
  InfoKuliahClient,
  type UniversityItem,
  type UniversityMajorItem,
} from "@/components/kuliah/InfoKuliahClient";
import { getAuthenticatedProfile } from "@/lib/supabase/auth-profile";

async function InfoKuliahLoader() {
  const { supabase, user, profile } = await getAuthenticatedProfile();

  const [{ data: universityRows }, { data: majorRows }] = await Promise.all([
    supabase
      .from("universities")
      .select("*")
      .order("name", { ascending: true }),
    supabase
      .from("university_majors")
      .select("*")
      .order("name", { ascending: true }),
  ]);

  const majorsByUniversity = new Map<string, UniversityMajorItem[]>();
  for (const row of majorRows ?? []) {
    const uniId = String(row.university_id);
    const list = majorsByUniversity.get(uniId) ?? [];
    list.push({
      id: String(row.id),
      universityId: uniId,
      name: String(row.name ?? "Program Studi"),
      category: String(
        row.faculty_group ?? row.category ?? row.major_group ?? "Saintek"
      ),
      estimatedUtbkScore:
        typeof row.utbk_score_estimate === "number"
          ? row.utbk_score_estimate
          : typeof row.estimated_utbk_score === "number"
          ? row.estimated_utbk_score
          : typeof row.avg_utbk_score === "number"
          ? row.avg_utbk_score
          : null,
      estimatedSnbpGrade:
        typeof row.snbp_avg_estimate === "number"
          ? row.snbp_avg_estimate
          : typeof row.estimated_snbp_grade === "number"
          ? row.estimated_snbp_grade
          : typeof row.avg_snbp_grade === "number"
          ? row.avg_snbp_grade
          : null,
      careerProspects: String(
        row.career_prospects ?? row.prospects ?? "Beragam peluang karier profesional"
      ),
    });
    majorsByUniversity.set(uniId, list);
  }

  const universities: UniversityItem[] = (universityRows ?? []).map((row) => {
    const id = String(row.id);
    return {
      id,
      name: String(row.name ?? "Universitas"),
      type: String(row.type ?? row.campus_type ?? "PTN").toUpperCase(),
      city: String(row.city ?? "Indonesia"),
      accreditation: String(row.accreditation ?? "Unggul"),
      estimatedUtbkScore:
        typeof row.avg_utbk_estimate === "number"
          ? row.avg_utbk_estimate
          : typeof row.estimated_utbk_score === "number"
          ? row.estimated_utbk_score
          : typeof row.avg_utbk_score === "number"
          ? row.avg_utbk_score
          : null,
      estimatedSnbpGrade:
        typeof row.avg_snbp_estimate === "number"
          ? row.avg_snbp_estimate
          : typeof row.estimated_snbp_grade === "number"
          ? row.estimated_snbp_grade
          : typeof row.avg_snbp_grade === "number"
          ? row.avg_snbp_grade
          : null,
      ptsAdmissionPaths: row.pts_admission_paths
        ? String(row.pts_admission_paths)
        : null,
      ptsTuitionEstimate: row.pts_tuition_estimate
        ? String(row.pts_tuition_estimate)
        : null,
      ptsScholarships: row.pts_scholarships
        ? String(row.pts_scholarships)
        : null,
      majors: majorsByUniversity.get(id) ?? [],
    };
  });

  return (
    <InfoKuliahClient
      userId={user.id}
      initialUniversity={profile.targetUniversity}
      initialMajor={profile.targetMajor}
      universities={universities}
    />
  );
}

export default function InfoKuliahPage() {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-center text-sm text-muted">
          Memuat Daftar Kampus &amp; Jurusan...
        </div>
      }
    >
      <InfoKuliahLoader />
    </Suspense>
  );
}
