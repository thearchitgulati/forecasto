import { useId } from "react";
import { iconKind, conditionLabel } from "@/lib/conditions";

// Chunky illustrated icons: an orange-red sun and soft charcoal clouds.

function Cloud({ id, x = 0, y = 0, s = 1, light = false }: { id: string; x?: number; y?: number; s?: number; light?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path
        d="M14 46c-7 0-12-5-12-11s5-11 12-11c1-9 9-16 19-16 8 0 15 5 18 12 1 0 2-.2 3-.2 8 0 14 6 14 13.2S62 46 54 46z"
        fill={`url(#${id}${light ? "cl" : "c"})`}
      />
    </g>
  );
}

function Sun({ id, cx = 40, cy = 34, r = 20 }: { id: string; cx?: number; cy?: number; r?: number }) {
  return (
    <>
      <circle cx={cx} cy={cy} r={r * 1.5} fill={`url(#${id}g)`} />
      <circle cx={cx} cy={cy} r={r} fill={`url(#${id}s)`} />
    </>
  );
}

function Moon({ id }: { id: string }) {
  return <path d="M46 10a24 24 0 1 0 18 34A20 20 0 0 1 46 10z" fill={`url(#${id}m)`} />;
}

export function WeatherIcon({
  code,
  isDay = true,
  size = 48,
  className,
  onDark = false,
}: {
  code: number;
  isDay?: boolean;
  size?: number;
  className?: string;
  /** Lighter clouds for dark (night and storm) skies. */
  onDark?: boolean;
}) {
  const raw = useId().replace(/:/g, "");
  const id = `wi${raw}`;
  const kind = iconKind(code, isDay);
  const label = conditionLabel(code, isDay);

  const drops = (color: string, n = 3, long = true) =>
    Array.from({ length: n }, (_, i) => (
      <line key={i} x1={24 + i * 13} y1={60} x2={20 + i * 13} y2={long ? 72 : 66} stroke={color} strokeWidth={4} strokeLinecap="round" />
    ));

  return (
    <svg viewBox="0 0 80 80" width={size} height={size} role="img" aria-label={label} className={className}>
      <defs>
        <radialGradient id={`${id}s`} cx="38%" cy="35%" r="70%">
          <stop offset="0%" stopColor="#FF8A4C" />
          <stop offset="60%" stopColor="#FF4D1F" />
          <stop offset="100%" stopColor="#E63A12" />
        </radialGradient>
        <radialGradient id={`${id}g`}>
          <stop offset="0%" stopColor="#FF5A26" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#FF5A26" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}c`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={onDark ? "#E4DEDD" : "#5B5152"} />
          <stop offset="100%" stopColor={onDark ? "#A79E9F" : "#2E2829"} />
        </linearGradient>
        <linearGradient id={`${id}cl`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={onDark ? "#BDB5B6" : "#8A8283"} />
          <stop offset="100%" stopColor={onDark ? "#857C7D" : "#5E5657"} />
        </linearGradient>
        <linearGradient id={`${id}m`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFE7C2" />
          <stop offset="100%" stopColor="#F2B36B" />
        </linearGradient>
      </defs>
      {kind === "sun" && <Sun id={id} cx={40} cy={40} r={22} />}
      {kind === "moon" && <Moon id={id} />}
      {kind === "partly-day" && (
        <>
          <Sun id={id} cx={46} cy={30} r={18} />
          <Cloud id={id} x={2} y={22} s={0.95} />
        </>
      )}
      {kind === "partly-night" && (
        <>
          <g transform="translate(10 -4) scale(.8)">
            <Moon id={id} />
          </g>
          <Cloud id={id} x={2} y={22} s={0.95} />
        </>
      )}
      {kind === "cloud" && (
        <>
          <Cloud id={id} x={14} y={6} s={0.8} light />
          <Cloud id={id} x={2} y={22} s={0.95} />
        </>
      )}
      {kind === "fog" && (
        <>
          <Cloud id={id} x={6} y={6} s={0.9} light />
          {[52, 62, 72].map((y, i) => (
            <line key={y} x1={10 + i * 4} y1={y} x2={70 - i * 6} y2={y} stroke="#8A8283" strokeWidth={4} strokeLinecap="round" />
          ))}
        </>
      )}
      {(kind === "rain" || kind === "drizzle") && (
        <>
          {isDay && <Sun id={id} cx={52} cy={20} r={12} />}
          <Cloud id={id} x={2} y={8} s={0.95} />
          {drops("#3B82F6", 3, kind === "rain")}
        </>
      )}
      {kind === "snow" && (
        <>
          <Cloud id={id} x={2} y={8} s={0.95} />
          {[24, 40, 56].map((x, i) => (
            <circle key={x} cx={x} cy={i % 2 ? 70 : 64} r={4} fill="#CFE3F7" stroke="#8FB6DD" strokeWidth={1.5} />
          ))}
        </>
      )}
      {kind === "storm" && (
        <>
          <Cloud id={id} x={2} y={6} s={0.95} />
          <path d="M42 50 L32 66 h9 l-5 12 L52 58 h-9 l5-8z" fill="#FFB020" />
        </>
      )}
    </svg>
  );
}
