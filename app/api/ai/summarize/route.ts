import { NextResponse } from "next/server";
import {
  MAX_UPLOAD_BYTES,
  fileToInlinePart,
  generateWithFallback,
} from "@/lib/ai/gemini";
import { createClient } from "@/lib/supabase/server";
import { calculateLevel } from "@/lib/supabase/xp-streak";

interface SummarizePayload {
  summary: string;
  key_points: string[];
  flashcards: Array<{ front: string; back: string }>;
  practice_questions: Array<{
    question: string;
    options: { A: string; B: string; C: string; D: string };
    correct_option: "A" | "B" | "C" | "D";
    explanation: string;
  }>;
}

const SUMMARIZE_PROMPT = `Analisis dokumen PDF atau gambar materi pelajaran SMA ini dan hasilkan JSON valid (tanpa markdown code block) dengan struktur persis berikut:
{
  "summary": "Ringkasan materi yang jelas, terstruktur, dan mudah dipahami siswa SMA dalam Bahasa Indonesia (2-3 paragraf).",
  "key_points": ["Poin penting 1", "Poin penting 2", "... (5 sampai 7 poin penting)"],
  "flashcards": [
    { "front": "Pertanyaan / konsep singkat", "back": "Jawaban / penjelasan ringkas" }
  ],
  "practice_questions": [
    {
      "question": "Teks soal pilihan ganda",
      "options": { "A": "...", "B": "...", "C": "...", "D": "..." },
      "correct_option": "A",
      "explanation": "Pembahasan singkat mengapa jawaban tersebut benar"
    }
  ]
}
Pastikan:
- "key_points" berisi 5 sampai 7 item.
- "flashcards" berisi 5 sampai 8 kartu hafalan.
- "practice_questions" berisi tepat 3 soal pilihan ganda dengan "correct_option" berupa "A", "B", "C", atau "D".`;

