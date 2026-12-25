import { Suspense } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { getAuthenticatedProfile } from "@/lib/supabase/auth-profile";

function AppShellSkeleton() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <div className="h-10 w-10 rounded-full border-4 border-primary/20 border-t-primary animate-spin" />
        <p className="text-sm font-medium text-muted">
          Memuat ruang belajar SkemaKita...
        </p>
      </div>
    </div>
  );
}

async function AppShellLoader({ children }: { children: React.ReactNode }) {
  const { profile } = await getAuthenticatedProfile();
  return <AppShell profile={profile}>{children}</AppShell>;
}

export default function ProtectedAppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<AppShellSkeleton />}>
      <AppShellLoader>{children}</AppShellLoader>
    </Suspense>
  );
}
