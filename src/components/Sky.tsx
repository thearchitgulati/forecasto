"use client";
import { useEffect, useMemo } from "react";
import type { SkyKind } from "@/lib/conditions";

// Animated, grainy gradient sky. Everything moves with transform/opacity only,
// pauses when the tab is hidden, and stops under prefers-reduced-motion (CSS).

function seeded(n: number) {
  let s = n * 9301 + 49297;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

export function Sky({ kind, className = "" }: { kind: SkyKind; className?: string }) {
  useEffect(() => {
    const onVis = () => document.documentElement.classList.toggle("is-hidden", document.hidden);
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  const drops = useMemo(() => {
    const r = seeded(7);
    return Array.from({ length: 34 }, (_, i) => ({
      key: i,
      left: `${r() * 100}%`,
      top: `${r() * 100}%`,
      size: 4 + r() * 12,
      delay: `${-r() * 14}s`,
      dur: `${8 + r() * 10}s`,
    }));
  }, []);

  const flakes = useMemo(() => {
    const r = seeded(3);
    return Array.from({ length: 40 }, (_, i) => ({
      key: i,
      left: `${r() * 100}%`,
      size: 3 + r() * 5,
      delay: `${-r() * 16}s`,
      dur: `${10 + r() * 10}s`,
      drift: `${(r() - 0.5) * 60}px`,
    }));
  }, []);

  const wet = kind === "rain" || kind === "storm";
  const cloudy = kind === "cloudy" || kind === "cloudy-night" || wet || kind === "snow" || kind === "fog";

  return (
    <div className={`sky sky--${kind} ${className}`} aria-hidden="true">
      <div className="sky__blob sky__blob--a" />
      <div className="sky__blob sky__blob--b" />
      <div className="sky__blob sky__blob--c" />
      {(kind === "clear-night" || kind === "cloudy-night") && <div className="sky__stars" />}
      {cloudy && (
        <>
          <div className="sky__cloud sky__cloud--1" />
          <div className="sky__cloud sky__cloud--2" />
          <div className="sky__cloud sky__cloud--3" />
        </>
      )}
      {wet &&
        drops.map((d) => (
          <span
            key={d.key}
            className="sky__drop"
            style={{ left: d.left, top: d.top, width: d.size, height: d.size * 1.25, animationDelay: d.delay, animationDuration: d.dur }}
          />
        ))}
      {kind === "storm" && <div className="sky__flash" />}
      {kind === "snow" &&
        flakes.map((f) => (
          <span
            key={f.key}
            className="sky__flake"
            style={{ left: f.left, width: f.size, height: f.size, animationDelay: f.delay, animationDuration: f.dur, ["--drift" as string]: f.drift }}
          />
        ))}
      <div className="sky__grain" />
    </div>
  );
}
