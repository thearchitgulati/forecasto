"use client";
import { useState } from "react";
import type { Place, Prefs, Units } from "@/lib/types";
import { isLaunchCountry } from "@/lib/regions";
import { Sheet } from "./Sheet";
import { ModePicker, TimesPicker } from "./PrefControls";
import { PrivacyNote } from "./PrivacyNote";
import { detectPlatform, InstallInstructions, type BIPEvent } from "./Install";

function Seg<T extends string>({ value, options, onChange, label }: { value: T; options: [T, string][]; onChange: (v: T) => void; label: string }) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map(([v, l]) => (
        <button key={v} type="button" aria-pressed={value === v} onClick={() => onChange(v)}>
          {l}
        </button>
      ))}
    </div>
  );
}

export function Settings({
  place,
  prefs,
  units,
  installEvt,
  onClose,
  onPrefs,
  onUnits,
  onChangePlace,
  onReset,
}: {
  place: Place;
  prefs: Prefs;
  units: Units;
  installEvt: BIPEvent | null;
  onClose: () => void;
  onPrefs: (p: Prefs) => void;
  onUnits: (u: Units) => void;
  onChangePlace: () => void;
  onReset: () => void;
}) {
  const [privacy, setPrivacy] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const platform = detectPlatform(!!installEvt);

  return (
    <Sheet title="Settings" onClose={onClose} full>
      <div className="settings">
        <section>
          <h3>Place</h3>
          <div className="row">
            <div>
              <strong>{place.name}</strong>
              <span className="muted">{[place.admin, place.country].filter(Boolean).join(", ")}</span>
              {!isLaunchCountry(place.countryCode) && <span className="muted">Forecast only: personal advice isn’t available here yet.</span>}
            </div>
            <button className="btn btn--ghost btn--sm" onClick={onChangePlace}>
              Change
            </button>
          </div>
        </section>

        <section>
          <h3>Units</h3>
          <div className="row">
            <span>Temperature</span>
            <Seg label="Temperature unit" value={units.temp} options={[["c", "°C"], ["f", "°F"]]} onChange={(temp) => onUnits({ ...units, temp })} />
          </div>
          <div className="row">
            <span>Wind</span>
            <Seg label="Wind unit" value={units.wind} options={[["kmh", "km/h"], ["mph", "mph"]]} onChange={(wind) => onUnits({ ...units, wind })} />
          </div>
        </section>

        <section>
          <h3>About you</h3>
          <label className="field">
            <span>Name</span>
            <input
              className="input"
              value={prefs.name}
              maxLength={20}
              placeholder="First name"
              autoComplete="given-name"
              onChange={(e) => onPrefs({ ...prefs, name: e.target.value.slice(0, 20) })}
            />
          </label>
          <div className="field">
            <span>How you get around</span>
            <ModePicker value={prefs.modes} onChange={(modes) => onPrefs({ ...prefs, modes })} />
          </div>
          <div className="field">
            <span>Your usual times and days</span>
            <TimesPicker prefs={prefs} onChange={onPrefs} showDays />
          </div>
        </section>

        <section>
          <h3>App</h3>
          {platform === "native" && installEvt ? (
            <div className="row">
              <span>Install Forecasto on this device</span>
              <button className="btn btn--primary btn--sm" onClick={() => installEvt.prompt()}>
                Install app
              </button>
            </div>
          ) : platform !== "none" ? (
            <div className="row">
              <span>
                Install app: <InstallInstructions platform={platform} />
              </span>
            </div>
          ) : (
            <div className="row">
              <span className="muted">Already installed, or this browser can’t install apps.</span>
            </div>
          )}
          <div className="row">
            <span>Privacy</span>
            <button className="btn btn--ghost btn--sm" onClick={() => setPrivacy(true)}>
              Read
            </button>
          </div>
          <div className="row">
            <span>Reset my data</span>
            {confirmReset ? (
              <span className="row__actions">
                <button className="btn btn--danger btn--sm" onClick={onReset}>
                  Delete everything
                </button>
                <button className="btn btn--ghost btn--sm" onClick={() => setConfirmReset(false)}>
                  Cancel
                </button>
              </span>
            ) : (
              <button className="btn btn--ghost btn--sm" onClick={() => setConfirmReset(true)}>
                Reset
              </button>
            )}
          </div>
        </section>
        <p className="muted small">
          Weather data by{" "}
          <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">
            Open-Meteo.com
          </a>{" "}
          (CC BY 4.0). Place names ©{" "}
          <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
            OpenStreetMap
          </a>{" "}
          contributors.
        </p>
      </div>
      {privacy && <PrivacyNote onClose={() => setPrivacy(false)} />}
    </Sheet>
  );
}
