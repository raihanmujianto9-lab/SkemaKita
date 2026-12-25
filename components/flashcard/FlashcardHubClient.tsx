"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import {
  ArrowLeft,
  BookMarked,
  CheckCircle2,
  FileUp,
  HelpCircle,
  Layers,
  ListChecks,
  Loader2,
  RefreshCw,
  RotateCcw,
  Sparkles,
  ThumbsUp,
  UploadCloud,
  XCircle,
} from "lucide-react";
import { MarkdownRenderer } from "@/components/MarkdownRenderer";
import { useXpToast } from "@/components/ui/XpToastProvider";
import { createClient } from "@/lib/supabase/client";

export interface FlashcardItem {
  id: string;
  deckId: string;
  frontText: string;
  backText: string;
  masteryLevel: number;
  nextReviewAt: string | null;
}

export interface FlashcardDeckItem {
  id: string;
  title: string;
  createdAt: string | null;
  cards: FlashcardItem[];
}

interface PracticeQuestion {
  question: string;
  options: { A: string; B: string; C: string; D: string };
  correct_option: "A" | "B" | "C" | "D";
  explanation: string;
}

interface SummarizeResult {
  summary: string;
  key_points: string[];
  flashcards: Array<{ front: string; back: string }>;
  practice_questions: PracticeQuestion[];
  deckId: string | null;
  deckTitle: string;
  xpAdded: number;
  warning?: string | null;
}

interface FlashcardHubClientProps {
  initialDecks: FlashcardDeckItem[];
}

const OPTION_KEYS = ["A", "B", "C", "D"] as const;

