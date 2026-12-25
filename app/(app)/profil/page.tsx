import { Suspense } from "react";
import { ProfileClient } from "@/components/profil/ProfileClient";
import { getAuthenticatedProfile } from "@/lib/supabase/auth-profile";

async function ProfileLoader() {
  const { user, profile } = await getAuthenticatedProfile();
  return <ProfileClient profile={profile} email={user.email ?? ""} />;
}

export default function ProfilPage() {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-center text-sm text-muted">
          Memuat profil...
        </div>
      }
    >
      <ProfileLoader />
    </Suspense>
  );
}
