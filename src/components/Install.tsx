"use client";
import { BrandMark } from "./BrandMark";
import { useEffect, useState } from "react";
import { isStandalone, track } from "@/lib/analytics";
import { store } from "@/lib/storage";

export type BIPEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };
export type Platform = "native" | "ios" | "mac-safari" | "firefox-android" | "none";

export function detectPlatform(hasEvent: boolean): Platform {
  if (typeof navigator === "undefined" || isStandalone()) return "none";
  if (hasEvent) return "native";
  const ua = navigator.userAgent;
  const iOS = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && !/Android/.test(ua) && navigator.maxTouchPoints > 1);
  if (iOS) return "ios";
  if (/Android/.test(ua) && /Firefox/.test(ua)) return "firefox-android";
  const safari = /Safari/.test(ua) && !/Chrome|Chromium|Edg|OPR|Firefox/.test(ua);
  const v = Number(/Version\/(\d+)/.exec(ua)?.[1] ?? 0);
  if (/Macintosh/.test(ua) && safari && v >= 17) return "mac-safari";
  return "none";
}

/** Captures the browser's install event for the whole app. */
export function useInstall() {
  const [evt, setEvt] = useState<BIPEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  useEffect(() => {
    const onBip = (e: Event) => {
      e.preventDefault();
      setEvt(e as BIPEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setEvt(null);
      track("app_installed", { platform: "native" });
    };
    window.addEventListener("beforeinstallprompt", onBip);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBip);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);
  return { evt, setEvt, installed };
}

const isDesktop = () => typeof window !== "undefined" && window.matchMedia("(min-width: 1024px) and (pointer: fine)").matches;

function ShareIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-label="Share" className="inline-icon">
      <path d="M12 3v12M8 7l4-4 4 4M6 11H5v10h14V11h-1" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function InstallInstructions({ platform }: { platform: Platform }) {
  if (platform === "ios")
    return (
      <>
        Tap <ShareIcon /> Share, then <strong>Add to Home Screen</strong>.
      </>
    );
  if (platform === "mac-safari")
    return (
      <>
        Choose <strong>File</strong>, then <strong>Add to Dock</strong>.
      </>
    );
  if (platform === "firefox-android")
    return (
      <>
        Open the menu, then tap <strong>Install</strong>.
      </>
    );
  return null;
}

/** The prompt: only once the person has scrolled past the answer, never in the first 10 s, once per visit, snoozed 7 days when dismissed. */
export function InstallPrompt({ ready, evt, onUsed }: { ready: boolean; evt: BIPEvent | null; onUsed: () => void }) {
  const [show, setShow] = useState(false);
  const [platform, setPlatform] = useState<Platform>("none");
  const [shownOnce, setShownOnce] = useState(false);

  const [scrolled, setScrolled] = useState(false);

  // It never covers the answer: wait until the person has moved on past it.
  useEffect(() => {
    const onScroll = () => {
      if (window.scrollY > 300) setScrolled(true);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!ready || !scrolled || shownOnce) return;
    const elapsed = performance.now();
    const t = setTimeout(
      () => {
        const p = detectPlatform(!!evt);
        if (p === "none" || store.installSnoozedUntil() > Date.now()) return;
        setPlatform(p);
        setShow(true);
        setShownOnce(true);
        track("install_prompt_shown", { platform: p });
      },
      Math.max(0, 10_000 - elapsed),
    );
    return () => clearTimeout(t);
  }, [ready, scrolled, evt, shownOnce]);

  useEffect(() => {
    document.documentElement.classList.toggle("has-install", show);
    return () => document.documentElement.classList.remove("has-install");
  }, [show]);

  if (!show) return null;

  const dismiss = () => {
    store.snoozeInstall(7);
    track("install_dismissed", { platform });
    setShow(false);
  };
  const install = async () => {
    if (!evt) return;
    await evt.prompt();
    const { outcome } = await evt.userChoice;
    track(outcome === "accepted" ? "install_accepted" : "install_dismissed", { platform });
    if (outcome === "dismissed") store.snoozeInstall(7);
    onUsed();
    setShow(false);
  };

  const desktop = isDesktop();
  return (
    <aside className={`install ${desktop ? "install--card" : "install--banner"}`} role="dialog" aria-label="Install Forecasto">
      <BrandMark size={44} className="install__mark" />
      <div className="install__text">
        <strong>Install Forecasto.</strong> Get your morning recommendation in one tap.
        {desktop && platform === "native" && " It opens in its own window."}
        {platform !== "native" && (
          <span className="install__how">
            <InstallInstructions platform={platform} />
          </span>
        )}
      </div>
      <div className="install__actions">
        {platform === "native" && (
          <button className="btn btn--primary btn--sm" onClick={install}>
            Install
          </button>
        )}
        <button className="icon-btn" onClick={dismiss} aria-label="Not now">
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>
      </div>
    </aside>
  );
}
