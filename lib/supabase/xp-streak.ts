export function calculateLevel(xp: number): number {
  return Math.floor(Math.max(0, xp) / 100) + 1;
}

export function getWibDateString(date: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export function computeDaysUntilUtbk(utbkDate: string | null): number | null {
  if (!utbkDate) return null;
  const todayStr = getWibDateString();
  const targetStr = utbkDate.slice(0, 10);
  const todayMs = Date.parse(`${todayStr}T00:00:00Z`);
  const targetMs = Date.parse(`${targetStr}T00:00:00Z`);
  if (Number.isNaN(todayMs) || Number.isNaN(targetMs)) return null;
  return Math.ceil((targetMs - todayMs) / (1000 * 60 * 60 * 24));
}

export function computeNextQuizStreak(
  lastQuizDate: string | null,
  currentStreak: number
): { nextStreak: number; todayWib: string } {
  const todayWib = getWibDateString();
  const yesterdayWib = getWibDateString(new Date(Date.now() - 86_400_000));
  const normalizedLast = lastQuizDate ? lastQuizDate.slice(0, 10) : null;

  if (normalizedLast === todayWib) {
    return { nextStreak: Math.max(1, currentStreak), todayWib };
  }
  if (normalizedLast === yesterdayWib) {
    return { nextStreak: Math.max(0, currentStreak) + 1, todayWib };
  }
  return { nextStreak: 1, todayWib };
}
