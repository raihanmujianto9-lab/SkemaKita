import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getAuthenticatedProfile } from "@/lib/supabase/auth-profile";

async function GuruRedirectLoader() {
  await getAuthenticatedProfile();
  redirect("/");
  return null;
}

export default function GuruRootPage() {
  return (
    <Suspense fallback={null}>
      <GuruRedirectLoader />
    </Suspense>
  );
}
