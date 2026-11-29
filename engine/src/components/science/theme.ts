import type { ElementCtx } from "../ctx";
import { clamp01 } from "../../lib/anim";

/**
 * science-blueprint palette (mirrors references/style-presets.json -> presets["science-blueprint"].palette
 * and mode_palettes.blueprint). Every science component reads colors from here so a storyboard can
 * restyle one element with its own props without touching the other presets.
 */
export const SCI = {
  background: "#0F52A8",
  backgroundCenter: "#1A66C2",
  backgroundEdge: "#082F66",
  gridMajor: "rgba(255,255,255,0.14)",
  gridMinor: "rgba(255,255,255,0.06)",
  statOrange: "#F97316",
  bioGreen: "#19C356",
  heatRed: "#FF2A1A",
  heatOrange: "#FF6B00",
  sortCyan: "#38BDF8",
  sortMagenta: "#D946EF",
  spotlightFill: "#F0F4F8",
  countryTint: "rgba(110,175,225,0.45)",
  chartCyan: "#00C8FF",
  chartMask: "#181D20",
  accentYellow: "#FFE600",
  sciGold: "#FACC15",
  ink: "#0B0F14",
  paper: "#FFFFFF",
  lensTint: "#3C8DDB",
  alertRed: "#FF2A1A",
} as const;

/** Blueprint-mode palette from assets/style.json (falls back to SCI). */
export const blueprintPalette = (ctx: Pick<ElementCtx, "assets">) => {
  const p = ctx.assets.style.mode_palettes?.blueprint ?? {};
  return {
    background: p.background ?? SCI.background,
    edge: p.background_edge ?? SCI.backgroundEdge,
    gridMajor: p.grid_major ?? SCI.gridMajor,
    gridMinor: p.grid_minor ?? SCI.gridMinor,
    land: p.land ?? "rgba(255,255,255,0.10)",
    border: p.border ?? "rgba(255,255,255,0.55)",
  };
};

export const SCI_SHADOW = "0 0 3px rgba(0,0,0,0.9), 0 4px 0 rgba(0,0,0,0.55), 0 10px 24px rgba(0,0,0,0.45)";

export const easeOutCubic = (x: number) => 1 - Math.pow(1 - clamp01(x), 3);
export const easeInOutCubic = (x: number) => {
  const t = clamp01(x);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};
export const easeOutBack = (x: number, k = 1.9) => {
  const t = clamp01(x);
  return 1 + (k + 1) * Math.pow(t - 1, 3) + k * Math.pow(t - 1, 2);
};

/** Seconds -> frames helper. */
export const sF = (ctx: ElementCtx, s: number) => Math.round(s * ctx.fps);

/** Local start frame of a sub-item that may carry its own at_word / t, else a staggered default. */
export const itemStartF = (ctx: ElementCtx, item: Record<string, any> | undefined, fallbackF: number) =>
  item && (item.at_word || item.t !== undefined) ? Math.round(ctx.clock.at(item) * ctx.fps) : fallbackF;

/** Screen position from at_pct / at / at_feature with a default in % of the frame. */
export const pctPoint = (ctx: ElementCtx, pct: [number, number] | undefined, def: [number, number]): [number, number] => {
  const p = pct ?? def;
  return [(p[0] / 100) * ctx.vp.W, (p[1] / 100) * ctx.vp.H];
};

export const fmtNum = (v: number, decimals = 0) => v.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
