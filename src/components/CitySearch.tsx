"use client";
import { useEffect, useId, useRef, useState } from "react";
import type { Place } from "@/lib/types";

export function CitySearch({ onPick, autoFocus = false, note }: { onPick: (p: Place) => void; autoFocus?: boolean; note?: string }) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Place[]>([]);
  const [state, setState] = useState<"idle" | "loading" | "empty" | "error">("idle");
  const [active, setActive] = useState(-1);
  const ctrl = useRef<AbortController | null>(null);
  const listId = useId();

  useEffect(() => {
    const term = q.trim();
    ctrl.current?.abort();
    if (term.length < 2) return;
    const c = new AbortController();
    ctrl.current = c;
    const t = setTimeout(async () => {
      setState("loading");
      try {
        const res = await fetch(`/api/places?q=${encodeURIComponent(term)}`, { signal: c.signal });
        if (!res.ok) throw new Error();
        const data = (await res.json()) as { results: Place[] };
        setResults(data.results);
        setActive(-1);
        setState(data.results.length ? "idle" : "empty");
      } catch (e) {
        if ((e as Error).name !== "AbortError") setState("error");
      }
    }, 250);
    return () => {
      clearTimeout(t);
      c.abort();
    };
  }, [q]);

  const onKey = (e: React.KeyboardEvent) => {
    if (!results.length) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter" && active >= 0) {
      e.preventDefault();
      onPick(results[active]);
    }
  };

  return (
    <div className="search">
      <label className="search__field">
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
          <circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2" />
          <path d="M16.5 16.5 21 21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <span className="sr-only">Search for a city</span>
        <input
          type="search"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            if (e.target.value.trim().length < 2) {
              setResults([]);
              setState("idle");
            }
          }}
          onKeyDown={onKey}
          placeholder="Search for a city"
          autoFocus={autoFocus}
          autoComplete="off"
          enterKeyHint="search"
          maxLength={60}
          role="combobox"
          aria-expanded={results.length > 0}
          aria-controls={listId}
          aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
        />
        {state === "loading" && <span className="spinner" aria-label="Searching" />}
      </label>
      {note && <p className="search__note">{note}</p>}
      {state === "empty" && <p className="search__msg">No places found. Check the spelling or try a nearby city.</p>}
      {state === "error" && <p className="search__msg">Search isn’t working right now. Try again in a moment.</p>}
      {results.length > 0 && (
        <ul className="search__list" role="listbox" id={listId}>
          {results.map((p, i) => (
            <li key={`${p.lat},${p.lon},${i}`} id={`${listId}-${i}`} role="option" aria-selected={i === active}>
              <button type="button" className={i === active ? "is-active" : ""} onClick={() => onPick(p)}>
                <strong>{p.name}</strong>
                <span>{[p.admin, p.country].filter(Boolean).join(", ")}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
