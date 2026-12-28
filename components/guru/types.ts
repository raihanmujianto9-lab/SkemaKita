export interface GuruSubject {
  id: number;
  name: string;
}

export interface GuruStudentAttempt {
  id: string;
  quizTitle: string;
  score: number;
  correctCount: number;
  totalQuestions: number;
  createdAt: string | null;
}

export interface GuruStudent {
  id: string;
  fullName: string;
  grade: string | null;
  avatarUrl: string | null;
  targetUniversity: string | null;
  targetMajor: string | null;
  level: number;
  xp: number;
  streakDays: number;
  completedMaterialsCount: number;
  avgQuizScore: number | null;
  attempts: GuruStudentAttempt[];
}

export interface GuruMaterial {
  id: string;
  subjectId: number | null;
  grade: string;
  chapterNumber: number;
  title: string;
  summary: string;
  estimatedMinutes: number;
  content: string;
  pdfUrl: string | null;
  pdfName: string | null;
}

export interface GuruQuiz {
  id: string;
  subjectId: number | null;
  title: string;
  quizType: "harian" | "kuis" | "tryout";
  grade: string;
  durationMinutes: number;
}

export interface GuruQuestion {
  id: string;
  quizId: string;
  orderIndex: number;
  questionText: string;
  options: { A: string; B: string; C: string; D: string; E?: string };
  correctOption: "A" | "B" | "C" | "D" | "E";
  explanation: string;
}

export interface GuruUniversity {
  id: string;
  name: string;
  shortName: string;
  type: "PTN" | "PTS";
  city: string;
  accreditation: string;
  description: string;
  avgUtbkEstimate: number | null;
  avgSnbpEstimate: number | null;
  ptsAdmissionPaths: string;
  ptsTuitionEstimate: string;
  ptsScholarships: string;
}

export interface GuruMajor {
  id: string;
  universityId: string;
  name: string;
  facultyGroup: "Saintek" | "Soshum" | "Campuran";
  accreditation: string;
  utbkScoreEstimate: number | null;
  snbpAvgEstimate: number | null;
  careerProspects: string;
}
