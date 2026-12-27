"use client";
import { useState } from "react";
import { CITIES, liveRisks, seasonKey, seasonRisks } from "@/lib/season";
import type { Place, Weather } from "@/lib/types";
import { nowStamp, stampToLocal } from "@/lib/format";
import { SEASON_RISKS } from "@/lib/season-data";
import { store } from "@/lib/storage";

/** Local advice for a risk the forecast is showing now. */
export function SeasonCard({ place, weather }: { place: Place; weather: Weather }) {
  const now = stampToLocal(nowStamp(weather.utcOffsetSeconds));
  const risks = seasonRisks(SEASON_RISKS, place, now.slice(0, 10), liveRisks(weather, place.countryCode, now));
  const key = seasonKey(risks);
  const [hidden, setHidden] = useState("");
  if (!risks.length || hidden === key || store.isSeasonDismissed(key)) return null;
  return (
    <aside className="card season" aria-labelledby="season-h">
      <h2 id="season-h" className="card__title">
        Good to know in {CITIES[risks[0].city].name}
      </h2>
      <p className="season__note">Local advice for what the forecast shows in the next 24 hours.</p>
      <ul className="season__list">
        {risks.map((r) => (
          <li key={r.risk + r.url}>
            <strong>{r.text}</strong>
            <span>{r.advice}</span>
            <a href={r.url} target="_blank" rel="noreferrer">
              Source: {r.sourceName}
            </a>
          </li>
        ))}
      </ul>
      <button
        className="btn btn--ghost btn--sm"
        onClick={() => {
          store.dismissSeason(key);
          setHidden(key);
        }}
      >
        Got it, hide this
      </button>
    </aside>
  );
}
