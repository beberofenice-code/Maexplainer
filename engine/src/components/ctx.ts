import type { ProjectAssets } from "../lib/assets";
import type { Viewport } from "../lib/mercator";
import type { SceneClock } from "../lib/timing";
import type { ElementSpec, LngLat, MapMode } from "../types";
import { fontStack, serifStack } from "../lib/style";
import { resolveColor, type ResolvedColor } from "../lib/colors";

export interface ElementCtx {
  vp: Viewport;
  assets: ProjectAssets;
  clock: SceneClock;
  frame: number;
  fps: number;
  mode: MapMode;
  /** cutaway stage: current horizontal pan in px (panel k sits at k * W - stageX) */
  stageX?: number;
  /** cutaway stage: px/frame pan velocity (for motion blur / lean) */
  stageV?: number;
}

/** Theme fonts from the resolved story_style (assets/style.json). */
export const fonts = (ctx: ElementCtx) => ({
  title: fontStack(ctx.assets.style.fonts.title),
  body: fontStack(ctx.assets.style.fonts.body),
  era: serifStack(ctx.assets.style.fonts.era),
  ui: fontStack(ctx.assets.style.fonts.ui),
});

/** Flag colors [primary, secondary, accent, stroke] of a palette key (falls back to resolved fill). */
export const flagOf = (key: string | undefined, ctx: ElementCtx): string[] => {
  const c = resolveColor(key ?? "highlight", ctx.assets.colors);
  let k = key;
  for (let i = 0; i < 6 && k; i++) {
    const e = ctx.assets.colors.countries[k] ?? ctx.assets.colors.overlays[k];
    if (e?.flag) {
      const rest = e.flag.slice(0, 3).filter((x) => rgbDist(x, c.fill) > 60);
      return [c.fill, rest[0] ?? "#FFFFFF", rest[1] ?? "#222222", e.flag[3] ?? "#222222"];
    }
    k = ctx.assets.colors.territories[k ?? ""]?.parent;
  }
  return [c.fill, "#FFFFFF", "#222222", "#222222"];
};

export interface ElementProps {
  spec: ElementSpec;
  ctx: ElementCtx;
  startF: number;
  endF: number;
}

export const FONT = "'Montserrat', 'Inter Display', 'Inter', 'DejaVu Sans', sans-serif";

export const TEXT_SHADOW =
  "0 0 2px #000, 0 3px 0 rgba(0,0,0,0.85), 3px 0 0 rgba(0,0,0,0.6), -3px 0 0 rgba(0,0,0,0.6), 0 -2px 0 rgba(0,0,0,0.6), 0 8px 22px rgba(0,0,0,0.55)";

/** Resolve `${key}` (lngLat), `${key}_pct` (screen %), or `${key}_feature` (feature center) to screen px. */
export const point = (spec: ElementSpec, ctx: ElementCtx, key = "at"): [number, number] | null => {
  const ll = spec[key] as LngLat | undefined;
  if (Array.isArray(ll)) return ctx.vp.screen(ll);
  const pct = spec[`${key}_pct`] as [number, number] | undefined;
  if (Array.isArray(pct)) return [(pct[0] / 100) * ctx.vp.W, (pct[1] / 100) * ctx.vp.H];
  const fid = spec[`${key}_feature`] as string | undefined;
  if (fid) {
    const ll2 = featureCenter(ctx, fid);
    if (ll2) return ctx.vp.screen(ll2);
  }
  return null;
};

export const lngLatOf = (spec: ElementSpec, ctx: ElementCtx, key: string): LngLat | null => {
  if (Array.isArray(spec[key])) return spec[key] as LngLat;
  const fid = spec[`${key}_feature`] as string | undefined;
  return fid ? featureCenter(ctx, fid) : null;
};

export const featureCenter = (ctx: ElementCtx, id: string): LngLat | null => {
  const f = ctx.assets.features.get(id) ?? ctx.assets.context.find((c) => c.id === id);
  if (!f) return null;
  const [x0, y0, x1, y1] = f.bboxLL;
  return [(x0 + x1) / 2, (y0 + y1) / 2];
};

export const colorOf = (spec: ElementSpec, ctx: ElementCtx, fallback = "highlight"): ResolvedColor =>
  resolveColor((spec.color as string | undefined) ?? fallback, ctx.assets.colors);

const rgbOf = (h: string) => {
  const n = parseInt(h.replace("#", "").slice(0, 6), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
export const rgbDist = (a: string, b: string) => {
  if (!a.startsWith("#") || !b.startsWith("#")) return 999;
  const x = rgbOf(a), y = rgbOf(b);
  return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);
};
/** Mix a hex color toward white (t>0) or black (t<0). */
export const shade = (h: string, t: number) => {
  if (!h.startsWith("#")) return h;
  const c = rgbOf(h).map((v) => Math.round(t >= 0 ? v + (255 - v) * t : v * (1 + t)));
  return `#${c.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
};
