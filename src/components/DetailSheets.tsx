"use client";
import type { Units, Weather } from "@/lib/types";
import { AQI_BANDS, fmtDay, fmtTemp, fmtTime, fmtWind, minutesOf, nowStamp } from "@/lib/format";
import { fmtVisibility, visibilityNow } from "@/lib/fog";
import { InfoSheet, ScaleBar, type InfoBand } from "./InfoSheet";
import { Sheet } from "./Sheet";

export type Detail = "feels" | "humidity" | "wind" | "uv" | "aqi" | "visibility" | "sun";

const SOURCE = "Forecast data from Open-Meteo.";

/** Ranges for whole-number bands: "0–50", last one "301+". */
function intRanges(edges: number[], unit = "") {
  return edges.map((e, i) => (i < edges.length - 1 ? `${e}–${edges[i + 1] - 1}${unit}` : `${e}+${unit}`));
}

function feelsSheet(w: Weather, units: Units, onClose: () => void) {
  const c = w.current;
  const t = (v: number) => fmtTemp(v, units);
  const spec: [string, string, number, string][] = [
    ["Bitter cold", "#4F6FCB", -100, "Cover all exposed skin: frostbite can set in fast in the wind. Keep time outside short."],
    ["Freezing", "#7698E2", -10, "Warm coat, hat and gloves. Watch for ice on paths and roads."],
    ["Cold", "#A3C3EE", 0, "A warm jacket and layers. Gloves help on a bike."],
    ["Cool", "#8FD0C3", 10, "A light jacket or a sweater is enough."],
    ["Comfortable", "#5FBF80", 18, "Easy weather. Dress light."],
    ["Warm", "#F2C230", 26, "Dress light and carry water on longer trips."],
    ["Hot", "#F2882B", 32, "Go easy on hard effort outside, drink often and find shade at midday."],
    ["Extreme heat", "#E5484D", 40, "Risk of heat illness. Stay indoors at the hottest hours and check on others."],
  ];
  const bands: InfoBand[] = spec.map(([name, color, from, advice], i) => ({
    name,
    color,
    from,
    advice,
    range: i === 0 ? `Below ${t(spec[1][2])}` : i === spec.length - 1 ? `${t(from)} and up` : `${t(from)} to ${t(spec[i + 1][2])}`,
  }));
  return (
    <InfoSheet
      title="Feels like"
      value={t(c.feels)}
      raw={c.feels}
      note={`Actual temperature ${t(c.temp)}.`}
      bands={bands}
      scale={{ min: -20, max: 45, ticks: [-20, 0, 20, 40].map((at) => ({ at, label: t(at) })) }}
      intro="Feels like is how the air feels on your skin. Wind makes it feel colder than the thermometer says, and humidity makes heat feel hotter. Forecasto’s advice also allows for what’s normal where you live."
      source={SOURCE}
      onClose={onClose}
    />
  );
}

function humiditySheet(w: Weather, onClose: () => void) {
  const h = Math.round(w.current.humidity);
  const bands: InfoBand[] = [
    { name: "Dry", color: "#E8B04A", from: 0, range: "0–30%", advice: "Dry air. Skin, lips and eyes may feel dry, so drink water and use lip balm." },
    { name: "Comfortable", color: "#5FBF80", from: 30, range: "30–60%", advice: "Comfortable for most people." },
    { name: "Humid", color: "#5FA8E8", from: 60, range: "60–80%", advice: "Feels sticky when it’s warm. Sweat dries slowly, so heat feels hotter." },
    { name: "Very humid", color: "#3D6FD6", from: 80, range: "80–100%", advice: "Muggy when warm. When it’s cool, mist, fog and drizzle are more likely." },
  ];
  return (
    <InfoSheet
      title="Humidity"
      value={`${h}%`}
      raw={h}
      bands={bands}
      scale={{ min: 0, max: 100, ticks: [0, 50, 100].map((at) => ({ at, label: `${at}%` })) }}
      intro="Relative humidity is how close the air is to holding all the water vapour it can. It matters most in heat, because humid air stops sweat from cooling you down."
      source={SOURCE}
      onClose={onClose}
    />
  );
}

