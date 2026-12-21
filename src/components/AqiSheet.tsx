"use client";
import { AQI_BANDS, aqiBand } from "@/lib/format";
import { Sheet } from "./Sheet";

const SCALE_MAX = 300; // the bar shows 0–300; anything above pins to the end

/** Explains the air quality index: where today sits on the scale, then every band. */
export function AqiSheet({ aqi, onClose }: { aqi: number | null; onClose: () => void }) {
  const band = aqi !== null ? aqiBand(aqi) : null;
  const pos = aqi !== null ? Math.min(aqi, SCALE_MAX) / SCALE_MAX : 0;
  return (
    <Sheet title="Air quality index" onClose={onClose}>
      {band && aqi !== null ? (
        <div className="aqi-now" style={{ "--band": band.color } as React.CSSProperties}>
          <div className="aqi-now__head">
            <span className="aqi-now__value">{Math.round(aqi)}</span>
            <span className="aqi-now__name">
              <span className="aqi-dot" aria-hidden="true" />
              {band.name}
            </span>
          </div>
          <p className="aqi-now__advice">{band.advice}</p>
          <div className="aqi-scale" role="img" aria-label={`AQI ${Math.round(aqi)} on a scale of 0 to 500`}>
            <div className="aqi-scale__bar" />
            <span className="aqi-scale__pin" style={{ left: `${pos * 100}%` }} />
            <div className="aqi-scale__ticks" aria-hidden="true">
              <span>0</span>
              <span>100</span>
              <span>200</span>
              <span>300+</span>
            </div>
          </div>
        </div>
      ) : (
        <p className="aqi-sheet__intro">Air quality isn’t available for this place right now.</p>
      )}

      <p className="aqi-sheet__intro">
        AQI turns the main air pollutants into one number from 0 to 500. Higher means more pollution and more risk to health.
      </p>

      <ul className="aqi-bands">
        {AQI_BANDS.map((b, i) => {
          const from = i === 0 ? 0 : AQI_BANDS[i - 1].max + 1;
          const current = band?.name === b.name;
          return (
            <li key={b.name} className={`aqi-band${current ? " aqi-band--now" : ""}`} style={{ "--band": b.color } as React.CSSProperties} aria-current={current ? "true" : undefined}>
              <span className="aqi-dot" aria-hidden="true" />
              <div>
                <div className="aqi-band__top">
                  <strong>
                    {b.name}
                    {current && <span className="aqi-band__tag">Now</span>}
                  </strong>
                  <span className="aqi-band__range">
                    {from}–{b.max}
                  </span>
                </div>
                <p>{b.advice}</p>
              </div>
            </li>
          );
        })}
      </ul>
      <p className="aqi-sheet__source">Uses the US EPA scale. Hourly estimates from Open-Meteo, based on the Copernicus air quality model.</p>
    </Sheet>
  );
}
