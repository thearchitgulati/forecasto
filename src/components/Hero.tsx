"use client";
import type { Coming } from "@/lib/comingup";
import type { Place, Recommendation, Units, Weather } from "@/lib/types";
import type { EngineResult } from "@/lib/engine";
import { conditionLabel, iconKind, isDarkSky, skyKind } from "@/lib/conditions";
import { fmtTemp, fmtTime, minutesOf, nowStamp, stampToLocal } from "@/lib/format";
import { uses12h } from "@/lib/regions";
import { WeatherIcon } from "./WeatherIcon";
import { Helpful } from "./Helpful";

type Statement = { headline: string; emphasis: string; detail: string; footer: { label: string; value: string } };

function Outlined({ text, word }: { text: string; word: string }) {
  const i = text.toLowerCase().indexOf(word.toLowerCase());
  if (!word || i < 0) return <>{text}</>;
  // Split into words so each rises in on its own.
  const before = text.slice(0, i);
  const hit = text.slice(i, i + word.length);
  const after = text.slice(i + word.length);
  let n = 0;
  const words = (s: string) =>
    s.split(/(\s+)/).map((w, k) =>
      /^\s+$/.test(w) || !w ? (
        w
      ) : (
        <span key={`${s}-${k}`} className="rise" style={{ animationDelay: `${n++ * 70}ms` }}>
          {w}
        </span>
      ),
    );
  return (
    <>
      {words(before)}
      <span className="rise outline" style={{ animationDelay: `${n++ * 70}ms` }}>
        {hit}
      </span>
      {words(after)}
    </>
  );
}

/** The trips themselves, in numbers, for a day with nothing that stands out. */
export type Usual = { trips: string; air: number | null };

/** Something serious on the way today or tomorrow: it leads when the trips have nothing to say. */
export const leadComing = (coming: Coming[]) => coming.find((c) => c.soon && /storm|snow|ice|fog|wind|heavy/i.test(c.title));

function allClear(w: Weather, result: EngineResult, units: Units, coming: Coming[], usual: Usual, checked: string): Statement {
  const day = w.daily.find((d) => d.date === result.targetDate) ?? w.daily[0];
  const when = result.target;
  const footer = { label: result.target === "today" ? "High today" : "High tomorrow", value: fmtTemp(day.max, units) };
  // Something serious is on the way outside the trips: lead with that. Bad air that hasn't changed isn't news.
  const next = leadComing(coming);
  if (next) {
    const whenWord = next.when.toLowerCase();
    return { headline: `${next.title} ${whenWord}.`, emphasis: whenWord, detail: [next.detail, usual.trips].filter(Boolean).join(" "), footer };
  }
  const air = usual.air === null ? "" : ` The air is still ${usual.air >= 151 ? "unhealthy" : "poor"} (AQI ${usual.air}).`;
  const sunny = iconKind(day.code) === "sun" && usual.air === null;
  return {
    headline: `Nothing unusual ${when}.`,
    emphasis: "Nothing",
    detail: `${usual.trips || (sunny ? "Clear skies." : "No weather worries.")}${air} Checked ${checked}.`,
    footer,
  };
}

function greeting(w: Weather, name: string) {
  const mins = minutesOf(stampToLocal(nowStamp(w.utcOffsetSeconds)));
  if (mins < 5 * 60) return name ? `Hello, ${name}` : "Hello";
  const part = mins < 12 * 60 ? "Morning" : mins < 17 * 60 ? "Afternoon" : "Evening";
  return name ? `${part}, ${name}` : `Good ${part.toLowerCase()}`;
}

