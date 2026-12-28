"use client";
import type { Coming } from "@/lib/comingup";
import { fmtVisibility, visibilityNow } from "@/lib/fog";
import type { Sensitivity, Units, Weather } from "@/lib/types";
import { highlight, type Highlight, type HighlightKind } from "@/lib/highlight";
import { aqiLabel, fmtDay, fmtTemp, fmtTime, fmtWind, localStamp, minutesOf, nowStamp, stampToLocal, toTemp, uvLabel } from "@/lib/format";
import { useEffect, useRef, useState } from "react";
import { WeatherIcon } from "./WeatherIcon";
import { DetailSheet, type Detail } from "./DetailSheets";
import { track } from "@/lib/analytics";

function upcoming(w: Weather, n: number) {
  const nowHour = Math.floor(nowStamp(w.utcOffsetSeconds) / 60) * 60;
  return w.hourly.filter((h) => localStamp(h.time) >= nowHour).slice(0, n);
}

type Slot =
  | { kind: "hour"; key: string; time: string; code: number; isDay: boolean; temp: number; pop: number; now: boolean; newDay: string | null }
  | { kind: "sun"; key: string; time: string; rise: boolean };

/** The next 24 hours, with sunrise and sunset slotted in where they happen. */
function slots(w: Weather): Slot[] {
  const hours = upcoming(w, 24);
  if (!hours.length) return [];
  const first = localStamp(hours[0].time);
  const last = localStamp(hours[hours.length - 1].time) + 60;
  const nowS = nowStamp(w.utcOffsetSeconds);
  const events = w.daily
    .slice(0, 2)
    .flatMap((d) => [
      { time: d.sunrise, rise: true },
      { time: d.sunset, rise: false },
    ])
    .filter((e) => {
      const t = localStamp(e.time);
      return t > Math.max(first, nowS) && t < last;
    });
  const out: Slot[] = [];
  hours.forEach((h, i) => {
    const t = localStamp(h.time);
    const date = h.time.slice(0, 10);
    const newDay = i > 0 && h.time.slice(11, 13) === "00" ? fmtDay(date, "") : null;
    out.push(
      i === 0
        ? { kind: "hour", key: h.time, time: h.time, code: w.current.code, isDay: w.current.isDay, temp: w.current.temp, pop: h.pop, now: true, newDay: null }
        : { kind: "hour", key: h.time, time: h.time, code: h.code, isDay: h.isDay, temp: h.temp, pop: h.pop, now: false, newDay },
    );
    for (const e of events) {
      const et = localStamp(e.time);
      if (et >= t && et < t + 60) out.push({ kind: "sun", key: `sun-${e.time}`, time: e.time, rise: e.rise });
    }
  });
  return out;
}

function SunEventIcon({ rise }: { rise: boolean }) {
  return (
    <svg viewBox="0 0 40 40" width="36" height="36" aria-hidden="true" className="hourly__sun">
      <defs>
        <linearGradient id={rise ? "sunrise-g" : "sunset-g"} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFB36B" />
          <stop offset="100%" stopColor="#F2662B" />
        </linearGradient>
      </defs>
      <path d="M9 27a11 11 0 0 1 22 0z" fill={`url(#${rise ? "sunrise-g" : "sunset-g"})`} />
      <path d="M5 28.5h30" stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
      <path
        d={rise ? "M20 13V5m-3.5 3.5L20 5l3.5 3.5" : "M20 5v8m-3.5-3.5L20 13l3.5-3.5"}
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
        opacity="0.7"
      />
    </svg>
  );
}

