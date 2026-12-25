"use client";

import { useMemo, useState } from "react";
import { Calendar, ChevronLeft, ChevronRight, Clock } from "lucide-react";

interface DateTimePickerProps {
  value: Date;
  onChange: (date: Date) => void;
}

const MONTH_NAMES = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

const DAY_HEADERS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

const TIME_PRESETS = [
  { label: "07:00", hour: 7, minute: 0 },
  { label: "09:00", hour: 9, minute: 0 },
  { label: "13:00", hour: 13, minute: 0 },
  { label: "16:00", hour: 16, minute: 0 },
  { label: "19:00", hour: 19, minute: 0 },
  { label: "20:00", hour: 20, minute: 0 },
  { label: "21:30", hour: 21, minute: 30 },
  { label: "23:59", hour: 23, minute: 59 },
];

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function addDays(base: Date, days: number): Date {
  const next = new Date(base);
  next.setDate(next.getDate() + days);
  return next;
}

export function DateTimePicker({ value, onChange }: DateTimePickerProps) {
  const [viewYear, setViewYear] = useState(() => value.getFullYear());
  const [viewMonth, setViewMonth] = useState(() => value.getMonth());
  const [open, setOpen] = useState(false);

  const selectedHour = value.getHours();
  const selectedMinute = value.getMinutes();

  const calendarCells = useMemo(() => {
    const firstOfMonth = new Date(viewYear, viewMonth, 1);
    // Convert JS Sunday=0..Saturday=6 to Monday=0..Sunday=6
    const startOffset = (firstOfMonth.getDay() + 6) % 7;
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

    const cells: Array<Date | null> = [];
    for (let i = 0; i < startOffset; i += 1) {
      cells.push(null);
    }
    for (let day = 1; day <= daysInMonth; day += 1) {
      cells.push(new Date(viewYear, viewMonth, day));
    }
    return cells;
  }, [viewYear, viewMonth]);

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const applyDate = (dateObj: Date) => {
    const updated = new Date(
      dateObj.getFullYear(),
      dateObj.getMonth(),
      dateObj.getDate(),
      selectedHour,
      selectedMinute,
      0,
      0
    );
    onChange(updated);
  };

  const applyShortcut = (daysFromNow: number) => {
    const base = addDays(new Date(), daysFromNow);
    setViewYear(base.getFullYear());
    setViewMonth(base.getMonth());
    applyDate(base);
  };

  const applyTime = (hour: number, minute: number) => {
    const updated = new Date(
      value.getFullYear(),
      value.getMonth(),
      value.getDate(),
      hour,
      minute,
      0,
      0
    );
    onChange(updated);
  };

  const formattedDisplay = new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(value);

  const formattedTime = `${String(selectedHour).padStart(2, "0")}:${String(
    selectedMinute
  ).padStart(2, "0")}`;

  return (
    <div className="space-y-2.5">
      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={`w-full flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left transition cursor-pointer ${
          open
            ? "border-primary bg-white ring-2 ring-primary/15"
            : "border-border bg-background hover:border-primary/50 hover:bg-white"
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary-light text-primary">
            <Calendar className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold text-heading truncate">
              {formattedDisplay} WIB
            </p>
            <p className="text-[11px] text-muted">
              Klik untuk {open ? "tutup" : "ubah"} tanggal &amp; jam
            </p>
          </div>
        </div>
        <span className="rounded-lg bg-primary-light px-2.5 py-1 text-xs font-bold text-primary shrink-0">
          {formattedTime}
        </span>
      </button>

      {/* Expandable Picker Panel */}
      {open && (
        <div className="rounded-2xl border border-border bg-card p-4 shadow-lg space-y-4">
          {/* Quick Shortcuts */}
          <div className="flex flex-wrap items-center gap-2">
            {[
              { label: "Hari Ini", offset: 0 },
              { label: "Besok", offset: 1 },
              { label: "3 Hari Lagi", offset: 3 },
            ].map((shortcut) => (
              <button
                key={shortcut.label}
                type="button"
                onClick={() => applyShortcut(shortcut.offset)}
                className="rounded-full border border-blue-200 bg-primary-light/70 hover:bg-primary hover:text-white px-3 py-1 text-xs font-bold text-primary transition cursor-pointer"
              >
                {shortcut.label}
              </button>
            ))}
          </div>

          {/* Month Navigation */}
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={handlePrevMonth}
              aria-label="Bulan sebelumnya"
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-border bg-background hover:bg-primary-light hover:text-primary transition cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="text-sm font-extrabold text-heading">
              {MONTH_NAMES[viewMonth]} {viewYear}
            </span>
            <button
              type="button"
              onClick={handleNextMonth}
              aria-label="Bulan berikutnya"
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-border bg-background hover:bg-primary-light hover:text-primary transition cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* Day Headers */}
          <div className="grid grid-cols-7 gap-1 text-center">
            {DAY_HEADERS.map((day) => (
              <span
                key={day}
                className="py-1 text-[11px] font-bold text-muted"
              >
                {day}
              </span>
            ))}

            {/* Calendar Grid */}
            {calendarCells.map((cell, idx) => {
              if (!cell) {
                return <div key={`empty-${idx}`} className="h-9" />;
              }
              const isSelected = isSameDay(cell, value);
              return (
                <button
                  key={cell.toISOString()}
                  type="button"
                  onClick={() => applyDate(cell)}
                  className={`h-9 w-full rounded-xl text-xs font-bold transition cursor-pointer ${
                    isSelected
                      ? "bg-primary text-white shadow-xs"
                      : "text-heading hover:bg-primary-light hover:text-primary"
                  }`}
                >
                  {cell.getDate()}
                </button>
              );
            })}
          </div>

          {/* 24-Hour Time Picker (WIB) */}
          <div className="pt-3 border-t border-border space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-heading">
                <Clock className="h-3.5 w-3.5 text-primary" />
                Pilih Jam (WIB)
              </span>
              <div className="flex items-center gap-1.5">
                <select
                  aria-label="Jam"
                  value={selectedHour}
                  onChange={(e) =>
                    applyTime(Number(e.target.value), selectedMinute)
                  }
                  className="rounded-lg border border-border bg-background px-2 py-1 text-xs font-bold text-heading focus:border-primary focus:outline-none"
                >
                  {Array.from({ length: 24 }, (_, h) => (
                    <option key={h} value={h}>
                      {String(h).padStart(2, "0")}
                    </option>
                  ))}
                </select>
                <span className="text-xs font-bold text-muted">:</span>
                <select
                  aria-label="Menit"
                  value={selectedMinute}
                  onChange={(e) =>
                    applyTime(selectedHour, Number(e.target.value))
                  }
                  className="rounded-lg border border-border bg-background px-2 py-1 text-xs font-bold text-heading focus:border-primary focus:outline-none"
                >
                  {[0, 15, 30, 45, 59].map((m) => (
                    <option key={m} value={m}>
                      {String(m).padStart(2, "0")}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-1.5">
              {TIME_PRESETS.map((preset) => {
                const isActive =
                  selectedHour === preset.hour &&
                  selectedMinute === preset.minute;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => applyTime(preset.hour, preset.minute)}
                    className={`rounded-xl border py-1.5 text-xs font-bold transition cursor-pointer ${
                      isActive
                        ? "border-primary bg-primary text-white"
                        : "border-border bg-background text-body hover:bg-primary-light hover:text-primary"
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
