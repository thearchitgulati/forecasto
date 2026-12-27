"use client";
import { useState } from "react";
import type { Place } from "@/lib/types";
import { locate, type LocateError } from "@/lib/locate";
import { Sheet } from "./Sheet";
import { CitySearch } from "./CitySearch";

export function PlaceSheet({ title, onClose, onPick }: { title: string; onClose: () => void; onPick: (p: Place, method: "location" | "search") => void }) {
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string>();
  return (
    <Sheet title={title} onClose={onClose}>
      <button
        className="btn btn--ghost btn--block"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setNote(undefined);
          try {
            onPick(await locate(), "location");
          } catch (e) {
            setNote(
              (e as LocateError) === "denied"
                ? "Location is turned off for this site. You can turn it on in your browser settings, or search below."
                : "We couldn’t find your location. Search for your city below.",
            );
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? "Finding you…" : "Use my current location"}
      </button>
      <CitySearch autoFocus note={note} onPick={(p) => onPick(p, "search")} />
    </Sheet>
  );
}
