"use client";

import { useMemo, useState } from "react";
import {
  AlertCircle,
  BookmarkPlus,
  Calculator,
  CheckCircle2,
  Compass,
  History,
  Info,
  Loader2,
  Search,
  Sparkles,
  Trash2,
  TrendingUp,
  University,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export interface PtnMajorItem {
  id: string;
  universityId: string;
  universityName: string;
  name: string;
  facultyGroup: string;
  utbkScoreEstimate: number | null;
  snbpAvgEstimate: number | null;
  capacity: number | null;
  applicants: number | null;
}

export interface PtnUniversityItem {
  id: string;
  name: string;
  shortName: string;
  city: string;
  avgUtbkEstimate: number | null;
  avgSnbpEstimate: number | null;
}

export interface RationalizationHistoryItem {
  id: string;
  pathway: "SNBP" | "SNBT";
  universityName: string;
  majorName: string;
  userScore: number;
  targetScore: number;
  chancePercent: number;
  statusLabel: string;
  notes?: string | null;
  createdAt: string | null;
}

interface RasionalisasiClientProps {
  userId: string;
  universities: PtnUniversityItem[];
  majors: PtnMajorItem[];
  avgQuizScore: number | null;
  initialHistory: RationalizationHistoryItem[];
  initialUnivId?: string;
  initialMajorId?: string;
}

interface AnalysisResult {
  pathway: "SNBP" | "SNBT";
  universityId: string;
  universityName: string;
  majorId: string;
  majorName: string;
  studentScore: number;
  targetScore: number;
  diff: number;
  chancePercentage: number;
  statusLabel: string;
  statusColor: "success" | "warning" | "error";
  capacity: number | null;
  applicants: number | null;
  alternatives: PtnMajorItem[];
}

const ACCREDITATION_BONUS: Record<"A" | "B" | "C", number> = {
  A: 1.5,
  B: 0,
  C: -2,
};

const ACHIEVEMENT_BONUS: Record<"none" | "city" | "prov" | "nat", number> = {
  none: 0,
  city: 1,
  prov: 2,
  nat: 3.5,
};

function sanitizeDecimalInput(val: string): string {
  const cleaned = val.replace(/[^0-9.]/g, "");
  const parts = cleaned.split(".");
  if (parts.length <= 2) return cleaned;
  return `${parts[0]}.${parts.slice(1).join("")}`;
}

function formatHistoryDate(raw: string | null): string {
  if (!raw) return "-";
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return raw;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(parsed);
}

export function RasionalisasiClient({
  userId,
  universities,
  majors,
  avgQuizScore,
  initialHistory,
  initialUnivId,
  initialMajorId,
}: RasionalisasiClientProps) {
  const resolvedInitialUnivId = useMemo(() => {
    if (initialUnivId && universities.some((u) => u.id === initialUnivId)) {
      return initialUnivId;
    }
    return universities[0]?.id ?? "";
  }, [initialUnivId, universities]);

  const [pathway, setPathway] = useState<"SNBP" | "SNBT">("SNBP");
  const [univSearch, setUnivSearch] = useState("");
  const [selectedUnivId, setSelectedUnivId] = useState(resolvedInitialUnivId);

  const availableMajors = useMemo(() => {
    return majors.filter((m) => m.universityId === selectedUnivId);
  }, [majors, selectedUnivId]);

  const [selectedMajorId, setSelectedMajorId] = useState(() => {
    if (
      initialMajorId &&
      majors.some(
        (m) => m.id === initialMajorId && m.universityId === resolvedInitialUnivId
      )
    ) {
      return initialMajorId;
    }
    return (
      majors.find((m) => m.universityId === resolvedInitialUnivId)?.id ?? ""
    );
  });

  // SNBP inputs (string state)
  const [raporScore, setRaporScore] = useState("");
  const [supportingScore, setSupportingScore] = useState("");
  const [accreditation, setAccreditation] = useState<"A" | "B" | "C">("A");
  const [achievement, setAchievement] = useState<
    "none" | "city" | "prov" | "nat"
  >("none");

  // SNBT inputs (string state)
  const [utbkScore, setUtbkScore] = useState("");
  const [usedQuizEstimate, setUsedQuizEstimate] = useState(false);

  // Results & History
  const [formError, setFormError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [history, setHistory] =
    useState<RationalizationHistoryItem[]>(initialHistory);
  const [savingHistory, setSavingHistory] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [toast, setToast] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const showToast = (type: "success" | "error", text: string) => {
    setToast({ type, text });
    window.setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 3500);
  };

  const filteredUniversities = useMemo(() => {
    if (!univSearch.trim()) return universities;
    const q = univSearch.trim().toLowerCase();
    return universities.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.shortName.toLowerCase().includes(q) ||
        u.city.toLowerCase().includes(q)
    );
  }, [universities, univSearch]);

  const handleUniversityChange = (newUnivId: string) => {
    setSelectedUnivId(newUnivId);
    const firstMajor = majors.find((m) => m.universityId === newUnivId);
    setSelectedMajorId(firstMajor?.id ?? "");
    setAnalysis(null);
  };

  const handleUseQuizEstimate = () => {
    if (avgQuizScore === null) return;
    const estimated = Math.round(400 + avgQuizScore * 4);
    setUtbkScore(String(estimated));
    setUsedQuizEstimate(true);
    setFormError(null);
  };

  const handleCalculate = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const univ = universities.find((u) => u.id === selectedUnivId);
    const major = majors.find((m) => m.id === selectedMajorId);

    if (!univ || !major) {
      setFormError("Silakan pilih kampus PTN dan jurusan tujuan terlebih dahulu.");
      return;
    }

    if (pathway === "SNBP") {
      const rapor = Number(raporScore);
      if (!raporScore.trim() || Number.isNaN(rapor) || rapor < 0 || rapor > 100) {
        setFormError("Masukkan Rata-rata Nilai Rapor yang valid (0–100).");
        return;
      }

      const hasSupporting = supportingScore.trim().length > 0;
      const supp = Number(supportingScore);
      if (hasSupporting && (Number.isNaN(supp) || supp < 0 || supp > 100)) {
        setFormError("Nilai Mapel Pendukung harus berada di antara 0–100.");
        return;
      }

      const base = hasSupporting ? rapor * 0.65 + supp * 0.35 : rapor;
      const rawEffective =
        base + ACCREDITATION_BONUS[accreditation] + ACHIEVEMENT_BONUS[achievement];
      const studentScore = Math.min(
        100,
        Math.max(0, Number(rawEffective.toFixed(2)))
      );

      const targetScore =
        major.snbpAvgEstimate ?? univ.avgSnbpEstimate ?? 85;
      const diff = Number((studentScore - targetScore).toFixed(2));

      let statusLabel: string;
      let statusColor: AnalysisResult["statusColor"];
      let chancePercentage: number;

      if (diff >= 2.0) {
        statusLabel = "Peluang Tinggi";
        statusColor = "success";
        chancePercentage = Math.min(92, Math.round(72 + (diff - 2) * 3));
      } else if (diff >= -2.0) {
        statusLabel = "Kompetitif";
        statusColor = "warning";
        chancePercentage = Math.round(42 + ((diff + 2) / 4) * 29);
      } else {
        statusLabel = "Perlu Strategi";
        statusColor = "error";
        chancePercentage = Math.max(15, Math.round(41 + (diff + 2) * 3.5));
      }

      const alternatives = majors
        .filter((m) => {
          if (m.id === major.id) return false;
          const est = m.snbpAvgEstimate;
          return est !== null && est <= studentScore + 1.5;
        })
        .sort((a, b) => (b.snbpAvgEstimate ?? 0) - (a.snbpAvgEstimate ?? 0))
        .slice(0, 5);

      setAnalysis({
        pathway: "SNBP",
        universityId: univ.id,
        universityName: univ.name,
        majorId: major.id,
        majorName: major.name,
        studentScore,
        targetScore,
        diff,
        chancePercentage,
        statusLabel,
        statusColor,
        capacity: major.capacity,
        applicants: major.applicants,
        alternatives,
      });
    } else {
      const score = Number(utbkScore);
      if (
        !utbkScore.trim() ||
        Number.isNaN(score) ||
        score < 200 ||
        score > 1000
      ) {
        setFormError("Masukkan Skor UTBK / Tryout yang valid (200–1000).");
        return;
      }

      const studentScore = Math.round(score);
      const targetScore =
        major.utbkScoreEstimate ?? univ.avgUtbkEstimate ?? 600;
      const diff = studentScore - targetScore;

      let statusLabel: string;
      let statusColor: AnalysisResult["statusColor"];
      let chancePercentage: number;

      if (diff >= 25) {
        statusLabel = "Peluang Tinggi";
        statusColor = "success";
        chancePercentage = Math.min(
          92,
          Math.round(72 + ((diff - 25) / 100) * 20)
        );
      } else if (diff >= -25) {
        statusLabel = "Kompetitif";
        statusColor = "warning";
        chancePercentage = Math.round(42 + ((diff + 25) / 50) * 29);
      } else {
        statusLabel = "Perlu Ditingkatkan";
        statusColor = "error";
        chancePercentage = Math.max(
          15,
          Math.round(41 + ((diff + 25) / 100) * 26)
        );
      }

      const alternatives = majors
        .filter((m) => {
          if (m.id === major.id) return false;
          const est = m.utbkScoreEstimate;
          return est !== null && est <= studentScore + 15;
        })
        .sort((a, b) => (b.utbkScoreEstimate ?? 0) - (a.utbkScoreEstimate ?? 0))
        .slice(0, 5);

      setAnalysis({
        pathway: "SNBT",
        universityId: univ.id,
        universityName: univ.name,
        majorId: major.id,
        majorName: major.name,
        studentScore,
        targetScore,
        diff,
        chancePercentage,
        statusLabel,
        statusColor,
        capacity: major.capacity,
        applicants: major.applicants,
        alternatives,
      });
    }
  };

  const handleSaveHistory = async () => {
    if (!analysis || savingHistory) return;
    setSavingHistory(true);

    try {
      const supabase = createClient();
      const notesText = `Selisih ${
        analysis.diff >= 0 ? `+${analysis.diff}` : analysis.diff
      } poin terhadap estimasi ${analysis.pathway}`;

      const { data, error } = await supabase
        .from("rationalization_history")
        .insert({
          user_id: userId,
          pathway: analysis.pathway,
          university_id: Number(analysis.universityId),
          major_id: Number(analysis.majorId),
          university_name: analysis.universityName,
          major_name: analysis.majorName,
          user_score: analysis.studentScore,
          target_score: analysis.targetScore,
          chance_percent: analysis.chancePercentage,
          status_label: analysis.statusLabel,
          notes: notesText,
        })
        .select(
          "id, user_id, pathway, university_id, major_id, university_name, major_name, user_score, target_score, chance_percent, status_label, notes, created_at"
        )
        .single();

      if (error) {
        showToast("error", `Gagal menyimpan riwayat: ${error.message}`);
        return;
      }

      setHistory((prev) => [
        {
          id: String(data.id),
          pathway: analysis.pathway,
          universityName: analysis.universityName,
          majorName: analysis.majorName,
          userScore:
            typeof data.user_score === "number"
              ? data.user_score
              : analysis.studentScore,
          targetScore:
            typeof data.target_score === "number"
              ? data.target_score
              : analysis.targetScore,
          chancePercent:
            typeof data.chance_percent === "number"
              ? data.chance_percent
              : analysis.chancePercentage,
          statusLabel: String(data.status_label ?? analysis.statusLabel),
          notes: data.notes ? String(data.notes) : notesText,
          createdAt: data.created_at ?? new Date().toISOString(),
        },
        ...prev,
      ]);
      showToast("success", "Hasil rasionalisasi berhasil disimpan ke riwayat!");
    } catch {
      showToast("error", "Terjadi kesalahan saat menyimpan riwayat.");
    } finally {
      setSavingHistory(false);
    }
  };

  const handleDeleteHistory = async (id: string) => {
    setDeletingId(id);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("rationalization_history")
        .delete()
        .eq("id", id)
        .eq("user_id", userId);

      if (error) {
        showToast("error", `Gagal menghapus riwayat: ${error.message}`);
        return;
      }

      setHistory((prev) => prev.filter((item) => item.id !== id));
      showToast("success", "Riwayat simulasi berhasil dihapus.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-[26px] font-extrabold tracking-tight text-heading">
            Rasionalisasi &amp; Kalkulator Peluang SNBP/SNBT
          </h1>
          <p className="mt-1 text-sm text-muted">
            Simulasikan peluang lolos jurusan impianmu berdasarkan nilai rapor
            atau skor UTBK, lengkap dengan rekomendasi alternatif.
          </p>
        </div>

        {/* Pathway Tabs */}
        <div className="inline-flex rounded-xl border border-border bg-card p-1 self-start">
          <button
            type="button"
            onClick={() => {
              setPathway("SNBP");
              setFormError(null);
              setAnalysis(null);
            }}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition cursor-pointer ${
              pathway === "SNBP"
                ? "bg-primary text-white shadow-xs"
                : "text-body hover:text-primary"
            }`}
          >
            <Compass className="h-4 w-4" />
            <span>SNBP (Jalur Rapor)</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setPathway("SNBT");
              setFormError(null);
              setAnalysis(null);
            }}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition cursor-pointer ${
              pathway === "SNBT"
                ? "bg-primary text-white shadow-xs"
                : "text-body hover:text-primary"
            }`}
          >
            <Calculator className="h-4 w-4" />
            <span>SNBT (Jalur UTBK)</span>
          </button>
        </div>
      </div>

      {/* Floating Toast */}
      {toast && (
        <div
          role={toast.type === "error" ? "alert" : "status"}
          className={`fixed top-20 right-4 sm:right-6 z-50 max-w-md flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs sm:text-sm font-semibold shadow-lg ${
            toast.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-red-200 bg-red-50 text-error"
          }`}
        >
          <div className="flex items-center gap-2">
            {toast.type === "success" ? (
              <CheckCircle2 className="h-4 w-4 text-success shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 text-error shrink-0" />
            )}
            <span>{toast.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="rounded-lg p-1 hover:bg-black/5 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Main Calculator Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Input Form */}
        <form
          onSubmit={handleCalculate}
          className="lg:col-span-6 rounded-2xl border border-border bg-card p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-5 h-fit"
        >
          <div className="flex items-center gap-2">
            <University className="h-5 w-5 text-primary" />
            <h2 className="text-base font-bold text-heading">
              Data Target &amp; Nilai {pathway}
            </h2>
          </div>

          {formError && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-error"
            >
              {formError}
            </div>
          )}

          {/* University Search + Select */}
          <div className="space-y-2">
            <label
              htmlFor="univ-search"
              className="block text-xs font-semibold text-heading"
            >
              Pilih Kampus PTN
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted" />
              <input
                id="univ-search"
                type="search"
                value={univSearch}
                onChange={(e) => setUnivSearch(e.target.value)}
                placeholder="Cari nama PTN atau kota..."
                className="w-full rounded-xl border border-border bg-background py-2 pl-9 pr-3.5 text-xs text-heading placeholder:text-muted focus:border-primary focus:bg-white focus:outline-none"
              />
            </div>

            <select
              aria-label="Kampus PTN"
              value={selectedUnivId}
              onChange={(e) => handleUniversityChange(e.target.value)}
              className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm font-medium text-heading focus:border-primary focus:bg-white focus:outline-none"
            >
              {filteredUniversities.length === 0 ? (
                <option value="">PTN tidak ditemukan</option>
              ) : (
                filteredUniversities.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} {u.shortName ? `(${u.shortName})` : ""}
                  </option>
                ))
              )}
            </select>
          </div>

          {/* Major Select */}
          <div>
            <label
              htmlFor="major-select"
              className="block text-xs font-semibold text-heading mb-1.5"
            >
              Pilih Jurusan Tujuan
            </label>
            <select
              id="major-select"
              value={selectedMajorId}
              onChange={(e) => {
                setSelectedMajorId(e.target.value);
                setAnalysis(null);
              }}
              className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm font-medium text-heading focus:border-primary focus:bg-white focus:outline-none"
            >
              {availableMajors.length === 0 ? (
                <option value="">Belum ada jurusan di kampus ini</option>
              ) : (
                availableMajors.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.facultyGroup})
                  </option>
                ))
              )}
            </select>
          </div>

          <hr className="border-border" />

          {pathway === "SNBP" ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label
                    htmlFor="rapor-score"
                    className="block text-xs font-semibold text-heading mb-1.5"
                  >
                    Rata-rata Rapor Sem. 1–5 (0–100)
                  </label>
                  <input
                    id="rapor-score"
                    type="text"
                    inputMode="decimal"
                    required
                    value={raporScore}
                    onChange={(e) =>
                      setRaporScore(sanitizeDecimalInput(e.target.value))
                    }
                    placeholder="Contoh: 89.5"
                    className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-heading placeholder:text-muted focus:border-primary focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="supporting-score"
                    className="block text-xs font-semibold text-heading mb-1.5"
                  >
                    Rata-rata 2 Mapel Pendukung (Opsional)
                  </label>
                  <input
                    id="supporting-score"
                    type="text"
                    inputMode="decimal"
                    value={supportingScore}
                    onChange={(e) =>
                      setSupportingScore(sanitizeDecimalInput(e.target.value))
                    }
                    placeholder="Contoh: 92"
                    className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-heading placeholder:text-muted focus:border-primary focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold text-heading mb-1.5">
                  Akreditasi Sekolah
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { key: "A", label: "Akreditasi A (+1.5)" },
                      { key: "B", label: "Akreditasi B (0)" },
                      { key: "C", label: "Akreditasi C (-2)" },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => setAccreditation(item.key)}
                      className={`rounded-xl border py-2 px-2 text-xs font-bold transition cursor-pointer ${
                        accreditation === item.key
                          ? "border-primary bg-primary text-white"
                          : "border-border bg-background text-body hover:bg-slate-50"
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="achievement-select"
                  className="block text-xs font-semibold text-heading mb-1.5"
                >
                  Prestasi Akademik / Non-Akademik
                </label>
                <select
                  id="achievement-select"
                  value={achievement}
                  onChange={(e) =>
                    setAchievement(
                      e.target.value as "none" | "city" | "prov" | "nat"
                    )
                  }
                  className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-heading focus:border-primary focus:bg-white focus:outline-none"
                >
                  <option value="none">Tidak ada (+0)</option>
                  <option value="city">Kabupaten / Kota (+1)</option>
                  <option value="prov">Provinsi (+2)</option>
                  <option value="nat">Nasional / Internasional (+3.5)</option>
                </select>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <label
                    htmlFor="utbk-score"
                    className="block text-xs font-semibold text-heading"
                  >
                    Skor UTBK / Tryout (200–1000)
                  </label>
                  {avgQuizScore !== null && (
                    <button
                      type="button"
                      onClick={handleUseQuizEstimate}
                      className="inline-flex items-center gap-1 rounded-full bg-primary-light hover:bg-primary text-primary hover:text-white px-3 py-1 text-[11px] font-bold transition cursor-pointer"
                    >
                      <Sparkles className="h-3 w-3" />
                      <span>Isi dari Rata-rata Kuis SkemaKita</span>
                    </button>
                  )}
                </div>

                <input
                  id="utbk-score"
                  type="text"
                  inputMode="decimal"
                  required
                  value={utbkScore}
                  onChange={(e) => {
                    setUtbkScore(sanitizeDecimalInput(e.target.value));
                    setUsedQuizEstimate(false);
                  }}
                  placeholder="Contoh: 665"
                  className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-heading placeholder:text-muted focus:border-primary focus:bg-white focus:outline-none"
                />

                {usedQuizEstimate && avgQuizScore !== null && (
                  <p className="mt-1.5 text-[11px] text-primary font-medium">
                    *Angka ini adalah estimasi awal dari rata-rata nilai kuismu
                    ({avgQuizScore.toFixed(1)}/100) di SkemaKita.
                  </p>
                )}
              </div>
            </div>
          )}

          <button
            type="submit"
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-primary hover:bg-primary-hover py-3 px-4 text-sm font-bold text-white shadow-sm shadow-primary/20 transition cursor-pointer"
          >
            <Calculator className="h-4 w-4" />
            <span>Hitung Peluang</span>
          </button>
        </form>

        {/* Right: Analysis Result Panel */}
        <div className="lg:col-span-6 space-y-5">
          {!analysis ? (
            <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center flex flex-col items-center justify-center min-h-[340px]">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-light text-primary mb-4">
                <TrendingUp className="h-7 w-7" />
              </div>
              <h2 className="text-base font-bold text-heading">
                Siap Menganalisis Peluangmu
              </h2>
              <p className="mt-1.5 text-xs sm:text-sm text-muted max-w-sm leading-relaxed">
                Pilih PTN, jurusan tujuan, dan masukkan nilaimu di sebelah kiri,
                lalu klik <strong>Hitung Peluang</strong> untuk melihat hasil
                rasionalisasi dan rekomendasi jurusan alternatif.
              </p>
            </div>
          ) : (
            <div className="rounded-2xl border border-border bg-card p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-5">
              {/* Top Result Summary */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-primary-light px-2.5 py-0.5 text-[11px] font-bold text-primary">
                      Jalur {analysis.pathway}
                    </span>
                    <span
                      className={`rounded-full px-3 py-0.5 text-[11px] font-extrabold ${
                        analysis.statusColor === "success"
                          ? "bg-emerald-50 text-success"
                          : analysis.statusColor === "warning"
                          ? "bg-amber-50 text-warning"
                          : "bg-red-50 text-error"
                      }`}
                    >
                      {analysis.statusLabel}
                    </span>
                  </div>
                  <h2 className="mt-2 text-lg font-extrabold text-heading">
                    {analysis.majorName}
                  </h2>
                  <p className="text-xs text-muted">
                    {analysis.universityName}
                  </p>
                </div>

                <div className="text-left sm:text-right shrink-0">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-muted">
                    Estimasi Peluang
                  </p>
                  <p
                    className={`text-3xl font-extrabold ${
                      analysis.statusColor === "success"
                        ? "text-success"
                        : analysis.statusColor === "warning"
                        ? "text-warning"
                        : "text-error"
                    }`}
                  >
                    {analysis.chancePercentage}%
                  </p>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    analysis.statusColor === "success"
                      ? "bg-success"
                      : analysis.statusColor === "warning"
                      ? "bg-warning"
                      : "bg-error"
                  }`}
                  style={{ width: `${analysis.chancePercentage}%` }}
                />
              </div>

              {/* Score Comparison & Tightness */}
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-xl border border-border bg-background p-3">
                  <p className="text-[10px] font-bold uppercase text-muted">
                    Skor Kamu
                  </p>
                  <p className="mt-0.5 text-base font-extrabold text-heading">
                    {analysis.studentScore}
                  </p>
                </div>
                <div className="rounded-xl border border-border bg-background p-3">
                  <p className="text-[10px] font-bold uppercase text-muted">
                    Est. Jurusan
                  </p>
                  <p className="mt-0.5 text-base font-extrabold text-primary">
                    {analysis.targetScore}
                  </p>
                </div>
                <div className="rounded-xl border border-border bg-background p-3">
                  <p className="text-[10px] font-bold uppercase text-muted">
                    Selisih
                  </p>
                  <p
                    className={`mt-0.5 text-base font-extrabold ${
                      analysis.diff >= 0 ? "text-success" : "text-error"
                    }`}
                  >
                    {analysis.diff >= 0 ? `+${analysis.diff}` : analysis.diff}
                  </p>
                </div>
              </div>

              {analysis.capacity !== null &&
                analysis.applicants !== null &&
                analysis.applicants > 0 && (
                  <div className="rounded-xl border border-border bg-background px-4 py-2.5 text-xs text-body flex items-center justify-between">
                    <span className="font-semibold">Rasio Keketatan</span>
                    <span className="font-bold text-heading">
                      {analysis.capacity} kursi / {analysis.applicants} peminat
                      ({((analysis.capacity / analysis.applicants) * 100).toFixed(1)}
                      %)
                    </span>
                  </div>
                )}

              {/* Alternative Majors */}
              <div className="space-y-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-muted">
                  Rekomendasi Jurusan Alternatif (Pilihan 2)
                </h3>
                {analysis.alternatives.length === 0 ? (
                  <p className="text-xs text-muted">
                    Belum ada rekomendasi jurusan alternatif yang lebih rendah
                    dari skor saat ini.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {analysis.alternatives.map((alt) => (
                      <div
                        key={alt.id}
                        className="rounded-xl border border-border/70 bg-background px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-bold text-heading truncate">
                            {alt.name}
                          </p>
                          <p className="text-[11px] text-muted truncate">
                            {alt.universityName} &bull; {alt.facultyGroup}
                          </p>
                        </div>
                        <span className="rounded-full bg-primary-light px-2.5 py-0.5 text-[11px] font-bold text-primary shrink-0">
                          Est:{" "}
                          {analysis.pathway === "SNBP"
                            ? alt.snbpAvgEstimate
                            : alt.utbkScoreEstimate}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Save to History + Disclaimer */}
              <div className="pt-2 space-y-3">
                <button
                  type="button"
                  disabled={savingHistory}
                  onClick={() => void handleSaveHistory()}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-secondary hover:bg-[#ff5252] disabled:opacity-60 py-2.5 px-4 text-xs sm:text-sm font-bold text-white shadow-xs transition cursor-pointer"
                >
                  {savingHistory ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <BookmarkPlus className="h-4 w-4" />
                  )}
                  <span>Simpan ke Riwayat</span>
                </button>

                <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3 text-[11px] text-amber-900 flex items-start gap-2">
                  <Info className="h-4 w-4 shrink-0 text-warning mt-0.5" />
                  <span>
                    Perhitungan ini merupakan simulasi estimasi berbasis data
                    historis/referensi belajar dan bukan hasil seleksi resmi
                    SNPMB.
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Saved History Section */}
      <section className="rounded-2xl border border-border bg-card p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-4">
        <div className="flex items-center gap-2">
          <History className="h-5 w-5 text-primary" />
          <h2 className="text-base sm:text-lg font-bold text-heading">
            Riwayat Simulasi Rasionalisasi
          </h2>
        </div>

        {history.length === 0 ? (
          <p className="text-xs text-muted py-4 text-center">
            Belum ada riwayat simulasi tersimpan. Hitung peluangmu di atas lalu
            klik &ldquo;Simpan ke Riwayat&rdquo;.
          </p>
        ) : (
          <div className="space-y-2.5">
            {history.map((item) => (
              <div
                key={item.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-border bg-background p-4"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-primary-light px-2.5 py-0.5 text-[10px] font-extrabold text-primary">
                      {item.pathway}
                    </span>
                    <span className="text-xs font-bold text-heading">
                      {item.chancePercent}% ({item.statusLabel})
                    </span>
                    <span className="text-[11px] text-muted">
                      &bull; {formatHistoryDate(item.createdAt)}
                    </span>
                  </div>
                  <p className="text-sm font-bold text-heading truncate">
                    {item.majorName} &mdash; {item.universityName}
                  </p>
                  <p className="text-xs text-muted">
                    Skor Kamu: <strong>{item.userScore}</strong> vs Target:{" "}
                    <strong>{item.targetScore}</strong>
                    {item.notes ? ` • ${item.notes}` : ""}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={deletingId === item.id}
                  onClick={() => void handleDeleteHistory(item.id)}
                  aria-label="Hapus riwayat"
                  className="self-end sm:self-center rounded-lg p-2 text-muted hover:bg-red-50 hover:text-error transition cursor-pointer disabled:opacity-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
