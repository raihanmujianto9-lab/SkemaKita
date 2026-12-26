import { Suspense } from "react";
import { GuruKuisPageClient } from "@/components/guru/GuruPages";
import { getGuruQuizzesData } from "@/lib/supabase/guru-data";

async function GuruKuisLoader() {
  const { subjects, quizzes, questions } = await getGuruQuizzesData();
  return (
    <GuruKuisPageClient
      quizzes={quizzes}
      questions={questions}
      subjects={subjects}
    />
  );
}

export default function GuruKuisPage() {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-center text-sm text-muted">
          Memuat daftar kuis &amp; soal...
        </div>
      }
    >
      <GuruKuisLoader />
    </Suspense>
  );
}
