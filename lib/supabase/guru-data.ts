import { redirect } from "next/navigation";
import type {
  GuruMajor,
  GuruMaterial,
  GuruQuestion,
  GuruQuiz,
  GuruStudent,
  GuruStudentAttempt,
  GuruSubject,
  GuruUniversity,
} from "@/components/guru/types";
import { getAuthenticatedProfile } from "@/lib/supabase/auth-profile";
import {
  normalizeGrade,
  normalizeMaterialGrade,
} from "@/lib/utils/grade";

function normalizeQuizType(raw: unknown): GuruQuiz["quizType"] {
  const val = String(raw ?? "harian").toLowerCase();
  if (val === "kuis") return "kuis";
  if (val === "tryout" || val === "try out") return "tryout";
  return "harian";
}

function normalizeAnswerKey(raw: unknown): "A" | "B" | "C" | "D" | "E" {
  const upper = String(raw ?? "A")
    .trim()
    .toUpperCase();
  if (upper === "B" || upper === "C" || upper === "D" || upper === "E") {
    return upper;
  }
  return "A";
}

function normalizeMajorCategory(
  raw: unknown
): "Saintek" | "Soshum" | "Campuran" {
  const val = String(raw ?? "Saintek").toLowerCase();
  if (val === "soshum") return "Soshum";
  if (val === "campuran") return "Campuran";
  return "Saintek";
}

export async function requireGuruProfile() {
  const auth = await getAuthenticatedProfile();
  if (auth.profile.role !== "guru") {
    redirect("/");
  }
  return auth;
}

export async function getGuruStudentsData() {
  const { supabase } = await requireGuruProfile();

  const [
    { data: studentRows },
    { data: logRows },
    { data: attemptRows },
    { data: quizRows },
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select(
        "id, full_name, grade, avatar_url, target_university, target_major, level, xp, streak_days"
      )
      .eq("role", "siswa")
      .order("xp", { ascending: false }),
    supabase.from("learning_logs").select("user_id, material_id"),
    supabase
      .from("quiz_attempts")
      .select(
        "id, user_id, quiz_id, score, correct_count, total_questions, created_at"
      )
      .order("created_at", { ascending: false }),
    supabase.from("quizzes").select("id, title"),
  ]);

  const quizTitleMap = new Map<string, string>(
    (quizRows ?? []).map((q) => [String(q.id), String(q.title ?? "Kuis")])
  );

  const logsByUser = new Map<string, number>();
  for (const l of logRows ?? []) {
    if (!l.material_id || !l.user_id) continue;
    const uid = String(l.user_id);
    logsByUser.set(uid, (logsByUser.get(uid) ?? 0) + 1);
  }

  const attemptsByUser = new Map<string, GuruStudentAttempt[]>();
  for (const a of attemptRows ?? []) {
    if (!a.user_id) continue;
    const uid = String(a.user_id);
    const list = attemptsByUser.get(uid) ?? [];
    list.push({
      id: String(a.id),
      quizTitle: a.quiz_id
        ? quizTitleMap.get(String(a.quiz_id)) ?? "Latihan Soal"
        : "Latihan Soal",
      score: typeof a.score === "number" ? a.score : 0,
      correctCount: typeof a.correct_count === "number" ? a.correct_count : 0,
      totalQuestions:
        typeof a.total_questions === "number" ? a.total_questions : 0,
      createdAt: a.created_at ?? null,
    });
    attemptsByUser.set(uid, list);
  }

  const students: GuruStudent[] = (studentRows ?? []).map((s) => {
    const id = String(s.id);
    const attempts = attemptsByUser.get(id) ?? [];
    const avgQuizScore =
      attempts.length > 0
        ? Math.round(
            attempts.reduce((sum, item) => sum + item.score, 0) / attempts.length
          )
        : null;

    return {
      id,
      fullName: String(s.full_name ?? "Siswa"),
      grade: normalizeGrade(s.grade),
      avatarUrl:
        typeof s.avatar_url === "string" && s.avatar_url ? s.avatar_url : null,
      targetUniversity: s.target_university ?? null,
      targetMajor: s.target_major ?? null,
      level: typeof s.level === "number" ? s.level : 1,
      xp: typeof s.xp === "number" ? s.xp : 0,
      streakDays: typeof s.streak_days === "number" ? s.streak_days : 0,
      completedMaterialsCount: logsByUser.get(id) ?? 0,
      avgQuizScore,
      attempts,
    };
  });

  return students;
}

