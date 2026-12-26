import { Suspense } from "react";
import { GuruSiswaPageClient } from "@/components/guru/GuruPages";
import { getGuruStudentsData } from "@/lib/supabase/guru-data";

async function GuruSiswaLoader() {
  const students = await getGuruStudentsData();
  return <GuruSiswaPageClient students={students} />;
}

export default function GuruSiswaPage() {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-center text-sm text-muted">
          Memuat data siswa...
        </div>
      }
    >
      <GuruSiswaLoader />
    </Suspense>
  );
}
