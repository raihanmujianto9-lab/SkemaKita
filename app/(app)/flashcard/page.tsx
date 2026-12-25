import { Suspense } from "react";
import {
  FlashcardHubClient,
  type FlashcardDeckItem,
  type FlashcardItem,
} from "@/components/flashcard/FlashcardHubClient";
import { getAuthenticatedProfile } from "@/lib/supabase/auth-profile";

async function FlashcardLoader() {
  const { supabase, user } = await getAuthenticatedProfile();

  const [{ data: deckRows }, { data: cardRows }] = await Promise.all([
    supabase
      .from("flashcard_decks")
      .select("id, title, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("flashcards")
      .select(
        "id, deck_id, front_text, back_text, mastery_level, next_review_at"
      )
      .eq("user_id", user.id),
  ]);

  const cardsByDeck = new Map<string, FlashcardItem[]>();
  for (const row of cardRows ?? []) {
    const deckId = String(row.deck_id);
    const list = cardsByDeck.get(deckId) ?? [];
    list.push({
      id: String(row.id),
      deckId,
      frontText: String(row.front_text ?? ""),
      backText: String(row.back_text ?? ""),
      masteryLevel:
        typeof row.mastery_level === "number" ? row.mastery_level : 0,
      nextReviewAt: row.next_review_at ?? null,
    });
    cardsByDeck.set(deckId, list);
  }

  const initialDecks: FlashcardDeckItem[] = (deckRows ?? []).map((deck) => {
    const id = String(deck.id);
    return {
      id,
      title: String(deck.title ?? "Deck Flashcard"),
      createdAt: deck.created_at ?? null,
      cards: cardsByDeck.get(id) ?? [],
    };
  });

  return <FlashcardHubClient initialDecks={initialDecks} />;
}

export default function FlashcardPage() {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-center text-sm text-muted">
          Memuat Flashcard &amp; Ringkasan AI...
        </div>
      }
    >
      <FlashcardLoader />
    </Suspense>
  );
}
