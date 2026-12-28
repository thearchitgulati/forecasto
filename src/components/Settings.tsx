"use client";
import { useState } from "react";
import { sendTest } from "@/lib/push";
import type { Place, Prefs, Units } from "@/lib/types";
import { isLaunchCountry } from "@/lib/regions";
import { Sheet } from "./Sheet";
import { ActivityPicker } from "./ActivityCard";
import type { ActivityPrefs } from "@/lib/activities";
import { ModePicker, SensitivityPicker, TimesPicker } from "./PrefControls";
import { PrivacyNote } from "./PrivacyNote";
import { detectPlatform, InstallInstructions, type BIPEvent } from "./Install";
import type { AlertsApi } from "./useAlerts";
import { LEADS } from "@/lib/alerts";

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

function AlertsSection({ al, prefs, plans }: { al: AlertsApi; prefs: Prefs; plans: number }) {
  const { alerts, avail } = al;
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const onOff = (v: boolean): "on" | "off" => (v ? "on" : "off");
  const commute = prefs.commute !== false;
  // Something to send about: a usual travel day, or a plan.
  const some = (commute && prefs.days.length > 0) || plans > 0;
  const test = async () => {
    setBusy(true);
    setMsg("");
    const r = await sendTest();
    setBusy(false);
    if (r === "expired") return setMsg("This device’s alert setup has expired. Turn alerts off and on again.");
    setMsg(r === "sent" ? "Sent. It should appear in a few seconds. If it doesn’t, check that notifications are allowed for Forecasto and Focus or Do Not Disturb is off." : "Couldn’t send a test just now. Please try again in a minute.");
  };
  return (
    <section>
      <h3>Alerts</h3>
      {!alerts.on ? (
        <>
          <div className="row">
            <span>A heads-up the evening before, only when tomorrow stands out</span>
            {avail === "ready" && some && (
              <button
                className="btn btn--primary btn--sm"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  setMsg("");
                  const r = await al.enable();
                  setBusy(false);
                  if (r === "denied") setMsg("Notifications are blocked. Allow them for Forecasto in your browser settings, then try again.");
                  else if (r !== "on") setMsg("Couldn’t turn on alerts just now. Please try again in a moment.");
                }}
              >
                {busy ? "Turning on…" : "Turn on"}
              </button>
            )}
          </div>
          {!some && <p className="muted small">{commute ? "Alerts go out on your usual days. Pick at least one day above, or add a plan, to turn them on." : "Add a plan to turn alerts on."}</p>}
          {avail === "denied" && <p className="muted small">Notifications are blocked. Allow them for Forecasto in your browser settings to turn alerts on.</p>}
          {avail === "needs-install" && <p className="muted small">On iPhone, add Forecasto to your home screen first (Share, then Add to Home Screen), then open it from there.</p>}
          {avail === "unsupported" && <p className="muted small">This browser can’t show alerts.</p>}
          {msg && (
            <p className="muted small" role="alert">
              {msg}
            </p>
          )}
        </>
      ) : (
        <>
          {!some && <p className="muted small">No alerts will be sent: {commute ? "pick at least one day above, or add a plan." : "add a plan."}</p>}
          <label className="row">
            <span>Evening message about tomorrow</span>
            <input type="time" value={alerts.evening} onChange={(e) => e.target.value && al.change({ evening: e.target.value })} />
          </label>
          {commute && (
            <>
              <div className="row">
                <span>If it changes before you leave ({prefs.leave})</span>
                <Seg label="Alert before you leave" value={onOff(alerts.trips.leave)} options={[["on", "On"], ["off", "Off"]]} onChange={(v) => al.change({ trips: { ...alerts.trips, leave: v === "on" } })} />
              </div>
              <div className="row">
                <span>If it changes before you head home ({prefs.ret})</span>
                <Seg label="Alert before you head home" value={onOff(alerts.trips.ret)} options={[["on", "On"], ["off", "Off"]]} onChange={(v) => al.change({ trips: { ...alerts.trips, ret: v === "on" } })} />
              </div>
              <div className="row">
                <span>How early for changes</span>
                <Seg
                  label="How early to alert"
                  value={String(alerts.lead)}
                  options={LEADS.map((l) => [String(l), `${l} min`] as [string, string])}
                  onChange={(v) => al.change({ lead: Number(v) as (typeof LEADS)[number] })}
                />
              </div>
            </>
          )}
          {prefs.name.trim() && (
            <div className="row">
              <span>Use my name in alerts</span>
              <Seg label="Use my name in alerts" value={onOff(alerts.useName)} options={[["on", "On"], ["off", "Off"]]} onChange={(v) => al.change({ useName: v === "on" })} />
            </div>
          )}
          <p className="muted small">We keep your rounded home and work areas, schedule and settings on our server to send these. Never your movements.</p>
          <div className="row">
            <span>Check that alerts reach you</span>
            <button className="btn btn--ghost btn--sm" disabled={busy} onClick={test}>
              Send test alert
            </button>
          </div>
          {msg && (
            <p className="muted small" role="status">
              {msg}
            </p>
          )}
          <div className="row">
            <span>Turn off and delete my alert data</span>
            <button className="btn btn--ghost btn--sm" disabled={busy} onClick={async () => { setBusy(true); setMsg(""); const ok = await al.disable(); setBusy(false); if (!ok) setMsg("Couldn’t delete your alert record just now, so alerts are still on. Please try again in a minute."); }}>
              {busy ? "Deleting…" : "Turn off"}
            </button>
          </div>
        </>
      )}
    </section>
  );
}

