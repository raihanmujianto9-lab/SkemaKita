"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  Edit3,
  GraduationCap,
  Loader2,
  MapPin,
  Plus,
  Trash2,
  University,
  X,
} from "lucide-react";
import type { GuruMajor, GuruUniversity } from "@/components/guru/types";
import { createClient } from "@/lib/supabase/client";

interface GuruUniversitiesTabProps {
  initialUniversities: GuruUniversity[];
  initialMajors: GuruMajor[];
  onNotify: (type: "success" | "error", text: string) => void;
}

export function GuruUniversitiesTab({
  initialUniversities,
  initialMajors,
  onNotify,
}: GuruUniversitiesTabProps) {
  const router = useRouter();
  const [universities, setUniversities] =
    useState<GuruUniversity[]>(initialUniversities);
  const [majors, setMajors] = useState<GuruMajor[]>(initialMajors);

  // University Modal state
  const [uniModalOpen, setUniModalOpen] = useState(false);
  const [editingUniId, setEditingUniId] = useState<string | null>(null);
  const [uniName, setUniName] = useState("");
  const [uniShortName, setUniShortName] = useState("");
  const [uniType, setUniType] = useState<"PTN" | "PTS">("PTN");
  const [uniCity, setUniCity] = useState("");
  const [uniAccreditation, setUniAccreditation] = useState("Unggul");
  const [uniDescription, setUniDescription] = useState("");
  const [avgUtbk, setAvgUtbk] = useState<string>("");
  const [avgSnbp, setAvgSnbp] = useState<string>("");
  const [ptsAdmission, setPtsAdmission] = useState("");
  const [ptsTuition, setPtsTuition] = useState("");
  const [ptsScholarships, setPtsScholarships] = useState("");
  const [savingUni, setSavingUni] = useState(false);

  // Majors Manager state
  const [activeUniForMajors, setActiveUniForMajors] =
    useState<GuruUniversity | null>(null);
  const [editingMajorId, setEditingMajorId] = useState<string | null>(null);
  const [majorName, setMajorName] = useState("");
  const [majorFacultyGroup, setMajorFacultyGroup] = useState<
    "Saintek" | "Soshum" | "Campuran"
  >("Saintek");
  const [majorAccreditation, setMajorAccreditation] = useState("Unggul");
  const [majorUtbk, setMajorUtbk] = useState<string>("");
  const [majorSnbp, setMajorSnbp] = useState<string>("");
  const [majorCareer, setMajorCareer] = useState("");
  const [savingMajor, setSavingMajor] = useState(false);

  const activeUniMajors = useMemo(() => {
    if (!activeUniForMajors) return [];
    return majors.filter((m) => m.universityId === activeUniForMajors.id);
  }, [majors, activeUniForMajors]);

  const openCreateUni = () => {
    setEditingUniId(null);
    setUniName("");
    setUniShortName("");
    setUniType("PTN");
    setUniCity("");
    setUniAccreditation("Unggul");
    setUniDescription("");
    setAvgUtbk("");
    setAvgSnbp("");
    setPtsAdmission("");
    setPtsTuition("");
    setPtsScholarships("");
    setUniModalOpen(true);
  };

  const openEditUni = (u: GuruUniversity) => {
    setEditingUniId(u.id);
    setUniName(u.name);
    setUniShortName(u.shortName);
    setUniType(u.type);
    setUniCity(u.city);
    setUniAccreditation(u.accreditation);
    setUniDescription(u.description);
    setAvgUtbk(u.avgUtbkEstimate !== null ? String(u.avgUtbkEstimate) : "");
    setAvgSnbp(u.avgSnbpEstimate !== null ? String(u.avgSnbpEstimate) : "");
    setPtsAdmission(u.ptsAdmissionPaths);
    setPtsTuition(u.ptsTuitionEstimate);
    setPtsScholarships(u.ptsScholarships);
    setUniModalOpen(true);
  };

  const handleSaveUni = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uniName.trim() || savingUni) return;

    setSavingUni(true);
    try {
      const supabase = createClient();
      const payload = {
        name: uniName.trim(),
        short_name: uniShortName.trim() || null,
        type: uniType,
        city: uniCity.trim() || "Indonesia",
        accreditation: uniAccreditation.trim() || "Unggul",
        description: uniDescription.trim() || null,
        avg_utbk_estimate:
          uniType === "PTN" && avgUtbk ? Number(avgUtbk) : null,
        avg_snbp_estimate:
          uniType === "PTN" && avgSnbp ? Number(avgSnbp) : null,
        pts_admission_paths:
          uniType === "PTS" ? ptsAdmission.trim() || null : null,
        pts_tuition_estimate:
          uniType === "PTS" ? ptsTuition.trim() || null : null,
        pts_scholarships:
          uniType === "PTS" ? ptsScholarships.trim() || null : null,
      };

      if (editingUniId) {
        const { data, error } = await supabase
          .from("universities")
          .update(payload)
          .eq("id", editingUniId)
          .select("*")
          .single();

        if (error) {
          onNotify("error", `Gagal memperbarui kampus: ${error.message}`);
          return;
        }

        setUniversities((prev) =>
          prev.map((u) =>
            u.id === editingUniId
              ? {
                  id: String(data.id),
                  name: data.name ?? payload.name,
                  shortName: data.short_name ?? "",
                  type: (data.type as "PTN" | "PTS") ?? uniType,
                  city: data.city ?? payload.city,
                  accreditation: data.accreditation ?? payload.accreditation,
                  description: data.description ?? "",
                  avgUtbkEstimate: data.avg_utbk_estimate ?? null,
                  avgSnbpEstimate: data.avg_snbp_estimate ?? null,
                  ptsAdmissionPaths: data.pts_admission_paths ?? "",
                  ptsTuitionEstimate: data.pts_tuition_estimate ?? "",
                  ptsScholarships: data.pts_scholarships ?? "",
                }
              : u
          )
        );
        onNotify("success", `Kampus "${payload.name}" berhasil diperbarui.`);
      } else {
        const { data, error } = await supabase
          .from("universities")
          .insert(payload)
          .select("*")
          .single();

        if (error) {
          onNotify("error", `Gagal menambah kampus: ${error.message}`);
          return;
        }

        setUniversities((prev) => [
          {
            id: String(data.id),
            name: data.name ?? payload.name,
            shortName: data.short_name ?? "",
            type: (data.type as "PTN" | "PTS") ?? uniType,
            city: data.city ?? payload.city,
            accreditation: data.accreditation ?? payload.accreditation,
            description: data.description ?? "",
            avgUtbkEstimate: data.avg_utbk_estimate ?? null,
            avgSnbpEstimate: data.avg_snbp_estimate ?? null,
            ptsAdmissionPaths: data.pts_admission_paths ?? "",
            ptsTuitionEstimate: data.pts_tuition_estimate ?? "",
            ptsScholarships: data.pts_scholarships ?? "",
          },
          ...prev,
        ]);
        onNotify("success", `Kampus "${payload.name}" berhasil ditambahkan.`);
      }

      setUniModalOpen(false);
      router.refresh();
    } finally {
      setSavingUni(false);
    }
  };

  const handleDeleteUni = async (u: GuruUniversity) => {
    if (!window.confirm(`Hapus kampus "${u.name}" beserta jurusannya?`)) return;

    const supabase = createClient();
    const { error } = await supabase
      .from("universities")
      .delete()
      .eq("id", u.id);
    if (error) {
      onNotify("error", `Gagal menghapus kampus: ${error.message}`);
      return;
    }

    setUniversities((prev) => prev.filter((item) => item.id !== u.id));
    setMajors((prev) => prev.filter((m) => m.universityId !== u.id));
    onNotify("success", `Kampus "${u.name}" berhasil dihapus.`);
    router.refresh();
  };

  const resetMajorForm = () => {
    setEditingMajorId(null);
    setMajorName("");
    setMajorFacultyGroup("Saintek");
    setMajorAccreditation("Unggul");
    setMajorUtbk("");
    setMajorSnbp("");
    setMajorCareer("");
  };

  const startEditMajor = (m: GuruMajor) => {
    setEditingMajorId(m.id);
    setMajorName(m.name);
    setMajorFacultyGroup(m.facultyGroup);
    setMajorAccreditation(m.accreditation || "Unggul");
    setMajorUtbk(
      m.utbkScoreEstimate !== null ? String(m.utbkScoreEstimate) : ""
    );
    setMajorSnbp(m.snbpAvgEstimate !== null ? String(m.snbpAvgEstimate) : "");
    setMajorCareer(m.careerProspects);
  };

  const handleSaveMajor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeUniForMajors || !majorName.trim() || savingMajor) return;

    setSavingMajor(true);
    try {
      const supabase = createClient();
      const payload = {
        university_id: activeUniForMajors.id,
        name: majorName.trim(),
        faculty_group: majorFacultyGroup,
        accreditation: majorAccreditation.trim() || "Unggul",
        utbk_score_estimate: majorUtbk ? Number(majorUtbk) : null,
        snbp_avg_estimate: majorSnbp ? Number(majorSnbp) : null,
        career_prospects: majorCareer.trim() || null,
      };

      if (editingMajorId) {
        const { data, error } = await supabase
          .from("university_majors")
          .update(payload)
          .eq("id", editingMajorId)
          .select("*")
          .single();

        if (error) {
          onNotify("error", `Gagal memperbarui jurusan: ${error.message}`);
          return;
        }

        setMajors((prev) =>
          prev.map((m) =>
            m.id === editingMajorId
              ? {
                  id: String(data.id),
                  universityId: activeUniForMajors.id,
                  name: data.name ?? payload.name,
                  facultyGroup:
                    (data.faculty_group as GuruMajor["facultyGroup"]) ??
                    majorFacultyGroup,
                  accreditation: data.accreditation ?? payload.accreditation,
                  utbkScoreEstimate: data.utbk_score_estimate ?? null,
                  snbpAvgEstimate: data.snbp_avg_estimate ?? null,
                  careerProspects: data.career_prospects ?? "",
                }
              : m
          )
        );
        onNotify("success", `Jurusan "${payload.name}" berhasil diperbarui.`);
      } else {
        const { data, error } = await supabase
          .from("university_majors")
          .insert(payload)
          .select("*")
          .single();

        if (error) {
          onNotify("error", `Gagal menambah jurusan: ${error.message}`);
          return;
        }

        setMajors((prev) => [
          ...prev,
          {
            id: String(data.id),
            universityId: activeUniForMajors.id,
            name: data.name ?? payload.name,
            facultyGroup:
              (data.faculty_group as GuruMajor["facultyGroup"]) ??
              majorFacultyGroup,
            accreditation: data.accreditation ?? payload.accreditation,
            utbkScoreEstimate: data.utbk_score_estimate ?? null,
            snbpAvgEstimate: data.snbp_avg_estimate ?? null,
            careerProspects: data.career_prospects ?? "",
          },
        ]);
        onNotify("success", `Jurusan "${payload.name}" berhasil ditambahkan.`);
      }

      resetMajorForm();
      router.refresh();
    } finally {
      setSavingMajor(false);
    }
  };

  const handleDeleteMajor = async (m: GuruMajor) => {
    if (!window.confirm(`Hapus jurusan "${m.name}"?`)) return;

    const supabase = createClient();
    const { error } = await supabase
      .from("university_majors")
      .delete()
      .eq("id", m.id);
    if (error) {
      onNotify("error", `Gagal menghapus jurusan: ${error.message}`);
      return;
    }

    setMajors((prev) => prev.filter((item) => item.id !== m.id));
    onNotify("success", `Jurusan "${m.name}" berhasil dihapus.`);
    router.refresh();
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex items-center justify-between gap-4 rounded-2xl border border-border bg-card p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
        <div>
          <h2 className="text-base font-bold text-heading">
            Kampus, Jurusan &amp; Estimasi SNBP/SNBT
          </h2>
          <p className="text-xs text-muted">
            Kelola data PTN &amp; PTS serta estimasi skor UTBK, nilai rapor
            SNBP, dan prospek karier per jurusan.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateUni}
          className="inline-flex items-center gap-2 rounded-xl bg-primary hover:bg-primary-hover px-4 py-2.5 text-xs font-bold text-white shadow-xs transition cursor-pointer shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>Tambah Kampus</span>
        </button>
      </div>

      {/* Universities Grid */}
      {universities.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center">
          <University className="mx-auto h-10 w-10 text-muted/50 mb-2" />
          <p className="text-sm font-bold text-heading">
            Belum ada data kampus
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {universities.map((uni) => {
            const majorCount = majors.filter(
              (m) => m.universityId === uni.id
            ).length;
            return (
              <div
                key={uni.id}
                className="rounded-2xl border border-border bg-card p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                        uni.type === "PTN"
                          ? "bg-primary-light text-primary"
                          : "bg-amber-50 text-warning"
                      }`}
                    >
                      {uni.type}
                    </span>
                    <span className="text-xs text-muted inline-flex items-center gap-1">
                      <MapPin className="h-3 w-3" />
                      {uni.city}
                    </span>
                    <span className="text-xs font-bold text-success">
                      &bull; {uni.accreditation}
                    </span>
                  </div>
                  <h3 className="mt-2 text-base font-extrabold text-heading">
                    {uni.name}{" "}
                    {uni.shortName && (
                      <span className="text-xs font-bold text-muted">
                        ({uni.shortName})
                      </span>
                    )}
                  </h3>
                  <p className="mt-1 text-xs font-semibold text-muted">
                    {majorCount} jurusan terdaftar
                  </p>
                </div>

                <div className="pt-3 border-t border-border/60 flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveUniForMajors(uni);
                      resetMajorForm();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-primary-light hover:bg-primary text-primary hover:text-white px-3.5 py-1.5 text-xs font-bold transition cursor-pointer"
                  >
                    <GraduationCap className="h-3.5 w-3.5" />
                    <span>Kelola Jurusan ({majorCount})</span>
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEditUni(uni)}
                      className="inline-flex items-center gap-1 rounded-xl border border-border bg-background hover:bg-slate-100 px-3 py-1.5 text-xs font-bold text-body cursor-pointer"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteUni(uni)}
                      className="inline-flex items-center gap-1 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 px-3 py-1.5 text-xs font-bold text-error cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Hapus</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* University Add/Edit Modal */}
      {uniModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]"
        >
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-border bg-card p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-extrabold text-heading">
                {editingUniId ? "Edit Kampus" : "Tambah Kampus Baru"}
              </h3>
              <button
                type="button"
                onClick={() => setUniModalOpen(false)}
                className="rounded-lg p-1.5 text-muted hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveUni} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-heading mb-1">
                    Nama Kampus
                  </label>
                  <input
                    type="text"
                    required
                    value={uniName}
                    onChange={(e) => setUniName(e.target.value)}
                    placeholder="Contoh: Institut Teknologi Bandung"
                    className="w-full rounded-xl border border-border bg-background px-3.5 py-2 text-sm text-heading"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-heading mb-1">
                    Singkatan
                  </label>
                  <input
                    type="text"
                    value={uniShortName}
                    onChange={(e) => setUniShortName(e.target.value)}
                    placeholder="ITB"
                    className="w-full rounded-xl border border-border bg-background px-3.5 py-2 text-sm text-heading"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-heading mb-1">
                    Tipe Kampus
                  </label>
                  <select
                    value={uniType}
                    onChange={(e) =>
                      setUniType(e.target.value as "PTN" | "PTS")
                    }
                    className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-heading"
                  >
                    <option value="PTN">PTN</option>
                    <option value="PTS">PTS</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-heading mb-1">
                    Kota
                  </label>
                  <input
                    type="text"
                    value={uniCity}
                    onChange={(e) => setUniCity(e.target.value)}
                    placeholder="Bandung"
                    className="w-full rounded-xl border border-border bg-background px-3.5 py-2 text-sm text-heading"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-heading mb-1">
                    Akreditasi
                  </label>
                  <input
                    type="text"
                    value={uniAccreditation}
                    onChange={(e) => setUniAccreditation(e.target.value)}
                    placeholder="Unggul"
                    className="w-full rounded-xl border border-border bg-background px-3.5 py-2 text-sm text-heading"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-heading mb-1">
                  Deskripsi Singkat
                </label>
                <textarea
                  rows={2}
                  value={uniDescription}
                  onChange={(e) => setUniDescription(e.target.value)}
                  className="w-full rounded-xl border border-border bg-background px-3.5 py-2 text-sm text-heading"
                />
              </div>

              {uniType === "PTN" ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-blue-200 bg-primary-light/50 p-4">
                  <div>
                    <label className="block text-xs font-semibold text-heading mb-1">
                      Estimasi Rata-rata UTBK (`avg_utbk_estimate`)
                    </label>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={avgUtbk}
                      onChange={(e) =>
                        setAvgUtbk(e.target.value.replace(/[^0-9.]/g, ""))
                      }
                      placeholder="695"
                      className="w-full rounded-xl border border-border bg-card px-3.5 py-2 text-sm text-heading"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-heading mb-1">
                      Estimasi Nilai Rapor SNBP (`avg_snbp_estimate`)
                    </label>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={avgSnbp}
                      onChange={(e) =>
                        setAvgSnbp(e.target.value.replace(/[^0-9.]/g, ""))
                      }
                      placeholder="91.5"
                      className="w-full rounded-xl border border-border bg-card px-3.5 py-2 text-sm text-heading"
                    />
                  </div>
                </div>
              ) : (
                <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50/50 p-4">
                  <div>
                    <label className="block text-xs font-semibold text-heading mb-1">
                      Jalur Masuk (`pts_admission_paths`)
                    </label>
                    <input
                      type="text"
                      value={ptsAdmission}
                      onChange={(e) => setPtsAdmission(e.target.value)}
                      placeholder="Rapor, Tes Potensi Akademik, Nilai UTBK"
                      className="w-full rounded-xl border border-border bg-card px-3.5 py-2 text-sm text-heading"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-heading mb-1">
                      Estimasi Biaya Masuk &amp; Kuliah (`pts_tuition_estimate`)
                    </label>
                    <input
                      type="text"
                      value={ptsTuition}
                      onChange={(e) => setPtsTuition(e.target.value)}
                      placeholder="Rp 12 jt – 22 jt / semester"
                      className="w-full rounded-xl border border-border bg-card px-3.5 py-2 text-sm text-heading"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-heading mb-1">
                      Beasiswa PTS (`pts_scholarships`)
                    </label>
                    <input
                      type="text"
                      value={ptsScholarships}
                      onChange={(e) => setPtsScholarships(e.target.value)}
                      placeholder="Beasiswa Prestasi 100%, Beasiswa KIP-K"
                      className="w-full rounded-xl border border-border bg-card px-3.5 py-2 text-sm text-heading"
                    />
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setUniModalOpen(false)}
                  className="rounded-xl border border-border bg-background px-4 py-2 text-xs font-bold text-body cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingUni}
                  className="inline-flex items-center gap-2 rounded-xl bg-primary hover:bg-primary-hover disabled:opacity-60 px-4 py-2 text-xs font-bold text-white cursor-pointer"
                >
                  {savingUni && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>{editingUniId ? "Simpan Perubahan" : "Tambah Kampus"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Majors Manager Modal */}
      {activeUniForMajors && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]"
        >
          <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl border border-border bg-card p-6 shadow-xl space-y-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="rounded-full bg-primary-light px-2.5 py-0.5 text-[11px] font-bold text-primary">
                  Kelola Jurusan ({activeUniForMajors.type})
                </span>
                <h3 className="mt-1.5 text-lg font-extrabold text-heading">
                  {activeUniForMajors.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveUniForMajors(null)}
                className="rounded-lg p-1.5 text-muted hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={handleSaveMajor}
              className="rounded-2xl border border-border bg-background p-5 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-extrabold text-heading">
                  {editingMajorId ? "Edit Jurusan" : "Tambah Jurusan Baru"}
                </h4>
                {editingMajorId && (
                  <button
                    type="button"
                    onClick={resetMajorForm}
                    className="text-xs font-bold text-primary hover:underline cursor-pointer"
                  >
                    + Tambah Baru
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-heading mb-1">
                    Nama Jurusan
                  </label>
                  <input
                    type="text"
                    required
                    value={majorName}
                    onChange={(e) => setMajorName(e.target.value)}
                    placeholder="Contoh: Teknik Informatika"
                    className="w-full rounded-xl border border-border bg-card px-3.5 py-2 text-sm text-heading"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-heading mb-1">
                    Kelompok
                  </label>
                  <select
                    value={majorFacultyGroup}
                    onChange={(e) =>
                      setMajorFacultyGroup(
                        e.target.value as GuruMajor["facultyGroup"]
                      )
                    }
                    className="w-full rounded-xl border border-border bg-card px-3 py-2 text-sm text-heading"
                  >
                    <option value="Saintek">Saintek</option>
                    <option value="Soshum">Soshum</option>
                    <option value="Campuran">Campuran</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-heading mb-1">
                    Akreditasi
                  </label>
                  <input
                    type="text"
                    value={majorAccreditation}
                    onChange={(e) => setMajorAccreditation(e.target.value)}
                    placeholder="Unggul"
                    className="w-full rounded-xl border border-border bg-card px-3 py-2 text-sm text-heading"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-heading mb-1">
                    Est. Skor UTBK (`utbk_score_estimate`)
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={majorUtbk}
                    onChange={(e) =>
                      setMajorUtbk(e.target.value.replace(/[^0-9.]/g, ""))
                    }
                    placeholder="720"
                    className="w-full rounded-xl border border-border bg-card px-3.5 py-2 text-sm text-heading"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-heading mb-1">
                    Est. Nilai Rapor SNBP (`snbp_avg_estimate`)
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={majorSnbp}
                    onChange={(e) =>
                      setMajorSnbp(e.target.value.replace(/[^0-9.]/g, ""))
                    }
                    placeholder="92.5"
                    className="w-full rounded-xl border border-border bg-card px-3.5 py-2 text-sm text-heading"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-heading mb-1">
                    Prospek Karier
                  </label>
                  <input
                    type="text"
                    value={majorCareer}
                    onChange={(e) => setMajorCareer(e.target.value)}
                    placeholder="Software Engineer, Data Scientist"
                    className="w-full rounded-xl border border-border bg-card px-3.5 py-2 text-sm text-heading"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingMajor}
                  className="inline-flex items-center gap-2 rounded-xl bg-primary hover:bg-primary-hover disabled:opacity-60 px-4 py-2 text-xs font-bold text-white cursor-pointer"
                >
                  {savingMajor && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  )}
                  <span>
                    {editingMajorId ? "Update Jurusan" : "Simpan Jurusan"}
                  </span>
                </button>
              </div>
            </form>

            {/* Majors List */}
            <div className="space-y-2.5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-muted">
                Daftar Jurusan ({activeUniMajors.length})
              </h4>
              {activeUniMajors.length === 0 ? (
                <p className="text-xs text-muted py-4 text-center">
                  Belum ada jurusan pada kampus ini.
                </p>
              ) : (
                activeUniMajors.map((m) => (
                  <div
                    key={m.id}
                    className="rounded-xl border border-border bg-background p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="rounded-full bg-primary-light px-2 py-0.5 text-[10px] font-bold text-primary">
                          {m.facultyGroup}
                        </span>
                        <span className="text-[11px] font-semibold text-success">
                          {m.accreditation}
                        </span>
                      </div>
                      <p className="mt-1 text-sm font-bold text-heading">
                        {m.name}
                      </p>
                      <p className="text-xs text-muted">
                        UTBK: {m.utbkScoreEstimate ?? "-"} &bull; SNBP:{" "}
                        {m.snbpAvgEstimate ?? "-"} &bull;{" "}
                        {m.careerProspects || "Prospek luas"}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => startEditMajor(m)}
                        className="rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs font-bold text-body hover:text-primary cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteMajor(m)}
                        className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-bold text-error hover:bg-red-100 cursor-pointer"
                      >
                        Hapus
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
