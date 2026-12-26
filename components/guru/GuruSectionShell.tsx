"use client";

import { useCallback, useState } from "react";
import { AlertCircle, CheckCircle2, X } from "lucide-react";

interface GuruSectionShellProps {
  title: string;
  description: string;
  children: (
    onNotify: (type: "success" | "error", text: string) => void
  ) => React.ReactNode;
}

export function GuruSectionShell({
  title,
  description,
  children,
}: GuruSectionShellProps) {
  const [notice, setNotice] = useState<{
    id: number;
    type: "success" | "error";
    text: string;
  } | null>(null);

  const handleNotify = useCallback(
    (type: "success" | "error", text: string) => {
      const id = Date.now();
      setNotice({ id, type, text });
      window.setTimeout(() => {
        setNotice((prev) => (prev?.id === id ? null : prev));
      }, 3500);
    },
    []
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-[26px] font-extrabold tracking-tight text-heading">
          {title}
        </h1>
        <p className="mt-1 text-sm text-muted">{description}</p>
      </div>

      {notice && (
        <div
          role={notice.type === "error" ? "alert" : "status"}
          className={`fixed top-20 right-4 sm:right-6 z-50 max-w-md flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs sm:text-sm font-semibold shadow-lg ${
            notice.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-red-200 bg-red-50 text-error"
          }`}
        >
          <div className="flex items-center gap-2">
            {notice.type === "success" ? (
              <CheckCircle2 className="h-4 w-4 text-success shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 text-error shrink-0" />
            )}
            <span>{notice.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="rounded-lg p-1 hover:bg-black/5 cursor-pointer"
            aria-label="Tutup notifikasi"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {children(handleNotify)}
    </div>
  );
}
