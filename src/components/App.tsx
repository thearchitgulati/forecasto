"use client";
import { countDay } from "@/lib/usage";
import { Missed } from "./Missed";
import { nextDate, planHeadline, readPlan, type Plan, type PlanKind } from "@/lib/plans";
import { PlansCard, PlansSheet, type PlanRow } from "./Plans";
import { changeNote, remember, type Seen } from "@/lib/changes";
import { outing, rainLine, swingLine } from "@/lib/windows";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Place, Prefs, Units, Weather } from "@/lib/types";
import { evaluate, returnForecast, DEFAULT_PREFS } from "@/lib/engine";
import { brief, notable, withRain } from "@/lib/notable";
import { retDate } from "@/lib/shift";
import type { Usual } from "./Hero";
import { defaultUnits, thresholdsFor, uses12h } from "@/lib/regions";
import { isDarkSky, skyKind } from "@/lib/conditions";
import { fmtTemp, fmtTime, localStamp, nowStamp, stampToLocal } from "@/lib/format";
import { comingUp, comingUpGrouped } from "@/lib/comingup";
import { store } from "@/lib/storage";
import { ACTIVITIES, hasActivities, suggest, type ActivityPrefs } from "@/lib/activities";
import { isLaunchCountry } from "@/lib/regions";
import { dayOfWeek } from "@/lib/format";
import { AskButton, AskSheet } from "./AskSheet";
import { ActivityCard, ActivityOffer, ActivitySheet } from "./ActivityCard";
import { isStandalone, track } from "@/lib/analytics";
import { Sky } from "./Sky";
import { Onboarding } from "./Onboarding";
import { Hero, leadComing } from "./Hero";
import { Trips } from "./Trips";
import { BrandLockup } from "./BrandMark";
import { TimeAgo } from "./TimeAgo";
import { AlertRating, AlertsCard, AlertsNews } from "./AlertsCard";
import { useAlerts } from "./useAlerts";
import { SeasonCard } from "./SeasonCard";
import { useWorkForecast } from "./useWorkForecast";
import { WorkCard } from "./WorkCard";
import { Daily, Hourly, ComingUp, Tiles } from "./Forecast";
import { Settings } from "./Settings";
import { PlaceSheet } from "./PlaceSheet";
import { InstallPrompt, useInstall } from "./Install";

type Status = "idle" | "loading" | "refreshing" | "ok" | "error" | "offline";
const STALE_MS = 15 * 60_000;

const WEEKDAY = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

type Boot = { place: Place | null; prefs: Prefs; units: Units | null; onboarded: boolean; weather: Weather | null };

function readBoot(): Boot {
  const place = store.getPlace();
  return {
    place,
    prefs: store.getPrefs(),
    units: store.getUnits(),
    onboarded: store.isOnboarded(),
    weather: place ? store.getWeather(place) : null,
  };
}

export default function App() {
  const [boot, setBoot] = useState<Boot | null>(null);
  useEffect(() => {
    // Storage is only readable in the browser; render the splash until then.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setBoot(readBoot());
  }, []);
  if (!boot) return <Splash />;
  return <Main boot={boot} />;
}

function Splash() {
  return (
    <div className="splash">
      <Sky kind="clear-day" />
      <main className="splash__logo">
        <BrandLockup size={40} />
      </main>
    </div>
  );
}

