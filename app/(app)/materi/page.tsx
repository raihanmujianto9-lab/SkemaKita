import { Suspense } from "react";
import {
  MateriHubClient,
  type MaterialItem,
  type QuizItem,
  type SubjectItem,
} from "@/components/materi/MateriHubClient";
import { getAuthenticatedProfile } from "@/lib/supabase/auth-profile";
import {
  normalizeGrade,
  normalizeMaterialGrade,
} from "@/lib/utils/grade";

function stripMarkdownPreview(raw: string | null | undefined): string {
  if (!raw) return "";
  return raw
    .replace(/[#*_`>-]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 140);
}

async function MateriContent({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<{ q?: string }>;
}) {
  const [{ supabase, profile }, resolvedParams] = await Promise.all([
    getAuthenticatedProfile(),
    searchParamsPromise,
  ]);

  const [
    { data: subjectRows, error: subjectError },
    { data: materialRows, error: materialError },
    { data: quizRows, error: quizError },
  ] = await Promise.all([
    supabase
      .from("subjects")
      .select("id, name, slug, color_hex")
      .order("name", { ascending: true }),
    supabase
      .from("materials")
      .select("*")
      .order("chapter_number", { ascending: true }),
    supabase
      .from("quizzes")
      .select("id, subject_id, title, quiz_type, grade, duration_minutes")
      .order("title", { ascending: true }),
  ]);

  const queryErrors = [
    subjectError ? `subjects: ${subjectError.message}` : null,
    materialError ? `materials: ${materialError.message}` : null,
    quizError ? `quizzes: ${quizError.message}` : null,
  ].filter((e): e is string => Boolean(e));

  const subjects: SubjectItem[] = (subjectRows ?? []).map((row) => ({
    id: String(row.id),
    name: row.name ?? "Mata Pelajaran",
    slug: row.slug ?? null,
    colorHex: row.color_hex ?? null,
  }));

  const subjectMap = new Map<string, SubjectItem>(
    subjects.map((s) => [s.id, s])
  );

  const materials: MaterialItem[] = (materialRows ?? []).map((row) => {
    const subjectId = row.subject_id ? String(row.subject_id) : null;
    const subject = subjectId ? subjectMap.get(subjectId) : undefined;
    return {
      id: String(row.id),
      subjectId,
      subjectName: subject?.name ?? "Umum",
      subjectColor: subject?.colorHex ?? null,
      chapterNumber:
        typeof row.chapter_number === "number" ? row.chapter_number : null,
      title: row.title ?? "Materi Pembelajaran",
      grade: normalizeMaterialGrade(row.grade_level ?? row.grade),
      estimatedMinutes:
        typeof row.estimated_minutes === "number" ? row.estimated_minutes : 15,
      summary: row.summary || stripMarkdownPreview(row.content),
    };
  });

  const quizzes: QuizItem[] = (quizRows ?? []).map((row) => {
    const subjectId = row.subject_id ? String(row.subject_id) : null;
    const subject = subjectId ? subjectMap.get(subjectId) : undefined;
    return {
      id: String(row.id),
      subjectId,
      subjectName: subject?.name ?? "Umum",
      subjectColor: subject?.colorHex ?? null,
      title: row.title ?? "Latihan Soal",
      grade: row.grade ? normalizeMaterialGrade(row.grade) : "semua",
      type: row.quiz_type ?? "Soal Harian",
      durationMinutes:
        typeof row.duration_minutes === "number" ? row.duration_minutes : 20,
      questionCount: null,
    };
  });

  return (
    <MateriHubClient
      subjects={subjects}
      materials={materials}
      quizzes={quizzes}
      studentGrade={normalizeGrade(profile.grade)}
      initialSearch={resolvedParams.q ?? ""}
      queryErrors={queryErrors}
    />
  );
}

export default function MateriPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-center text-sm text-muted">
          Memuat daftar materi &amp; latihan soal...
        </div>
      }
    >
      <MateriContent searchParamsPromise={searchParams} />
    </Suspense>
  );
}
