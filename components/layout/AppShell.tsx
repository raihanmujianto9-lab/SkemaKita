"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  Bell,
  BookOpenCheck,
  BookX,
  BotMessageSquare,
  Calculator,
  CalendarCheck2,
  ClipboardList,
  Flame,
  GraduationCap,
  Layers3,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  Pencil,
  Search,
  Trophy,
  User,
  UserCircle,
  Users,
  X,
  Zap,
} from "lucide-react";
import { XpGuideModal } from "@/components/ui/XpGuideModal";
import type { AuthenticatedProfile } from "@/lib/supabase/auth-profile";
import { createClient } from "@/lib/supabase/client";
import { formatGradeLabel, normalizeGrade } from "@/lib/utils/grade";

interface AppShellProps {
  profile: AuthenticatedProfile;
  children: React.ReactNode;
}

const STUDENT_NAV_ITEMS = [
  { id: "dashboard", label: "Dashboard", href: "/", icon: LayoutDashboard },
  { id: "ai-tutor", label: "AI Tutor", href: "/ai-tutor", icon: BotMessageSquare },
  {
    id: "materi-soal",
    label: "Materi & Soal",
    href: "/materi",
    icon: BookOpenCheck,
  },
  {
    id: "buku-salah",
    label: "Buku Salah",
    href: "/buku-salah",
    icon: BookX,
  },
  {
    id: "study-planner",
    label: "Study Planner",
    href: "/planner",
    icon: CalendarCheck2,
  },
  {
    id: "flashcard-ai",
    label: "Flashcard & AI",
    href: "/flashcard",
    icon: Layers3,
  },
  {
    id: "info-kuliah",
    label: "Info Kuliah",
    href: "/info-kuliah",
    icon: GraduationCap,
  },
  {
    id: "rasionalisasi",
    label: "Rasionalisasi",
    href: "/rasionalisasi",
    icon: Calculator,
  },
  {
    id: "pencapaian",
    label: "Pencapaian",
    href: "/pencapaian",
    icon: Trophy,
  },
] as const;

const GURU_NAV_ITEMS = [
  {
    id: "guru-dashboard",
    label: "Dashboard Guru",
    href: "/",
    icon: LayoutDashboard,
  },
  { id: "guru-siswa", label: "Pantau Siswa", href: "/guru/siswa", icon: Users },
  {
    id: "guru-materi",
    label: "Kelola Materi",
    href: "/guru/materi",
    icon: BookOpenCheck,
  },
  {
    id: "guru-kuis",
    label: "Kelola Kuis & Soal",
    href: "/guru/kuis",
    icon: ClipboardList,
  },
  {
    id: "guru-kampus",
    label: "Kelola Kampus",
    href: "/guru/kampus",
    icon: GraduationCap,
  },
  { id: "guru-profil", label: "Profil", href: "/profil", icon: UserCircle },
] as const;

