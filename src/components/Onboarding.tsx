"use client";
import { BrandLockup } from "./BrandMark";
import { useState } from "react";
import type { Mode, Place, Prefs } from "@/lib/types";
import { locate, type LocateError } from "@/lib/locate";
import { track } from "@/lib/analytics";
import { Sky } from "./Sky";
import { CitySearch } from "./CitySearch";
import { ModePicker, TimesPicker } from "./PrefControls";
import { PrivacyNote } from "./PrivacyNote";

type Step = "welcome" | "search" | "name" | "modes" | "times";

export function Onboarding({
  initialPrefs,
  onPlace,
  onDone,
}: {
  initialPrefs: Prefs;
  onPlace: (p: Place) => void;
  onDone: (p: Prefs) => void;
}) {
  const [step, setStep] = useState<Step>("welcome");
  const [locating, setLocating] = useState(false);
  const [searchNote, setSearchNote] = useState<string>();
  const [prefs, setPrefs] = useState<Prefs>(initialPrefs);
  const [answered, setAnswered] = useState(0);
  const [privacy, setPrivacy] = useState(false);

  const pickPlace = (p: Place, method: "location" | "search") => {
    onPlace(p);
    track("location_set", { method });
    setStep("name");
  };

  const useLocation = async () => {
    setLocating(true);
    try {
      pickPlace(await locate(), "location");
    } catch (e) {
      setSearchNote(
        (e as LocateError) === "denied"
          ? "No problem. Search for your city instead. You can turn location on later in your browser settings."
          : "We couldn’t find your location. Search for your city instead.",
      );
      setStep("search");
    } finally {
      setLocating(false);
    }
  };

  const next = (from: 1 | 2 | 3, didAnswer: boolean) => {
    track("onboarding_step", { step: from, result: didAnswer ? "answered" : "skipped" });
    const count = answered + (didAnswer ? 1 : 0);
    setAnswered(count);
    if (from === 1) setStep("modes");
    else if (from === 2) setStep("times");
    else {
      track("onboarding_done", { count });
      onDone(prefs);
    }
  };

  const qIndex = step === "name" ? 1 : step === "modes" ? 2 : step === "times" ? 3 : 0;

  return (
    <div className="onb">
      <Sky kind="clear-day" />
      <main className="onb__panel">
        <div className="onb__brand">
          <BrandLockup size={30} />
        </div>

        {step === "welcome" && (
          <section className="onb__step onb__step--first" aria-labelledby="onb-welcome">
            <h1 id="onb-welcome" className="statement statement--onb">
              Weather, turned into <span className="outline">decisions.</span>
            </h1>
            <p className="onb__lead">
              Forecasto tells you what to do about the weather: when to leave, what to carry, and how to get there. It needs
              your location to start.
            </p>
            <div className="onb__actions">
              <button className="btn btn--primary" onClick={useLocation} disabled={locating}>
                {locating ? "Finding you…" : "Use my location"}
              </button>
              <button className="btn btn--ghost" onClick={() => setStep("search")} disabled={locating}>
                Choose a city
              </button>
            </div>
            <p className="onb__fine">
              Your exact location never leaves your device: we round it to about 1 km.{" "}
              <button className="link" onClick={() => setPrivacy(true)}>
                Privacy
              </button>
            </p>
          </section>
        )}

        {step === "search" && (
          <section className="onb__step" aria-labelledby="onb-search">
            <h1 id="onb-search" className="onb__title">
              Where are you?
            </h1>
            <CitySearch autoFocus note={searchNote} onPick={(p) => pickPlace(p, "search")} />
            <button className="btn btn--ghost onb__back" onClick={() => setStep("welcome")}>
              Back
            </button>
          </section>
        )}

        {qIndex > 0 && (
          <div className="onb__progress" aria-label={`Question ${qIndex} of 3`}>
            {[1, 2, 3].map((i) => (
              <span key={i} className={i <= qIndex ? "is-on" : ""} />
            ))}
          </div>
        )}

        {step === "name" && (
          <section className="onb__step" aria-labelledby="onb-name">
            <h1 id="onb-name" className="onb__title">
              What should we call you?
            </h1>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                next(1, prefs.name.trim().length > 0);
              }}
            >
              <input
                className="input"
                value={prefs.name}
                onChange={(e) => setPrefs({ ...prefs, name: e.target.value.slice(0, 20) })}
                placeholder="First name"
                aria-label="First name"
                autoComplete="given-name"
                autoFocus
                maxLength={20}
              />
              <div className="onb__actions">
                <button className="btn btn--primary" type="submit">
                  Continue
                </button>
                <button
                  className="btn btn--ghost"
                  type="button"
                  onClick={() => {
                    setPrefs({ ...prefs, name: "" });
                    next(1, false);
                  }}
                >
                  Skip for now
                </button>
              </div>
            </form>
          </section>
        )}

        {step === "modes" && (
          <section className="onb__step" aria-labelledby="onb-modes">
            <h1 id="onb-modes" className="onb__title">
              How do you usually get around?
            </h1>
            <p className="onb__hint">Pick any. We’ll only give advice that fits how you travel.</p>
            <ModePicker value={prefs.modes} onChange={(modes: Mode[]) => setPrefs({ ...prefs, modes })} />
            <div className="onb__actions">
              <button className="btn btn--primary" onClick={() => next(2, true)} disabled={!prefs.modes.length}>
                Continue
              </button>
              <button
                className="btn btn--ghost"
                onClick={() => {
                  setPrefs({ ...prefs, modes: initialPrefs.modes });
                  next(2, false);
                }}
              >
                Skip for now
              </button>
            </div>
          </section>
        )}

        {step === "times" && (
          <section className="onb__step" aria-labelledby="onb-times">
            <h1 id="onb-times" className="onb__title">
              When do you usually leave and come back?
            </h1>
            <p className="onb__hint">We check the weather for your trips there and back.</p>
            <TimesPicker prefs={prefs} onChange={setPrefs} />
            <div className="onb__actions">
              <button className="btn btn--primary" onClick={() => next(3, true)}>
                Show my forecast
              </button>
              <button
                className="btn btn--ghost"
                onClick={() => {
                  setPrefs({ ...prefs, leave: initialPrefs.leave, ret: initialPrefs.ret, days: initialPrefs.days });
                  next(3, false);
                }}
              >
                Skip for now
              </button>
              <button
                className="btn btn--ghost"
                onClick={() => {
                  track("onboarding_step", { step: 3, result: "answered" });
                  track("onboarding_done", { count: answered + 1 });
                  onDone({ ...prefs, commute: false });
                }}
              >
                I don’t travel at set times
              </button>
            </div>
          </section>
        )}
      </main>
      {privacy && <PrivacyNote onClose={() => setPrivacy(false)} />}
    </div>
  );
}