export function Hourly({ w, units, h12, dark = false }: { w: Weather; units: Units; h12: boolean; dark?: boolean }) {
  const items = slots(w);
  const list = useRef<HTMLOListElement>(null);
  const [edges, setEdges] = useState({ left: false, right: false });

  useEffect(() => {
    const el = list.current;
    if (!el) return;
    const update = () =>
      setEdges({ left: el.scrollLeft > 4, right: el.scrollLeft + el.clientWidth < el.scrollWidth - 4 });
    // Watch the items too: their width settles after fonts load, which doesn't resize the list.
    const ro = new ResizeObserver(update);
    ro.observe(el);
    for (const child of Array.from(el.children)) ro.observe(child);
    el.addEventListener("scroll", update, { passive: true });
    return () => {
      ro.disconnect();
      el.removeEventListener("scroll", update);
    };
  }, [w]);

  const page = (dir: 1 | -1) => {
    const el = list.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: "smooth" });
  };

  return (
    <section className="card" aria-labelledby="hourly-h">
      <div className="card__head">
        <h2 id="hourly-h" className="card__title">
          Next 24 hours
        </h2>
        <div className="scroller-nav">
          <button className="scroller-nav__btn" onClick={() => page(-1)} disabled={!edges.left} aria-label="Earlier hours">
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
              <path d="m14.5 6-6 6 6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <button className="scroller-nav__btn" onClick={() => page(1)} disabled={!edges.right} aria-label="Later hours">
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
              <path d="m9.5 6 6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
      </div>
      <ol
        ref={list}
        className={`hourly${edges.left ? " fade-l" : ""}${edges.right ? " fade-r" : ""}`}
        tabIndex={0}
        aria-label="Hourly forecast, scrolls sideways"
      >
        {items.map((s) =>
          s.kind === "sun" ? (
            <li key={s.key} className="hourly__item hourly__item--sun">
              <span className="hourly__time">{fmtTime(s.time, h12)}</span>
              <SunEventIcon rise={s.rise} />
              <span className="hourly__temp hourly__temp--label">{s.rise ? "Sunrise" : "Sunset"}</span>
              <span className="hourly__pop">{"\u00a0"}</span>
            </li>
          ) : (
            <li key={s.key} className={`hourly__item${s.now ? " is-now" : ""}${s.newDay ? " is-newday" : ""}`}>
              <span className="hourly__time">{s.now ? "Now" : s.newDay ?? fmtTime(s.time, h12, true)}</span>
              <WeatherIcon code={s.code} isDay={s.isDay} size={36} onDark={dark} />
              <span className="hourly__temp">{fmtTemp(s.temp, units)}</span>
              <span className="hourly__pop">{s.pop >= 20 ? `${s.pop}%` : "\u00a0"}</span>
            </li>
          ),
        )}
      </ol>
    </section>
  );
}

