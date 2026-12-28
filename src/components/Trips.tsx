"use client";
import { isSnow } from "@/lib/snow";
import { useState } from "react";
import type { Hour, Mode, Place, Prefs, Units, Weather } from "@/lib/types";
import { returnForecast, type EngineResult } from "@/lib/engine";
import { dayOfWeek, fmtTemp, fmtTime, fmtWind, localStamp, minutesOf, nowStamp, stampToLocal } from "@/lib/format";
import { LAUNCH_COUNTRIES } from "@/lib/regions";
import { thresholdsFor } from "@/lib/regions";
import { tripRead } from "@/lib/notable";
import { addDays, isOvernight, retDate, shiftRunning } from "@/lib/shift";
import { WeatherIcon } from "./WeatherIcon";
import { Sheet } from "./Sheet";
import { track } from "@/lib/analytics";

const MODE_LABEL: Record<Mode, string> = { car: "car", transit: "metro or bus", bike: "bike", walk: "walk" };
const DAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function daysLabel(days: number[]): string {
  const d = [...days].sort((a, b) => a - b);
  if (d.length === 7) return "Every day";
  if (d.join() === "1,2,3,4,5") return "Mon–Fri";
  if (d.join() === "0,6") return "Weekends";
  return d.map((x) => DAY[x]).join(", ");
}

