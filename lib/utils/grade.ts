export type StudentGrade = "10" | "11" | "12";
export type MaterialGradeLevel = StudentGrade | "semua";

export function normalizeGrade(raw: unknown): StudentGrade | null {
  if (raw === null || raw === undefined) return null;
  const val = String(raw).trim().toUpperCase();
  if (val === "10" || val === "X" || val === "KELAS 10" || val === "KELAS X") {
    return "10";
  }
  if (
    val === "11" ||
    val === "XI" ||
    val === "KELAS 11" ||
    val === "KELAS XI"
  ) {
    return "11";
  }
  if (
    val === "12" ||
    val === "XII" ||
    val === "KELAS 12" ||
    val === "KELAS XII"
  ) {
    return "12";
  }
  return null;
}

export function normalizeMaterialGrade(raw: unknown): MaterialGradeLevel {
  if (raw === null || raw === undefined) return "semua";
  const val = String(raw).trim().toLowerCase();
  if (val === "semua" || val === "all") return "semua";
  return normalizeGrade(raw) ?? "semua";
}

export function formatGradeLabel(raw: unknown): string {
  const norm = normalizeGrade(raw);
  if (norm === "10") return "Kelas 10";
  if (norm === "11") return "Kelas 11";
  if (norm === "12") return "Kelas 12";
  if (String(raw ?? "").toLowerCase() === "semua") return "Semua Kelas";
  return "Umum";
}