function Main({ boot }: { boot: Boot }) {
  const [place, setPlaceState] = useState<Place | null>(boot.place);
  const [prefs, setPrefsState] = useState<Prefs>(boot.prefs);
  const [manualUnits, setManualUnits] = useState<Units | null>(boot.units);
  const [onboarded, setOnboarded] = useState(boot.onboarded && !!boot.place);
  const [weather, setWeather] = useState<Weather | null>(boot.weather);
  const [status, setStatus] = useState<Status>(
    !boot.weather ? "loading" : Date.now() - boot.weather.fetchedAt < STALE_MS ? "ok" : "refreshing",
  );
  const [sheet, setSheet] = useState<"none" | "settings" | "place" | "work" | "activities" | "ask" | "plans">("none");
  const [plans, setPlansState] = useState<Plan[]>(() => (typeof window === "undefined" ? [] : store.getPlans()));
  // Without set travel times there are no trips: every screen reads the day as an ordinary one.
  const effective = useMemo(() => (prefs.commute === false ? { ...prefs, days: [] } : prefs), [prefs]);
  const [work, setWorkState] = useState<Place | null>(() => store.getWork());
  const [workDismissed, setWorkDismissed] = useState(() => store.getWorkDismissed());
  const [activities, setActivitiesState] = useState<ActivityPrefs>(() => store.getActivities());
  const [activitiesDismissed, setActivitiesDismissed] = useState(() => store.getActivitiesDismissed());
  const [tick, setTick] = useState(0);
  const inflight = useRef<AbortController | null>(null);
  const { evt, setEvt } = useInstall();

  const units: Units = manualUnits ?? defaultUnits(place?.countryCode);
  const h12 = uses12h(place?.countryCode);
  const workForecast = useWorkForecast(work, weather?.fetchedAt ?? null);
  const al = useAlerts({ place, work, prefs: effective, plans, units, h12, offset: weather ? weather.utcOffsetSeconds : null });

  // Callers set the "loading"/"refreshing" status; load only reports the outcome.
  const load = useCallback(async (p: Place, manual = false) => {
    inflight.current?.abort();
    const c = new AbortController();
    inflight.current = c;
    try {
      const started = Date.now();
      const res = await fetch(`/api/weather?lat=${p.lat}&lon=${p.lon}${manual ? "&fresh=1" : ""}`, {
        signal: AbortSignal.any([c.signal, AbortSignal.timeout(9000)]),
        ...(manual ? { cache: "no-store" as const } : {}),
      });
      if (!res.ok) throw new Error("bad status");
      const data = (await res.json()) as Weather;
      if (!data?.hourly?.length || !data.current) throw new Error("bad data");
      // Keep the spinner up long enough to see, so a tap always feels acknowledged.
      if (manual) await new Promise((r) => setTimeout(r, Math.max(0, 700 - (Date.now() - started))));
      if (c.signal.aborted) return;
      setWeather(data);
      store.setWeather(p, data);
      setStatus("ok");
    } catch (e) {
      if (c.signal.aborted && (e as Error).name === "AbortError") return;
      setStatus(navigator.onLine ? "error" : "offline");
    }
  }, []);

  // First load, and refresh when stale or when the app comes back to the front.
  useEffect(() => {
    if (!place) return;
    const fresh = weather && Date.now() - weather.fetchedAt < STALE_MS;
    // load() only sets state after its fetch resolves.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (!fresh) load(place);
    const onVis = () => {
      if (document.visibilityState !== "visible") return;
      setTick((t) => t + 1);
      const w = store.getWeather(place);
      if (!w || Date.now() - w.fetchedAt > STALE_MS) refresh(place, true);
    };
    const onOnline = () => refresh(place, true);
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("online", onOnline);
    const t = setInterval(() => setTick((x) => x + 1), 60_000);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("online", onOnline);
      clearInterval(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [place, load]);

  function refresh(p: Place, quiet: boolean, manual = false) {
    setStatus(quiet ? "refreshing" : "loading");
    load(p, manual);
  }

  const setPlace = (p: Place) => {
    setPlaceState(p);
    store.setPlace(p);
    const cached = store.getWeather(p);
    setWeather(cached);
    setStatus(cached ? "refreshing" : "loading");
  };
  const setWork = (p: Place | null) => {
    setWorkState(p);
    store.setWork(p);
    track(p ? "work_added" : "work_removed");
  };
  const setActivities = (next: ActivityPrefs) => {
    for (const a of ACTIVITIES) {
      const had = !!activities[a.id]?.length;
      const has = !!next[a.id]?.length;
      if (had !== has) track(has ? "activity_added" : "activity_removed", { ids: a.id });
    }
    setActivitiesState(next);
    store.setActivities(next);
  };
  const setPrefs = (p: Prefs) => {
    setPrefsState(p);
    store.setPrefs(p);
  };
  const setUnits = (u: Units) => {
    setManualUnits(u);
    store.setUnits(u);
    track("units_changed", { units: `${u.temp}-${u.wind}` });
  };

  const result = useMemo(
    () => (weather && place ? evaluate(weather, effective, place.countryCode, units, h12, Date.now(), workForecast.data) : null),
    // tick re-evaluates as the clock moves on
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [weather, workForecast.data, place, effective, units.temp, units.wind, h12, tick],
  );

  // Show only what stands out: an everyday cold or smoggy morning isn't announced as news.
  const brieflyFor = (): { result: typeof result; usual: Usual; said: string[]; seen: { key: string; now: Seen & { ahead: string[] } } | null } => {
    const none = { result, usual: { trips: "", air: null }, said: [] as string[], seen: null };
    if (!result || !weather || !place) return none;
    const now = nowStamp(weather.utcOffsetSeconds);
    const all = { ...DEFAULT_PREFS, ...effective };
    if (!all.modes.length) all.modes = DEFAULT_PREFS.modes;
    const rules = thresholdsFor(place.countryCode, all.sensitive)!;
    const hours = outing(weather, all, result.tripDate, workForecast.data, now);
    const rainText = rainLine(hours, rules, h12);
    const list = withRain(notable(weather, all, place.countryCode, units, h12, result.tripDate, workForecast.data, now), rainText);
    // For "what changed": the whole day, passed trips included, so time moving on isn't a change.
    const today = stampToLocal(now).slice(0, 10);
    const seen = {
      key: `${place.lat.toFixed(2)},${place.lon.toFixed(2)}:${result.tripDate}`,
      now: {
        at: weather.fetchedAt,
        ahead: list.map((n) => n.kind as string),
        today,
        hour: Math.floor((now % 1440) / 60),
        kinds: notable(weather, all, place.countryCode, units, h12, result.tripDate, workForecast.data).map((n) => n.kind as string),
        rain: Math.max(0, ...outing(weather, all, result.tripDate, workForecast.data).map((h) => h.pop)),
      },
    };
    const trips = result.commuteDay
      ? [
          { f: weather, date: result.tripDate, hm: all.leave },
          { f: returnForecast(weather, workForecast.data), date: retDate(result.tripDate, all), hm: all.ret },
        ].flatMap(({ f, date, hm }) => f.hourly.filter((h) => h.time === `${date}T${hm.slice(0, 2)}:00` && localStamp(h.time) + 60 > now).map((h) => ({ h, hm })))
      : [];
    const limit = thresholdsFor(place.countryCode, all.sensitive)?.aqi ?? 151;
    const worst = Math.max(0, ...trips.map((x) => x.h.aqi ?? 0));
    const swing = swingLine(hours, rules, h12);
    const rain = rainText ? ` ${rainText}` : "";
    const feels = trips.length ? `Feels like ${trips.map((x) => `${fmtTemp(x.h.feels, units)} at ${fmtTime(x.hm, h12)}`).join(" and ")}.` : "";
    const recs = brief(result, list, units, h12);
    // Rain that isn't news in itself still gets its times, after whatever leads.
    if (recs[0] && rainText && !list.some((n) => n.windowed)) recs[0] = { ...recs[0], detail: `${recs[0].detail}${/rain/i.test(recs[0].detail) ? "" : rain}` };
    return {
      said: list.slice(0, 3).map((n) => n.kind as string),
      seen,
      result: { ...result, recommendations: recs },
      usual: {
        trips: trips.length ? `${swing ?? feels}${rain}` : "",
        air: worst >= limit ? worst : null,
      },
    };
  };
  const shown = brieflyFor();
  const change = shown.seen ? changeNote(store.getSeen(shown.seen.key), shown.seen.now) : null;
  const seenKey = shown.seen ? `${shown.seen.key}|${shown.seen.now.kinds.join()}|${shown.seen.now.rain}|${shown.seen.now.at}` : "";
  useEffect(() => {
    if (shown.seen) store.setSeen(shown.seen.key, remember(store.getSeen(shown.seen.key), shown.seen.now), shown.seen.now.today);
    // `seenKey` stands for everything in `shown.seen`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seenKey]);

  const coming = weather && place ? comingUp(weather, place.countryCode, units, h12, nowStamp(weather.utcOffsetSeconds), prefs.sensitive) : [];
  // Leave out what the headline has already said.
  const led = shown.result && !shown.result.recommendations.length ? leadComing(coming) : undefined;
  const comingList = (weather && place ? comingUpGrouped(weather, place.countryCode, units, h12, nowStamp(weather.utcOffsetSeconds), prefs.sensitive) : []).filter(
    (c) => c.when.includes(" ") || !(c.date === led?.date || (c.date === shown.result?.tripDate && c.kinds.every((k) => shown.said.includes(k)))),
  );

  const placeNow = weather ? nowStamp(weather.utcOffsetSeconds) : 0;
  const today = weather ? stampToLocal(placeNow).slice(0, 10) : "";
  // A one-off that has been and gone drops out.
  const livePlans = plans.filter((p) => !p.date || !today || p.date >= today);
  // Each plan's next day, judged.
  const planRows: PlanRow[] =
    weather && place
      ? livePlans
          .flatMap((plan) => {
            const date = nextDate(plan, placeNow);
            if (!date) return [];
            const read = readPlan(weather, plan, date, { country: place.countryCode, units, h12, sensitive: prefs.sensitive }, placeNow);
            const away = Math.round((localStamp(`${date}T00:00`) - localStamp(`${today}T00:00`)) / 1440);
            const when = away === 0 ? "Today" : away === 1 ? "Tomorrow" : away < 7 ? WEEKDAY[dayOfWeek(date)] : `${WEEKDAY[dayOfWeek(date)]} ${Number(date.slice(8))}`;
            // Days out, the forecast is less sure.
            return [{ plan, date, when, read: read && away >= 2 && read.bad ? { ...read, text: `${read.text} May change.` } : read }];
          })
          .sort((a, b) => a.date.localeCompare(b.date))
      : [];
  const soon = planRows.find((r) => r.read?.bad && (r.when === "Today" || r.when === "Tomorrow"));
  const planLead = soon?.read ? planHeadline(soon.read, soon.when.toLowerCase()) : null;
  const setPlans = (next: Plan[], added?: PlanKind) => {
    setPlansState(next);
    store.setPlans(next);
    if (added) track("plan_added", { ids: added });
  };

  const suggestions = weather && place ? suggest(weather, activities, place.countryCode, units, h12, placeNow, prefs.sensitive) : [];

  // Analytics: one app_open per session, and what the hero showed.
  const opened = useRef(false);
  const lastShown = useRef("");
  useEffect(() => {
    if (!weather || !place || !onboarded) return;
    if (!opened.current) {
      opened.current = true;
      const { returning } = store.firstOpenToday();
      const counted = countDay(store.getUsage(), new Date().toISOString().slice(0, 10), returning);
      if (counted) {
        store.setUsage(counted.usage);
        track("day_active", { result: counted.band, ids: store.getAlerts().on ? "alerts_on" : "alerts_off" });
        if (counted.kept) track("kept");
      }
      track("app_open", { mode: isStandalone() ? "installed" : "browser", region: place.countryCode, visit: returning ? "returning" : "new" });
      const day = stampToLocal(nowStamp(weather.utcOffsetSeconds)).slice(0, 10);
      if (hasActivities(store.getActivities()) && !prefs.days.includes(dayOfWeek(day))) track("activity_dayoff_open");
    }
    if (!result) return;
    const sig = `${result.targetDate}:${(shown.result?.recommendations ?? []).map((r) => r.id).join(",")}`;
    if (sig === lastShown.current) return;
    lastShown.current = sig;
    if ((shown.result?.recommendations ?? []).length)
      track("recommendation_shown", { ids: (shown.result?.recommendations ?? []).map((r) => r.id).join(","), count: (shown.result?.recommendations ?? []).length });
    else track("all_clear_shown");
    // `shown` follows from these.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [weather, place, onboarded, result, prefs.days]);

  if (!onboarded || !place) {
    return (
      <Onboarding
        initialPrefs={store.hasPrefs() ? prefs : DEFAULT_PREFS}
        onPlace={(p) => {
          setPlace(p);
        }}
        onDone={(p) => {
          setPrefs(p);
          store.setOnboarded();
          setOnboarded(true);
        }}
      />
    );
  }

  // Only read once the weather is on screen, which is always in the browser.
  const wide = typeof window !== "undefined" && window.matchMedia("(min-width: 1024px)").matches;

  const sky = weather ? skyKind(weather.current.code, weather.current.isDay, weather.current.feels, weather.current.aqi) : "clear-day";
  const updated = weather ? fmtTime(stampToLocal(nowStamp(weather.utcOffsetSeconds, weather.fetchedAt)), h12) : "";


  return (
    <div className={`home sky-${sky}`}>
      <Sky kind={sky} className="home__sky" />
      {weather ? (
        <>
          <div className="home__hero">
            <Hero
              w={weather}
              place={place}
              units={units}
              name={prefs.name.trim()}
              result={shown.result}
              coming={coming}
              usual={shown.usual}
              change={change}
              planLead={planLead}
              onPlace={() => setSheet("place")}
              onSettings={() => setSheet("settings")}
              onRefresh={() => {
                track("refresh_tap");
                refresh(place, true, true);
              }}
              busy={status === "loading" || status === "refreshing"}
              updated={updated}
            />
          </div>
          <main className="home__sheet">
            <AlertRating />
            <AlertsNews al={al} h12={h12} onSettings={() => setSheet("settings")} />
            {(status === "error" || status === "offline") && (
              <div className="notice" role="alert">
                <span>
                  {status === "offline" ? `You’re offline. Showing weather from ${updated}.` : `Couldn’t refresh. Showing weather from ${updated}.`}
                </span>
                <button className="btn btn--ghost btn--sm" onClick={() => refresh(place, true)}>
                  Try again
                </button>
              </div>
            )}
            {prefs.commute !== false && (
              <Trips
                w={weather}
                work={work}
                workWeather={workForecast.data}
                workFailed={workForecast.failed}
                prefs={effective}
                place={place}
                units={units}
                h12={h12}
                result={result}
                dark={isDarkSky(sky)}
                onEdit={() => setSheet("settings")}
              />
            )}
            {isLaunchCountry(place.countryCode) && <PlansCard rows={planRows} onEdit={() => setSheet("plans")} />}
            <ComingUp items={comingList} />
            <ActivityCard items={suggestions} date={today} onEdit={() => setSheet("activities")} />
            {al.offer && !!(shown.result?.recommendations.length || plans.length) && <AlertsCard al={al} prefs={effective} plans={plans.length} h12={h12} onChooseDays={() => setSheet("settings")} />}
            <SeasonCard place={place} weather={weather} />
            {prefs.commute !== false && !work && !workDismissed && !(al.offer && shown.result?.recommendations.length) && (
              <WorkCard
                onAdd={() => setSheet("work")}
                onDismiss={() => {
                  store.dismissWork();
                  setWorkDismissed(true);
                }}
              />
            )}
            {isLaunchCountry(place.countryCode) && !hasActivities(activities) && !activitiesDismissed && !(al.offer && shown.result?.recommendations.length) && !(!work && !workDismissed) && (
              <ActivityOffer
                onAdd={() => setSheet("activities")}
                onDismiss={() => {
                  store.dismissActivities();
                  setActivitiesDismissed(true);
                }}
              />
            )}
            <Hourly w={weather} units={units} h12={h12} dark={isDarkSky(sky)} />
            {/* The rest is there when wanted, out of the way when not. */}
            <details className="more" open={wide}>
              <summary>More detail</summary>
              <div className="more__body">
                <Tiles w={weather} units={units} h12={h12} country={place.countryCode ?? ""} sensitive={prefs.sensitive} />
                <Daily w={weather} units={units} dark={isDarkSky(sky)} />
              </div>
            </details>
            <Missed key={today} date={today} quiet={!shown.result?.recommendations.length && !planLead} />
            <footer className="credits">
              <span>
                Updated <TimeAgo at={weather.fetchedAt} title={updated} />
              </span>
              <span>
                Weather data by{" "}
                <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">
                  Open-Meteo.com
                </a>
              </span>
            </footer>
          </main>
        </>
      ) : (
        <EmptyState status={status} onRetry={() => refresh(place, false)} onPlace={() => setSheet("place")} />
      )}

      {weather && isLaunchCountry(place.countryCode) && <AskButton onOpen={() => setSheet("ask")} />}

      <InstallPrompt ready={!!weather && status !== "loading"} evt={evt} onUsed={() => setEvt(null)} />

      {sheet === "settings" && (
        <Settings
          plans={plans.length}
          place={place}
          prefs={prefs}
          units={units}
          installEvt={evt}
          al={al}
          onClose={() => setSheet("none")}
          onPrefs={setPrefs}
          onUnits={setUnits}
          onChangePlace={() => setSheet("place")}
          work={work}
          workElsewhere={!!weather && !!workForecast.data && returnForecast(weather, workForecast.data) === weather}
          onChangeWork={() => setSheet("work")}
          onRemoveWork={() => setWork(null)}
          activities={activities}
          onActivities={setActivities}
          onReset={async () => {
            // Alerts keep a record on our server: delete it before wiping the browser.
            if (al.alerts.on && !(await al.disable())) return false;
            store.reset();
            location.reload();
            return true;
          }}
        />
      )}
      {sheet === "ask" && weather && (
        <AskSheet ctx={{ w: weather, work: workForecast.data, prefs: effective, activities, country: place.countryCode, units, h12 }} onClose={() => setSheet("none")} />
      )}
      {sheet === "plans" && <PlansSheet plans={livePlans} today={today} now={stampToLocal(placeNow).slice(11, 16)} h12={h12} onChange={setPlans} onClose={() => setSheet("none")} />}
      {sheet === "activities" && <ActivitySheet value={activities} onChange={setActivities} onClose={() => setSheet("none")} />}
      {sheet === "work" && (
        <PlaceSheet
          title={work ? "Change work" : "Add work"}
          onClose={() => setSheet("none")}
          onPick={(p) => {
            setWork(p);
            setSheet("none");
          }}
        />
      )}
      {sheet === "place" && (
        <PlaceSheet
          title={work ? "Change home" : "Change location"}
          onClose={() => setSheet("none")}
          onPick={(p, method) => {
            track("location_set", { method });
            setPlace(p);
            setSheet("none");
          }}
        />
      )}
    </div>
  );
}

function EmptyState({ status, onRetry, onPlace }: { status: Status; onRetry: () => void; onPlace: () => void }) {
  if (status === "offline" || status === "error")
    return (
      <main className="empty">
        <h1 className="statement">
          {status === "offline" ? (
            <>
              You’re <span className="outline">offline.</span>
            </>
          ) : (
            <>
              Couldn’t reach the <span className="outline">sky.</span>
            </>
          )}
        </h1>
        <p className="hero__detail">{status === "offline" ? "Connect to get your forecast." : "The weather service didn’t answer. Try again in a moment."}</p>
        <div className="onb__actions">
          <button className="btn btn--primary" onClick={onRetry}>
            Try again
          </button>
          <button className="btn btn--ghost" onClick={onPlace}>
            Change location
          </button>
        </div>
      </main>
    );
  return (
    <div className="skeleton" aria-busy="true" aria-label="Loading your forecast">
      <div className="sk sk--bar" />
      <div className="sk sk--temp" />
      <div className="sk sk--line" />
      <div className="sk sk--line sk--short" />
      <div className="sk sk--card" />
    </div>
  );
}