export function AppShell({ profile, children }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [xpGuideOpen, setXpGuideOpen] = useState(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      router.push("/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  };

  const targetDisplay =
    profile.targetMajor && profile.targetUniversity
      ? `${profile.targetMajor} — ${profile.targetUniversity}`
      : profile.targetMajor ||
        profile.targetUniversity ||
        "Belum diatur (lengkapi targetmu)";

  const isGuru = profile.role === "guru";

  const isNavItemActive = (id: string, href: string) => {
    if (id === "dashboard" || id === "guru-dashboard") return pathname === "/";
    if (id === "ai-tutor") return pathname.startsWith("/ai-tutor");
    if (id === "study-planner") return pathname.startsWith("/planner");
    if (id === "flashcard-ai") return pathname.startsWith("/flashcard");
    if (id === "info-kuliah") return pathname.startsWith("/info-kuliah");
    if (id === "rasionalisasi") return pathname.startsWith("/rasionalisasi");
    if (id === "pencapaian") return pathname.startsWith("/pencapaian");
    if (id === "guru-siswa") return pathname.startsWith("/guru/siswa");
    if (id === "guru-materi") return pathname.startsWith("/guru/materi");
    if (id === "guru-kuis") return pathname.startsWith("/guru/kuis");
    if (id === "guru-kampus") return pathname.startsWith("/guru/kampus");
    if (id === "guru-profil") return pathname.startsWith("/profil");
    if (id === "buku-salah") return pathname.startsWith("/buku-salah");
    if (id === "materi-soal") {
      return pathname.startsWith("/materi") || pathname.startsWith("/latihan");
    }
    return pathname === href;
  };

  const navItems = isGuru ? GURU_NAV_ITEMS : STUDENT_NAV_ITEMS;

  return (
    <div className="min-h-screen bg-background text-body flex">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <button
          type="button"
          aria-label="Tutup menu"
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 z-30 bg-slate-900/35 backdrop-blur-[1px] lg:hidden"
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-card border-r border-border flex flex-col justify-between transition-transform duration-200 ease-out lg:sticky lg:top-0 lg:h-screen lg:shrink-0 lg:overflow-y-auto lg:translate-x-0 ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="p-5">
          {/* Brand Logo */}
          <div className="flex items-center justify-between mb-8 px-1">
            <Link href="/" className="flex items-center gap-2.5">
              <div className="relative h-9 w-9 overflow-hidden rounded-xl border border-border bg-white shrink-0">
                <Image
                  src="/images/logo-icon.jpg"
                  alt="Logo SkemaKita"
                  fill
                  sizes="36px"
                  className="object-cover"
                  priority
                />
              </div>
              <span className="text-xl font-extrabold tracking-tight text-heading">
                Skema<span className="text-primary">Kita</span>
              </span>
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden p-1.5 rounded-lg text-muted hover:bg-slate-100"
              aria-label="Tutup sidebar"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Navigation Menu */}
          <nav className="space-y-1.5" aria-label="Navigasi utama">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = isNavItemActive(item.id, item.href);
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                    isActive
                      ? "bg-primary text-white shadow-sm shadow-primary/25"
                      : "text-body hover:bg-primary-light hover:text-primary"
                  }`}
                >
                  <Icon
                    strokeWidth={2}
                    className={`h-5 w-5 shrink-0 ${
                      isActive ? "text-white" : "text-muted"
                    }`}
                  />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Bottom Target UTBK Card (Siswa only) + Logout */}
        <div className="p-4 space-y-3">
          {!isGuru && (
            <div className="rounded-2xl border-2 border-dashed border-blue-200 bg-primary-light/60 p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-primary">
                  {profile.utbkCountdownDays !== null
                    ? profile.utbkCountdownDays > 0
                      ? `H-${profile.utbkCountdownDays} Hari menuju UTBK`
                      : profile.utbkCountdownDays === 0
                      ? "Hari H UTBK!"
                      : "UTBK telah berlalu"
                    : "Target UTBK"}
                </p>
                <Link
                  href="/profil"
                  title="Atur target & tanggal UTBK"
                  aria-label="Edit target UTBK"
                  className="rounded-lg p-1 text-primary/70 hover:bg-blue-100 hover:text-primary transition"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </Link>
              </div>
              <p className="mt-0.5 text-xs text-muted line-clamp-2">
                Impian: {targetDisplay}
              </p>
              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-blue-100">
                <div
                  className="h-full rounded-full bg-primary transition-all duration-500"
                  style={{ width: `${profile.utbkReadiness}%` }}
                />
              </div>
              <p className="mt-2 text-xs font-semibold text-heading">
                Kesiapan:{" "}
                <span className="text-primary">{profile.utbkReadiness}%</span>
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="w-full flex items-center justify-center gap-2 rounded-xl border border-border bg-background hover:bg-red-50 hover:border-red-200 hover:text-error py-2.5 px-3 text-xs font-bold text-body transition cursor-pointer disabled:opacity-60"
          >
            {loggingOut ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <LogOut className="h-4 w-4" />
            )}
            <span>{loggingOut ? "Keluar..." : "Keluar Akun"}</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 bg-card/95 backdrop-blur border-b border-border px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1 max-w-md">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-border text-body hover:bg-slate-50"
              aria-label="Buka menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            {!isGuru ? (
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && searchQuery.trim()) {
                      router.push(
                        `/materi?q=${encodeURIComponent(searchQuery.trim())}`
                      );
                    }
                  }}
                  placeholder="Cari materi, rumus, AI tutor..."
                  className="w-full rounded-full border border-border bg-background py-2 pl-10 pr-4 text-sm text-heading placeholder:text-muted focus:border-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/15 transition"
                />
              </div>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-light px-3 py-1.5 text-xs font-bold text-primary">
                Mode Guru
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            {!isGuru && (
              <>
                {normalizeGrade(profile.grade) && (
                  <span className="hidden sm:inline-flex items-center rounded-full border border-blue-200 bg-primary-light px-3 py-1.5 text-xs font-bold text-primary">
                    {formatGradeLabel(profile.grade)}
                  </span>
                )}
                {/* Streak Chip */}
                <div className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-error">
                  <Flame className="h-3.5 w-3.5 fill-current" />
                  <span>{profile.streakDays} Hari</span>
                </div>

                {/* Level Chip (Clickable to open XP Guide) */}
                <button
                  type="button"
                  onClick={() => setXpGuideOpen(true)}
                  title="Lihat panduan tugas XP & naik level"
                  className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 hover:bg-amber-100 px-3 py-1.5 text-xs font-bold text-warning transition cursor-pointer"
                >
                  <Zap className="h-3.5 w-3.5 fill-current" />
                  <span>Lvl {profile.level}</span>
                </button>
              </>
            )}

            {/* Notification Button */}
            <button
              type="button"
              aria-label="Notifikasi"
              className="relative flex h-9 w-9 items-center justify-center rounded-full border border-border bg-card text-body hover:bg-slate-50 transition cursor-pointer"
            >
              <Bell className="h-4 w-4" />
              <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-secondary ring-2 ring-white" />
            </button>

            {/* User Avatar Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileMenuOpen((prev) => !prev)}
                title={profile.fullName}
                aria-label="Menu profil"
                className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-primary hover:bg-primary-hover text-sm font-bold text-white shadow-sm transition cursor-pointer"
              >
                {profile.avatarUrl ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={profile.avatarUrl}
                    alt={profile.fullName}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  profile.initial
                )}
              </button>

              {profileMenuOpen && (
                <>
                  <button
                    type="button"
                    aria-label="Tutup menu profil"
                    onClick={() => setProfileMenuOpen(false)}
                    className="fixed inset-0 z-30 cursor-default"
                  />
                  <div className="absolute right-0 mt-2 w-52 rounded-2xl border border-border bg-card p-2 shadow-lg z-40 space-y-1">
                    <div className="px-3 py-2 border-b border-border/70">
                      <p className="text-xs font-bold text-heading truncate">
                        {profile.fullName}
                      </p>
                      <p className="text-[11px] text-muted">
                        {isGuru
                          ? `Guru${profile.nip ? ` • NIP ${profile.nip}` : ""}`
                          : `Level ${profile.level} • ${profile.xp} XP`}
                      </p>
                    </div>
                    <Link
                      href="/profil"
                      onClick={() => setProfileMenuOpen(false)}
                      className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-body hover:bg-primary-light hover:text-primary transition"
                    >
                      <User className="h-3.5 w-3.5" />
                      <span>
                        {isGuru ? "Profil Guru" : "Profil & Target UTBK"}
                      </span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        void handleLogout();
                      }}
                      className="w-full flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-error hover:bg-red-50 transition cursor-pointer"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      <span>Keluar Akun</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      {!isGuru && (
        <XpGuideModal
          open={xpGuideOpen}
          onClose={() => setXpGuideOpen(false)}
          xp={profile.xp}
        />
      )}
    </div>
  );
}