export function Hero({
  w,
  place,
  units,
  name,
  result,
  coming,
  usual,
  change,
  planLead,
  onPlace,
  onSettings,
  onRefresh,
  busy,
  updated,
}: {
  w: Weather;
  place: Place;
  units: Units;
  name: string;
  result: EngineResult | null;
  coming: Coming[];
  usual: Usual;
  /** "Changed since last night: rain now expected." */
  change: string | null;
  /** A plan the weather gets in the way of, shown when the day itself has nothing to say. */
  planLead: { headline: string; emphasis: string; detail: string } | null;
  onPlace: () => void;
  onSettings: () => void;
  onRefresh: () => void;
  busy: boolean;
  updated: string;
}) {
  const c = w.current;
  const today = w.daily[0];
  const recs: Recommendation[] = result?.recommendations ?? [];
  const sky = skyKind(c.code, c.isDay, c.feels, c.aqi);
  // Never call it sunny or clear under unhealthy haze.
  const label = sky === "haze" ? "Hazy" : conditionLabel(c.code, c.isDay);

  const s: Statement = !result
    ? {
        headline: `${label} in ${place.name}.`,
        emphasis: label,
        detail: "Personal advice isn’t available in your region yet. Here’s your forecast.",
        footer: { label: "High today", value: today ? fmtTemp(today.max, units) : fmtTemp(c.temp, units) },
      }
    : recs.length
      ? recs[0]
      : planLead
        ? { ...planLead, footer: { label: "High today", value: today ? fmtTemp(today.max, units) : fmtTemp(c.temp, units) } }
        : allClear(w, result, units, coming, usual, updated.charAt(0).toLowerCase() + updated.slice(1));

  const eyebrow = [greeting(w, name), result?.target === "tomorrow" ? "Here’s tomorrow" : null].filter(Boolean).join(" · ");

  return (
    <section className="hero" aria-labelledby="statement">
      <header className="topbar">
        <button className="place-btn" onClick={onPlace} aria-label={`Location: ${place.name}. Change location`}>
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <path d="M12 21s-6-5.5-6-11a6 6 0 0 1 12 0c0 5.5-6 11-6 11z" fill="none" stroke="currentColor" strokeWidth="1.8" />
            <circle cx="12" cy="10" r="2.2" fill="currentColor" />
          </svg>
          <span>{place.name.toLowerCase()}</span>
          <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
            <path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>
        <div className="topbar__right">
          <button
            className={`icon-btn refresh-btn${busy ? " is-busy" : ""}`}
            onClick={onRefresh}
            disabled={busy}
            aria-label={busy ? "Updating weather" : `Refresh weather. Last updated ${updated}`}
            title={busy ? "Updating…" : `Updated ${updated}. Tap to refresh`}
          >
            <svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true">
              <path d="M20 12a8 8 0 1 1-2.34-5.66" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              <path d="M20 4v4.5h-4.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <span className="sr-only" role="status">
            {busy ? "Updating weather" : ""}
          </span>
          <button className="icon-btn" onClick={onSettings} aria-label="Settings">
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
              <path d="M4 7h10M18 7h2M4 17h4M12 17h8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              <circle cx="16" cy="7" r="2.2" fill="none" stroke="currentColor" strokeWidth="1.8" />
              <circle cx="10" cy="17" r="2.2" fill="none" stroke="currentColor" strokeWidth="1.8" />
            </svg>
          </button>
        </div>
      </header>

      <div className="now">
        <WeatherIcon
          code={c.code}
          isDay={c.isDay}
          size={92}
          className="now__icon float"
          onDark={isDarkSky(sky)}
        />
        <div className="now__temp" aria-label={`${fmtTemp(c.temp, units, true)}, ${label}`}>
          {fmtTemp(c.temp, units)}
        </div>
        <div className="now__meta">
          <span className="now__cond">{label}</span>
          {today && (
            <span className="now__lh">
              L {fmtTemp(today.min, units)} &nbsp; H {fmtTemp(today.max, units)}
            </span>
          )}
          {/* The place's own clock: re-rendered each minute by App's tick. */}
          <span className="now__local">
            <span className="now__local-dot" aria-hidden="true" />
            Local time {fmtTime(nowStamp(w.utcOffsetSeconds) % 1440, uses12h(place.countryCode))}
          </span>
        </div>
      </div>

      <div className="hero__body">
        <p className="eyebrow">{eyebrow}</p>
        <h1
          id="statement"
          className={`statement${Math.max(...s.headline.split(/\s+/).map((w) => w.length)) > 12 ? " statement--long" : ""}`}
          key={s.headline}
        >
          <Outlined text={s.headline} word={s.emphasis} />
        </h1>
        <p className="hero__detail">{s.detail}</p>
        {change && <p className="hero__change">{change}</p>}
        {result && recs[0] && <Helpful key={`${result.targetDate}:${recs[0].id}`} id={recs[0].id} date={result.targetDate} />}
        {result && recs.length > 1 && (
          <ul className="also" aria-label="Also today">
            {recs.slice(1).map((r) => (
              <li key={r.id}>
                <span className="also__dot" data-p={r.priority} aria-hidden="true" />
                {r.detail}
              </li>
            ))}
          </ul>
        )}
      </div>

      <footer className="strip">
        <span className="strip__label">{s.footer.label}</span>
        <span className="strip__value">{s.footer.value}</span>
      </footer>
    </section>
  );
}
