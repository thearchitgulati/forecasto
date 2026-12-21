import { useId } from "react";

/** The Forecasto "Horizon" mark: the sun on a horizon over charcoal ground, reflected below. */
export function BrandMark({ size = 28, className }: { size?: number; className?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 512 512" width={size} height={size} aria-hidden="true" className={className}>
      <defs>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFF7EE" />
          <stop offset=".64" stopColor="#FFC497" />
        </linearGradient>
        <linearGradient id={`${id}u`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFA35C" />
          <stop offset="1" stopColor="#EC4A18" />
        </linearGradient>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2B2521" />
          <stop offset="1" stopColor="#141110" />
        </linearGradient>
        <clipPath id={`${id}c`}>
          <rect width="512" height="512" rx="115" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id}c)`}>
        <rect width="512" height="512" fill={`url(#${id}s)`} />
        <circle cx="256" cy="328" r="140" fill={`url(#${id}u)`} />
        <rect y="328" width="512" height="184" fill={`url(#${id}g)`} />
        <rect x="170" y="366" width="172" height="22" rx="11" fill="#F26A2C" />
        <rect x="202" y="410" width="108" height="22" rx="11" fill="#F26A2C" opacity=".6" />
        <rect x="230" y="454" width="52" height="22" rx="11" fill="#F26A2C" opacity=".32" />
      </g>
    </svg>
  );
}

/** Mark plus wordmark, as used on the splash and first screen. */
export function BrandLockup({ size = 28, className }: { size?: number; className?: string }) {
  return (
    <span className={`brand ${className ?? ""}`}>
      <BrandMark size={size} className="brand__mark" />
      <span className="brand__word">Forecasto</span>
    </span>
  );
}