function modesLabel(modes: Mode[]): string {
  const s = modes.map((m) => MODE_LABEL[m]).join(", ");
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function Trip({ label, where, at, hour, forecast, prefs, units, h12, country, dark, done }: { label: string; where?: string; at: string; hour: Hour; forecast: Weather; prefs: Prefs; units: Units; h12: boolean; country: string; dark: boolean; done: boolean }) {
  const v = tripRead(hour, forecast, prefs, country, units, h12);
  return (
    <div className={done ? "trip trip--done" : "trip"}>
      <div className="trip__when">
        <span className="trip__label">{label}</span>
        <strong className="trip__time">{fmtTime(at, h12)}</strong>
        {where && <span className="trip__where">{where}</span>}
      </div>
      <WeatherIcon code={hour.code} isDay={hour.isDay} size={44} onDark={dark} />
      <div className="trip__temp">
        <strong>{fmtTemp(hour.temp, units)}</strong>
        <span>Feels {fmtTemp(hour.feels, units)}</span>
      </div>
      <ul className="trip__facts">
        <li>
          <span>{isSnow(hour) ? "Snow" : "Rain"}</span> {hour.pop}%
        </li>
        <li>
          <span>Gusts</span> {fmtWind(hour.gust, units)}
        </li>
      </ul>
      <span className={`trip__chip trip__chip--${done ? "done" : v.tone}`}>{done ? "Done" : v.text}</span>
    </div>
  );
}

/** Explains what the trip numbers are: a forecast for those hours, which changes as the forecast does. */
function TripsInfo({
  country,
  units,
  updated,
  leave,
  ret,
  onEdit,
  onClose,
}: {
  country: string;
  units: Units;
  updated: string;
  leave: string;
  ret: string;
  onEdit: () => void;
  onClose: () => void;
}) {
  const t = thresholdsFor(country);
  const labels: { name: string; color: string; when: string }[] = [
    { name: "Looks fine", color: "#3DBE6B", when: "Nothing in the forecast that should change your plans." },
    { name: "…, as usual", color: "#3DBE6B", when: "Cold, hot or windy, but much like the past week." },
    { name: "Rain possible or likely", color: "#3B6FD1", when: t ? `Possible from a ${t.rainPossible}% chance that hour, likely from ${t.rainLikely}%.` : "A good chance of rain that hour." },
    { name: "Snow", color: "#5B8BC9", when: "Snow is forecast for that hour." },
    { name: "May be icy", color: "#5B8BC9", when: "At or below freezing after rain or snow. Shows “Freezing rain” when that is forecast." },
    { name: "Foggy", color: "#6B7280", when: "Visibility under 1 km (about half a mile). Dense fog is under 200 m." },
    { name: "Gusty", color: "#9B4DCA", when: `Gusts of ${fmtWind(50, units)} or more.` },
    ...(t
      ? [
          { name: "Cold", color: "#7698E2", when: `Feels like ${fmtTemp(t.carryJacket, units)} or colder, the point where a jacket matters here.` },
          { name: "Hot", color: "#F2882B", when: `Feels like ${fmtTemp(t.hotRide, units)} or hotter, when a walk or ride gets tiring here.` },
        ]
      : []),
  ];
  return (
    <Sheet title="Your trips" onClose={onClose}>
      <div className="info-now" style={{ "--band": "#D6672C" } as React.CSSProperties}>
        <p className="info-now__advice" style={{ margin: 0 }}>
          <strong>This is a forecast, not a guarantee.</strong> It shows the weather expected around {leave} and {ret}, the times you
          usually leave and come back, based on the latest forecast.
        </p>
      </div>
      <ul className="info-bands">
        <li className="info-band" style={{ "--band": "#D6672C" } as React.CSSProperties}>
          <span className="info-dot" aria-hidden="true" />
          <div>
            <div className="info-band__top">
              <strong>It can change</strong>
            </div>
            <p>
              Forecasts get sharper as the time gets closer. Forecasto checks again every time you open it, so look just before you head out.
              Last updated {updated}.
            </p>
          </div>
        </li>
        <li className="info-band" style={{ "--band": "#D6672C" } as React.CSSProperties}>
          <span className="info-dot" aria-hidden="true" />
          <div>
            <div className="info-band__top">
              <strong>It’s for the whole hour</strong>
            </div>
            <p>Each trip uses the forecast for the hour it falls in, so leaving at 8:30 uses the forecast for 8 to 9.</p>
          </div>
        </li>
      </ul>

      <p className="info-sheet__intro" style={{ marginTop: 18 }}>
        What the labels mean
      </p>
      <ul className="info-bands">
        {labels.map((l) => (
          <li key={l.name} className="info-band" style={{ "--band": l.color } as React.CSSProperties}>
            <span className="info-dot" aria-hidden="true" />
            <div>
              <div className="info-band__top">
                <strong>{l.name}</strong>
              </div>
              <p>{l.when}</p>
            </div>
          </li>
        ))}
      </ul>
      {!t && (
        <p className="info-sheet__source">
          Cold and hot labels use local norms, so they show in the {LAUNCH_COUNTRIES.length} countries Forecasto advises in: Canada, the US,
          the UK, Australia and India.
        </p>
      )}
      <button className="btn btn--primary trips__info-edit" onClick={onEdit}>
        Change your times
      </button>
    </Sheet>
  );
}

/** The weather at the two moments the user told us about: leaving and coming back. */
export function Trips({
  w,
  work,
  workWeather,
  workFailed,
  prefs,
  place,
  units,
  h12,
  result,
  dark,
  onEdit,
}: {
  w: Weather;
  work: Place | null;
  workWeather: Weather | null;
  workFailed: boolean;
  prefs: Prefs;
  place: Place;
  units: Units;
  h12: boolean;
  result: EngineResult | null;
  dark: boolean;
  onEdit: () => void;
}) {
  const [info, setInfo] = useState(false);
  // Follow the advice's day; outside launch regions, look ahead once the trip home has passed.
  const now = nowStamp(w.utcOffsetSeconds);
  const today = stampToLocal(now).slice(0, 10);
  const date =
    result?.tripDate ??
    (shiftRunning(now, prefs)
      ? addDays(today, -1)
      : !isOvernight(prefs) && now % 1440 > minutesOf(prefs.ret) + 60
        ? addDays(today, 1)
        : today);
  const backDate = retDate(date, prefs);
  const overnight = isOvernight(prefs);
  // Night shifts span two days, so each trip says which day it is on.
  const dayName = (d: string) => (d === today ? "Today" : d === addDays(today, 1) ? "Tomorrow" : d === addDays(today, -1) ? "Yesterday" : DAY[dayOfWeek(d)]);
  const when = date === today ? "today" : "tomorrow";
  const home = returnForecast(w, workWeather);
  const atWork = home !== w; // the trip home really is using Work's forecast
  const at = (d: string, hm: string, f = w) => f.hourly.find((h) => h.time === `${d}T${hm.slice(0, 2)}:00`);
  const out = at(date, prefs.leave);
  const back = at(backDate, prefs.ret, home);
  if (!out || !back) return null;
  const usual = prefs.days.includes(dayOfWeek(date));
  const passed = (h: Hour) => localStamp(h.time) + 60 <= now;
  const updated = fmtTime(stampToLocal(nowStamp(w.utcOffsetSeconds, w.fetchedAt)), h12);
  return (
    <section className="card trips" aria-labelledby="trips-h">
      <div className="card__head">
        <h2 id="trips-h" className="card__title">
          {overnight ? "Your shift trips" : `Your trips ${when}`}
        </h2>
        <div className="trips__actions">
          <button
            className="head-info"
            onClick={() => {
              track("info_open", { metric: "trips" });
              setInfo(true);
            }}
            aria-label="How your trips forecast works"
          >
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
              <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="1.7" />
              <path d="M12 11v5.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              <circle cx="12" cy="7.6" r="1.2" fill="currentColor" />
            </svg>
          </button>
          <button className="link trips__edit" onClick={onEdit}>
            Edit
          </button>
        </div>
      </div>
      <div className="trips__list">
        <Trip label={overnight ? `Leave · ${dayName(date)}` : "Leave"} where={work ? place.name : undefined} at={`${date}T${prefs.leave}`} hour={out} forecast={w} prefs={prefs} units={units} h12={h12} country={place.countryCode} dark={dark} done={passed(out)} />
        <Trip label={overnight ? `Back · ${dayName(backDate)}` : "Come back"} where={atWork ? work?.name : work ? place.name : undefined} at={`${backDate}T${prefs.ret}`} hour={back} forecast={home} prefs={prefs} units={units} h12={h12} country={place.countryCode} dark={dark} done={passed(back)} />
      </div>
      <p className="trips__foot">
        {[modesLabel(prefs.modes), daysLabel(prefs.days)].filter(Boolean).join(" · ")}
        {!usual && ` · Not one of your usual days`}
      </p>
      {work && workFailed && <p className="trips__foot">Couldn’t load the weather at {work.name}, so the trip home uses {place.name}’s.</p>}
      {info && (
        <TripsInfo
          country={place.countryCode}
          units={units}
          updated={updated}
          leave={fmtTime(prefs.leave, h12)}
          ret={fmtTime(prefs.ret, h12)}
          onEdit={() => {
            setInfo(false);
            onEdit();
          }}
          onClose={() => setInfo(false)}
        />
      )}
    </section>
  );
}
