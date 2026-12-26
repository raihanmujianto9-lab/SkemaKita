"use client";

import { GuruMaterialsTab } from "@/components/guru/GuruMaterialsTab";
import { GuruQuizzesTab } from "@/components/guru/GuruQuizzesTab";
import { GuruSectionShell } from "@/components/guru/GuruSectionShell";
import { GuruStudentsTab } from "@/components/guru/GuruStudentsTab";
import { GuruUniversitiesTab } from "@/components/guru/GuruUniversitiesTab";
import type {
  GuruMajor,
  GuruMaterial,
  GuruQuestion,
  GuruQuiz,
  GuruStudent,
  GuruSubject,
  GuruUniversity,
} from "@/components/guru/types";

export function GuruSiswaPageClient({
  students,
}: {
  students: GuruStudent[];
}) {
  return (
    <GuruSectionShell
      title="Pantau Siswa & Nilai"
      description="Lihat progres belajar, total XP, materi selesai, dan riwayat pengerjaan kuis seluruh siswa."
    >
      {() => <GuruStudentsTab students={students} />}
    </GuruSectionShell>
  );
}

export function GuruMateriPageClient({
  materials,
  subjects,
}: {
  materials: GuruMaterial[];
  subjects: GuruSubject[];
}) {
  return (
    <GuruSectionShell
      title="Kelola Materi Pembelajaran"
      description="Tambah, edit, atau hapus materi pelajaran SMA dengan dukungan Markdown dan rumus LaTeX."
    >
      {(onNotify) => (
        <GuruMaterialsTab
          initialMaterials={materials}
          subjects={subjects}
          onNotify={onNotify}
        />
      )}
    </GuruSectionShell>
  );
}

export function GuruKuisPageClient({
  quizzes,
  questions,
  subjects,
}: {
  quizzes: GuruQuiz[];
  questions: GuruQuestion[];
  subjects: GuruSubject[];
}) {
  return (
    <GuruSectionShell
      title="Kelola Kuis & Input Soal"
      description="Buat paket kuis, input soal manual, atau generate soal otomatis dari dokumen PDF dengan AI."
    >
      {(onNotify) => (
        <GuruQuizzesTab
          initialQuizzes={quizzes}
          initialQuestions={questions}
          subjects={subjects}
          onNotify={onNotify}
        />
      )}
    </GuruSectionShell>
  );
}

export function GuruKampusPageClient({
  universities,
  majors,
}: {
  universities: GuruUniversity[];
  majors: GuruMajor[];
}) {
  return (
    <GuruSectionShell
      title="Kelola Kampus, Jurusan & Estimasi SNBP/SNBT"
      description="Perbarui daftar PTN/PTS, estimasi skor UTBK & nilai rapor SNBP, serta jalur masuk PTS."
    >
      {(onNotify) => (
        <GuruUniversitiesTab
          initialUniversities={universities}
          initialMajors={majors}
          onNotify={onNotify}
        />
      )}
    </GuruSectionShell>
  );
}
