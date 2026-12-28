"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  Award,
  Briefcase,
  Calculator,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Loader2,
  MapPin,
  Search,
  Sparkles,
  University,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export interface UniversityMajorItem {
  id: string;
  universityId: string;
  name: string;
  category: string;
  estimatedUtbkScore: number | null;
  estimatedSnbpGrade: number | null;
  careerProspects: string;
}

export interface UniversityItem {
  id: string;
  name: string;
  type: string;
  city: string;
  accreditation: string;
  estimatedUtbkScore: number | null;
  estimatedSnbpGrade: number | null;
  ptsAdmissionPaths: string | null;
  ptsTuitionEstimate: string | null;
  ptsScholarships: string | null;
  majors: UniversityMajorItem[];
}

interface InfoKuliahClientProps {
  userId: string;
  initialUniversity: string | null;
  initialMajor: string | null;
  universities: UniversityItem[];
}

const CAMPUS_TYPE_FILTERS = ["Semua", "PTN", "PTS"] as const;
const MAJOR_GROUP_FILTERS = [
  "Semua",
  "Saintek",
  "Soshum",
  "Campuran",
] as const;
const PAGE_SIZE = 9;

export function InfoKuliahClient({
  userId,
  initialUniversity,
  initialMajor,
  universities,
}: InfoKuliahClientProps) {
  const router = useRouter();
  const [targetUniversity, setTargetUniversity] = useState(
    initialUniversity ?? ""
  );
  const [targetMajor, setTargetMajor] = useState(initialMajor ?? "");
  const [savingTarget, setSavingTarget] = useState(false);
  const [savingMajorId, setSavingMajorId] = useState<string | null>(null);
  const [targetSaved, setTargetSaved] = useState(false);
  const [targetError, setTargetError] = useState<string | null>(null);

  const [campusTypeFilter, setCampusTypeFilter] = useState<string>("Semua");
  const [majorGroupFilter, setMajorGroupFilter] = useState<string>("Semua");
  const [query, setQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedUniversity, setSelectedUniversity] =
    useState<UniversityItem | null>(null);
  const listTopRef = useRef<HTMLDivElement | null>(null);

  const filteredUniversities = useMemo(() => {
    return universities.filter((uni) => {
      if (
        campusTypeFilter !== "Semua" &&
        uni.type.toUpperCase() !== campusTypeFilter
      ) {
        return false;
      }

      if (majorGroupFilter !== "Semua") {
        const hasGroup = uni.majors.some(
          (m) => m.category.toLowerCase() === majorGroupFilter.toLowerCase()
        );
        if (!hasGroup) return false;
      }

      if (query.trim()) {
        const q = query.trim().toLowerCase();
        const matchesUni =
          uni.name.toLowerCase().includes(q) ||
          uni.city.toLowerCase().includes(q);
        const matchesMajor = uni.majors.some((m) =>
          m.name.toLowerCase().includes(q)
        );
        return matchesUni || matchesMajor;
      }

      return true;
    });
  }, [universities, campusTypeFilter, majorGroupFilter, query]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredUniversities.length / PAGE_SIZE)
  );
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * PAGE_SIZE;
  const paginatedUniversities = filteredUniversities.slice(
    startIndex,
    startIndex + PAGE_SIZE
  );

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    listTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const visibleModalMajors = useMemo(() => {
    if (!selectedUniversity) return [];
    return selectedUniversity.majors.filter((m) => {
      if (
        majorGroupFilter !== "Semua" &&
        m.category.toLowerCase() !== majorGroupFilter.toLowerCase()
      ) {
        return false;
      }
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        if (
          !selectedUniversity.name.toLowerCase().includes(q) &&
          !m.name.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [selectedUniversity, majorGroupFilter, query]);

  const saveTargetToProfile = async (
    universityName: string,
    majorName: string,
    majorId?: string
  ) => {
    if (majorId) setSavingMajorId(majorId);
    else setSavingTarget(true);

    setTargetSaved(false);
    setTargetError(null);

    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("profiles")
        .update({
          target_university: universityName.trim() || null,
          target_major: majorName.trim() || null,
        })
        .eq("id", userId);

      if (error) {
        setTargetError(error.message);
        return;
      }

      setTargetUniversity(universityName);
      setTargetMajor(majorName);
      setTargetSaved(true);
      router.refresh();
    } catch {
      setTargetError("Gagal menyimpan target kampus & jurusan.");
    } finally {
      setSavingTarget(false);
      setSavingMajorId(null);
    }
  };

  const handleBannerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveTargetToProfile(targetUniversity, targetMajor);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-[26px] font-extrabold tracking-tight text-heading">
          Info Kuliah &amp; Kampus Impian
        </h1>
        <p className="mt-1 text-sm text-muted">
          Jelajahi 20 PTN &amp; PTS favorit, cek estimasi skor UTBK serta nilai
          rapor SNBP, dan tetapkan jurusan impianmu.
        </p>
      </div>

      {/* Target Kampus & Jurusan Impian Banner */}
      <section className="rounded-2xl bg-primary p-6 text-white shadow-md shadow-primary/20">
        <div className="flex items-start gap-3 mb-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15">
            <GraduationCap className="h-5 w-5 text-white" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-extrabold">
              Target Kampus &amp; Jurusan Impian
            </h2>
            <p className="text-xs text-blue-100">
              Target ini akan tampil langsung pada kartu Target UTBK di sidebar.
            </p>
          </div>
        </div>

        <form
          onSubmit={handleBannerSubmit}
          className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
        >
          <div className="md:col-span-5">
            <label
              htmlFor="target-university"
              className="block text-xs font-semibold text-blue-100 mb-1.5"
            >
              Kampus Impian
            </label>
            <div className="relative">
              <University className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
              <input
                id="target-university"
                type="text"
                value={targetUniversity}
                onChange={(e) => setTargetUniversity(e.target.value)}
                placeholder="Contoh: Institut Teknologi Bandung (ITB)"
                className="w-full rounded-xl bg-white py-2.5 pl-10 pr-4 text-sm font-medium text-heading placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-accent"
              />
            </div>
          </div>

          <div className="md:col-span-5">
            <label
              htmlFor="target-major"
              className="block text-xs font-semibold text-blue-100 mb-1.5"
            >
              Jurusan Impian
            </label>
            <input
              id="target-major"
              type="text"
              value={targetMajor}
              onChange={(e) => setTargetMajor(e.target.value)}
              placeholder="Contoh: Teknik Informatika"
              className="w-full rounded-xl bg-white py-2.5 px-4 text-sm font-medium text-heading placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-accent"
            />
          </div>

          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={savingTarget}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-secondary hover:bg-[#ff5252] disabled:opacity-60 py-2.5 px-4 text-sm font-bold text-white shadow-sm transition cursor-pointer"
            >
              {savingTarget ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              <span>Simpan</span>
            </button>
          </div>
        </form>

        {targetError && (
          <p className="mt-3 text-xs font-semibold text-red-100">
            Error: {targetError}
          </p>
        )}
        {targetSaved && (
          <p className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-accent">
            <CheckCircle2 className="h-4 w-4" />
            <span>Target kampus &amp; jurusan berhasil diperbarui!</span>
          </p>
        )}
      </section>

      {/* Search & Filters */}
      <div
        ref={listTopRef}
        className="scroll-mt-20 rounded-2xl border border-border bg-card p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-4"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Cari nama kampus, kota, atau jurusan..."
              className="w-full rounded-xl border border-border bg-background py-2 pl-10 pr-4 text-sm text-heading placeholder:text-muted focus:border-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/15"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-muted mr-1">
              Tipe Kampus:
            </span>
            {CAMPUS_TYPE_FILTERS.map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => {
                  setCampusTypeFilter(type);
                  setCurrentPage(1);
                }}
                className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                  campusTypeFilter === type
                    ? "border-primary bg-primary text-white"
                    : "border-border bg-background text-body hover:bg-slate-50"
                }`}
              >
                {type}
              </button>
            ))}
          </div>
        </div>

        <div className="pt-3 border-t border-border/70 flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-muted mr-1">
            Kelompok Jurusan:
          </span>
          {MAJOR_GROUP_FILTERS.map((group) => (
            <button
              key={group}
              type="button"
              onClick={() => {
                setMajorGroupFilter(group);
                setCurrentPage(1);
              }}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                majorGroupFilter === group
                  ? "border-primary bg-primary-light text-primary"
                  : "border-border bg-background text-body hover:bg-slate-50"
              }`}
            >
              {group}
            </button>
          ))}
        </div>
      </div>

      {/* Universities Grid */}
      {filteredUniversities.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center">
          <University className="mx-auto h-10 w-10 text-muted/60" />
          <h2 className="mt-3 text-base font-bold text-heading">
            Kampus tidak ditemukan
          </h2>
          <p className="mt-1 text-xs text-muted">
            Coba ubah filter tipe kampus, kelompok jurusan, atau kata kunci
            pencarian.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {paginatedUniversities.map((uni) => (
            <button
              key={uni.id}
              type="button"
              onClick={() => setSelectedUniversity(uni)}
              className="text-left group rounded-2xl border border-border bg-card p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] hover:border-primary/40 hover:shadow-md transition flex flex-col justify-between gap-4 cursor-pointer"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                      uni.type === "PTN"
                        ? "bg-primary-light text-primary"
                        : "bg-amber-50 text-warning"
                    }`}
                  >
                    {uni.type}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-success">
                    <Award className="h-3 w-3" />
                    Akreditasi {uni.accreditation}
                  </span>
                </div>

                <div>
                  <h3 className="text-base font-extrabold text-heading group-hover:text-primary transition line-clamp-2">
                    {uni.name}
                  </h3>
                  <p className="mt-1 inline-flex items-center gap-1 text-xs text-muted">
                    <MapPin className="h-3.5 w-3.5" />
                    {uni.city}
                  </p>
                </div>

                {uni.type === "PTS" ? (
                  <div className="space-y-2 pt-1 text-xs">
                    <div className="rounded-xl bg-background border border-border/70 p-2.5">
                      <p className="text-[10px] font-bold uppercase text-muted">
                        Jalur Masuk
                      </p>
                      <p className="mt-0.5 font-semibold text-heading line-clamp-1">
                        {uni.ptsAdmissionPaths || "Seleksi Mandiri & Rapor"}
                      </p>
                    </div>
                    <div className="rounded-xl bg-background border border-border/70 p-2.5">
                      <p className="text-[10px] font-bold uppercase text-muted">
                        Est. Biaya Masuk &amp; Kuliah
                      </p>
                      <p className="mt-0.5 font-semibold text-primary line-clamp-1">
                        {uni.ptsTuitionEstimate || "Bervariasi per program studi"}
                      </p>
                    </div>
                    <div className="rounded-xl bg-background border border-border/70 p-2.5">
                      <p className="text-[10px] font-bold uppercase text-muted">
                        Beasiswa PTS
                      </p>
                      <p className="mt-0.5 font-semibold text-success line-clamp-1">
                        {uni.ptsScholarships || "Tersedia beasiswa prestasi & UTBK"}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <div className="rounded-xl bg-background border border-border/70 p-2.5">
                      <p className="text-[10px] font-bold uppercase text-muted">
                        Est. Skor UTBK
                      </p>
                      <p className="mt-0.5 text-sm font-extrabold text-primary">
                        {uni.estimatedUtbkScore ?? "-"}
                      </p>
                    </div>
                    <div className="rounded-xl bg-background border border-border/70 p-2.5">
                      <p className="text-[10px] font-bold uppercase text-muted">
                        Est. Rapor SNBP
                      </p>
                      <p className="mt-0.5 text-sm font-extrabold text-heading">
                        {uni.estimatedSnbpGrade ?? "-"}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-border/60 flex items-center justify-between text-xs font-bold text-primary">
                <span>Lihat {uni.majors.length} Jurusan</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </div>
            </button>
          ))}
          </div>

          {/* Pagination Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-border bg-card px-5 py-4 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
            <p className="text-xs font-medium text-muted">
              Menampilkan{" "}
              <span className="font-bold text-heading">
                {startIndex + 1}–
                {Math.min(startIndex + PAGE_SIZE, filteredUniversities.length)}
              </span>{" "}
              dari{" "}
              <span className="font-bold text-heading">
                {filteredUniversities.length}
              </span>{" "}
              kampus
            </p>

            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => handlePageChange(safePage - 1)}
                className="inline-flex items-center gap-1 rounded-xl border border-border bg-background hover:bg-primary-light hover:text-primary disabled:opacity-40 px-3 py-1.5 text-xs font-bold text-body transition cursor-pointer disabled:cursor-not-allowed"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                <span>Sebelumnya</span>
              </button>

              {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                (page) => (
                  <button
                    key={page}
                    type="button"
                    onClick={() => handlePageChange(page)}
                    className={`h-8 min-w-[2rem] rounded-xl px-2.5 text-xs font-bold transition cursor-pointer ${
                      page === safePage
                        ? "bg-primary text-white shadow-xs"
                        : "border border-border bg-background text-body hover:bg-primary-light hover:text-primary"
                    }`}
                  >
                    {page}
                  </button>
                )
              )}

              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => handlePageChange(safePage + 1)}
                className="inline-flex items-center gap-1 rounded-xl border border-border bg-background hover:bg-primary-light hover:text-primary disabled:opacity-40 px-3 py-1.5 text-xs font-bold text-body transition cursor-pointer disabled:cursor-not-allowed"
              >
                <span>Berikutnya</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* University Detail & Majors Modal */}
      {selectedUniversity && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]"
        >
          <div className="w-full max-w-3xl max-h-[88vh] overflow-y-auto rounded-2xl border border-border bg-card p-6 sm:p-8 shadow-xl space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                      selectedUniversity.type === "PTN"
                        ? "bg-primary-light text-primary"
                        : "bg-amber-50 text-warning"
                    }`}
                  >
                    {selectedUniversity.type}
                  </span>
                  <span className="text-xs font-semibold text-muted inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" />
                    {selectedUniversity.city}
                  </span>
                  <span className="text-xs font-bold text-success">
                    &bull; Akreditasi {selectedUniversity.accreditation}
                  </span>
                </div>
                <h2 className="mt-2 text-xl sm:text-2xl font-extrabold text-heading">
                  {selectedUniversity.name}
                </h2>
                {selectedUniversity.type !== "PTS" && (
                  <p className="mt-1 text-[11px] text-muted italic">
                    *Angka skor UTBK &amp; nilai rapor SNBP merupakan
                    estimasi/referensi belajar.
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => setSelectedUniversity(null)}
                className="rounded-lg p-1.5 text-muted hover:bg-slate-100 cursor-pointer shrink-0"
                aria-label="Tutup modal kampus"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {selectedUniversity.type === "PTS" && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="rounded-2xl border border-border bg-background p-4">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-muted">
                    Jalur Masuk
                  </p>
                  <p className="mt-1 text-xs sm:text-sm font-semibold text-heading leading-relaxed">
                    {selectedUniversity.ptsAdmissionPaths ||
                      "Seleksi Mandiri, Rapor, & Jalur UTBK"}
                  </p>
                </div>
                <div className="rounded-2xl border border-border bg-background p-4">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-muted">
                    Estimasi Biaya Masuk &amp; Kuliah
                  </p>
                  <p className="mt-1 text-xs sm:text-sm font-semibold text-primary leading-relaxed">
                    {selectedUniversity.ptsTuitionEstimate ||
                      "Bervariasi sesuai program studi & gelombang"}
                  </p>
                </div>
                <div className="rounded-2xl border border-border bg-background p-4">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-muted">
                    Beasiswa PTS
                  </p>
                  <p className="mt-1 text-xs sm:text-sm font-semibold text-success leading-relaxed">
                    {selectedUniversity.ptsScholarships ||
                      "Tersedia beasiswa akademik & jalur prestasi"}
                  </p>
                </div>
              </div>
            )}

            {visibleModalMajors.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border bg-background p-8 text-center text-xs text-muted">
                Tidak ada jurusan yang sesuai dengan filter saat ini.
              </div>
            ) : (
              <div className="space-y-3">
                {visibleModalMajors.map((major) => {
                  const isCurrentTarget =
                    targetUniversity === selectedUniversity.name &&
                    targetMajor === major.name;
                  const isSavingThis = savingMajorId === major.id;

                  return (
                    <div
                      key={major.id}
                      className={`rounded-2xl border p-4 sm:p-5 space-y-3 ${
                        isCurrentTarget
                          ? "border-primary bg-primary-light/40"
                          : "border-border bg-background"
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                          <span className="inline-block rounded-full bg-card border border-border px-2.5 py-0.5 text-[10px] font-bold text-primary mb-1.5">
                            {major.category}
                          </span>
                          <h3 className="text-base font-extrabold text-heading">
                            {major.name}
                          </h3>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {selectedUniversity.type === "PTN" && (
                            <Link
                              href={`/rasionalisasi?univ=${encodeURIComponent(
                                selectedUniversity.id
                              )}&major=${encodeURIComponent(major.id)}`}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-primary-light hover:bg-primary hover:text-white px-3 py-2 text-xs font-bold text-primary transition"
                            >
                              <Calculator className="h-3.5 w-3.5" />
                              <span>Cek Peluang</span>
                            </Link>
                          )}

                          <button
                            type="button"
                            disabled={isSavingThis || isCurrentTarget}
                            onClick={() =>
                              void saveTargetToProfile(
                                selectedUniversity.name,
                                major.name,
                                major.id
                              )
                            }
                            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                              isCurrentTarget
                                ? "bg-emerald-50 text-success border border-emerald-200 cursor-default"
                                : "bg-primary hover:bg-primary-hover text-white shadow-xs disabled:opacity-60"
                            }`}
                          >
                            {isSavingThis ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : isCurrentTarget ? (
                              <CheckCircle2 className="h-3.5 w-3.5" />
                            ) : (
                              <Sparkles className="h-3.5 w-3.5" />
                            )}
                            <span>
                              {isCurrentTarget
                                ? "Target Impianmu"
                                : "Jadikan Target Impian"}
                            </span>
                          </button>
                        </div>
                      </div>

                      {selectedUniversity.type === "PTS" ? (
                        <div className="rounded-xl bg-card border border-border/70 px-3 py-2 text-xs flex items-center gap-1.5">
                          <Briefcase className="h-3.5 w-3.5 text-muted shrink-0" />
                          <span className="text-muted font-semibold">
                            Prospek Karier:
                          </span>
                          <span className="text-body font-medium">
                            {major.careerProspects}
                          </span>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                          <div className="rounded-xl bg-card border border-border/70 px-3 py-2">
                            <span className="text-muted font-semibold">
                              Est. Rata-rata UTBK:
                            </span>{" "}
                            <span className="font-extrabold text-primary">
                              {major.estimatedUtbkScore ?? "-"}
                            </span>
                          </div>
                          <div className="rounded-xl bg-card border border-border/70 px-3 py-2">
                            <span className="text-muted font-semibold">
                              Est. Rapor SNBP:
                            </span>{" "}
                            <span className="font-extrabold text-heading">
                              {major.estimatedSnbpGrade ?? "-"}
                            </span>
                          </div>
                          <div className="rounded-xl bg-card border border-border/70 px-3 py-2 flex items-center gap-1.5">
                            <Briefcase className="h-3.5 w-3.5 text-muted shrink-0" />
                            <span className="truncate text-body font-medium">
                              {major.careerProspects}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
