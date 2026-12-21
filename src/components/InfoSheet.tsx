"use client";
import { Sheet } from "./Sheet";

export type InfoBand = {
  name: string;
  color: string;
  advice: string;
  /** Lower bound in scale units; the band runs to the next band's `from`. */
  from: number;
  range: string;
};

export type InfoScale = { min: number; max: number; ticks: { at: number; label: string }[] };

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/** Which band a value falls in: the last band whose lower bound it reaches. */
export function bandIndex(bands: InfoBand[], v: number): number {
  let i = 0;
  bands.forEach((b, j) => {
    if (v >= b.from) i = j;
  });
  return i;
}

/** The bar's colours, one hard-edged segment per band, clipped to the scale. */
function gradient(bands: InfoBand[], s: InfoScale) {
  const at = (v: number) => `${(clamp01((v - s.min) / (s.max - s.min)) * 100).toFixed(2)}%`;
  return `linear-gradient(90deg, ${bands
    .map((b, i) => `${b.color} ${at(b.from)} ${at(bands[i + 1]?.from ?? s.max)}`)
    .join(", ")})`;
}

export function ScaleBar({
  scale,
  pos,
  label,
  background,
  children,
}: {
  scale: InfoScale;
  pos: number | null;
  label: string;
  background?: string;
  children?: React.ReactNode;
}) {
  const pct = (v: number) => `${clamp01((v - scale.min) / (scale.max - scale.min)) * 100}%`;
  return (
    <div className="info-scale" role="img" aria-label={label}>
      <div className="info-scale__bar" style={{ background }} />
      {children}
      {pos !== null && <span className="info-scale__pin" style={{ left: pct(pos) }} />}
      <div className="info-scale__ticks" aria-hidden="true">
        {scale.ticks.map((t) => (
          <span key={t.label} style={{ left: pct(t.at) }}>
            {t.label}
          </span>
        ))}
      </div>
    </div>
  );
}

/**
 * One design for every "what does this mean" sheet: today's value and what to do,
 * where it sits on a coloured scale, then every band with today's marked.
 */
export function InfoSheet({
  title,
  value,
  raw,
  bands,
  scale,
  intro,
  note,
  source,
  onClose,
}: {
  title: string;
  /** Today's value as shown (with units), or null when not available. */
  value: string | null;
  /** Today's value in scale units, used to pick the band and place the pin. */
  raw: number | null;
  bands: InfoBand[];
  scale: InfoScale;
  intro: string;
  /** Extra line under today's advice, e.g. gusts or the actual temperature. */
  note?: string;
  source?: string;
  onClose: () => void;
}) {
  const idx = raw !== null ? bandIndex(bands, raw) : null;
  const band = idx !== null ? bands[idx] : null;
  return (
    <Sheet title={title} onClose={onClose}>
      {band && value !== null && raw !== null ? (
        <div className="info-now" style={{ "--band": band.color } as React.CSSProperties}>
          <div className="info-now__head">
            <span className="info-now__value">{value}</span>
            <span className="info-now__name">
              <span className="info-dot" aria-hidden="true" />
              {band.name}
            </span>
          </div>
          <p className="info-now__advice">
            {band.advice}
            {note && (
              <>
                <br />
                <span className="info-now__note">{note}</span>
              </>
            )}
          </p>
          <ScaleBar scale={scale} pos={raw} background={gradient(bands, scale)} label={`${value}: ${band.name}`} />
        </div>
      ) : (
        <p className="info-sheet__intro">This isn’t available for this place right now.</p>
      )}

      <p className="info-sheet__intro">{intro}</p>

      <ul className="info-bands">
        {bands.map((b, i) => {
          const current = i === idx;
          return (
            <li
              key={b.name}
              className={`info-band${current ? " info-band--now" : ""}`}
              style={{ "--band": b.color } as React.CSSProperties}
              aria-current={current ? "true" : undefined}
            >
              <span className="info-dot" aria-hidden="true" />
              <div>
                <div className="info-band__top">
                  <strong>
                    {b.name}
                    {current && <span className="info-band__tag">Now</span>}
                  </strong>
                  <span className="info-band__range">{b.range}</span>
                </div>
                <p>{b.advice}</p>
              </div>
            </li>
          );
        })}
      </ul>
      {source && <p className="info-sheet__source">{source}</p>}
    </Sheet>
  );
}