/** What's worth knowing in the days ahead. Renders nothing when there is nothing. */
export function ComingUp({ items }: { items: Coming[] }) {
  if (!items.length) return null;
  return (
    <section className="card" aria-labelledby="coming-h">
      <h2 id="coming-h" className="card__title">
        Coming up
      </h2>
      <ul className="coming">
        {items.map((c) => (
          <li key={c.date}>
            <span className="coming__when">{c.when}</span>
            <strong>{c.title}</strong>
            <span>{c.detail}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Daily({ w, units, dark = false }: { w: Weather; units: Units; dark?: boolean }) {
  const today = stampToLocal(nowStamp(w.utcOffsetSeconds)).slice(0, 10);
  const lo = Math.min(...w.daily.map((d) => d.min));
  const hi = Math.max(...w.daily.map((d) => d.max));
  const span = Math.max(1, hi - lo);
  return (
    <section className="card card--daily" aria-labelledby="daily-h">
      <h2 id="daily-h" className="card__title">
        Next 10 days
      </h2>
      <ul className="daily">
        {w.daily.map((d) => (
          <li key={d.date}>
            <span className="daily__day">{fmtDay(d.date, today)}</span>
            <span className="daily__icon">
              <WeatherIcon code={d.code} size={34} onDark={dark} />
              <span className="daily__pop">{d.pop >= 20 ? `${d.pop}%` : ""}</span>
            </span>
            <span className="daily__lo" aria-label={`Low ${fmtTemp(d.min, units)}`}>
              {fmtTemp(d.min, units)}
            </span>
            <span className="range" aria-hidden="true">
              <span className="range__fill" style={{ left: `${((d.min - lo) / span) * 100}%`, right: `${((hi - d.max) / span) * 100}%` }} />
            </span>
            <span className="daily__hi" aria-label={`High ${fmtTemp(d.max, units)}`}>
              {fmtTemp(d.max, units)}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

const hoursMins = (m: number) => (m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`);

const HIGHLIGHT: Record<HighlightKind, { icon: string; detail?: Detail }> = {
  storm: { icon: "M7 15a5 5 0 1 1 1-9.9A6 6 0 0 1 19 8a3.5 3.5 0 0 1 0 7M13 12l-3 5h4l-2 5" },
  ice: { icon: "M12 2v20M4 7l16 10M20 7 4 17" },
  snow: { icon: "M12 2v20M4 7l16 10M20 7 4 17" },
  rain: { icon: "M12 3a9 9 0 0 1 9 9H3a9 9 0 0 1 9-9zM12 12v6a2 2 0 0 0 4 0" },
  fog: { icon: "M4 9h16M3 13h14M6 17h15", detail: "visibility" },
  wind: { icon: "M3 8h11a3 3 0 1 0-3-3M3 12h16a3 3 0 1 1-3 3M3 16h8", detail: "wind" },
  heat: { icon: "M10 14.5V5a2 2 0 1 1 4 0v9.5a4 4 0 1 1-4 0z", detail: "feels" },
  cold: { icon: "M10 14.5V5a2 2 0 1 1 4 0v9.5a4 4 0 1 1-4 0z", detail: "feels" },
  air: { icon: "M4 10h10a3 3 0 1 0-3-3M4 14h14a3 3 0 1 1-3 3M4 18h6", detail: "aqi" },
  uv: { icon: "M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2", detail: "uv" },
};

/** The full-width tile when something stands out: what, when, and how it runs over the hours. */
function HighlightTile({ item, day, h12, onDetail }: { item: Highlight; day?: Weather["daily"][number]; h12: boolean; onDetail: (d: Detail) => void }) {
  const { icon, detail } = HIGHLIGHT[item.kind];
  return (
    <div className="tile tile--wide">
      {detail && <InfoButton onClick={() => onDetail(detail)} label={`More about ${item.label.toLowerCase()}`} />}
      <TileIcon d={icon} />
      <span className="tile__label">{item.label} · next 12 hours</span>
      <span className="tile__value">{item.title}</span>
      <span className="tile__sub">{item.note}</span>
      <span className="spark" aria-hidden="true">
        {item.bars.map((b) => (
          <span key={b.time} className={b.hit ? "is-hit" : undefined} style={{ height: `${b.height * 100}%` }} />
        ))}
      </span>
      <span className="daylight__ends" aria-hidden="true">
        <span>Now</span>
        <span>{fmtTime(item.bars[item.bars.length - 1].time, h12, true)}</span>
      </span>
      {day && (
        <button className="tile__more" onClick={() => onDetail("sun")}>
          Sunrise {fmtTime(day.sunrise, h12)} · Sunset {fmtTime(day.sunset, h12)}
        </button>
      )}
    </div>
  );
}

/** A full-width tile: where the sun is between rising and setting. */
function SunTile({ day, now, h12, onInfo }: { day: Weather["daily"][number]; now: number; h12: boolean; onInfo: () => void }) {
  const rise = minutesOf(day.sunrise);
  const set = minutesOf(day.sunset);
  const done = Math.min(1, Math.max(0, (now - rise) / Math.max(1, set - rise)));
  const note = now < rise ? `Sunrise in ${hoursMins(rise - now)}` : now < set ? `${hoursMins(set - now)} of light left` : "The sun has set";
  return (
    <div className="tile tile--wide">
      <InfoButton onClick={onInfo} label="More about sunrise and sunset" />
      <TileIcon d="M3 18h18M7 18a5 5 0 0 1 10 0M12 4v4M5 10l1.5 1.5M19 10l-1.5 1.5" />
      <span className="tile__label">Daylight · {hoursMins(set - rise)}</span>
      <span className="tile__value">{note}</span>
      <span className="daylight" aria-hidden="true">
        <span className="daylight__done" style={{ width: `${done * 100}%` }} />
        {now >= rise && now < set && <span className="daylight__sun" style={{ left: `${done * 100}%` }} />}
      </span>
      <span className="daylight__ends">
        <span>Sunrise {fmtTime(day.sunrise, h12)}</span>
        <span>Sunset {fmtTime(day.sunset, h12)}</span>
      </span>
    </div>
  );
}

function InfoButton({ onClick, label }: { onClick: () => void; label?: string }) {
  return (
    <button className="tile__info" onClick={onClick} aria-label={label}>
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
        <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="1.7" />
        <path d="M12 11v5.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <circle cx="12" cy="7.6" r="1.2" fill="currentColor" />
      </svg>
    </button>
  );
}

function TileIcon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" className="tile__icon">
      <path d={d} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Tile({ label, value, sub, icon, onInfo, infoLabel }: { label: string; value: string; sub?: string; icon: string; onInfo?: () => void; infoLabel?: string }) {
  return (
    <div className="tile">
      {onInfo && <InfoButton onClick={onInfo} label={infoLabel} />}
      <TileIcon d={icon} />
      <span className="tile__label">{label}</span>
      <span className="tile__value">{value}</span>
      {sub && <span className="tile__sub">{sub}</span>}
    </div>
  );
}

export function Tiles({ w, units, h12, country, sensitive }: { w: Weather; units: Units; h12: boolean; country: string; sensitive?: Sensitivity[] }) {
  const c = w.current;
  const today = w.daily[0];
  const uv = c.uv ?? today?.uvMax ?? 0;
  const vis = visibilityNow(w);
  const top = highlight(w, country, units, h12, sensitive);
  const [open, setOpen] = useState<Detail | null>(null);
  const info = (which: Detail, what: string) => ({
    onInfo: () => {
      track("info_open", { metric: which });
      setOpen(which);
    },
    infoLabel: `More about ${what}`,
  });
  return (
    <section className="card card--tiles" aria-labelledby="tiles-h">
      <h2 id="tiles-h" className="card__title">
        Today in detail
      </h2>
      <div className="tiles">
        <Tile label="Feels like" value={fmtTemp(c.feels, units)} sub={`Actual ${fmtTemp(c.temp, units)}`} icon="M10 14.5V5a2 2 0 1 1 4 0v9.5a4 4 0 1 1-4 0z" {...info("feels", "feels like")} />
        <Tile label="Humidity" value={`${Math.round(c.humidity)}%`} icon="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z" {...info("humidity", "humidity")} />
        <Tile label="Wind" value={fmtWind(c.wind, units)} sub={`Gusts ${fmtWind(c.gust, units)} now`} icon="M3 8h11a3 3 0 1 0-3-3M3 12h16a3 3 0 1 1-3 3M3 16h8" {...info("wind", "the wind speed")} />
        <Tile label="UV index" value={String(Math.round(uv))} sub={uvLabel(uv)} icon="M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2"
          {...info("uv", "the UV index")}
        />
        <Tile
          label="Air quality"
          value={c.aqi !== null ? String(Math.round(c.aqi)) : "—"}
          sub={c.aqi !== null ? `AQI · ${aqiLabel(c.aqi)}` : "Not available"}
          icon="M4 10h10a3 3 0 1 0-3-3M4 14h14a3 3 0 1 1-3 3M4 18h6"
          {...info("aqi", "the air quality index")}
        />
        <Tile
          label="Visibility"
          value={vis !== null ? fmtVisibility(vis, units) : "—"}
          sub={vis === null ? "Not available" : vis < 200 ? "Dense fog" : vis < 1000 ? "Fog" : vis < 5000 ? "Hazy" : "Clear"}
          icon="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z"
          {...info("visibility", "visibility")}
        />
        {top ? (
          <HighlightTile item={top} day={today} h12={h12} onDetail={(d) => info(d, d).onInfo()} />
        ) : (
          today && <SunTile day={today} now={nowStamp(w.utcOffsetSeconds) % 1440} h12={h12} onInfo={info("sun", "sunrise and sunset").onInfo} />
        )}
      </div>
      {open && <DetailSheet which={open} w={w} units={units} h12={h12} onClose={() => setOpen(null)} />}
      <p className="sr-only">Temperatures shown as {toTemp(0, units) === 32 ? "Fahrenheit" : "Celsius"}.</p>
    </section>
  );
}
