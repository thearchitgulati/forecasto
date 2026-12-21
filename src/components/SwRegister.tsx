"use client";
import { useEffect } from "react";

const RUNNING = process.env.BUILD_ID;
const CHECK_EVERY_MS = 15 * 60_000;

/**
 * Registers the service worker (production only, so it never caches dev builds)
 * and keeps an installed app current. Home-screen apps resume the page already in
 * memory instead of reloading it, so they would keep showing an old release. When
 * the app comes to the front, ask which build is live and reload if it changed.
 */
export function SwRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    const sw = "serviceWorker" in navigator;
    if (sw) navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {});

    let last = 0;
    async function check() {
      if (document.visibilityState !== "visible" || Date.now() - last < 30_000) return;
      last = Date.now();
      try {
        const res = await fetch("/api/version", { cache: "no-store" });
        const { v } = (await res.json()) as { v?: string };
        if (!v || v === RUNNING) return;
        // Don't pull the page out from under someone mid-task; try again next time.
        if (document.querySelector("dialog[open], .onb")) return;
        // Reload once per new build, so a mismatch can never loop.
        if (sessionStorage.getItem("fc.reloadedFor") === v) return;
        sessionStorage.setItem("fc.reloadedFor", v);
        if (sw) await navigator.serviceWorker.getRegistration().then((r) => r?.update()).catch(() => {});
        location.reload();
      } catch {
        // Offline or the check failed: keep the running version.
      }
    }

    const onVis = () => void check();
    const onShow = (e: PageTransitionEvent) => e.persisted && void check();
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("pageshow", onShow);
    const t = setInterval(check, CHECK_EVERY_MS);
    void check();
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("pageshow", onShow);
      clearInterval(t);
    };
  }, []);
  return null;
}
