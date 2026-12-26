import { Suspense } from "react";
import { GuruMateriPageClient } from "@/components/guru/GuruPages";
import { getGuruMaterialsData } from "@/lib/supabase/guru-data";

async function GuruMateriLoader() {
  const { subjects, materials } = await getGuruMaterialsData();
  return <GuruMateriPageClient materials={materials} subjects={subjects} />;
}

export default function GuruMateriPage() {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-center text-sm text-muted">
          Memuat daftar materi...
        </div>
      }
    >
      <GuruMateriLoader />
    </Suspense>
  );
}
