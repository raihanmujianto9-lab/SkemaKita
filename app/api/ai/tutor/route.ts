import { NextResponse } from "next/server";
import {
  MAX_UPLOAD_BYTES,
  fileToInlinePart,
  generateWithFallback,
} from "@/lib/ai/gemini";
import { createClient } from "@/lib/supabase/server";

const TUTOR_SYSTEM_INSTRUCTION = `Kamu adalah "AI Tutor SkemaKita", tutor belajar pribadi yang ramah, sabar, dan suportif untuk siswa SMA di Indonesia (kelas X, XI, XII & persiapan UTBK/SNBT).
Aturan jawaban:
1. Selalu gunakan Bahasa Indonesia yang jelas, santai tapi sopan, dan memotivasi.
2. Jelaskan konsep atau penyelesaian soal langkah demi langkah (step-by-step) agar mudah dipahami siswa.
3. Jika ada rumus matematika/fisika/kimia, tuliskan dengan jelas dan berikan contoh atau tips cepat jika relevan.
4. Jika siswa mengunggah foto soal atau dokumen PDF, analisis isi soal/materi tersebut terlebih dahulu sebelum menjawab.`;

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
    let message = "";
    let attachmentName: string | null = null;
    let inlinePart: { inlineData: { data: string; mimeType: string } } | null =
      null;

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      message = String(formData.get("message") ?? "").trim();
      const file = formData.get("file");

      if (file instanceof File && file.size > 0) {
        if (file.size > MAX_UPLOAD_BYTES) {
          return NextResponse.json(
            { error: "Ukuran file maksimal adalah 5 MB." },
            { status: 400 }
          );
        }
        attachmentName = file.name;
        inlinePart = await fileToInlinePart(file);
      }
    } else {
      const body = (await request.json()) as {
        message?: string;
        fileBase64?: string;
        fileMimeType?: string;
        fileName?: string;
      };
      message = String(body.message ?? "").trim();
      if (body.fileBase64 && body.fileMimeType) {
        attachmentName = body.fileName ?? "lampiran";
        inlinePart = {
          inlineData: {
            data: body.fileBase64,
            mimeType: body.fileMimeType,
          },
        };
      }
    }

    if (!message && !inlinePart) {
      return NextResponse.json(
        { error: "Silakan masukkan pertanyaan atau unggah foto/PDF soal." },
        { status: 400 }
      );
    }

    const effectivePrompt =
      message ||
      "Tolong bantu jelaskan dan selesaikan soal pada lampiran ini langkah demi langkah.";

    const parts: Array<
      | { text: string }
      | { inlineData: { data: string; mimeType: string } }
    > = [{ text: effectivePrompt }];

    if (inlinePart) {
      parts.push(inlinePart);
    }

    const aiReply = await generateWithFallback({
      contents: [{ role: "user", parts }],
      config: {
        systemInstruction: TUTOR_SYSTEM_INSTRUCTION,
      },
    });

    const savedUserContent = attachmentName
      ? `${effectivePrompt}\n\n[Lampiran: ${attachmentName}]`
      : effectivePrompt;

    const { data: insertedRows, error: insertError } = await supabase
      .from("ai_chat_messages")
      .insert([
        {
          user_id: user.id,
          role: "user",
          content: savedUserContent,
        },
        {
          user_id: user.id,
          role: "assistant",
          content: aiReply,
        },
      ])
      .select("id, role, content, created_at");

    if (insertError) {
      return NextResponse.json(
        {
          reply: aiReply,
          userContent: savedUserContent,
          warning: `Balasan berhasil dibuat, namun gagal menyimpan riwayat: ${insertError.message}`,
        },
        { status: 200 }
      );
    }

    return NextResponse.json({
      reply: aiReply,
      messages: insertedRows ?? [],
    });
  } catch (error) {
    const errMsg =
      error instanceof Error
        ? error.message
        : "Terjadi kesalahan saat memanggil AI Tutor.";
    return NextResponse.json({ error: errMsg }, { status: 500 });
  }
}

export async function DELETE() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: "Sesi tidak valid." },
        { status: 401 }
      );
    }

    const { error } = await supabase
      .from("ai_chat_messages")
      .delete()
      .eq("user_id", user.id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { error: "Gagal menghapus riwayat chat." },
      { status: 500 }
    );
  }
}