export function FlashcardHubClient({ initialDecks }: FlashcardHubClientProps) {
  const router = useRouter();
  const { showXpToast } = useXpToast();
  const [activeTab, setActiveTab] = useState<"summarize" | "decks">("summarize");
  const [decks, setDecks] = useState<FlashcardDeckItem[]>(initialDecks);

  // AI Summarize state
  const [topicTitle, setTopicTitle] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [summarizeError, setSummarizeError] = useState<string | null>(null);
  const [result, setResult] = useState<SummarizeResult | null>(null);
  const [practiceAnswers, setPracticeAnswers] = useState<
    Record<number, "A" | "B" | "C" | "D">
  >({});

  // Study Mode state
  const [activeDeckId, setActiveDeckId] = useState<string | null>(null);
  const [studyQueue, setStudyQueue] = useState<FlashcardItem[]>([]);
  const [cardIndex, setCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [updatingCard, setUpdatingCard] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const activeDeck = decks.find((d) => d.id === activeDeckId) ?? null;
  const currentCard = studyQueue[cardIndex] ?? null;

  const handleFilePick = (file: File | undefined) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setSummarizeError("Ukuran file maksimal adalah 5 MB.");
      return;
    }
    setSummarizeError(null);
    setSelectedFile(file);
  };

  const handleSummarizeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile || processing) return;

    setProcessing(true);
    setSummarizeError(null);
    setResult(null);
    setPracticeAnswers({});

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);
      formData.append("title", topicTitle.trim());

      const res = await fetch("/api/ai/summarize", {
        method: "POST",
        body: formData,
      });

      const data = (await res.json()) as SummarizeResult & { error?: string };

      if (!res.ok) {
        setSummarizeError(data.error ?? "Gagal memproses materi.");
        return;
      }

      setResult(data);
      showXpToast(`+${data.xpAdded || 15} XP! Flashcard AI dibuat`);

      // Update local decks list if a deck was created
      if (data.deckId) {
        const createdDeck: FlashcardDeckItem = {
          id: data.deckId,
          title: data.deckTitle,
          createdAt: new Date().toISOString(),
          cards: data.flashcards.map((fc, idx) => ({
            id: `new-${data.deckId}-${idx}`,
            deckId: data.deckId!,
            frontText: fc.front,
            backText: fc.back,
            masteryLevel: 0,
            nextReviewAt: new Date().toISOString(),
          })),
        };
        setDecks((prev) => [createdDeck, ...prev]);
      }

      router.refresh();
    } catch {
      setSummarizeError("Terjadi kesalahan koneksi. Silakan coba lagi.");
    } finally {
      setProcessing(false);
    }
  };

  const openDeckStudy = (deck: FlashcardDeckItem) => {
    setActiveDeckId(deck.id);
    setStudyQueue(deck.cards);
    setCardIndex(0);
    setIsFlipped(false);
    setActiveTab("decks");
  };

  const handleCardReview = async (remembered: boolean) => {
    if (!currentCard || updatingCard) return;

    if (!remembered) {
      // Re-queue card at the end of current session to repeat soon
      setStudyQueue((prev) => [...prev, currentCard]);
      setIsFlipped(false);
      setCardIndex((prev) => prev + 1);
      return;
    }

    setUpdatingCard(true);
    try {
      const nextMastery = currentCard.masteryLevel + 1;
      const daysToAdd = Math.min(30, Math.pow(2, nextMastery - 1));
      const nextReview = new Date(
        Date.now() + daysToAdd * 24 * 60 * 60 * 1000
      ).toISOString();

      // Update in Supabase if it has a persisted UUID (not temporary client ID)
      if (!currentCard.id.startsWith("new-")) {
        const supabase = createClient();
        await supabase
          .from("flashcards")
          .update({
            mastery_level: nextMastery,
            next_review_at: nextReview,
          })
          .eq("id", currentCard.id);
      }

      // Sync local decks state
      setDecks((prevDecks) =>
        prevDecks.map((deck) =>
          deck.id !== currentCard.deckId
            ? deck
            : {
                ...deck,
                cards: deck.cards.map((c) =>
                  c.id === currentCard.id
                    ? {
                        ...c,
                        masteryLevel: nextMastery,
                        nextReviewAt: nextReview,
                      }
                    : c
                ),
              }
        )
      );

      setIsFlipped(false);
      setCardIndex((prev) => prev + 1);
    } finally {
      setUpdatingCard(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-[26px] font-extrabold tracking-tight text-heading">
            Flashcard &amp; Ringkasan AI
          </h1>
          <p className="mt-1 text-sm text-muted">
            Ubah PDF atau foto catatan menjadi ringkasan, soal latihan, dan
            kartu hafalan otomatis.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-border bg-card p-1 self-start">
          <button
            type="button"
            onClick={() => setActiveTab("summarize")}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition cursor-pointer ${
              activeTab === "summarize"
                ? "bg-primary text-white shadow-xs"
                : "text-body hover:text-primary"
            }`}
          >
            <Sparkles className="h-4 w-4" />
            <span>Ringkasan AI (PDF/Foto)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("decks")}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition cursor-pointer ${
              activeTab === "decks"
                ? "bg-primary text-white shadow-xs"
                : "text-body hover:text-primary"
            }`}
          >
            <Layers className="h-4 w-4" />
            <span>Deck Flashcard Saya</span>
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] ${
                activeTab === "decks"
                  ? "bg-white/20 text-white"
                  : "bg-slate-100 text-muted"
              }`}
            >
              {decks.length}
            </span>
          </button>
        </div>
      </div>

      {/* TAB 1: Ringkasan AI */}
      {activeTab === "summarize" && (
        <div className="space-y-6">
          <form
            onSubmit={handleSummarizeSubmit}
            className="rounded-2xl border border-border bg-card p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-5"
          >
            <div>
              <label
                htmlFor="topic-title"
                className="block text-xs font-bold text-heading mb-1.5"
              >
                Judul Topik / Bab (Opsional)
              </label>
              <input
                id="topic-title"
                type="text"
                value={topicTitle}
                onChange={(e) => setTopicTitle(e.target.value)}
                placeholder="Contoh: Termodinamika Fisika Kelas XI"
                className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm text-heading placeholder:text-muted focus:border-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/15"
              />
            </div>

            {/* Drag & Drop Upload Zone */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                handleFilePick(e.dataTransfer.files?.[0]);
              }}
              onClick={() => fileInputRef.current?.click()}
              className={`rounded-2xl border-2 border-dashed p-8 text-center transition cursor-pointer ${
                isDragging
                  ? "border-primary bg-primary-light/70"
                  : "border-slate-300 bg-background hover:border-primary/60 hover:bg-primary-light/30"
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,.pdf"
                onChange={(e) => handleFilePick(e.target.files?.[0])}
                className="sr-only"
              />

              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-light text-primary">
                <UploadCloud className="h-6 w-6" />
              </div>

              {selectedFile ? (
                <div className="mt-3">
                  <p className="text-sm font-bold text-heading">
                    {selectedFile.name}
                  </p>
                  <p className="mt-0.5 text-xs text-muted">
                    {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB &bull;
                    Klik untuk ganti file
                  </p>
                </div>
              ) : (
                <div className="mt-3">
                  <p className="text-sm font-bold text-heading">
                    Seret &amp; lepas file PDF atau foto materi di sini
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    Atau klik untuk memilih file dari perangkatmu (Maksimal 5
                    MB)
                  </p>
                </div>
              )}
            </div>

            {summarizeError && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-error"
              >
                {summarizeError}
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={!selectedFile || processing}
                className="inline-flex items-center gap-2 rounded-xl bg-primary hover:bg-primary-hover disabled:opacity-50 px-6 py-3 text-sm font-bold text-white shadow-sm shadow-primary/20 transition cursor-pointer disabled:cursor-not-allowed"
              >
                {processing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>AI Sedang Meringkas...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    <span>Buat Ringkasan &amp; Flashcard (+15 XP)</span>
                  </>
                )}
              </button>
            </div>
          </form>

          {/* AI Result Section */}
          {result && (
            <div className="space-y-6">
              {result.warning && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900">
                  {result.warning}
                </div>
              )}

              {/* Success Banner + Open Deck Button */}
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-success shrink-0 mt-0.5" />
                  <div>
                    <h2 className="text-sm font-bold text-emerald-950">
                      Ringkasan &amp; {result.flashcards.length} Flashcard
                      Berhasil Dibuat! (+{result.xpAdded} XP)
                    </h2>
                    <p className="mt-0.5 text-xs text-emerald-800">
                      Deck &ldquo;{result.deckTitle}&rdquo; sudah tersimpan ke
                      akunmu.
                    </p>
                  </div>
                </div>

                {result.deckId && (
                  <button
                    type="button"
                    onClick={() => {
                      const found = decks.find((d) => d.id === result.deckId);
                      if (found) openDeckStudy(found);
                      else setActiveTab("decks");
                    }}
                    className="inline-flex items-center gap-2 rounded-xl bg-primary hover:bg-primary-hover px-4 py-2.5 text-xs font-bold text-white shadow-xs transition cursor-pointer shrink-0"
                  >
                    <Layers className="h-4 w-4" />
                    <span>Buka Deck Flashcard</span>
                  </button>
                )}
              </div>

              {/* Summary & Key Points */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 rounded-2xl border border-border bg-card p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
                  <div className="flex items-center gap-2 mb-3">
                    <BookMarked className="h-5 w-5 text-primary" />
                    <h3 className="text-base font-bold text-heading">
                      Ringkasan Materi
                    </h3>
                  </div>
                  <MarkdownRenderer content={result.summary} />
                </div>

                <div className="lg:col-span-5 rounded-2xl border border-border bg-card p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
                  <div className="flex items-center gap-2 mb-3">
                    <ListChecks className="h-5 w-5 text-success" />
                    <h3 className="text-base font-bold text-heading">
                      Poin Penting
                    </h3>
                  </div>
                  <ul className="space-y-2.5 text-xs sm:text-sm text-body">
                    {result.key_points.map((point, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary-light text-[11px] font-bold text-primary mt-0.5">
                          {idx + 1}
                        </span>
                        <MarkdownRenderer
                          content={point}
                          className="text-xs sm:text-sm"
                        />
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Interactive Practice Questions */}
              {result.practice_questions.length > 0 && (
                <div className="rounded-2xl border border-border bg-card p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-5">
                  <div className="flex items-center gap-2">
                    <HelpCircle className="h-5 w-5 text-secondary" />
                    <h3 className="text-base font-bold text-heading">
                      Latihan Soal Cepat (Dari Materi Ini)
                    </h3>
                  </div>

                  <div className="space-y-5">
                    {result.practice_questions.map((q, qIdx) => {
                      const picked = practiceAnswers[qIdx];
                      const isAnswered = Boolean(picked);
                      const isCorrect = picked === q.correct_option;

                      return (
                        <div
                          key={qIdx}
                          className="rounded-xl border border-border bg-background p-4 sm:p-5 space-y-3"
                        >
                          <div className="text-sm font-bold text-heading flex items-start gap-1.5">
                            <span>{qIdx + 1}.</span>
                            <MarkdownRenderer
                              content={q.question}
                              className="text-sm font-bold text-heading"
                            />
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            {OPTION_KEYS.map((key) => {
                              const isChoice = picked === key;
                              const isRight = q.correct_option === key;

                              let btnStyle =
                                "border-border bg-card text-body hover:border-primary/40";
                              if (isAnswered) {
                                if (isRight) {
                                  btnStyle =
                                    "border-success bg-emerald-50 text-emerald-900 font-semibold";
                                } else if (isChoice && !isRight) {
                                  btnStyle =
                                    "border-error bg-red-50 text-red-900 font-semibold";
                                }
                              }

                              return (
                                <button
                                  key={key}
                                  type="button"
                                  disabled={isAnswered}
                                  onClick={() =>
                                    setPracticeAnswers((prev) => ({
                                      ...prev,
                                      [qIdx]: key,
                                    }))
                                  }
                                  className={`rounded-xl border px-3.5 py-2.5 text-left text-xs sm:text-sm flex items-start gap-2 transition cursor-pointer disabled:cursor-default ${btnStyle}`}
                                >
                                  <span className="font-extrabold shrink-0">
                                    {key}.
                                  </span>
                                  <span>{q.options[key]}</span>
                                </button>
                              );
                            })}
                          </div>

                          {isAnswered && (
                            <div
                              className={`rounded-xl p-3 text-xs leading-relaxed ${
                                isCorrect
                                  ? "bg-emerald-50 text-emerald-900 border border-emerald-200"
                                  : "bg-red-50 text-red-900 border border-red-200"
                              }`}
                            >
                              <p className="font-bold flex items-center gap-1.5">
                                {isCorrect ? (
                                  <>
                                    <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                                    <span>Jawabanmu Benar!</span>
                                  </>
                                ) : (
                                  <>
                                    <XCircle className="h-3.5 w-3.5 text-error" />
                                    <span>
                                      Kurang tepat. Kunci jawaban:{" "}
                                      {q.correct_option}
                                    </span>
                                  </>
                                )}
                              </p>
                              <MarkdownRenderer
                                content={q.explanation}
                                className="mt-1 text-xs"
                              />
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Deck Flashcard Saya */}
      {activeTab === "decks" && (
        <div>
          {activeDeck ? (
            /* Flashcard Study Mode */
            <div className="max-w-2xl mx-auto space-y-5">
              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setActiveDeckId(null)}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-muted hover:text-primary cursor-pointer"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>Semua Deck</span>
                </button>
                <span className="text-xs font-bold text-muted">
                  {Math.min(cardIndex + 1, studyQueue.length)} /{" "}
                  {studyQueue.length} kartu
                </span>
              </div>

              <h2 className="text-xl font-extrabold text-heading text-center">
                {activeDeck.title}
              </h2>

              {currentCard ? (
                <div className="space-y-5">
                  {/* Interactive Flip Card */}
                  <button
                    type="button"
                    onClick={() => setIsFlipped((prev) => !prev)}
                    className={`w-full min-h-[260px] rounded-2xl border-2 p-8 text-center flex flex-col items-center justify-center gap-3 shadow-sm transition cursor-pointer ${
                      isFlipped
                        ? "border-primary bg-primary-light/50"
                        : "border-border bg-card hover:border-primary/40"
                    }`}
                  >
                    <span
                      className={`rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider ${
                        isFlipped
                          ? "bg-primary text-white"
                          : "bg-slate-100 text-muted"
                      }`}
                    >
                      {isFlipped ? "Jawaban" : "Pertanyaan"}
                    </span>

                    <div className="text-base sm:text-lg font-bold text-heading leading-relaxed max-w-lg">
                      <MarkdownRenderer
                        content={
                          isFlipped
                            ? currentCard.backText
                            : currentCard.frontText
                        }
                        className="text-base sm:text-lg font-bold text-heading text-center"
                      />
                    </div>

                    <span className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-muted">
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>Klik kartu untuk membalik</span>
                    </span>
                  </button>

                  {/* Review Action Buttons */}
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      disabled={updatingCard}
                      onClick={() => void handleCardReview(false)}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 py-3 px-4 text-xs sm:text-sm font-bold text-error transition cursor-pointer"
                    >
                      <RotateCcw className="h-4 w-4" />
                      <span>Masih Lupa (Ulang)</span>
                    </button>

                    <button
                      type="button"
                      disabled={updatingCard}
                      onClick={() => void handleCardReview(true)}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-success hover:bg-emerald-600 disabled:opacity-60 py-3 px-4 text-xs sm:text-sm font-bold text-white shadow-xs transition cursor-pointer"
                    >
                      {updatingCard ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <ThumbsUp className="h-4 w-4" />
                      )}
                      <span>Sudah Hafal</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-8 text-center space-y-4">
                  <CheckCircle2 className="mx-auto h-12 w-12 text-success" />
                  <div>
                    <h3 className="text-lg font-extrabold text-emerald-950">
                      Sesi Hafalan Selesai!
                    </h3>
                    <p className="mt-1 text-xs sm:text-sm text-emerald-800">
                      Semua kartu di deck ini sudah kamu tinjau.
                    </p>
                  </div>
                  <div className="flex justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => openDeckStudy(activeDeck)}
                      className="inline-flex items-center gap-2 rounded-xl border border-emerald-300 bg-white px-4 py-2 text-xs font-bold text-emerald-900 hover:bg-emerald-100 cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Ulangi Lagi</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveDeckId(null)}
                      className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-white hover:bg-primary-hover cursor-pointer"
                    >
                      <span>Kembali ke Daftar Deck</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : decks.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center space-y-3">
              <FileUp className="mx-auto h-10 w-10 text-muted/60" />
              <h2 className="text-base font-bold text-heading">
                Belum ada Deck Flashcard
              </h2>
              <p className="text-xs text-muted max-w-sm mx-auto">
                Unggah PDF atau foto materi di tab &ldquo;Ringkasan AI&rdquo;
                untuk membuat deck flashcard pertamamu secara otomatis.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab("summarize")}
                className="inline-flex items-center gap-2 rounded-xl bg-primary hover:bg-primary-hover px-4 py-2 text-xs font-bold text-white cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Buat dari Ringkasan AI</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {decks.map((deck) => (
                <button
                  key={deck.id}
                  type="button"
                  onClick={() => openDeckStudy(deck)}
                  className="text-left group rounded-2xl border border-border bg-card p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] hover:border-primary/40 hover:shadow-md transition flex flex-col justify-between gap-4 cursor-pointer"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-light px-2.5 py-1 text-[11px] font-bold text-primary">
                        <Layers className="h-3 w-3" />
                        {deck.cards.length} Kartu
                      </span>
                    </div>
                    <h2 className="mt-3 text-base font-bold text-heading group-hover:text-primary transition line-clamp-2">
                      {deck.title}
                    </h2>
                  </div>

                  <div className="pt-3 border-t border-border/60 flex items-center justify-between text-xs font-bold text-primary">
                    <span>Mulai Hafalan</span>
                    <span>&rarr;</span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
