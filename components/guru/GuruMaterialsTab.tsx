"use client";

import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import {
  BookOpenCheck,
  Clock,
  Edit3,
  Eye,
  FileText,
  Loader2,
  PenLine,
  Plus,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import { MarkdownRenderer } from "@/components/MarkdownRenderer";
import type { GuruMaterial, GuruSubject } from "@/components/guru/types";
import { createClient } from "@/lib/supabase/client";
import {
  formatGradeLabel,
  normalizeMaterialGrade,
} from "@/lib/utils/grade";

interface GuruMaterialsTabProps {
  initialMaterials: GuruMaterial[];
  subjects: GuruSubject[];
  onNotify: (type: "success" | "error", text: string) => void;
}

export function GuruMaterialsTab({
  initialMaterials,
  subjects,
  onNotify,
}: GuruMaterialsTabProps) {
  const router = useRouter();
  const [materials, setMaterials] = useState<GuruMaterial[]>(initialMaterials);
  const [subjectFilter, setSubjectFilter] = useState<string>("all");
  const [gradeFilter, setGradeFilter] = useState<string>("Semua");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [subjectId, setSubjectId] = useState<number>(subjects[0]?.id ?? 1);
  const [grade, setGrade] = useState<string>("10");
  const [chapterNumber, setChapterNumber] = useState("1");
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [estimatedMinutes, setEstimatedMinutes] = useState("15");
  const [content, setContent] = useState("");
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [pdfName, setPdfName] = useState<string | null>(null);
  const [uploadingPdf, setUploadingPdf] = useState(false);
  const [editorTab, setEditorTab] = useState<"write" | "preview">("write");
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const pdfInputRef = useRef<HTMLInputElement | null>(null);

  const subjectMap = useMemo(
    () => new Map<number, string>(subjects.map((s) => [s.id, s.name])),
    [subjects]
  );

  const filtered = useMemo(() => {
    return materials.filter((m) => {
      if (subjectFilter !== "all" && String(m.subjectId) !== subjectFilter) {
        return false;
      }
      if (gradeFilter !== "Semua" && m.grade !== gradeFilter) return false;
      return true;
    });
  }, [materials, subjectFilter, gradeFilter]);

  const openCreateModal = () => {
    setEditingId(null);
    setSubjectId(subjects[0]?.id ?? 1);
    setGrade("10");
    setChapterNumber("1");
    setTitle("");
    setSummary("");
    setEstimatedMinutes("15");
    setContent("");
    setPdfUrl(null);
    setPdfName(null);
    setEditorTab("write");
    setModalOpen(true);
  };

  const openEditModal = (item: GuruMaterial) => {
    setEditingId(item.id);
    setSubjectId(item.subjectId ?? subjects[0]?.id ?? 1);
    setGrade(normalizeMaterialGrade(item.grade));
    setChapterNumber(String(item.chapterNumber));
    setTitle(item.title);
    setSummary(item.summary);
    setEstimatedMinutes(String(item.estimatedMinutes));
    setContent(item.content);
    setPdfUrl(item.pdfUrl);
    setPdfName(item.pdfName);
    setEditorTab("write");
    setModalOpen(true);
  };

  const handleUploadPdf = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      onNotify("error", "Lampiran harus berupa file PDF (.pdf).");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      onNotify("error", "Ukuran file PDF maksimal adalah 10 MB.");
      return;
    }

    setUploadingPdf(true);
    try {
      const supabase = createClient();
      const cleanFileName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const filePath = `${Date.now()}_${cleanFileName}`;

      const { error: uploadError } = await supabase.storage
        .from("materials")
        .upload(filePath, file, { upsert: true });

      if (uploadError) {
        onNotify("error", `Gagal mengunggah PDF: ${uploadError.message}`);
        return;
      }

      const { data: urlData } = supabase.storage
        .from("materials")
        .getPublicUrl(filePath);

      setPdfUrl(urlData.publicUrl);
      setPdfName(file.name);
      onNotify("success", `PDF "${file.name}" siap dilampirkan!`);
    } catch {
      onNotify("error", "Terjadi kesalahan saat mengunggah PDF.");
    } finally {
      setUploadingPdf(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || saving) return;

    setSaving(true);
    try {
      const supabase = createClient();
      const payload = {
        subject_id: subjectId,
        grade_level: grade,
        chapter_number: Number(chapterNumber) || 1,
        title: title.trim(),
        summary: summary.trim(),
        estimated_minutes: Math.max(1, Number(estimatedMinutes) || 15),
        content,
        pdf_url: pdfUrl,
        pdf_name: pdfName,
      };

      if (editingId) {
        const { data, error } = await supabase
          .from("materials")
          .update(payload)
          .eq("id", editingId)
          .select("*")
          .single();

        if (error) {
          onNotify("error", `Gagal memperbarui materi: ${error.message}`);
          return;
        }

        setMaterials((prev) =>
          prev.map((m) =>
            m.id === editingId
              ? {
                  id: String(data.id),
                  subjectId: data.subject_id ?? subjectId,
                  grade: normalizeMaterialGrade(
                    data.grade_level ?? data.grade ?? grade
                  ),
                  chapterNumber: data.chapter_number ?? payload.chapter_number,
                  title: data.title ?? payload.title,
                  summary: data.summary ?? payload.summary,
                  estimatedMinutes:
                    data.estimated_minutes ?? payload.estimated_minutes,
                  content: data.content ?? payload.content,
                  pdfUrl: data.pdf_url ?? pdfUrl,
                  pdfName: data.pdf_name ?? pdfName,
                }
              : m
          )
        );
        onNotify("success", `Materi "${payload.title}" berhasil diperbarui.`);
      } else {
        const { data, error } = await supabase
          .from("materials")
          .insert(payload)
          .select("*")
          .single();

        if (error) {
          onNotify("error", `Gagal menambah materi: ${error.message}`);
          return;
        }

        setMaterials((prev) => [
          {
            id: String(data.id),
            subjectId: data.subject_id ?? subjectId,
            grade: normalizeMaterialGrade(
              data.grade_level ?? data.grade ?? grade
            ),
            chapterNumber: data.chapter_number ?? payload.chapter_number,
            title: data.title ?? payload.title,
            summary: data.summary ?? payload.summary,
            estimatedMinutes:
              data.estimated_minutes ?? payload.estimated_minutes,
            content: data.content ?? payload.content,
            pdfUrl: data.pdf_url ?? pdfUrl,
            pdfName: data.pdf_name ?? pdfName,
          },
          ...prev,
        ]);
        onNotify("success", `Materi "${payload.title}" berhasil ditambahkan.`);
      }

      setModalOpen(false);
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item: GuruMaterial) => {
    if (!window.confirm(`Hapus materi "${item.title}"?`)) return;
    setDeletingId(item.id);

    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("materials")
        .delete()
        .eq("id", item.id);

      if (error) {
        onNotify("error", `Gagal menghapus materi: ${error.message}`);
        return;
      }

      setMaterials((prev) => prev.filter((m) => m.id !== item.id));
      onNotify("success", `Materi "${item.title}" berhasil dihapus.`);
      router.refresh();
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="rounded-2xl border border-border bg-card p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Filter mata pelajaran"
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="rounded-xl border border-border bg-background px-3.5 py-2 text-xs font-bold text-heading focus:border-primary focus:outline-none"
          >
            <option value="all">Semua Mapel</option>
            {subjects.map((s) => (
              <option key={s.id} value={String(s.id)}>
                {s.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter kelas"
            value={gradeFilter}
            onChange={(e) => setGradeFilter(e.target.value)}
            className="rounded-xl border border-border bg-background px-3.5 py-2 text-xs font-bold text-heading focus:border-primary focus:outline-none"
          >
            <option value="Semua">Semua Filter Kelas</option>
            <option value="10">Kelas 10</option>
            <option value="11">Kelas 11</option>
            <option value="12">Kelas 12</option>
            <option value="semua">Semua Kelas</option>
          </select>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 self-start rounded-xl bg-primary hover:bg-primary-hover px-4 py-2.5 text-xs font-bold text-white shadow-xs transition cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>Tambah Materi</span>
        </button>
      </div>

      {/* Materials List */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center">
          <BookOpenCheck className="mx-auto h-10 w-10 text-muted/50 mb-2" />
          <p className="text-sm font-bold text-heading">
            Belum ada materi pada filter ini
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl border border-border bg-card p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-primary-light px-2.5 py-0.5 text-[11px] font-bold text-primary">
                    {item.subjectId !== null
                      ? subjectMap.get(item.subjectId) ?? "Umum"
                      : "Umum"}
                  </span>
                  <span className="rounded-full border border-border bg-background px-2.5 py-0.5 text-[11px] font-bold text-body">
                    {formatGradeLabel(item.grade)} &bull; Bab {item.chapterNumber}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] text-muted">
                    <Clock className="h-3 w-3" />
                    {item.estimatedMinutes} mnt
                  </span>
                  {item.pdfUrl && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-red-50 border border-red-200 px-2 py-0.5 text-[10px] font-bold text-error">
                      <FileText className="h-3 w-3" />
                      PDF
                    </span>
                  )}
                </div>
                <h3 className="mt-2.5 text-base font-extrabold text-heading">
                  {item.title}
                </h3>
                {item.summary && (
                  <p className="mt-1 text-xs text-muted line-clamp-2">
                    {item.summary}
                  </p>
                )}
              </div>

              <div className="pt-3 border-t border-border/60 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => openEditModal(item)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-background hover:bg-primary-light hover:text-primary px-3 py-1.5 text-xs font-bold text-body transition cursor-pointer"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  disabled={deletingId === item.id}
                  onClick={() => void handleDelete(item)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 px-3 py-1.5 text-xs font-bold text-error transition cursor-pointer disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Hapus</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add/Edit Material Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]"
        >
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-border bg-card p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-extrabold text-heading">
                {editingId ? "Edit Materi Pembelajaran" : "Tambah Materi Baru"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-muted hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-heading mb-1">
                    Mata Pelajaran
                  </label>
                  <select
                    value={subjectId}
                    onChange={(e) => setSubjectId(Number(e.target.value))}
                    className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-heading"
                  >
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-heading mb-1">
                    Target Kelas
                  </label>
                  <select
                    value={grade}
                    onChange={(e) => setGrade(e.target.value)}
                    className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-heading"
                  >
                    <option value="10">Kelas 10</option>
                    <option value="11">Kelas 11</option>
                    <option value="12">Kelas 12</option>
                    <option value="semua">Semua Kelas</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-semibold text-heading mb-1">
                      Bab Ke-
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={chapterNumber}
                      onChange={(e) =>
                        setChapterNumber(e.target.value.replace(/\D/g, ""))
                      }
                      placeholder="1"
                      className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-heading"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-heading mb-1">
                      Menit
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={estimatedMinutes}
                      onChange={(e) =>
                        setEstimatedMinutes(e.target.value.replace(/\D/g, ""))
                      }
                      placeholder="15"
                      className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-heading"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-heading mb-1">
                  Judul Bab / Materi
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Contoh: Hukum Newton tentang Gerak"
                  className="w-full rounded-xl border border-border bg-background px-3.5 py-2 text-sm text-heading"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-heading mb-1">
                  Ringkasan Singkat
                </label>
                <input
                  type="text"
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="Ringkasan 1-2 kalimat untuk pratinjau di kartu materi"
                  className="w-full rounded-xl border border-border bg-background px-3.5 py-2 text-sm text-heading"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-heading mb-1.5">
                  Lampiran PDF Materi (Opsional, maks 10 MB)
                </label>
                <input
                  ref={pdfInputRef}
                  type="file"
                  accept="application/pdf,.pdf"
                  onChange={handleUploadPdf}
                  className="sr-only"
                />
                {pdfUrl ? (
                  <div className="flex items-center justify-between gap-3 rounded-xl border border-blue-200 bg-primary-light/50 px-3.5 py-2.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <FileText className="h-4 w-4 text-primary shrink-0" />
                      <span className="text-xs font-bold text-heading truncate">
                        {pdfName || "Dokumen Materi.pdf"}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={uploadingPdf}
                        onClick={() => pdfInputRef.current?.click()}
                        className="text-xs font-bold text-primary hover:underline cursor-pointer"
                      >
                        Ganti PDF
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPdfUrl(null);
                          setPdfName(null);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-bold text-error hover:bg-red-100 cursor-pointer"
                      >
                        <Trash2 className="h-3 w-3" />
                        <span>Hapus Lampiran</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={uploadingPdf}
                    onClick={() => pdfInputRef.current?.click()}
                    className="w-full flex items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-background hover:border-primary hover:bg-primary-light/30 py-3 px-4 text-xs font-bold text-body transition cursor-pointer disabled:opacity-60"
                  >
                    {uploadingPdf ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin text-primary" />
                        <span>Mengunggah PDF...</span>
                      </>
                    ) : (
                      <>
                        <UploadCloud className="h-4 w-4 text-primary" />
                        <span>Pilih File PDF Materi (Opsional)</span>
                      </>
                    )}
                  </button>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label className="block text-xs font-semibold text-heading">
                    Isi Materi (Mendukung Markdown &amp; LaTeX $...$)
                  </label>
                  <div className="inline-flex rounded-lg border border-border bg-background p-0.5">
                    <button
                      type="button"
                      onClick={() => setEditorTab("write")}
                      className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                        editorTab === "write"
                          ? "bg-primary text-white"
                          : "text-muted hover:text-heading"
                      }`}
                    >
                      <PenLine className="h-3 w-3" />
                      <span>Tulis</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditorTab("preview")}
                      className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                        editorTab === "preview"
                          ? "bg-primary text-white"
                          : "text-muted hover:text-heading"
                      }`}
                    >
                      <Eye className="h-3 w-3" />
                      <span>Preview</span>
                    </button>
                  </div>
                </div>

                {editorTab === "write" ? (
                  <textarea
                    rows={16}
                    required
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="Tulis materi lengkap di sini..."
                    className="w-full min-h-[420px] rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm font-mono text-heading"
                  />
                ) : (
                  <div className="min-h-[420px] max-h-[560px] overflow-y-auto rounded-xl border border-border bg-background p-5">
                    {content.trim() ? (
                      <MarkdownRenderer content={content} />
                    ) : (
                      <p className="text-xs text-muted italic">
                        Belum ada isi materi untuk ditampilkan.
                      </p>
                    )}
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-border bg-background px-4 py-2 text-xs font-bold text-body cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-xl bg-primary hover:bg-primary-hover disabled:opacity-60 px-4 py-2 text-xs font-bold text-white cursor-pointer"
                >
                  {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>{editingId ? "Simpan Perubahan" : "Tambah Materi"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
