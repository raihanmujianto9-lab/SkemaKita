export interface KpiItem {
  id: string;
  label: string;
  value: string;
  unit: string;
  badge: string;
  badgeTone: "success" | "warning";
  accentColor: string;
  showTrendArrow?: boolean;
}

export interface SubjectProgress {
  id: string;
  name: string;
  percentage: number;
  barColor: string;
  textColor: string;
}

export interface StudyTask {
  id: string;
  title: string;
  metaLabel: string;
  timeLabel: string;
  urgency: "urgent" | "upcoming";
}

export interface AchievementBadge {
  id: string;
  title: string;
  subtitle: string;
  icon: "flame" | "target" | "zap";
  unlocked: boolean;
}

export const STUDENT_PROFILE = {
  name: "Andi",
  initial: "A",
  streakDays: 7,
  level: 12,
  weeklyGoalSummary:
    "Target minggu ini: Selesaikan 3 Bab Fisika & Matematika untuk persiapan Try Out.",
  utbkTarget: {
    year: 2027,
    major: "Teknik Informatika ITB",
    readiness: 65,
  },
};

export const KPI_ITEMS: KpiItem[] = [
  {
    id: "total-study",
    label: "TOTAL BELAJAR",
    value: "14.5",
    unit: "Jam/mgg",
    badge: "+12%",
    badgeTone: "success",
    accentColor: "#2563EB",
    showTrendArrow: true,
  },
  {
    id: "average-score",
    label: "RATA-RATA NILAI",
    value: "88.5",
    unit: "/100",
    badge: "+4.2",
    badgeTone: "success",
    accentColor: "#FF6B6B",
    showTrendArrow: true,
  },
  {
    id: "weekly-target",
    label: "TARGET MINGGUAN",
    value: "2",
    unit: "/ 3 Bab",
    badge: "66%",
    badgeTone: "warning",
    accentColor: "#FFE66D",
    showTrendArrow: false,
  },
  {
    id: "class-rank",
    label: "PERINGKAT KELAS",
    value: "#4",
    unit: "dari 36 siswa",
    badge: "Top 10%",
    badgeTone: "success",
    accentColor: "#10B981",
    showTrendArrow: false,
  },
];

export const SUBJECT_PROGRESS: SubjectProgress[] = [
  {
    id: "math",
    name: "Matematika Wajib",
    percentage: 90,
    barColor: "#2563EB",
    textColor: "#2563EB",
  },
  {
    id: "physics",
    name: "Fisika",
    percentage: 78,
    barColor: "#FF6B6B",
    textColor: "#FF6B6B",
  },
  {
    id: "chemistry",
    name: "Kimia",
    percentage: 85,
    barColor: "#FFE66D",
    textColor: "#D97706",
  },
  {
    id: "english",
    name: "Bahasa Inggris (UTBK)",
    percentage: 94,
    barColor: "#10B981",
    textColor: "#10B981",
  },
];

export const STUDY_TASKS: StudyTask[] = [
  {
    id: "chem-task",
    title: "Tugas Mandiri: Rumus Datar Kimia",
    metaLabel: "Mata Pelajaran: Kimia",
    timeLabel: "Besok, 23:59",
    urgency: "urgent",
  },
  {
    id: "snbt-tryout",
    title: "Try Out Akbar SNBT 2026 #3",
    metaLabel: "Pelaksanaan: Online",
    timeLabel: "Sabtu, 08:00 WIB",
    urgency: "upcoming",
  },
];

export const ACHIEVEMENT_BADGES: AchievementBadge[] = [
  {
    id: "consistent",
    title: "Konsisten",
    subtitle: "7 Hari Streak",
    icon: "flame",
    unlocked: true,
  },
  {
    id: "master-quiz",
    title: "Master Quiz",
    subtitle: "Nilai 100 di TO",
    icon: "target",
    unlocked: true,
  },
  {
    id: "night-owl",
    title: "Night Owl",
    subtitle: "Belajar 5 Jam",
    icon: "zap",
    unlocked: false,
  },
];
