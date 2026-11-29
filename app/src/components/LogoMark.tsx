import { useId } from "react";

/** The ADM (Ali Download Manager) mark. `glass="white"` for dark tiles, `"indigo"` works anywhere. */
export function LogoMark({ size = 22, glass = "white" }: { size?: number; glass?: "white" | "indigo" }) {
  const id = useId().replace(/:/g, "");
  const white = glass === "white";
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true" className="logo-mark">
      <defs>
        <linearGradient id={`${id}g`} x1="12" y1="8" x2="52" y2="56" gradientUnits="userSpaceOnUse">
          {white ? (
            <>
              <stop stopColor="#fff" stopOpacity=".95" />
              <stop offset="1" stopColor="#c9c8ff" stopOpacity=".85" />
            </>
          ) : (
            <>
              <stop stopColor="#8e8cff" />
              <stop offset="1" stopColor="#4f4be0" />
            </>
          )}
        </linearGradient>
        <linearGradient id={`${id}a`} x1="32" y1="12" x2="32" y2="52" gradientUnits="userSpaceOnUse">
          <stop stopColor="#46a8ff" />
          <stop offset=".5" stopColor="#2ed3a9" />
          <stop offset="1" stopColor="#8b7bff" />
        </linearGradient>
      </defs>
      {/* Sleek hexagonal/chevron speed frame + downward download arrow */}
      <path
        d="M32 6L54 18.5V45.5L32 58L10 45.5V18.5L32 6Z"
        fill={white ? "rgba(255,255,255,0.10)" : "rgba(100,97,242,0.14)"}
        stroke={`url(#${id}g)`}
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <path d="M32 16V41" stroke={`url(#${id}a)`} strokeWidth="4.2" strokeLinecap="round" />
      <path d="M21 31L32 42L43 31" stroke={`url(#${id}g)`} strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M20 48H44" stroke={`url(#${id}a)`} strokeWidth="3.2" strokeLinecap="round" />
    </svg>
  );
}

/** Mark on the dark rounded brand tile (reads the same in both themes). */
export function BrandTile({ size = 28 }: { size?: number }) {
  return (
    <span className="brand-tile" style={{ width: size, height: size, borderRadius: size * 0.29 }}>
      <LogoMark size={Math.round(size * 0.78)} />
    </span>
  );
}
