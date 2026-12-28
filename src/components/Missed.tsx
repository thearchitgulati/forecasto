"use client";
import { useState } from "react";
import { store } from "@/lib/storage";
import { track } from "@/lib/analytics";

export const MISSED = [
  ["rain", "Rain"],
  ["temperature", "Heat or cold"],
  ["wind", "Wind"],
  ["air", "Fog or air"],
  ["other", "Something else"],
] as const;

/** For the day the weather caught someone out and we hadn't said so. Once a day, a choice and nothing typed. */
export function Missed({ date, quiet }: { date: string; /** True when the headline had nothing to report. */ quiet: boolean }) {
  const key = `${date}:missed`;
  const [sent, setSent] = useState(() => store.getRated().includes(key));
  const [open, setOpen] = useState(false);
  const report = (kind: string) => {
    store.addRated(key);
    track("missed", { ids: kind, result: quiet ? "quiet" : "spoke" });
    setSent(true);
  };
  if (sent)
    return (
      <p className="missed" role="status">
        Thanks. We’ll use this to decide when to speak up.
      </p>
    );
  return (
    <div className="missed">
      {open ? (
        <div className="chips" role="group" aria-label="What did we miss?">
          <span className="missed__ask">What did we miss?</span>
          {MISSED.map(([id, label]) => (
            <button key={id} type="button" className="chip" onClick={() => report(id)}>
              {label}
            </button>
          ))}
        </div>
      ) : (
        <button type="button" className="link" onClick={() => setOpen(true)}>
          Did the weather catch you out?
        </button>
      )}
    </div>
  );
}
