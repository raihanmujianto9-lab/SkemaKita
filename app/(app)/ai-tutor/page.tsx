import { Suspense } from "react";
import { AiTutorClient, type ChatMessage } from "@/components/ai/AiTutorClient";
import { getAuthenticatedProfile } from "@/lib/supabase/auth-profile";

async function AiTutorLoader() {
  const { supabase, user, profile } = await getAuthenticatedProfile();

  const { data: rows } = await supabase
    .from("ai_chat_messages")
    .select("id, role, content, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: true });

  const initialMessages: ChatMessage[] = (rows ?? []).map((row) => ({
    id: String(row.id),
    role: row.role === "assistant" ? "assistant" : "user",
    content: String(row.content ?? ""),
    createdAt: row.created_at ?? null,
  }));

  return (
    <AiTutorClient
      initialMessages={initialMessages}
      studentName={profile.firstName}
    />
  );
}

export default function AiTutorPage() {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-center text-sm text-muted">
          Memuat AI Tutor SkemaKita...
        </div>
      }
    >
      <AiTutorLoader />
    </Suspense>
  );
}
