import { Suspense } from "react";
import { GuruKampusPageClient } from "@/components/guru/GuruPages";
import { getGuruUniversitiesData } from "@/lib/supabase/guru-data";

async function GuruKampusLoader() {
  const { universities, majors } = await getGuruUniversitiesData();
  return <GuruKampusPageClient universities={universities} majors={majors} />;
}

export default function GuruKampusPage() {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-center text-sm text-muted">
          Memuat daftar kampus &amp; jurusan...
        </div>
      }
    >
      <GuruKampusLoader />
    </Suspense>
  );
}
