import React from "react";
import { AbsoluteFill } from "remotion";
import type { SceneClock } from "../../lib/timing";
import type { MapMode, SceneSpec } from "../../types";
import { clamp01 } from "../../lib/anim";
import { fontStack } from "../../lib/style";
import type { ElementProps } from "../ctx";
import { easeInOutCubic, easeOutCubic, SCI } from "./theme";

/**
 * Engineering-blueprint canvas (science-blueprint style): #0F52A8 with a radial vignette, a
 * 40 px minor / 200 px major white grid, registration crosshairs and a small title block.
 * Pure CSS gradients (CPU-cheap). `zoom` / `drift` give the grid life; `reveal` (0..1) opens it with
 * an iris from `origin` and `hole` (0..1) opens an iris *through* it (blueprint -> satellite).
 */
export const BlueprintCanvas: React.FC<{
  W: number;
  H: number;
  t: number;
  reveal?: number;
  hole?: number;
  origin?: [number, number];
  zoom?: number;
  label?: string;
  palette?: { background?: string; edge?: string; gridMajor?: string; gridMinor?: string };
  font?: string;
}> = ({ W, H, t, reveal = 1, hole = 0, origin = [50, 50], zoom = 1, label, palette, font }) => {
  if (reveal <= 0 || hole >= 1) return null;
  const bg = palette?.background ?? SCI.background;
  const edge = palette?.edge ?? SCI.backgroundEdge;
  const gMaj = palette?.gridMajor ?? SCI.gridMajor;
  const gMin = palette?.gridMinor ?? SCI.gridMinor;
  const ox = (origin[0] / 100) * W;
  const oy = (origin[1] / 100) * H;
  const maxR = Math.hypot(Math.max(ox, W - ox), Math.max(oy, H - oy)) + 40;
  const major = 200 * zoom;
  const minor = 40 * zoom;
  const dx = (t * 6) % major;
  const dy = (t * 4) % major;
  const clip = reveal < 1 ? `circle(${Math.round(maxR * reveal)}px at ${ox}px ${oy}px)` : undefined;
  const mask = hole > 0 ? `radial-gradient(circle at ${ox}px ${oy}px, transparent ${Math.round(maxR * hole)}px, #000 ${Math.round(maxR * hole) + 26}px)` : undefined;
  const cross = (x: number, y: number, k: number) => (
    <g key={k} stroke="rgba(255,255,255,0.45)" strokeWidth={2} fill="none">
      <line x1={x - 26} y1={y} x2={x + 26} y2={y} />
      <line x1={x} y1={y - 26} x2={x} y2={y + 26} />
      <circle cx={x} cy={y} r={12} />
    </g>
  );
  return (
    <AbsoluteFill style={{ clipPath: clip, WebkitMaskImage: mask, maskImage: mask }}>
      <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 42%, ${SCI.backgroundCenter} 0%, ${bg} 48%, ${edge} 100%)` }} />
      <AbsoluteFill
        style={{
          backgroundImage: [
            `linear-gradient(${gMaj} 2px, transparent 2px)`,
            `linear-gradient(90deg, ${gMaj} 2px, transparent 2px)`,
            `linear-gradient(${gMin} 1px, transparent 1px)`,
            `linear-gradient(90deg, ${gMin} 1px, transparent 1px)`,
          ].join(", "),
          backgroundSize: `${major}px ${major}px, ${major}px ${major}px, ${minor}px ${minor}px, ${minor}px ${minor}px`,
          backgroundPosition: `${W / 2 + dx}px ${H / 2 + dy}px`,
        }}
      />
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        {cross(70, 70, 0)}
        {cross(W - 70, 70, 1)}
        {cross(70, H - 70, 2)}
        {cross(W - 70, H - 70, 3)}
        <rect x={34} y={34} width={W - 68} height={H - 68} fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth={2} />
      </svg>
      {label ? (
        <div
          style={{
            position: "absolute",
            right: 56,
            bottom: 56,
            padding: "10px 18px",
            border: "2px solid rgba(255,255,255,0.45)",
            fontFamily: font ?? fontStack("Inter"),
            fontWeight: 700,
            fontSize: 26,
            letterSpacing: 4,
            color: "rgba(255,255,255,0.75)",
            textTransform: "uppercase",
          }}
        >
          {label}
        </div>
      ) : null}
      {/* vignette */}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 58%, rgba(2,14,40,0.55) 100%)" }} />
    </AbsoluteFill>
  );
};

export const BLUEPRINT_IRIS_S = 0.7;

export interface BlueprintState {
  /** mode actually drawn by the map/stage code (the scene mode, except under an iris) */
  drawMode: MapMode;
  /** draw the blueprint canvas as the scene background */
  background: boolean;
  /** iris overlay drawn above the map, below screen elements */
  overlay: { reveal: number; hole: number } | null;
  /** zoom punch applied to the map/stage container (1 = none) */
  mapScale: number;
  origin: [number, number];
}

/**
 * Blueprint <-> other-mode transitions. Only scenes that involve the `blueprint` mode (scene.mode,
 * mode_at, or a `blueprint_zoom` entrance next to a blueprint scene) are affected; for everything else
 * this returns { drawMode: sceneMode, overlay: null, mapScale: 1 } so other presets render unchanged.
 */
export const blueprintState = (
  scene: SceneSpec,
  clock: SceneClock,
  t: number,
  index: number,
  entrance: string,
  prevMode: MapMode | undefined,
  sceneMode: MapMode,
): BlueprintState => {
  const origin = (scene.blueprint?.origin_pct as [number, number] | undefined) ?? [50, 46];
  const idle: BlueprintState = { drawMode: sceneMode, background: sceneMode === "blueprint", overlay: null, mapScale: 1, origin };
  const touches = scene.mode === "blueprint" || (scene.mode_at ?? []).some((m) => m.mode === "blueprint") || (entrance === "blueprint_zoom" && prevMode === "blueprint");
  if (!touches) return idle;
  const dur = (scene.blueprint?.iris_s as number | undefined) ?? BLUEPRINT_IRIS_S;
  const events: { at: number; from: MapMode; to: MapMode }[] = [];
  if (index > 0 && entrance === "blueprint_zoom" && prevMode && prevMode !== scene.mode) events.push({ at: 0, from: prevMode, to: scene.mode });
  let cur = scene.mode;
  for (const m of [...(scene.mode_at ?? [])].map((m) => ({ at: clock.at(m), mode: m.mode })).sort((a, b) => a.at - b.at)) {
    events.push({ at: m.at, from: cur, to: m.mode });
    cur = m.mode;
  }
  const ev = events.filter((e) => e.at <= t && (e.from === "blueprint" || e.to === "blueprint")).pop();
  if (!ev || t - ev.at >= dur || ev.from === ev.to) return idle;
  const k = clamp01((t - ev.at) / dur);
  if (ev.to === "blueprint") {
    // iris opens the blueprint over the previous look, which keeps zooming in underneath
    const r = easeInOutCubic(k);
    return { drawMode: ev.from, background: false, overlay: { reveal: r, hole: 0 }, mapScale: 1 + 0.35 * easeOutCubic(k), origin };
  }
  // blueprint -> satellite (or any map mode): an iris punches through the blueprint, the map settles
  const h = easeInOutCubic(k);
  return { drawMode: sceneMode, background: false, overlay: { reveal: 1, hole: h }, mapScale: 1.18 - 0.18 * easeOutCubic(k), origin };
};

/** Final mode of a scene (after its mode_at cuts) — what the next scene's iris starts from. */
export const finalMode = (scene: SceneSpec | undefined): MapMode | undefined => {
  if (!scene) return undefined;
  const cuts = scene.mode_at ?? [];
  return cuts.length ? cuts[cuts.length - 1].mode : scene.mode;
};

/**
 * Optional screen element: a framed blueprint inset ("cutaway card") that zooms out of a map point.
 *   { "type": "BlueprintCanvas", "at_pct": [50, 42], "size_pct": [86, 46], "label": "FIG. 1" }
 */
export const BlueprintInset: React.FC<ElementProps> = ({ spec, ctx, startF, endF }) => {
  const W = ctx.vp.W, H = ctx.vp.H;
  const k = easeOutCubic((ctx.frame - startF) / Math.max(1, Math.round(ctx.fps * 0.5)));
  const out = clamp01((endF - ctx.frame) / 8);
  const [cx, cy] = ((spec.at_pct as [number, number]) ?? [50, 44]).map((v, i) => (v / 100) * (i ? H : W));
  const [sw, sh] = ((spec.size_pct as [number, number]) ?? [86, 46]).map((v, i) => (v / 100) * (i ? H : W));
  const w = sw * (0.2 + 0.8 * k), h = sh * (0.2 + 0.8 * k);
  return (
    <div style={{ position: "absolute", left: cx - w / 2, top: cy - h / 2, width: w, height: h, opacity: Math.min(k * 2, out), overflow: "hidden", border: "8px solid #FFFFFF", borderRadius: 22, boxShadow: "0 24px 60px rgba(0,0,0,0.55)" }}>
      <div style={{ position: "absolute", left: -(cx - w / 2), top: -(cy - h / 2), width: W, height: H }}>
        <BlueprintCanvas W={W} H={H} t={ctx.frame / ctx.fps} label={spec.label as string | undefined} />
      </div>
    </div>
  );
};

/** Satellite flash used when a scene enters with blueprint_zoom from a non-blueprint scene: faint grid fade-out. */
export const BlueprintGridFlash: React.FC<{ W: number; H: number; t: number }> = ({ W, H, t }) => {
  const o = 1 - clamp01(t / 0.45);
  if (o <= 0) return null;
  return (
    <AbsoluteFill
      style={{
        opacity: o * 0.6,
        backgroundImage: `linear-gradient(${SCI.gridMajor} 2px, transparent 2px), linear-gradient(90deg, ${SCI.gridMajor} 2px, transparent 2px)`,
        backgroundSize: "200px 200px",
        backgroundPosition: `${W / 2}px ${H / 2}px`,
      }}
    />
  );
};