export async function getGuruMaterialsData() {
  const { supabase } = await requireGuruProfile();

  const [{ data: subjectRows }, { data: materialRows }] = await Promise.all([
    supabase
      .from("subjects")
      .select("id, name")
      .order("name", { ascending: true }),
    supabase
      .from("materials")
      .select("*")
      .order("chapter_number", { ascending: true }),
  ]);

  const subjects: GuruSubject[] = (subjectRows ?? []).map((s) => ({
    id: Number(s.id),
    name: String(s.name ?? "Mata Pelajaran"),
  }));

  const materials: GuruMaterial[] = (materialRows ?? []).map((m) => ({
    id: String(m.id),
    subjectId: typeof m.subject_id === "number" ? m.subject_id : null,
    grade: normalizeMaterialGrade(m.grade_level ?? m.grade),
    chapterNumber: typeof m.chapter_number === "number" ? m.chapter_number : 1,
    title: String(m.title ?? ""),
    summary: String(m.summary ?? ""),
    estimatedMinutes:
      typeof m.estimated_minutes === "number" ? m.estimated_minutes : 15,
    content: String(m.content ?? ""),
    pdfUrl: typeof m.pdf_url === "string" && m.pdf_url ? m.pdf_url : null,
    pdfName: typeof m.pdf_name === "string" && m.pdf_name ? m.pdf_name : null,
  }));

  return { subjects, materials };
}

export async function getGuruQuizzesData() {
  const { supabase } = await requireGuruProfile();

  const [{ data: subjectRows }, { data: quizRows }, { data: questionRows }] =
    await Promise.all([
      supabase
        .from("subjects")
        .select("id, name")
        .order("name", { ascending: true }),
      supabase
        .from("quizzes")
        .select("id, subject_id, title, quiz_type, grade, duration_minutes")
        .order("title", { ascending: true }),
      supabase
        .from("questions")
        .select("*")
        .order("order_index", { ascending: true }),
    ]);

  const subjects: GuruSubject[] = (subjectRows ?? []).map((s) => ({
    id: Number(s.id),
    name: String(s.name ?? "Mata Pelajaran"),
  }));

  const quizzes: GuruQuiz[] = (quizRows ?? []).map((q) => ({
    id: String(q.id),
    subjectId: typeof q.subject_id === "number" ? q.subject_id : null,
    title: String(q.title ?? ""),
    quizType: normalizeQuizType(q.quiz_type),
    grade: String(q.grade ?? "X"),
    durationMinutes:
      typeof q.duration_minutes === "number" ? q.duration_minutes : 20,
  }));

  const questions: GuruQuestion[] = (questionRows ?? []).map((row, idx) => {
    const opts =
      row.options && typeof row.options === "object"
        ? (row.options as Record<string, unknown>)
        : null;
    const rawE = row.option_e ?? opts?.E ?? opts?.e;
    return {
      id: String(row.id),
      quizId: String(row.quiz_id),
      orderIndex:
        typeof row.order_index === "number" ? row.order_index : idx + 1,
      questionText: String(row.question_text ?? row.question ?? ""),
      options: {
        A: String(row.option_a ?? opts?.A ?? opts?.a ?? ""),
        B: String(row.option_b ?? opts?.B ?? opts?.b ?? ""),
        C: String(row.option_c ?? opts?.C ?? opts?.c ?? ""),
        D: String(row.option_d ?? opts?.D ?? opts?.d ?? ""),
        ...(rawE ? { E: String(rawE) } : {}),
      },
      correctOption: normalizeAnswerKey(
        row.correct_option ?? row.correct_answer
      ),
      explanation: String(row.explanation ?? ""),
    };
  });

  return { subjects, quizzes, questions };
}

export async function getGuruUniversitiesData() {
  const { supabase } = await requireGuruProfile();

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

  const universities: GuruUniversity[] = (universityRows ?? []).map((u) => ({
    id: String(u.id),
    name: String(u.name ?? ""),
    shortName: String(u.short_name ?? ""),
    type: String(u.type ?? "PTN").toUpperCase() === "PTS" ? "PTS" : "PTN",
    city: String(u.city ?? ""),
    accreditation: String(u.accreditation ?? "Unggul"),
    description: String(u.description ?? ""),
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
    ptsAdmissionPaths: String(u.pts_admission_paths ?? ""),
    ptsTuitionEstimate: String(u.pts_tuition_estimate ?? ""),
    ptsScholarships: String(u.pts_scholarships ?? ""),
  }));

  const majors: GuruMajor[] = (majorRows ?? []).map((m) => ({
    id: String(m.id),
    universityId: String(m.university_id),
    name: String(m.name ?? ""),
    facultyGroup: normalizeMajorCategory(m.faculty_group ?? m.category),
    accreditation: String(m.accreditation ?? "Unggul"),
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
    careerProspects: String(m.career_prospects ?? ""),
  }));

  return { universities, majors };
}
