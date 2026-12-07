/**
 * "Clean" UI design tokens: frosted-glass cards, soft layered shadows, tracked micro-labels,
 * accent chips and smooth (non-bouncy) motion. Shared by the on-screen overlay components.
 */
import { clamp01 } from "./anim";

/** Glass card surface (dark, translucent, hairline edge). */
export const GLASS_BG = "linear-gradient(180deg, rgba(28,31,38,0.86) 0%, rgba(12,14,18,0.86) 100%)";
export const GLASS_EDGE = "rgba(255,255,255,0.14)";
export const GLASS_SHADOW = "0 18px 48px rgba(0,0,0,0.45), 0 4px 12px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.10)";

/** Soft text shadow for type set directly on the map (no hard outline offsets). */
export const SOFT_TEXT_SHADOW = "0 2px 4px rgba(0,0,0,0.55), 0 6px 24px rgba(0,0,0,0.55), 0 0 2px rgba(0,0,0,0.9)";

/** Tracked uppercase micro-label. */
export const KICKER = { fontWeight: 700, letterSpacing: "0.16em", textTransform: "uppercase" as const };

/** Smooth ease-out-expo entrance 0→1 over durF frames. */
export const easeIn = (frame: number, startF: number, durF = 14) => {
  const x = clamp01((frame - startF) / durF);
  return x >= 1 ? 1 : 1 - Math.pow(2, -10 * x);
};

/** Gentle back-out (≈4 % overshoot) for scale — calmer than `pop`. */
export const settle = (frame: number, startF: number, durF = 16) => {
  const x = clamp01((frame - startF) / durF);
  if (x <= 0) return 0;
  const c1 = 1.2;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};

/** Entrance transform: rise from `dy` px, scale from 0.92, plus blur-in. */
export const rise = (frame: number, startF: number, durF = 14, dy = 28) => {
  const e = easeIn(frame, startF, durF);
  return { e, ty: (1 - e) * dy, s: 0.92 + 0.08 * e, blur: (1 - e) * 8 };
};

/** Pick dark or white text for a given background fill. */
export const inkOn = (hex: string) => {
  if (!hex.startsWith("#")) return "#0B0D10";
  const n = parseInt(hex.slice(1, 7), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.4 ? "#0B0D10" : "#FFFFFF";
};
