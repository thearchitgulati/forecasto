"use client";
import type { Mode, Prefs, Sensitivity } from "@/lib/types";

const MODES: { id: Mode; label: string; icon: string }[] = [
  { id: "car", label: "Car", icon: "M5 16l1.5-5A2 2 0 0 1 8.4 9.5h7.2a2 2 0 0 1 1.9 1.5L19 16M4 16h16v3H4zM7 19v1.5M17 19v1.5" },
  { id: "transit", label: "Metro or bus", icon: "M7 4h10a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM5 11h14M8 20l1.5-3M16 20l-1.5-3M8.5 14h.01M15.5 14h.01" },
  { id: "bike", label: "Bike", icon: "M6 17a3 3 0 1 0 0-.01M18 17a3 3 0 1 0 0-.01M6 17l4-7h5l3 7M10 10 8.5 7H7M15 10l-1-3h2" },
  { id: "walk", label: "Walk", icon: "M13 4.5a1.5 1.5 0 1 0 0-.01M11 21l2-6-2-3 1-4 3 3h3M9 12l1-4-3 2-1 3M13 15l2 6" },
];

export function ModePicker({ value, onChange }: { value: Mode[]; onChange: (m: Mode[]) => void }) {
  const toggle = (m: Mode) => onChange(value.includes(m) ? value.filter((x) => x !== m) : [...value, m]);
  return (
    <div className="chips" role="group" aria-label="How you get around">
      {MODES.map((m) => (
        <button key={m.id} type="button" className="chip" aria-pressed={value.includes(m.id)} onClick={() => toggle(m.id)}>
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
            <path d={m.icon} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {m.label}
        </button>
      ))}
    </div>
  );
}

const DAY_LABELS = ["S", "M", "T", "W", "T", "F", "S"];
const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function TimesPicker({ prefs, onChange, showDays = false }: { prefs: Prefs; onChange: (p: Prefs) => void; showDays?: boolean }) {
  return (
    <div className="times">
      <label className="times__field">
        <span>Leave</span>
        <input type="time" value={prefs.leave} onChange={(e) => e.target.value && onChange({ ...prefs, leave: e.target.value })} />
      </label>
      <label className="times__field">
        <span>Come back</span>
        <input type="time" value={prefs.ret} onChange={(e) => e.target.value && onChange({ ...prefs, ret: e.target.value })} />
      </label>
      {showDays && (
        <div className="days" role="group" aria-label="Commute days">
          {DAY_LABELS.map((d, i) => (
            <button
              key={i}
              type="button"
              className="day"
              aria-pressed={prefs.days.includes(i)}
              aria-label={DAY_NAMES[i]}
              onClick={() =>
                onChange({ ...prefs, days: prefs.days.includes(i) ? prefs.days.filter((x) => x !== i) : [...prefs.days, i].sort() })
              }
            >
              {d}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

const SENSITIVE: { id: Sensitivity; label: string }[] = [
  { id: "cold", label: "Cold" },
  { id: "heat", label: "Heat" },
  { id: "rain", label: "Rain" },
  { id: "air", label: "Poor air" },
];

export function SensitivityPicker({ value, onChange }: { value: Sensitivity[]; onChange: (v: Sensitivity[]) => void }) {
  return (
    <div className="chips" role="group" aria-label="Weather that bothers you">
      {SENSITIVE.map((s) => (
        <button key={s.id} type="button" className="chip" aria-pressed={value.includes(s.id)} onClick={() => onChange(value.includes(s.id) ? value.filter((x) => x !== s.id) : [...value, s.id])}>
          {s.label}
        </button>
      ))}
    </div>
  );
}
