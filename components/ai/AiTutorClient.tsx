"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Bot,
  FileUp,
  Loader2,
  Paperclip,
  Send,
  Sparkles,
  Trash2,
  User,
  X,
} from "lucide-react";
import { MarkdownRenderer } from "@/components/MarkdownRenderer";
import { TUTOR_PROMPT_STORAGE_KEY } from "@/lib/utils/tutor-handoff";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt?: string | null;
}

interface AiTutorClientProps {
  initialMessages: ChatMessage[];
  studentName: string;
}

const QUICK_PROMPTS = [
  "Jelaskan Hukum II Newton",
  "Bantu turunan fungsi",
  "Cara menentukan mol dalam kimia",
  "Tips cepat soal literasi UTBK",
];

export function AiTutorClient({
  initialMessages,
  studentName,
}: AiTutorClientProps) {
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [input, setInput] = useState("");
  const [attachedFile, setAttachedFile] = useState<File | null>(null);
  const [sending, setSending] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const bottomRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const idCounterRef = useRef(0);
  const handoffHandledRef = useRef(false);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, sending]);

  const sendMessage = useCallback(
    async (customPrompt?: string) => {
      const text = (customPrompt ?? input).trim();
      if ((!text && !attachedFile) || sending) return;

      setError(null);
      setSending(true);

      const optimisticText = attachedFile
        ? `${text || "Tolong jelaskan soal pada lampiran ini."}\n\n[Lampiran: ${attachedFile.name}]`
        : text;

      idCounterRef.current += 1;
      const tempId = `temp-${idCounterRef.current}`;
      setMessages((prev) => [
        ...prev,
        { id: tempId, role: "user", content: optimisticText },
      ]);

      if (!customPrompt) setInput("");
      const fileToSend = attachedFile;
      setAttachedFile(null);

      try {
        const formData = new FormData();
        formData.append("message", text);
        if (fileToSend) {
          formData.append("file", fileToSend);
        }

        const res = await fetch("/api/ai/tutor", {
          method: "POST",
          body: formData,
        });

        const data = (await res.json()) as {
          reply?: string;
          error?: string;
          warning?: string;
        };

        if (!res.ok) {
          setError(data.error ?? "Gagal mendapatkan balasan dari AI Tutor.");
          return;
        }

        if (data.warning) {
          setError(data.warning);
        }

        idCounterRef.current += 1;
        setMessages((prev) => [
          ...prev,
          {
            id: `ai-${idCounterRef.current}`,
            role: "assistant",
            content: data.reply ?? "",
          },
        ]);
      } catch {
        setError("Koneksi gagal. Silakan coba beberapa saat lagi.");
      } finally {
        setSending(false);
      }
    },
    [attachedFile, input, sending]
  );

  const sendMessageRef = useRef(sendMessage);
  useEffect(() => {
    sendMessageRef.current = sendMessage;
  }, [sendMessage]);

  useEffect(() => {
    if (handoffHandledRef.current) return;
    handoffHandledRef.current = true;
    try {
      const pendingPrompt = window.sessionStorage.getItem(
        TUTOR_PROMPT_STORAGE_KEY
      );
      if (pendingPrompt && pendingPrompt.trim()) {
        window.sessionStorage.removeItem(TUTOR_PROMPT_STORAGE_KEY);
        window.setTimeout(() => {
          void sendMessageRef.current(pendingPrompt);
        }, 50);
      }
    } catch {
      // Ignore storage error
    }
  }, []);

  const handleClearHistory = async () => {
    if (clearing || messages.length === 0) return;
    setClearing(true);
    setError(null);

    try {
      const res = await fetch("/api/ai/tutor", { method: "DELETE" });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        setError(data.error ?? "Gagal menghapus riwayat.");
        return;
      }
      setMessages([]);
    } catch {
      setError("Gagal menghapus riwayat chat.");
    } finally {
      setClearing(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto flex flex-col h-[calc(100vh-7.5rem)] min-h-[540px] rounded-2xl border border-border bg-card shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 border-b border-border px-5 py-4 bg-card">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-white shadow-xs">
            <Bot className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-extrabold text-heading">
              AI Tutor SkemaKita
            </h1>
            <p className="text-xs text-muted">
              Tanya materi SMA, rumus, atau unggah foto soal &amp; PDF (maks 5MB)
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleClearHistory}
          disabled={clearing || messages.length === 0}
          className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-background hover:bg-red-50 hover:border-red-200 hover:text-error disabled:opacity-40 px-3 py-2 text-xs font-bold text-body transition cursor-pointer disabled:cursor-not-allowed"
        >
          {clearing ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Trash2 className="h-3.5 w-3.5" />
          )}
          <span>Hapus Riwayat</span>
        </button>
      </div>

      {/* Chat Messages Area */}
      <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-background/50">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto py-8">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-light text-primary mb-4">
              <Sparkles className="h-7 w-7" />
            </div>
            <h2 className="text-lg font-bold text-heading">
              Halo, {studentName}! Ada yang bisa dibantu?
            </h2>
            <p className="mt-1.5 text-xs sm:text-sm text-muted leading-relaxed">
              Ketik pertanyaan pelajaranmu atau unggah foto soal/PDF. AI Tutor
              akan menjelaskan langkah demi langkah.
            </p>

            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {QUICK_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => void sendMessage(prompt)}
                  className="rounded-full border border-blue-200 bg-primary-light/70 hover:bg-primary hover:text-white px-3.5 py-1.5 text-xs font-semibold text-primary transition cursor-pointer"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            {messages.map((msg) => {
              const isUser = msg.role === "user";
              return (
                <div
                  key={msg.id}
                  className={`flex items-start gap-3 ${
                    isUser ? "justify-end" : "justify-start"
                  }`}
                >
                  {!isUser && (
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary text-white mt-0.5">
                      <Bot className="h-4 w-4" />
                    </div>
                  )}

                  <div
                    className={`max-w-[82%] sm:max-w-[75%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                      isUser
                        ? "bg-primary text-white rounded-tr-sm shadow-xs whitespace-pre-line"
                        : "bg-card border border-border text-heading rounded-tl-sm shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
                    }`}
                  >
                    {isUser ? (
                      msg.content
                    ) : (
                      <MarkdownRenderer content={msg.content} />
                    )}
                  </div>

                  {isUser && (
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-200 text-heading mt-0.5">
                      <User className="h-4 w-4" />
                    </div>
                  )}
                </div>
              );
            })}

            {sending && (
              <div className="flex items-start gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary text-white">
                  <Bot className="h-4 w-4" />
                </div>
                <div className="rounded-2xl rounded-tl-sm border border-border bg-card px-4 py-3 text-xs font-medium text-muted inline-flex items-center gap-2">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                  <span>AI Tutor sedang menyusun penjelasan...</span>
                </div>
              </div>
            )}
          </>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Quick Prompts Bar when chat already has messages */}
      {messages.length > 0 && (
        <div className="border-t border-border/70 bg-card px-4 py-2 flex items-center gap-2 overflow-x-auto">
          <span className="text-[11px] font-bold text-muted shrink-0">
            Cepat:
          </span>
          {QUICK_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              disabled={sending}
              onClick={() => void sendMessage(prompt)}
              className="shrink-0 rounded-full border border-border bg-background hover:border-primary hover:bg-primary-light hover:text-primary px-3 py-1 text-[11px] font-semibold text-body transition cursor-pointer disabled:opacity-50"
            >
              {prompt}
            </button>
          ))}
        </div>
      )}

      {/* Error Alert */}
      {error && (
        <div
          role="alert"
          className="border-t border-red-200 bg-red-50 px-5 py-2.5 text-xs font-medium text-error flex items-center justify-between gap-2"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError(null)}
            className="text-error hover:opacity-75 cursor-pointer"
            aria-label="Tutup error"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendMessage();
        }}
        className="border-t border-border bg-card p-4 space-y-2.5"
      >
        {attachedFile && (
          <div className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-primary-light px-3 py-1.5 text-xs font-semibold text-primary">
            <FileUp className="h-3.5 w-3.5" />
            <span className="max-w-[240px] truncate">{attachedFile.name}</span>
            <button
              type="button"
              onClick={() => setAttachedFile(null)}
              className="hover:text-error cursor-pointer"
              aria-label="Hapus lampiran"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        <div className="flex items-center gap-2.5">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,.pdf"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) setAttachedFile(file);
              e.target.value = "";
            }}
            className="sr-only"
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title="Unggah foto soal atau PDF (maks 5MB)"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border bg-background hover:bg-primary-light hover:border-primary/40 hover:text-primary text-muted transition cursor-pointer"
            aria-label="Unggah lampiran"
          >
            <Paperclip className="h-4 w-4" />
          </button>

          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Tulis pertanyaan pelajaran atau tempel soal di sini..."
            className="flex-1 rounded-xl border border-border bg-background px-4 py-2.5 text-sm text-heading placeholder:text-muted focus:border-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/15"
          />

          <button
            type="submit"
            disabled={sending || (!input.trim() && !attachedFile)}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary hover:bg-primary-hover disabled:opacity-50 px-4 sm:px-5 text-xs sm:text-sm font-bold text-white shadow-xs transition cursor-pointer disabled:cursor-not-allowed"
          >
            {sending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            <span className="hidden sm:inline">Kirim</span>
          </button>
        </div>
      </form>
    </div>
  );
}
