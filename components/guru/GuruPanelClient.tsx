"use client";

import { useCallback, useState } from "react";
import {
  AlertCircle,
  BookOpenCheck,
  CheckCircle2,
  FileQuestion,
  GraduationCap,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { GuruMaterialsTab } from "@/components/guru/GuruMaterialsTab";
import { GuruQuizzesTab } from "@/components/guru/GuruQuizzesTab";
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

interface GuruPanelClientProps {
  students: GuruStudent[];
  subjects: GuruSubject[];
  materials: GuruMaterial[];
  quizzes: GuruQuiz[];
  questions: GuruQuestion[];
  universities: GuruUniversity[];
  majors: GuruMajor[];
}

const TABS = [
  {
    id: "universities",
    label: "Kampus & Estimasi SNBP/SNBT",
    icon: GraduationCap,
  },
  { id: "quizzes", label: "Kuis & Input Soal", icon: FileQuestion },
  { id: "materials", label: "Materi Pembelajaran", icon: BookOpenCheck },
  { id: "students", label: "Pantau Siswa", icon: Users },
] as const;

export function GuruPanelClient({
  students,
  subjects,
  materials,
  quizzes,
  questions,
  universities,
  majors,
}: GuruPanelClientProps) {
  const [activeTab, setActiveTab] =
    useState<(typeof TABS)[number]["id"]>("universities");
  const [notice, setNotice] = useState<{
    id: number;
    type: "success" | "error";
    text: string;
  } | null>(null);

  const handleNotify = useCallback(
    (type: "success" | "error", text: string) => {
      const id = Date.now();
      setNotice({ id, type, text });
      window.setTimeout(() => {
        setNotice((prev) => (prev?.id === id ? null : prev));
      }, 3500);
    },
    []
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary text-white shadow-sm">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-[26px] font-extrabold tracking-tight text-heading">
              Panel Guru SkemaKita
            </h1>
            <p className="text-xs sm:text-sm text-muted">
              Kelola data kampus, kuis &amp; soal, materi pembelajaran, serta
              pantau progres siswa.
            </p>
          </div>
        </div>
      </div>

      {/* Floating Toast Notification */}
      {notice && (
        <div
          role={notice.type === "error" ? "alert" : "status"}
          className={`fixed top-20 right-4 sm:right-6 z-50 max-w-md flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs sm:text-sm font-semibold shadow-lg ${
            notice.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-red-200 bg-red-50 text-error"
          }`}
        >
          <div className="flex items-center gap-2">
            {notice.type === "success" ? (
              <CheckCircle2 className="h-4 w-4 text-success shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 text-error shrink-0" />
            )}
            <span>{notice.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="rounded-lg p-1 hover:bg-black/5 cursor-pointer"
            aria-label="Tutup notifikasi"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 rounded-2xl border border-border bg-card p-2 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-bold transition cursor-pointer ${
                isActive
                  ? "bg-primary text-white shadow-xs"
                  : "text-body hover:bg-primary-light hover:text-primary"
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Active Tab Content */}
      {activeTab === "universities" && (
        <GuruUniversitiesTab
          initialUniversities={universities}
          initialMajors={majors}
          onNotify={handleNotify}
        />
      )}

      {activeTab === "quizzes" && (
        <GuruQuizzesTab
          initialQuizzes={quizzes}
          initialQuestions={questions}
          subjects={subjects}
          onNotify={handleNotify}
        />
      )}

      {activeTab === "materials" && (
        <GuruMaterialsTab
          initialMaterials={materials}
          subjects={subjects}
          onNotify={handleNotify}
        />
      )}

      {activeTab === "students" && <GuruStudentsTab students={students} />}
    </div>
  );
}
