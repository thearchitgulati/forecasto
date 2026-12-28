"use client";
import { useEffect, useState } from "react";
import type { Prefs } from "@/lib/types";
import { fmtTime } from "@/lib/format";
import { track } from "@/lib/analytics";
import { store } from "@/lib/storage";
import type { AlertsApi } from "./useAlerts";

/** The opt-in card, shown under a real warning. On iPhone in Safari it explains the home-screen step first. */
export function AlertsCard({ al, prefs, plans, h12, onChooseDays }: { al: AlertsApi; prefs: Prefs; plans: number; h12: boolean; onChooseDays: () => void }) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const needsInstall = al.avail === "needs-install";
  const noDays = !prefs.days.length && !plans; // alerts only go out for usual days and plans

  useEffect(() => {
    // Once per device, so the opt-in rate counts people rather than visits.
    if (store.getCardSeen()) return;
    store.setCardSeen();
    track("alerts_card_shown", { platform: needsInstall ? "ios-browser" : "ready" });
  }, [needsInstall]);

  async function turnOn() {
    setBusy(true);
    setProblem("");
    const r = await al.enable();
    setBusy(false);
    if (r === "denied") setProblem("Notifications are blocked for Forecasto. You can allow them in your browser settings.");
    else if (r !== "on") setProblem("Couldn’t turn on alerts just now. Please try again in a moment.");
  }

  return (
    <aside className="card alerts-card" aria-labelledby="alerts-h">
      <h2 id="alerts-h" className="alerts-card__title">
        {needsInstall ? "Get alerts on your iPhone" : "Want a heads-up the evening before?"}
      </h2>
      <p className="alerts-card__text">
        {needsInstall
          ? "Add Forecasto to your home screen first: tap the Share button, then Add to Home Screen. Open it from there and you can turn on alerts."
          : noDays
            ? "Alerts go out for your usual days and plans, and none are picked yet."
            : `When tomorrow stands out, we’ll tell you the evening before, at ${fmtTime(al.alerts.evening, h12)}. Before you leave we only message if that changed.`}
      </p>
      {problem && (
        <p className="alerts-card__problem" role="alert">
          {problem}
        </p>
      )}
      <div className="alerts-card__actions">
        {!needsInstall && noDays && (
          <button className="btn btn--primary btn--sm" onClick={onChooseDays}>
            Choose days
          </button>
        )}
        {!needsInstall && !noDays && (
          <button className="btn btn--primary btn--sm" onClick={turnOn} disabled={busy}>
            {busy ? "Turning on…" : "Turn on alerts"}
          </button>
        )}
        <button className="btn btn--ghost btn--sm" onClick={al.snooze}>
          Not now
        </button>
      </div>
    </aside>
  );
}

/** Told once to people who had alerts on before they moved to the evening before. */
export function AlertsNews({ al, h12, onSettings }: { al: AlertsApi; h12: boolean; onSettings: () => void }) {
  // Read once: turning alerts on for the first time today mustn't bring this up.
  const [show, setShow] = useState(() => store.getAlerts().on && !store.getEveningSeen());
  useEffect(() => {
    store.setEveningSeen();
  }, []);
  if (!show || !al.alerts.on) return null;
  return (
    <aside className="card alerts-card" aria-labelledby="alerts-news-h">
      <h2 id="alerts-news-h" className="alerts-card__title">
        Alerts now come the evening before
      </h2>
      <p className="alerts-card__text">
        At {fmtTime(al.alerts.evening, h12)}, and only when tomorrow stands out. Before a trip we message only if that changed.
      </p>
      <div className="alerts-card__actions">
        <button className="btn btn--primary btn--sm" onClick={() => setShow(false)}>
          Got it
        </button>
        <button className="btn btn--ghost btn--sm" onClick={onSettings}>
          Change the time
        </button>
      </div>
    </aside>
  );
}

/** Shown when the app was opened from an alert: one tap to say whether it was useful (the only way to rate on iPhone). */
export function AlertRating() {
  const [trip] = useState<"evening" | "leave" | "ret" | null>(() => {
    const t = new URLSearchParams(location.search).get("alert");
    return t === "evening" || t === "leave" || t === "ret" ? t : null;
  });
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (trip) history.replaceState(null, "", location.pathname);
  }, [trip]);
  if (!trip) return null;
  return (
    <aside className="card alert-rate" aria-label="Rate this alert">
      {done ? (
        <p className="alert-rate__text">Thanks, that helps us get it right.</p>
      ) : (
        <>
          <p className="alert-rate__text">Was that alert useful?</p>
          <div className="alerts-card__actions">
            {(["useful", "not_useful"] as const).map((r) => (
              <button
                key={r}
                className="btn btn--ghost btn--sm"
                onClick={() => {
                  track("alert_rated", { result: r, trip });
                  setDone(true);
                }}
              >
                {r === "useful" ? "Useful" : "Not useful"}
              </button>
            ))}
          </div>
        </>
      )}
    </aside>
  );
}