export function Settings({
  place,
  prefs,
  units,
  installEvt,
  al,
  onClose,
  onPrefs,
  onUnits,
  onChangePlace,
  work,
  workElsewhere,
  onChangeWork,
  onRemoveWork,
  onReset,
  activities,
  onActivities,
  plans,
}: {
  plans: number;
  activities: ActivityPrefs;
  onActivities: (a: ActivityPrefs) => void;
  work: Place | null;
  workElsewhere: boolean;
  onChangeWork: () => void;
  onRemoveWork: () => void;
  place: Place;
  prefs: Prefs;
  units: Units;
  installEvt: BIPEvent | null;
  al: AlertsApi;
  onClose: () => void;
  onPrefs: (p: Prefs) => void;
  onUnits: (u: Units) => void;
  onChangePlace: () => void;
  /** False when the alert record could not be deleted, so nothing was reset. */
  onReset: () => Promise<boolean>;
}) {
  const [privacy, setPrivacy] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetFailed, setResetFailed] = useState(false);
  const platform = detectPlatform(!!installEvt);

  return (
    <Sheet title="Settings" onClose={onClose} full>
      <div className="settings">
        <section className="places">
          <h3>Places</h3>
          <div className="row">
            <div>
              <span className="muted">Home</span>
              <strong>{place.name}</strong>
              <span className="muted">{[place.admin, place.country].filter(Boolean).join(", ")}</span>
              {!isLaunchCountry(place.countryCode) && <span className="muted">Forecast only: personal advice isn’t available here yet.</span>}
            </div>
            <button className="btn btn--ghost btn--sm" onClick={onChangePlace}>
              Change
            </button>
          </div>
          <div className="row">
            <div>
              <span className="muted">Work</span>
              <strong>{work ? work.name : "Not added"}</strong>
              {work && <span className="muted">{[work.admin, work.country].filter(Boolean).join(", ")}</span>}
              {!work && <span className="muted">The trip home can use the weather there.</span>}
              {workElsewhere && <span className="muted">Work is in another time zone, so your trip home still uses Home’s weather.</span>}
            </div>
            <span className="row__actions">
              <button className="btn btn--ghost btn--sm" onClick={onChangeWork}>
                {work ? "Change" : "Add"}
              </button>
              {work && (
                <button className="btn btn--ghost btn--sm" onClick={onRemoveWork}>
                  Remove
                </button>
              )}
            </span>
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
            <span>What bothers you? Warnings start sooner for these.</span>
            <SensitivityPicker value={prefs.sensitive ?? []} onChange={(sensitive) => onPrefs({ ...prefs, sensitive })} />
          </div>
          <div className="field">
            <span>Do you travel at set times?</span>
            <Seg label="Travel at set times" value={prefs.commute === false ? "no" : "yes"} options={[["yes", "Yes"], ["no", "No"]]} onChange={(v) => onPrefs({ ...prefs, commute: v === "yes" })} />
          </div>
          {prefs.commute !== false && (
            <div className="field">
              <span>Your usual times and days</span>
              <TimesPicker prefs={prefs} onChange={onPrefs} showDays />
            </div>
          )}
        </section>

        {isLaunchCountry(place.countryCode) && (
          <section>
            <h3>Activities</h3>
            <p className="muted small">Pick when you usually go to see the best time. Morning is 5 to 9, midday 11 to 2, evening 5 to 9.</p>
            <ActivityPicker value={activities} onChange={onActivities} />
          </section>
        )}

        {al.enabled && <AlertsSection al={al} prefs={prefs} plans={plans} />}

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
                <button className="btn btn--danger btn--sm" onClick={async () => { setResetFailed(false); setResetFailed(!(await onReset())); }}>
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
          {resetFailed && (
            <p className="muted small" role="alert">
              Couldn’t delete your alert record just now, so nothing was reset. Please try again in a minute.
            </p>
          )}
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
