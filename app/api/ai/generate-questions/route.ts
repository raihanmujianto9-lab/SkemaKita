import { NextResponse } from "next/server";
import {
  MAX_UPLOAD_BYTES,
  fileToInlinePart,
  generateWithFallback,
} from "@/lib/ai/gemini";
import { createClient } from "@/lib/supabase/server";

interface GeneratedQuestionItem {
  question_text: string;
  options: {
    A: string;
    B: string;
    C: string;
    D: string;
    E: string;
  };
  correct_option: "A" | "B" | "C" | "D" | "E";
  explanation: string;
}

function cleanLatexString(raw: string): string {
  return raw.replace(/\\\\([a-zA-Z]+)/g, "\\$1");
}

function parseQuestionsJson(rawText: string): GeneratedQuestionItem[] {
  const cleaned = rawText
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  const parsed = JSON.parse(cleaned) as
    | GeneratedQuestionItem[]
    | { questions?: GeneratedQuestionItem[] };

  const list = Array.isArray(parsed)
    ? parsed
    : Array.isArray(parsed?.questions)
    ? parsed.questions
    : [];

  return list.map((item) => {
    const upperKey = String(item.correct_option ?? "A")
      .trim()
      .toUpperCase();
    const validKey = (["A", "B", "C", "D", "E"].includes(upperKey)
      ? upperKey
      : "A") as "A" | "B" | "C" | "D" | "E";

    return {
      question_text: cleanLatexString(String(item.question_text ?? "")),
      options: {
        A: cleanLatexString(String(item.options?.A ?? "")),
        B: cleanLatexString(String(item.options?.B ?? "")),
        C: cleanLatexString(String(item.options?.C ?? "")),
        D: cleanLatexString(String(item.options?.D ?? "")),
        E: cleanLatexString(String(item.options?.E ?? "")),
      },
      correct_option: validKey,
      explanation: cleanLatexString(String(item.explanation ?? "")),
    };
  });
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

    const { data: profileRow } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    if (profileRow?.role !== "guru") {
      return NextResponse.json(
        { error: "Akses ditolak. Fitur ini khusus untuk akun Guru." },
        { status: 403 }
      );
    }

    const formData = await request.formData();
    const pdfFile = formData.get("pdf");
    const rawCount = Number(formData.get("count") ?? 5);
    const count = Math.min(15, Math.max(1, Number.isFinite(rawCount) ? rawCount : 5));
    const difficulty = String(formData.get("difficulty") ?? "Sedang").trim();

    if (!(pdfFile instanceof File) || pdfFile.size === 0) {
      return NextResponse.json(
        { error: "Silakan unggah file PDF materi." },
        { status: 400 }
      );
    }

    if (pdfFile.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        { error: "Ukuran file PDF maksimal adalah 5 MB." },
        { status: 400 }
      );
    }

    const filePart = await fileToInlinePart(pdfFile);
    if (filePart.inlineData.mimeType === "application/octet-stream") {
      filePart.inlineData.mimeType = "application/pdf";
    }

    const prompt = `Kamu adalah pembuat soal ujian SMA profesional di Indonesia.
Baca dokumen PDF terlampir dan buat tepat ${count} soal pilihan ganda berbahasa Indonesia dengan tingkat kesulitan "${difficulty}".
Kembalikan HANYA JSON array valid (tanpa markdown code block) dengan format berikut untuk setiap item:
[
  {
    "question_text": "Teks pertanyaan yang jelas",
    "options": {
      "A": "Pilihan A",
      "B": "Pilihan B",
      "C": "Pilihan C",
      "D": "Pilihan D",
      "E": "Pilihan E"
    },
    "correct_option": "A",
    "explanation": "Pembahasan langkah demi langkah mengapa jawaban tersebut benar."
  }
]
Aturan penting:
- Semua 5 opsi (A, B, C, D, E) harus terisi dengan masuk akal.
- WAJIB membungkus setiap rumus, pecahan, akar, pangkat, atau variabel matematika dengan tanda dollar '$...$' menggunakan single backslash (contoh: $\\frac{a}{b}$, $\\sqrt{x}$, $4x + 2 = 10$, $\\times$). Jangan pernah menulis double backslash.
- Bedakan dengan tegas antara huruf variabel aljabar 'x' dengan simbol perkalian '\\times' (JANGAN pernah memakai karakter unicode '×' untuk variabel aljabar seperti '4x' atau '2x').`;

    const rawResponse = await generateWithFallback({
      contents: [
        {
          role: "user",
          parts: [{ text: prompt }, filePart],
        },
      ],
      config: {
        responseMimeType: "application/json",
      },
    });

    const questions = parseQuestionsJson(rawResponse);

    return NextResponse.json({ questions });
  } catch (error) {
    const errMsg =
      error instanceof Error
        ? error.message
        : "Gagal membuat soal dari PDF menggunakan AI.";
    return NextResponse.json({ error: errMsg }, { status: 500 });
  }
}