function visibilitySheet(w: Weather, units: Units, onClose: () => void) {
  const v = visibilityNow(w);
  const d = (m: number) => fmtVisibility(m, units);
  const bands: InfoBand[] = [
    { name: "Dense fog", color: "#4B5263", from: 0, range: `Under ${d(200)}`, advice: "Hard to see ahead. Put off the drive if you can; if not, go slowly with low beams." },
    { name: "Fog", color: "#6B7280", from: 200, range: `${d(200)} to ${d(1000)}`, advice: "Allow extra time, keep your distance and use low beams." },
    { name: "Hazy", color: "#B9A27A", from: 1000, range: `${d(1000)} to ${d(5000)}`, advice: "Far things look faded. Stay alert on fast roads." },
    { name: "Clear", color: "#5FBF80", from: 5000, range: `${d(5000)} and more`, advice: "Nothing to plan around." },
  ];
  return (
    <InfoSheet
      title="Visibility"
      value={v === null ? "Not available" : d(v)}
      raw={v ?? 10000}
      bands={bands}
      scale={{ min: 0, max: 10000, ticks: [0, 5000, 10000].map((at) => ({ at, label: at ? d(at) : "0" })) }}
      intro="Visibility is how far you can see clearly. Fog, haze, smoke and heavy rain lower it. It is a forecast figure and can differ from one road to the next."
      source={SOURCE}
      onClose={onClose}
    />
  );
}

function windSheet(w: Weather, units: Units, onClose: () => void) {
  const c = w.current;
  const mph = units.wind === "mph";
  const conv = (kmh: number) => (mph ? Math.round(kmh * 0.621371) : kmh);
  const unit = mph ? " mph" : " km/h";
  const edges = [0, 6, 20, 39, 50, 75];
  const ranges = intRanges(edges.map(conv), unit);
  const spec: [string, string, string][] = [
    ["Calm", "#8FD0C3", "Barely a breeze."],
    ["Light", "#5FBF80", "Leaves rustle. You’ll hardly notice it."],
    ["Breezy", "#F2C230", "Hair and loose clothes blow about. Riding into it is harder work."],
    ["Strong", "#F2882B", "Umbrellas are hard to use and bikes get pushed around. Allow extra time."],
    ["Gale", "#E5484D", "Hard to walk against. Avoid cycling and watch for falling branches."],
    ["Storm", "#9B4DCA", "Dangerous. Stay indoors if you can."],
  ];
  const bands: InfoBand[] = spec.map(([name, color, advice], i) => ({ name, color, advice, from: edges[i], range: ranges[i] }));
  return (
    <InfoSheet
      title="Wind"
      value={fmtWind(c.wind, units)}
      raw={c.wind}
      note={`Gusts up to ${fmtWind(c.gust, units)}.`}
      bands={bands}
      scale={{ min: 0, max: 90, ticks: [0, 30, 60, 90].map((at) => ({ at, label: `${conv(at)}${at === 90 ? "+" : ""}` })) }}
      intro="Wind speed is the steady average. Gusts are short bursts that can be much stronger, and they matter most on a bike or with an umbrella."
      source={SOURCE}
      onClose={onClose}
    />
  );
}

function uvSheet(w: Weather, onClose: () => void) {
  const today = w.daily[0];
  const uv = Math.round(w.current.uv ?? today?.uvMax ?? 0);
  const edges = [0, 3, 6, 8, 11];
  const ranges = intRanges(edges);
  const spec: [string, string, string][] = [
    ["Low", "#3DBE6B", "No protection needed for most people."],
    ["Moderate", "#F2C230", "Seek shade around midday. Use sunscreen and sunglasses if you’re out for long."],
    ["High", "#F2882B", "Sunscreen, a hat and sunglasses. Cut time in the sun from late morning to mid-afternoon."],
    ["Very high", "#E5484D", "Unprotected skin burns quickly. Avoid the midday sun, cover up and use SPF 30 or higher."],
    ["Extreme", "#9B4DCA", "Avoid the sun around midday. A shirt, hat, sunscreen and sunglasses are a must."],
  ];
  const bands: InfoBand[] = spec.map(([name, color, advice], i) => ({ name, color, advice, from: edges[i], range: ranges[i] }));
  return (
    <InfoSheet
      title="UV index"
      value={String(uv)}
      raw={uv}
      note={today ? `Peaks at ${Math.round(today.uvMax)} today.` : undefined}
      bands={bands}
      scale={{ min: 0, max: 12, ticks: [0, 3, 6, 8, 11].map((at) => ({ at, label: at === 11 ? "11+" : String(at) })) }}
      intro="The UV index measures how strongly the sun can burn your skin. It’s highest around midday, and it can be high even when it feels cool or looks cloudy."
      source={SOURCE}
      onClose={onClose}
    />
  );
}