function parseGeminiJson(rawText: string): SummarizePayload {
  const cleaned = rawText
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  const parsed = JSON.parse(cleaned) as Partial<SummarizePayload>;

  return {
    summary: String(parsed.summary ?? ""),
    key_points: Array.isArray(parsed.key_points)
      ? parsed.key_points.map(String)
      : [],
    flashcards: Array.isArray(parsed.flashcards)
      ? parsed.flashcards.map((fc) => ({
          front: String(fc.front ?? ""),
          back: String(fc.back ?? ""),
        }))
      : [],
    practice_questions: Array.isArray(parsed.practice_questions)
      ? parsed.practice_questions.map((q) => ({
          question: String(q.question ?? ""),
          options: {
            A: String(q.options?.A ?? ""),
            B: String(q.options?.B ?? ""),
            C: String(q.options?.C ?? ""),
            D: String(q.options?.D ?? ""),
          },
          correct_option: (["A", "B", "C", "D"].includes(
            String(q.correct_option ?? "").toUpperCase()
          )
            ? String(q.correct_option).toUpperCase()
            : "A") as "A" | "B" | "C" | "D",
          explanation: String(q.explanation ?? ""),
        }))
      : [],
  };
}

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: "Sesi tidak valid. Silakan login terlebih dahulu." },
        { status: 401 }
      );
    }

    const contentType = request.headers.get("content-type") ?? "";

    // Mode 1: JSON { pdfUrl, title, mode?: "material_summary" }
    if (contentType.includes("application/json")) {
      const body = (await request.json()) as {
        pdfUrl?: string;
        title?: string;
        mode?: string;
      };
      const pdfUrl = String(body.pdfUrl ?? "").trim();
      const title = String(body.title ?? "Materi PDF").trim();

      if (!pdfUrl || (!pdfUrl.startsWith("https://") && !pdfUrl.startsWith("http://"))) {
        return NextResponse.json(
          { error: "URL file PDF tidak valid." },
          { status: 400 }
        );
      }

      const pdfRes = await fetch(pdfUrl);
      if (!pdfRes.ok) {
        return NextResponse.json(
          { error: `Gagal mengunduh PDF untuk dirangkum (HTTP ${pdfRes.status}).` },
          { status: 400 }
        );
      }

      const buffer = await pdfRes.arrayBuffer();
      if (buffer.byteLength > 15 * 1024 * 1024) {
        return NextResponse.json(
          { error: "Ukuran PDF terlalu besar untuk dirangkum (maks 15 MB)." },
          { status: 400 }
        );
      }

      const base64 = Buffer.from(buffer).toString("base64");
      const rawResponse = await generateWithFallback({
        contents: [
          {
            role: "user",
            parts: [
              { text: `Topik Materi: ${title}\n\n${SUMMARIZE_PROMPT}` },
              {
                inlineData: {
                  data: base64,
                  mimeType: "application/pdf",
                },
              },
            ],
          },
        ],
        config: {
          responseMimeType: "application/json",
        },
      });

      const result = parseGeminiJson(rawResponse);
      return NextResponse.json({
        summary: result.summary,
        key_points: result.key_points,
      });
    }

    // Mode 2: Multipart FormData (File upload from /flashcard)
    const formData = await request.formData();
    const file = formData.get("file");
    const topicTitle = String(formData.get("title") ?? "").trim();

    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json(
        { error: "Silakan unggah file PDF atau gambar materi." },
        { status: 400 }
      );
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        { error: "Ukuran file maksimal adalah 5 MB." },
        { status: 400 }
      );
    }

    const resolvedTitle =
      topicTitle || file.name.replace(/\.[^/.]+$/, "") || "Ringkasan Materi AI";

    const filePart = await fileToInlinePart(file);
    const rawResponse = await generateWithFallback({
      contents: [
        {
          role: "user",
          parts: [
            { text: `Topik Materi: ${resolvedTitle}\n\n${SUMMARIZE_PROMPT}` },
            filePart,
          ],
        },
      ],
      config: {
        responseMimeType: "application/json",
      },
    });

    const result = parseGeminiJson(rawResponse);

    // Save deck to flashcard_decks
    let deckId: string | null = null;
    let deckWarning: string | null = null;

    const { data: deckRow, error: deckError } = await supabase
      .from("flashcard_decks")
      .insert({
        user_id: user.id,
        title: resolvedTitle,
      })
      .select("id")
      .single();

    if (deckError) {
      deckWarning = `Gagal menyimpan deck flashcard: ${deckError.message}`;
    } else if (deckRow?.id) {
      deckId = String(deckRow.id);

      if (result.flashcards.length > 0) {
        const nowIso = new Date().toISOString();
        const cardsPayload = result.flashcards.map((card) => ({
          deck_id: deckRow.id,
          user_id: user.id,
          front_text: card.front,
          back_text: card.back,
          mastery_level: 0,
          next_review_at: nowIso,
        }));

        const { error: cardsError } = await supabase
          .from("flashcards")
          .insert(cardsPayload);

        if (cardsError) {
          deckWarning = `Deck dibuat, namun kartu gagal disimpan: ${cardsError.message}`;
        }
      }
    }

    // Add +15 XP to profiles
    const { data: profileRow } = await supabase
      .from("profiles")
      .select("xp")
      .eq("id", user.id)
      .maybeSingle();

    const currentXp = typeof profileRow?.xp === "number" ? profileRow.xp : 0;
    const nextXp = currentXp + 15;
    await supabase
      .from("profiles")
      .update({ xp: nextXp, level: calculateLevel(nextXp) })
      .eq("id", user.id);

    return NextResponse.json({
      ...result,
      deckId,
      deckTitle: resolvedTitle,
      xpAdded: 15,
      warning: deckWarning,
    });
  } catch (error) {
    const errMsg =
      error instanceof Error
        ? error.message
        : "Gagal memproses ringkasan materi dengan AI.";
    return NextResponse.json({ error: errMsg }, { status: 500 });
  }
}
