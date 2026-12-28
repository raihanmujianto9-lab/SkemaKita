import { notFound } from "next/navigation";
import { Suspense } from "react";
import { MaterialDetailClient } from "@/components/materi/MaterialDetailClient";
import { getAuthenticatedProfile } from "@/lib/supabase/auth-profile";

async function MaterialDetailLoader({
  paramsPromise,
}: {
  paramsPromise: Promise<{ id: string }>;
}) {
  const [{ supabase, user, profile }, { id }] = await Promise.all([
    getAuthenticatedProfile(),
    paramsPromise,
  ]);

  const { data: materialRow } = await supabase
    .from("materials")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (!materialRow) {
    notFound();
  }

  let subjectName = materialRow.subject_name ?? "Umum";
  if (materialRow.subject_id) {
    const { data: subjectRow } = await supabase
      .from("subjects")
      .select("name")
      .eq("id", materialRow.subject_id)
      .maybeSingle();
    if (subjectRow?.name) {
      subjectName = subjectRow.name;
    }
  }

  const { data: existingLog } = await supabase
    .from("learning_logs")
    .select("id")
    .eq("user_id", user.id)
    .eq("material_id", id)
    .limit(1)
    .maybeSingle();

  return (
    <MaterialDetailClient
      userId={user.id}
      currentXp={profile.xp}
      material={{
        id: String(materialRow.id),
        subjectId:
          typeof materialRow.subject_id === "number"
            ? materialRow.subject_id
            : null,
        title: materialRow.title ?? "Materi Pembelajaran",
        subjectName,
        grade: materialRow.grade_level ?? materialRow.grade ?? null,
        estimatedMinutes:
          typeof materialRow.estimated_minutes === "number"
            ? materialRow.estimated_minutes
            : 15,
        content: materialRow.content ?? "",
        pdfUrl:
          typeof materialRow.pdf_url === "string" && materialRow.pdf_url
            ? materialRow.pdf_url
            : null,
        pdfName:
          typeof materialRow.pdf_name === "string" && materialRow.pdf_name
            ? materialRow.pdf_name
            : null,
      }}
      alreadyCompleted={Boolean(existingLog)}
    />
  );
}

export default function MaterialDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-center text-sm text-muted">
          Memuat isi materi...
        </div>
      }
    >
      <MaterialDetailLoader paramsPromise={params} />
    </Suspense>
  );
}
