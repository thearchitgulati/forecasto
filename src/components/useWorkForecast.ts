"use client";
import { useEffect, useState } from "react";
import type { Place, Weather } from "@/lib/types";
import { store } from "@/lib/storage";

const MAX_AGE_MS = 3 * 3600_000; // older than this is not worth showing for a trip

type State = { key: string; data: Weather | null; failed: boolean };

/** Work's forecast, kept as fresh as Home's. `failed` means the trip home is using Home's weather instead. */
export function useWorkForecast(work: Place | null, homeFetchedAt: number | null) {
  const [state, setState] = useState<State>({ key: "", data: null, failed: false });
  const key = work ? `${work.lat},${work.lon}` : "";

  useEffect(() => {
    if (!work || homeFetchedAt === null) return;
    const c = new AbortController();
    const cached = store.getWorkWeather(work);
    (async () => {
      try {
        let data = cached && cached.fetchedAt >= homeFetchedAt - 60_000 ? cached : null;
        if (!data) {
          const res = await fetch(`/api/weather?lat=${work.lat}&lon=${work.lon}`, { signal: AbortSignal.any([c.signal, AbortSignal.timeout(9000)]) });
          if (!res.ok) throw new Error("bad status");
          data = (await res.json()) as Weather;
          if (!data?.hourly?.length) throw new Error("bad data");
          store.setWorkWeather(work, data);
        }
        if (!c.signal.aborted) setState({ key, data, failed: false });
      } catch {
        if (c.signal.aborted) return;
        const usable = cached && Date.now() - cached.fetchedAt < MAX_AGE_MS ? cached : null;
        setState({ key, data: usable, failed: !usable });
      }
    })();
    return () => c.abort();
    // key identifies the place
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, homeFetchedAt]);

  return key && state.key === key ? { data: state.data, failed: state.failed } : { data: null, failed: false };
}
