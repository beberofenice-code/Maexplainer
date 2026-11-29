import React from "react";
import type { ProjectAssets } from "../lib/assets";
import { resolveColor } from "../lib/colors";
import { featurePath } from "../lib/paths";
import type { Viewport } from "../lib/mercator";
import { presence } from "../lib/anim";
import type { LayerSpec, MapMode } from "../types";
import { palette } from "../lib/style";
import { shade } from "../components/ctx";
import type { SceneClock } from "../lib/timing";

export const PlaneDefs: React.FC<{ hatch: string }> = ({ hatch }) => (
  <defs>
    <pattern id="mxp-hatch" patternUnits="userSpaceOnUse" width="18" height="18" patternTransform="rotate(45)">
      <rect width="18" height="18" fill="transparent" />
      <line x1="0" y1="0" x2="0" y2="18" stroke={hatch} strokeWidth="4.5" strokeOpacity="0.9" />
    </pattern>
    <filter id="mxp-glow" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="7" />
    </filter>
    <filter id="mxp-shadow" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="10" />
    </filter>
    {/* parchment: fine diagonal engraving lines used inside historical fills */}
    <pattern id="mxp-engrave" patternUnits="userSpaceOnUse" width="10" height="10" patternTransform="rotate(-35)">
      <line x1="0" y1="0" x2="0" y2="10" stroke="#3B2F22" strokeWidth="1.2" strokeOpacity="0.22" />
    </pattern>
  </defs>
);

/** Context countries: per-mode backdrop land + borders (no fills on satellite). */
export const ContextLayer: React.FC<{ vp: Viewport; assets: ProjectAssets; mode: MapMode; show: boolean }> = ({ vp, assets, mode, show }) => {
  const dc = assets.colors.defaults.dark_cutaway;
  if (mode === "cutaway") return null;
  if (mode === "satellite" && !show) return null;
  const pp = palette(assets.style, mode);
  return (
    <g>
      {assets.context.map((f) => {
        const d = featurePath(f, vp);
        if (!d) return null;
        switch (mode) {
          case "dark_cutaway":
            return <path key={f.id} d={d} fill={dc.land} stroke={dc.border} strokeWidth={2} fillRule="evenodd" strokeLinejoin="round" />;
          case "parchment":
            return (
              <g key={f.id}>
                <path d={d} fill="none" stroke={pp.ocean_deep} strokeWidth={14} strokeOpacity={0.35} strokeLinejoin="round" />
                <path d={d} fill={pp.land} fillRule="evenodd" />
                <path d={d} fill="none" stroke={pp.border} strokeWidth={2.2} strokeDasharray={show ? "10 5" : undefined} strokeOpacity={0.85} strokeLinejoin="round" />
              </g>
            );
          case "strategy_hud":
            return <path key={f.id} d={d} fill={pp.land} stroke={pp.border} strokeWidth={2.5} fillRule="evenodd" strokeLinejoin="round" />;
          case "dark_tactical":
            return <path key={f.id} d={d} fill={pp.land} stroke={pp.border} strokeWidth={1.8} fillRule="evenodd" strokeLinejoin="round" />;
          default:
            return <path key={f.id} d={d} fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth={1.6} strokeLinejoin="round" />;
        }
      })}
    </g>
  );
};

/** Default layer style per map mode. */
export const defaultStyle = (mode: MapMode, kind: "polygon" | "line") =>
  kind === "line" ? "line" : ({ dark_cutaway: "hatch", parchment: "parchment", strategy_hud: "game", dark_tactical: "tactical" } as Record<string, string>)[mode] ?? "tint";