function aqiSheet(w: Weather, onClose: () => void) {
  const aqi = w.current.aqi;
  const ranges = intRanges([0, ...AQI_BANDS.slice(0, -1).map((b) => b.max + 1)]);
  ranges[ranges.length - 1] = `${AQI_BANDS[AQI_BANDS.length - 2].max + 1}–500`;
  const bands: InfoBand[] = AQI_BANDS.map((b, i) => ({
    name: b.name,
    color: b.color,
    advice: b.advice,
    from: i === 0 ? 0 : AQI_BANDS[i - 1].max + 1,
    range: ranges[i],
  }));
  return (
    <InfoSheet
      title="Air quality index"
      value={aqi !== null ? String(Math.round(aqi)) : null}
      raw={aqi !== null ? Math.round(aqi) : null}
      bands={bands}
      scale={{ min: 0, max: 300, ticks: [0, 100, 200, 300].map((at) => ({ at, label: at === 300 ? "300+" : String(at) })) }}
      intro="AQI turns the main air pollutants into one number from 0 to 500. Higher means more pollution and more risk to health."
      source="Uses the US EPA scale. Hourly estimates from Open-Meteo, based on the Copernicus air quality model."
      onClose={onClose}
    />
  );
}

const until = (mins: number) => (mins < 60 ? `${Math.round(mins)} min` : dur(mins));
const dur = (mins: number) => `${Math.floor(mins / 60)}h ${String(Math.round(mins % 60)).padStart(2, "0")}m`;

function sunSheet(w: Weather, h12: boolean, onClose: () => void) {
  const [today, tomorrow] = w.daily;
  if (!today) return null;
  const rise = minutesOf(today.sunrise);
  const set = minutesOf(today.sunset);
  const length = set - rise;
  const now = nowStamp(w.utcOffsetSeconds) % 1440;
  const change = tomorrow ? minutesOf(tomorrow.sunset) - minutesOf(tomorrow.sunrise) - length : null;
  const status =
    now < rise
      ? `Sunrise in ${until(rise - now)}.`
      : now < set
        ? `Sunset in ${until(set - now)}. Light starts to fade about 30 minutes before.`
        : tomorrow
          ? `The sun has set. Tomorrow it rises at ${fmtTime(tomorrow.sunrise, h12)}.`
          : "The sun has set.";
  const pct = (m: number) => `${(m / 1440) * 100}%`;
  return (
    <Sheet title="Sunrise and sunset" onClose={onClose}>
      <div className="info-now" style={{ "--band": "#F6B25A" } as React.CSSProperties}>
        <div className="info-now__head">
          <span className="info-now__value">{dur(length)}</span>
          <span className="info-now__name">
            <span className="info-dot" aria-hidden="true" />
            of daylight
          </span>
        </div>
        <p className="info-now__advice">{status}</p>
        <div className="info-facts">
          <div>
            <span>Sunrise</span>
            <strong>{fmtTime(today.sunrise, h12)}</strong>
          </div>
          <div>
            <span>Sunset</span>
            <strong>{fmtTime(today.sunset, h12)}</strong>
          </div>
          {change !== null && (
            <div>
              <span>Tomorrow</span>
              <strong>
                {change === 0 ? "No change" : `${change > 0 ? "+" : "−"}${Math.abs(Math.round(change))} min`}
              </strong>
            </div>
          )}
        </div>
        <ScaleBar
          scale={{ min: 0, max: 1440, ticks: [0, 360, 720, 1080, 1440].map((at) => ({ at, label: fmtTime(at % 1440, h12, true) })) }}
          pos={now}
          background="#34406a"
          label={`Daylight from ${fmtTime(today.sunrise, h12)} to ${fmtTime(today.sunset, h12)}`}
        >
          <span className="info-scale__day" style={{ left: pct(rise), width: pct(length) }} />
        </ScaleBar>
      </div>

      <p className="info-sheet__intro">Times are local to the place you picked. Daylight runs from sunrise to sunset; it stays light for a while after the sun goes down.</p>

      <ul className="info-bands">
        {w.daily.slice(0, 7).map((d) => (
          <li key={d.date} className="info-band" style={{ "--band": "#F6B25A" } as React.CSSProperties}>
            <span className="info-dot" aria-hidden="true" />
            <div>
              <div className="info-band__top">
                <strong>{fmtDay(d.date, today.date)}</strong>
                <span className="info-band__range">{dur(minutesOf(d.sunset) - minutesOf(d.sunrise))}</span>
              </div>
              <p>
                Rises {fmtTime(d.sunrise, h12)} · Sets {fmtTime(d.sunset, h12)}
              </p>
            </div>
          </li>
        ))}
      </ul>
      <p className="info-sheet__source">{SOURCE}</p>
    </Sheet>
  );
}

export function DetailSheet({ which, w, units, h12, onClose }: { which: Detail; w: Weather; units: Units; h12: boolean; onClose: () => void }) {
  switch (which) {
    case "feels":
      return feelsSheet(w, units, onClose);
    case "humidity":
      return humiditySheet(w, onClose);
    case "wind":
      return windSheet(w, units, onClose);
    case "uv":
      return uvSheet(w, onClose);
    case "visibility":
      return visibilitySheet(w, units, onClose);
    case "aqi":
      return aqiSheet(w, onClose);
    case "sun":
      return sunSheet(w, h12, onClose);
  }
}

