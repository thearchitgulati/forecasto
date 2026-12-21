"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { store, type AlertPrefs } from "@/lib/storage";
import { track } from "@/lib/analytics";
import { availability, currentSubscription, serverKey, syncAlerts, turnOff, turnOn, type Availability, type SyncContext } from "@/lib/push";

export type AlertsApi = {
  /** The server has alerts configured. Until it does, no alert UI shows anywhere. */
  enabled: boolean;
  avail: Availability;
  alerts: AlertPrefs;
  change: (patch: Partial<AlertPrefs>) => void;
  enable: () => Promise<"on" | "denied" | "unavailable" | "error">;
  disable: () => Promise<void>;
  snooze: () => void;
  /** Whether to offer the opt-in card now. */
  offer: boolean;
};

/** Holds the user's alert settings and keeps the server's record in step with the app's place, times, units and settings. */
type Ctx = Omit<SyncContext, "alerts" | "place" | "offset"> & { place: SyncContext["place"] | null; offset: number | null };

export function useAlerts(ctx: Ctx): AlertsApi {
  const [alerts, setAlertsState] = useState<AlertPrefs>(() => store.getAlerts());
  const [enabled, setEnabled] = useState(false);
  const [avail, setAvail] = useState<Availability>("unsupported");
  const [openedAt] = useState(() => Date.now()); // render must stay pure, so the snooze is compared with when the app opened

  useEffect(() => {
    let live = true;
    // Soak mode: opening the app once with ?alerts=beta turns alerts on for this browser.
    const q = new URLSearchParams(location.search);
    if (q.get("alerts") === "beta") {
      store.setBeta();
      history.replaceState(null, "", location.pathname);
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setAvail(availability());
    serverKey().then((k) => live && setEnabled(!!k));
    return () => {
      live = false;
    };
  }, []);

  const save = useCallback((next: AlertPrefs) => {
    setAlertsState(next);
    store.setAlerts(next);
  }, []);

  const latest = useRef<{ ctx: Ctx; alerts: AlertPrefs }>({ ctx, alerts });
  useEffect(() => {
    latest.current = { ctx, alerts };
  });

  // Keep the server's record current while alerts are on. If the browser's permission or subscription is gone, switch off.
  const sig = JSON.stringify([ctx.place, ctx.prefs, ctx.units, ctx.h12, ctx.offset, alerts]);
  useEffect(() => {
    if (!alerts.on || !enabled || !ctx.place || ctx.offset === null) return;
    const t = setTimeout(async () => {
      const sub = availability() === "ready" && Notification.permission === "granted" ? await currentSubscription() : null;
      if (!sub) {
        const cur = latest.current;
        save({ ...cur.alerts, on: false });
        return;
      }
      const c = latest.current.ctx;
      if (c.place && c.offset !== null) await syncAlerts(sub, { ...c, place: c.place, offset: c.offset, alerts: latest.current.alerts }).catch(() => {});
    }, 800);
    return () => clearTimeout(t);
    // sig covers every input; the rest are stable.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig, enabled]);

  const enable = useCallback(async () => {
    track("alerts_turn_on_tap");
    const c = latest.current.ctx;
    if (!c.place || c.offset === null) return "error";
    const r = await turnOn({ ...c, place: c.place, offset: c.offset, alerts: { ...latest.current.alerts, on: true } });
    if (r === "on") {
      save({ ...latest.current.alerts, on: true });
      track("alerts_permission", { result: "granted" });
      track("alerts_enabled", { lead: latest.current.alerts.lead });
    } else if (r === "denied") {
      track("alerts_permission", { result: "denied" });
      setAvail("denied");
    }
    return r;
  }, [save]);

  const disable = useCallback(async () => {
    await turnOff();
    save({ ...latest.current.alerts, on: false });
    track("alerts_disabled");
  }, [save]);

  const snooze = useCallback(() => save({ ...latest.current.alerts, snoozedUntil: Date.now() + 14 * 86400_000 }), [save]);
  const change = useCallback((patch: Partial<AlertPrefs>) => save({ ...latest.current.alerts, ...patch }), [save]);

  const offer = enabled && !alerts.on && (avail === "ready" || avail === "needs-install") && openedAt > alerts.snoozedUntil;
  return { enabled, avail, alerts, change, enable, disable, snooze, offer };
}