export const FeatureLayer: React.FC<{
  spec: LayerSpec;
  vp: Viewport;
  assets: ProjectAssets;
  clock: SceneClock;
  frame: number;
  fps: number;
  mode: MapMode;
}> = ({ spec, vp, assets, clock, frame, fps, mode }) => {
  if (mode === "cutaway") return null;
  const f = assets.features.get(spec.feature);
  if (!f) return null;
  const startF = Math.round(clock.at(spec) * fps);
  const endF = Math.round(clock.until(spec) * fps);
  if (frame < startF || frame > endF + 10) return null;
  const p = presence(frame, startF, endF, 12, 10);
  if (p <= 0) return null;
  const c = resolveColor(spec.color ?? f.colorKey ?? f.id, assets.colors);
  const dc = assets.colors.defaults.dark_cutaway;
  const style = spec.style ?? defaultStyle(mode, f.kind);
  const pp = palette(assets.style, mode === "parchment" || mode === "strategy_hud" || mode === "dark_tactical" ? mode : "parchment");
  const width = spec.width ?? 4;

  if (style === "line" || f.kind === "line") {
    const d = featurePath(f, vp);
    return (
      <g opacity={p}>
        <path d={d} fill="none" stroke={c.glow} strokeWidth={width * 3.5} filter="url(#mxp-glow)" strokeLinecap="round" />
        <path d={d} fill="none" stroke={c.fill} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
      </g>
    );
  }

  if (style === "hatch") {
    const lift = (spec.lift ?? 14) * p;
    const d = featurePath(f, vp, 0, -lift);
    const shadow = featurePath(f, vp, 0, lift * 0.6);
    return (
      <g opacity={Math.min(1, p * 1.4)}>
        <path d={shadow} fill="rgba(0,0,0,0.75)" filter="url(#mxp-shadow)" fillRule="evenodd" />
        <path d={d} fill={c.fill} fillRule="evenodd" />
        <path d={d} fill="url(#mxp-hatch)" fillRule="evenodd" opacity={0.55} />
        <path d={d} fill="none" stroke="#FFFFFF" strokeWidth={3.5} strokeLinejoin="round" />
      </g>
    );
  }

  const d = featurePath(f, vp);
  if (!d) return null;
  if (style === "parchment") {
    // historical map: flag fill, engraved lines, double ink border
    return (
      <g opacity={p}>
        <path d={d} fill={c.fill} fillOpacity={spec.opacity ?? 0.82} fillRule="evenodd" />
        <path d={d} fill="url(#mxp-engrave)" fillRule="evenodd" />
        <path d={d} fill="none" stroke={shade(c.fill, -0.45)} strokeWidth={width * 1.6} strokeOpacity={0.55} strokeLinejoin="round" />
        <path d={d} fill="none" stroke={pp.ink ?? "#3B2F22"} strokeWidth={Math.max(2, width * 0.7)} strokeLinejoin="round" />
      </g>
    );
  }
  if (style === "game") {
    // grand-strategy map: flat saturated fill, thin dark border, soft inner highlight
    return (
      <g opacity={p}>
        <path d={d} fill={c.fill} fillOpacity={spec.opacity ?? 0.95} fillRule="evenodd" />
        <path d={d} fill="none" stroke={shade(c.fill, 0.35)} strokeWidth={width * 2.2} strokeOpacity={0.35} strokeLinejoin="round" />
        <path d={d} fill="none" stroke="#11161C" strokeWidth={Math.max(2, width * 0.6)} strokeLinejoin="round" />
      </g>
    );
  }
  if (style === "tactical") {
    return (
      <g opacity={p}>
        <path d={d} fill={c.fill} fillOpacity={spec.opacity ?? 0.38} fillRule="evenodd" />
        <path d={d} fill="none" stroke={c.fill} strokeWidth={width * 3} strokeOpacity={0.6} filter="url(#mxp-glow)" strokeLinejoin="round" />
        <path d={d} fill="none" stroke={shade(c.fill, 0.55)} strokeWidth={Math.max(2, width * 0.6)} strokeLinejoin="round" />
      </g>
    );
  }
  if (style === "silhouette") {
    return (
      <g opacity={p}>
        <path d={d} fill={dc.silhouette} fillRule="evenodd" />
        <path d={d} fill="none" stroke="#FFFFFF" strokeOpacity={0.85} strokeWidth={3} strokeDasharray="14 10" strokeLinejoin="round" />
      </g>
    );
  }
  if (style === "flat") {
    return (
      <g opacity={p}>
        <path d={d} fill={c.fill} fillRule="evenodd" stroke="#FFFFFF" strokeWidth={3} strokeLinejoin="round" />
      </g>
    );
  }
  if (style === "outline") {
    return (
      <g opacity={p}>
        <path d={d} fill="none" stroke={c.glow} strokeWidth={width * 3} filter="url(#mxp-glow)" />
        <path d={d} fill="none" stroke={c.border} strokeWidth={width} strokeLinejoin="round" />
      </g>
    );
  }
  // tint / highlight (satellite)
  const hl = style === "highlight";
  const hlColor = resolveColor("highlight", assets.colors);
  return (
    <g opacity={p}>
      <path d={d} fill={spec.opacity !== undefined ? c.fill : c.tint} fillOpacity={spec.opacity ?? 1} fillRule="evenodd" />
      <path d={d} fill="none" stroke={hl ? hlColor.fill : c.glow} strokeWidth={width * 3.2} strokeOpacity={0.85} filter="url(#mxp-glow)" strokeLinejoin="round" />
      <path d={d} fill="none" stroke={hl ? hlColor.fill : c.border} strokeWidth={width} strokeLinejoin="round" />
    </g>
  );
};
