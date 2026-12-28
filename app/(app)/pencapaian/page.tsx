import { Suspense } from "react";
import {
  PencapaianClient,
  type BadgeStatusItem,
  type LeaderboardEntry,
} from "@/components/pencapaian/PencapaianClient";
import { getAuthenticatedProfile } from "@/lib/supabase/auth-profile";
import { normalizeGrade } from "@/lib/utils/grade";

async function PencapaianLoader() {
  const { supabase, user, profile } = await getAuthenticatedProfile();

  const [
    { count: completedMaterialsCount },
    { data: quizScoreRows },
    { count: flashcardDeckCount },
    { count: studyPlanCount },
    { data: leaderboardRows },
  ] = await Promise.all([
    supabase
      .from("learning_logs")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id),
    supabase
      .from("quiz_attempts")
      .select("score")
      .eq("user_id", user.id)
      .order("score", { ascending: false })
      .limit(1),
    supabase
      .from("flashcard_decks")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id),
    supabase
      .from("study_plans")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id),
    supabase
      .from("profiles")
      .select("id, full_name, grade, xp, level, streak_days, avatar_url")
      .eq("role", "siswa")
      .order("xp", { ascending: false })
      .limit(100),
  ]);

  const logsCount = completedMaterialsCount ?? 0;
  const highestQuizScore =
    typeof quizScoreRows?.[0]?.score === "number" ? quizScoreRows[0].score : 0;
  const deckCount = flashcardDeckCount ?? 0;
  const planCount = studyPlanCount ?? 0;

  const badges: BadgeStatusItem[] = [
    {
      id: "first-step",
      title: "Langkah Pertama",
      description: "Selesaikan minimal 1 materi atau sesi belajar.",
      icon: "book",
      unlocked: logsCount >= 1,
      accentBg: "bg-primary-light",
      accentText: "text-primary",
      progressCurrent: Math.min(1, logsCount),
      progressTarget: 1,
      progressLabel: `${Math.min(1, logsCount)} / 1 materi selesai`,
      bonusXp: 10,
      steps: [
        "Buka menu Materi & Soal di sidebar.",
        "Pilih salah satu mata pelajaran dan baca bab materi.",
        "Klik tombol 'Tandai Selesai Belajar (+10 XP)' di bagian bawah materi.",
      ],
      ctaLabel: "Buka Materi & Soal",
      ctaHref: "/materi",
    },
    {
      id: "master-quiz",
      title: "Master Quiz",
      description: "Raih nilai minimal 90 pada latihan soal atau try out.",
      icon: "trophy",
      unlocked: highestQuizScore >= 90,
      accentBg: "bg-red-50",
      accentText: "text-secondary",
      progressCurrent: Math.min(90, highestQuizScore),
      progressTarget: 90,
      progressLabel: `Nilai tertinggi: ${highestQuizScore} / 90`,
      bonusXp: 20,
      steps: [
        "Buka halaman Materi & Soal lalu pilih tab 'Latihan Soal'.",
        "Pilih salah satu paket Soal Harian, Kuis, atau Try Out.",
        "Jawab soal dengan teliti hingga meraih skor minimal 90.",
      ],
      ctaLabel: "Buka Latihan Soal",
      ctaHref: "/materi",
    },
    {
      id: "flashcard-collector",
      title: "Kolektor Flashcard",
      description: "Buat minimal 1 deck flashcard dari ringkasan AI.",
      icon: "layers",
      unlocked: deckCount >= 1,
      accentBg: "bg-emerald-50",
      accentText: "text-success",
      progressCurrent: Math.min(1, deckCount),
      progressTarget: 1,
      progressLabel: `${Math.min(1, deckCount)} / 1 deck dibuat`,
      bonusXp: 15,
      steps: [
        "Buka menu Flashcard & AI di sidebar.",
        "Unggah file PDF atau foto catatan materi di tab 'Ringkasan AI'.",
        "Klik 'Buat Ringkasan & Flashcard' untuk menyimpan deck pertamamu.",
      ],
      ctaLabel: "Buka Flashcard & AI",
      ctaHref: "/flashcard",
    },
    {
      id: "good-planner",
      title: "Perencana Andal",
      description: "Buat minimal 1 jadwal belajar di Study Planner.",
      icon: "calendar",
      unlocked: planCount >= 1,
      accentBg: "bg-amber-50",
      accentText: "text-warning",
      progressCurrent: Math.min(1, planCount),
      progressTarget: 1,
      progressLabel: `${Math.min(1, planCount)} / 1 jadwal dibuat`,
      bonusXp: 10,
      steps: [
        "Buka menu Study Planner di sidebar atau dari Dashboard.",
        "Klik tombol '+ Tambah Jadwal'.",
        "Isi tipe jadwal, mata pelajaran, serta tanggal & jam tenggat lalu simpan.",
      ],
      ctaLabel: "Buka Study Planner",
      ctaHref: "/planner",
    },
    {
      id: "consistent",
      title: "Konsisten",
      description: "Pertahankan streak belajar minimal 7 hari berturut-turut.",
      icon: "flame",
      unlocked: profile.streakDays >= 7,
      accentBg: "bg-orange-50",
      accentText: "text-error",
      progressCurrent: Math.min(7, profile.streakDays),
      progressTarget: 7,
      progressLabel: `${profile.streakDays} / 7 hari streak`,
      bonusXp: 35,
      steps: [
        "Login dan buka SkemaKita setiap hari tanpa terlewat.",
        "Streak bertambah +1 setiap hari saat kamu aktif belajar (WIB).",
        "Capai 7 hari berturut-turut untuk membuka badge Konsisten.",
      ],
      ctaLabel: "Lihat Profil & Streak",
      ctaHref: "/profil",
    },
  ];

  const leaderboard: LeaderboardEntry[] = (leaderboardRows ?? []).map((row) => ({
    id: String(row.id),
    fullName: String(row.full_name ?? "Siswa SkemaKita"),
    grade: normalizeGrade(row.grade),
    xp: typeof row.xp === "number" ? row.xp : 0,
    level: typeof row.level === "number" ? row.level : 1,
    streakDays:
      typeof row.streak_days === "number" ? row.streak_days : 0,
    avatarUrl:
      typeof row.avatar_url === "string" && row.avatar_url
        ? row.avatar_url
        : null,
  }));

  return (
    <PencapaianClient
      currentUserId={user.id}
      studentGrade={normalizeGrade(profile.grade)}
      fullName={profile.fullName}
      xp={profile.xp}
      streakDays={profile.streakDays}
      badges={badges}
      leaderboard={leaderboard}
    />
  );
}

export default function PencapaianPage() {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-center text-sm text-muted">
          Memuat Pencapaian &amp; Peringkat...
        </div>
      }
    >
      <PencapaianLoader />
    </Suspense>
  );
}
