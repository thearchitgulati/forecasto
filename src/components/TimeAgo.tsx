"use client";
import { useEffect, useState } from "react";
import { ago } from "@/lib/format";

/** A live "5 min ago" that keeps ticking, and catches up when the tab or app comes back. */
export function TimeAgo({ at, title }: { at: number; title?: string }) {
  const [now, setNow] = useState(() => Date.now());
  const slow = now - at >= 60_000;

  useEffect(() => {
    const tick = () => setNow(Date.now());
    // Seconds precision only matters in the first minute; after that, twice a minute is plenty.
    const id = setInterval(tick, slow ? 30_000 : 5_000);
    const onShow = () => document.visibilityState === "visible" && tick();
    document.addEventListener("visibilitychange", onShow);
    window.addEventListener("pageshow", tick);
    tick();
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onShow);
      window.removeEventListener("pageshow", tick);
    };
    // Re-arm the interval when a refresh lands (at changes) so seconds start ticking again.
  }, [at, slow]);

  return <time dateTime={new Date(at).toISOString()} title={title}>{ago(now - at)}</time>;
}
