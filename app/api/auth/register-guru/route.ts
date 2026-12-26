import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      nip?: string;
      full_name?: string;
      password?: string;
    };

    const cleanNip = String(body.nip ?? "").replace(/\s+/g, "").trim();
    const fullName = String(body.full_name ?? "").trim();
    const password = String(body.password ?? "");

    if (!cleanNip || !fullName || password.length < 6) {
      return NextResponse.json(
        {
          error:
            "Nama lengkap, NIP, dan kata sandi (minimal 6 karakter) wajib diisi.",
        },
        { status: 400 }
      );
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !serviceRoleKey) {
      return NextResponse.json(
        {
          error:
            "Konfigurasi server belum lengkap (SUPABASE_SERVICE_ROLE_KEY tidak ditemukan).",
        },
        { status: 500 }
      );
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    // 1. Check teacher_whitelist
    const { data: whitelistRow, error: whitelistError } = await supabaseAdmin
      .from("teacher_whitelist")
      .select("id, nip, is_used")
      .eq("nip", cleanNip)
      .maybeSingle();

    if (whitelistError) {
      return NextResponse.json(
        { error: `Gagal memverifikasi NIP: ${whitelistError.message}` },
        { status: 500 }
      );
    }

    if (!whitelistRow) {
      return NextResponse.json(
        { error: "NIP tidak terdaftar sebagai guru" },
        { status: 400 }
      );
    }

    if (whitelistRow.is_used) {
      return NextResponse.json(
        { error: "NIP sudah digunakan untuk mendaftar" },
        { status: 400 }
      );
    }

    // 2. Create confirmed guru account
    const guruEmail = `${cleanNip}@guru.skemakita.id`;
    const { data: createdData, error: createError } =
      await supabaseAdmin.auth.admin.createUser({
        email: guruEmail,
        password,
        email_confirm: true,
        user_metadata: {
          full_name: fullName,
          role: "guru",
          nip: cleanNip,
        },
      });

    if (createError || !createdData.user) {
      return NextResponse.json(
        {
          error:
            createError?.message ?? "Gagal membuat akun guru. Coba lagi nanti.",
        },
        { status: 400 }
      );
    }

    // 3. Ensure profile has role='guru' and nip, and mark whitelist as used
    await Promise.all([
      supabaseAdmin.from("profiles").upsert({
        id: createdData.user.id,
        full_name: fullName,
        role: "guru",
        nip: cleanNip,
      }),
      supabaseAdmin
        .from("teacher_whitelist")
        .update({ is_used: true })
        .eq("nip", cleanNip),
    ]);

    return NextResponse.json({
      success: true,
      email: guruEmail,
    });
  } catch {
    return NextResponse.json(
      { error: "Terjadi kesalahan saat mendaftarkan akun guru." },
      { status: 500 }
    );
  }
}
