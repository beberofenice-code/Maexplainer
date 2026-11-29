import React from "react";
import { clamp01, presence } from "../../lib/anim";
import { featurePath } from "../../lib/paths";
import type { ElementProps } from "../ctx";
import type { LngLat } from "../../types";
import { easeOutBack, easeOutCubic, itemStartF, SCI } from "./theme";

/* Map-plane science overlays (drawn inside the pitched map SVG, they stick to the ground). */

let uid = 0;
const nextId = (p: string) => `${p}-${++uid}`;

/** Screen-plane radius (px) of `rDeg` degrees of longitude at a point. */
const radiusPx = (ctx: ElementProps["ctx"], at: LngLat, rDeg: number) => {
  const a = ctx.vp.plane(at);
  const b = ctx.vp.plane([at[0] + rDeg, at[1]]);
  return Math.abs(b[0] - a[0]);
};

const clipPathFor = (ctx: ElementProps["ctx"], ids: string[] | "context") => {
  const feats = ids === "context" ? ctx.assets.context : ids.map((id) => ctx.assets.features.get(id) ?? ctx.assets.context.find((c) => c.id === id || c.adm0 === id)).filter(Boolean);
  return feats.map((f) => featurePath(f!, ctx.vp)).join(" ");
};

/**
 * Feathered red -> orange danger / density heatmap.
 *   { "type": "HeatmapOverlay", "t": 0.2,
 *     "points": [{ "at": [100, 12], "r_deg": 14, "w": 1 }, ...],     // feathered blobs (radius in degrees of longitude)
 *     "band": { "lat_min": -23.4, "lat_max": 23.4, "w": 0.55 },        // optional feathered latitude belt (tropics)
 *     "clip": "context" | ["BRA", "IND"],                               // optional: keep the heat on land
 *     "spread_s": 1.6, "colors": ["#FF2A1A", "#FF6B00"], "opacity": 0.85, "pulse": true }
 */
export const HeatmapOverlay: React.FC<ElementProps> = ({ spec, ctx, startF, endF }) => {
  const p = presence(ctx.frame, startF, endF, 10, 12);
  const [c0, c1] = (spec.colors as [string, string]) ?? [SCI.heatRed, SCI.heatOrange];
  const points = (spec.points as { at: LngLat; r_deg?: number; w?: number; at_word?: string; t?: number }[]) ?? [];
  const spreadF = Math.round(((spec.spread_s as number) ?? 1.6) * ctx.fps);
  const op = (spec.opacity as number) ?? 0.85;
  const local = ctx.frame - startF;
  const pulse = spec.pulse === false ? 1 : 0.92 + 0.08 * Math.sin(local / 9);
  const gid = React.useMemo(() => nextId("heat"), []);
  const clip = spec.clip ? clipPathFor(ctx, spec.clip as string[] | "context") : "";
  const band = spec.band as { lat_min: number; lat_max: number; w?: number } | undefined;
  const bp = ctx.vp.planeBounds;
  let bandEl: React.ReactNode = null;
  if (band) {
    const yTop = ctx.vp.plane([0, band.lat_max])[1];
    const yBot = ctx.vp.plane([0, band.lat_min])[1];
    const pad = (yBot - yTop) * 0.35;
    const k = easeOutCubic(local / Math.max(1, spreadF));
    bandEl = (
      <rect x={bp[0]} y={yTop - pad} width={(bp[2] - bp[0]) * k} height={yBot - yTop + pad * 2} fill={`url(#${gid}-band)`} opacity={(band.w ?? 0.55) * pulse} />
    );
  }
  return (
    <g opacity={p}>
      <defs>
        <radialGradient id={`${gid}-blob`}>
          <stop offset="0%" stopColor={c0} stopOpacity={0.95} />
          <stop offset="45%" stopColor={c0} stopOpacity={0.7} />
          <stop offset="72%" stopColor={c1} stopOpacity={0.38} />
          <stop offset="100%" stopColor={c1} stopOpacity={0} />
        </radialGradient>
        <linearGradient id={`${gid}-band`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={c1} stopOpacity={0} />
          <stop offset="30%" stopColor={c1} stopOpacity={0.55} />
          <stop offset="50%" stopColor={c0} stopOpacity={0.8} />
          <stop offset="70%" stopColor={c1} stopOpacity={0.55} />
          <stop offset="100%" stopColor={c1} stopOpacity={0} />
        </linearGradient>
        {clip ? (
          <clipPath id={`${gid}-clip`}>
            <path d={clip} fillRule="nonzero" />
          </clipPath>
        ) : null}
      </defs>
      <g clipPath={clip ? `url(#${gid}-clip)` : undefined} style={{ mixBlendMode: "screen" }}>
        {bandEl}
        {points.map((pt, i) => {
          const s0 = itemStartF(ctx, pt, startF + Math.round((spreadF * i) / Math.max(1, points.length)));
          const g = easeOutBack((ctx.frame - s0) / Math.max(1, Math.round(ctx.fps * 0.6)), 1.2);
          if (g <= 0) return null;
          const [x, y] = ctx.vp.plane(pt.at);
          const r = radiusPx(ctx, pt.at, pt.r_deg ?? 10) * g * pulse;
          return <circle key={i} cx={x} cy={y} r={Math.max(1, r)} fill={`url(#${gid}-blob)`} opacity={op * (pt.w ?? 1) * clamp01(g * 1.5)} />;
        })}
      </g>
    </g>
  );
};
