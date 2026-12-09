import React from "react";
import { AbsoluteFill, random } from "remotion";
import { clamp01, lerp, presence } from "../lib/anim";
import { resolveColor } from "../lib/colors";
import { palette } from "../lib/style";
import { easeIn, GLASS_EDGE, inkOn, KICKER, settle, SOFT_TEXT_SHADOW } from "../lib/ui";
import { fonts, point, type ElementCtx, type ElementProps } from "./ctx";
import type { LngLat } from "../types";

/*
 * science-explainer toolkit: the "satellite flight + blueprint lab" look.
 * Every abstract idea gets a concrete icon: line-art glyphs that swarm, sit in lenses,
 * link into org charts, swing in as hero props, or spread as heat spots on the map.
 */

/* ------------------------------------------------------------------ glyph library
 * Line-art glyphs in a 100x100 box centred on (0,0) (x,y in -50..50). `c` = stroke/ink color,
 * `f` = fill for the few glyphs with a solid body. Keep them simple: they render at 30-400 px.
 */
type Glyph = (c: string, f: string) => React.ReactNode;
const sw = { fill: "none", strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

export const GLYPHS: Record<string, Glyph> = {
  mosquito: (c) => (
    <g stroke={c} {...sw} strokeWidth={3.2}>
      {/* wings */}
      <path d="M-2,-6 C-14,-34 -36,-36 -34,-22 C-32,-12 -14,-8 -2,-6 Z" fill={c} fillOpacity={0.16} />
      <path d="M4,-8 C10,-38 32,-42 32,-28 C32,-18 16,-10 4,-8 Z" fill={c} fillOpacity={0.16} />
      {/* abdomen, thorax, head, proboscis */}
      <path d="M-6,0 C-20,14 -30,26 -36,34" strokeWidth={7} />
      <ellipse cx={2} cy={-4} rx={9} ry={7} fill={c} fillOpacity={0.35} />
      <circle cx={13} cy={-10} r={5} fill={c} fillOpacity={0.35} />
      <path d="M17,-13 L36,-26" strokeWidth={2.2} />
      {/* legs */}
      <path d="M0,2 C-6,18 -10,30 -22,44 M4,2 C6,18 4,32 0,46 M8,0 C18,12 26,22 30,40 M-2,-2 C-16,4 -30,6 -44,4 M10,-2 C24,2 34,6 46,14 M6,-6 C18,-6 30,-2 42,-6" strokeWidth={1.8} />
    </g>
  ),
  bug: (c) => (
    <g stroke={c} {...sw} strokeWidth={3.2}>
      <ellipse cx={0} cy={6} rx={18} ry={24} fill={c} fillOpacity={0.18} />
      <circle cx={0} cy={-24} r={9} fill={c} fillOpacity={0.3} />
      <path d="M0,-16 L0,30 M-18,-2 L-34,-10 M-18,10 L-36,12 M-16,22 L-30,34 M18,-2 L34,-10 M18,10 L36,12 M16,22 L30,34 M-4,-32 L-12,-44 M4,-32 L12,-44" />
    </g>
  ),
  virus: (c) => (
    <g stroke={c} {...sw} strokeWidth={3.4}>
      <circle r={22} fill={c} fillOpacity={0.22} />
      {Array.from({ length: 10 }, (_, i) => {
        const a = (i / 10) * Math.PI * 2;
        const [x0, y0, x1, y1] = [Math.cos(a) * 22, Math.sin(a) * 22, Math.cos(a) * 36, Math.sin(a) * 36];
        return (
          <g key={i}>
            <line x1={x0} y1={y0} x2={x1} y2={y1} />
            <circle cx={x1} cy={y1} r={4.5} fill={c} />
          </g>
        );
      })}
      <circle cx={-7} cy={-5} r={4} /> <circle cx={8} cy={6} r={3} /> <circle cx={4} cy={-10} r={2} />
    </g>
  ),
  bacteria: (c) => (
    <g stroke={c} {...sw} strokeWidth={3.2}>
      <rect x={-34} y={-14} width={68} height={28} rx={14} fill={c} fillOpacity={0.2} transform="rotate(-25)" />
      <path d="M26,-22 C34,-30 40,-26 46,-34 M-26,22 C-34,30 -40,26 -46,34" strokeWidth={2} />
    </g>
  ),
  cell: (c) => (
    <g stroke={c} {...sw} strokeWidth={3}>
      <path d="M-34,0 C-34,-26 -10,-36 6,-34 C28,-32 38,-12 36,4 C34,26 12,36 -6,34 C-24,32 -34,18 -34,0 Z" fill={c} fillOpacity={0.15} />
      <circle cx={4} cy={-2} r={11} fill={c} fillOpacity={0.4} />
      <circle cx={-16} cy={14} r={3} /> <circle cx={20} cy={16} r={2.5} /> <circle cx={-14} cy={-16} r={2.5} />
    </g>
  ),
  dna: (c) => (
    <g stroke={c} {...sw} strokeWidth={3.2}>
      <path d="M-14,-44 C26,-30 26,-14 -14,0 C-54,14 -54,30 -14,44" transform="translate(14,0)" />
      <path d="M14,-44 C-26,-30 -26,-14 14,0 C54,14 54,30 14,44" transform="translate(-14,0)" />
      {[-34, -22, -10, 10, 22, 34].map((y) => (
        <line key={y} x1={-12 + Math.abs(y) * 0.1} y1={y} x2={12 - Math.abs(y) * 0.1} y2={y} strokeWidth={2} />
      ))}
    </g>
  ),
  flask: (c) => (
    <g stroke={c} {...sw} strokeWidth={3.2}>
      <path d="M-10,-40 L-10,-12 L-32,34 C-34,40 -30,44 -24,44 L24,44 C30,44 34,40 32,34 L10,-12 L10,-40 Z" fill={c} fillOpacity={0.12} />
      <path d="M-16,-40 L16,-40 M-22,20 L22,20" />
      <path d="M-26,26 L-22,20 L22,20 L28,30 L28,38 L-28,38 Z" fill={c} fillOpacity={0.35} stroke="none" />
      <circle cx={-6} cy={8} r={3} /> <circle cx={5} cy={-2} r={2} />
    </g>
  ),
  syringe: (c) => (
    <g stroke={c} {...sw} strokeWidth={3.2} transform="rotate(-40)">
      <rect x={-12} y={-30} width={24} height={52} rx={3} fill={c} fillOpacity={0.15} />
      <rect x={-10} y={-4} width={20} height={24} fill={c} fillOpacity={0.4} stroke="none" />
      <path d="M0,22 L0,46 M-6,-30 L-6,-40 L6,-40 L6,-30 M-14,-44 L14,-44 M-12,-18 L-4,-18 M-12,-8 L-4,-8 M-12,2 L-4,2" />
    </g>
  ),
  microscope: (c) => (
    <g stroke={c} {...sw} strokeWidth={3.2}>
      <path d="M-30,44 L34,44 M-6,44 C-30,30 -30,4 -8,-4" />
      <rect x={-2} y={-46} width={16} height={40} rx={3} fill={c} fillOpacity={0.2} transform="rotate(25 6 -26)" />
      <path d="M10,6 L26,6 M18,6 L18,30 M4,30 L30,30" />
    </g>
  ),
  machine: (c) => (
    <g stroke={c} {...sw} strokeWidth={3}>
      <rect x={-40} y={-36} width={56} height={72} rx={6} fill={c} fillOpacity={0.12} />
      <rect x={-32} y={-28} width={40} height={22} rx={3} />
      <circle cx={-22} cy={10} r={6} /> <circle cx={-2} cy={10} r={6} />
      <path d="M-34,26 L10,26 M16,-10 L40,-10 L40,6 L16,6" />
      <path d="M40,-2 L48,-2" strokeDasharray="3 4" />
    </g>
  ),
  swatter: (c, f) => (
    <g strokeLinejoin="round" strokeLinecap="round">
      <rect x={-5} y={-6} width={10} height={56} rx={5} fill={f} stroke={c} strokeWidth={3} />
      <rect x={-30} y={-52} width={60} height={50} rx={10} fill={f} stroke={c} strokeWidth={3.5} />
      {[-18, -6, 6, 18].map((x) => <line key={`v${x}`} x1={x} y1={-48} x2={x} y2={-6} stroke={c} strokeWidth={1.6} opacity={0.55} />)}
      {[-40, -28, -16].map((y) => <line key={`h${y}`} x1={-26} y1={y} x2={26} y2={y} stroke={c} strokeWidth={1.6} opacity={0.55} />)}
    </g>
  ),
  shield: (c) => (
    <g stroke={c} {...sw} strokeWidth={3.4}>
      <path d="M0,-40 L32,-28 C32,4 22,28 0,42 C-22,28 -32,4 -32,-28 Z" fill={c} fillOpacity={0.18} />
      <path d="M-12,0 L-2,10 L16,-10" strokeWidth={5} />
    </g>
  ),
  skull: (c) => (
    <g stroke={c} {...sw} strokeWidth={3.2}>
      <path d="M-28,4 C-30,-26 -14,-38 0,-38 C14,-38 30,-26 28,4 C26,14 18,16 16,24 L16,34 L-16,34 L-16,24 C-18,16 -26,14 -28,4 Z" fill={c} fillOpacity={0.15} />
      <circle cx={-11} cy={-6} r={7} fill={c} /> <circle cx={11} cy={-6} r={7} fill={c} />
      <path d="M-6,24 L-6,34 M6,24 L6,34 M0,4 L-4,12 L4,12 Z" />
    </g>
  ),
  person: (c) => (
    <g stroke={c} {...sw} strokeWidth={3.4}>
      <circle cx={0} cy={-26} r={13} fill={c} fillOpacity={0.2} />
      <path d="M-26,42 C-26,10 -14,-6 0,-6 C14,-6 26,10 26,42 Z" fill={c} fillOpacity={0.2} />
    </g>
  ),
  drop: (c) => (
    <g stroke={c} {...sw} strokeWidth={3.4}>
      <path d="M0,-42 C14,-20 30,-2 30,16 C30,32 16,42 0,42 C-16,42 -30,32 -30,16 C-30,-2 -14,-20 0,-42 Z" fill={c} fillOpacity={0.2} />
      <path d="M-14,16 C-14,24 -8,30 0,30" />
    </g>
  ),
  egg: (c) => (
    <g stroke={c} {...sw} strokeWidth={3.2}>
      <ellipse cx={0} cy={4} rx={24} ry={32} fill={c} fillOpacity={0.15} />
      <path d="M-24,4 L-12,-6 L-2,6 L8,-6 L18,6 L24,0" />
    </g>
  ),
  leaf: (c) => (
    <g stroke={c} {...sw} strokeWidth={3.2}>
      <path d="M-34,34 C-40,-20 4,-42 40,-40 C40,0 14,40 -34,34 Z" fill={c} fillOpacity={0.18} />
      <path d="M-34,34 C-10,10 10,-10 28,-28" />
    </g>
  ),
  factory: (c) => (
    <g stroke={c} {...sw} strokeWidth={3.2}>
      <path d="M-42,40 L-42,-6 L-18,8 L-18,-6 L6,8 L6,-6 L30,8 L30,-38 L42,-38 L42,40 Z" fill={c} fillOpacity={0.15} />
      <path d="M-30,24 L-22,24 M-8,24 L0,24 M14,24 L22,24" strokeWidth={5} />
    </g>
  ),
  chip: (c) => (
    <g stroke={c} {...sw} strokeWidth={3}>
      <rect x={-24} y={-24} width={48} height={48} rx={5} fill={c} fillOpacity={0.18} />
      <rect x={-11} y={-11} width={22} height={22} rx={2} />
      {[-14, 0, 14].map((k) => (
        <path key={k} d={`M${k},-24 L${k},-36 M${k},24 L${k},36 M-24,${k} L-36,${k} M24,${k} L36,${k}`} />
      ))}
    </g>
  ),
  satellite: (c) => (
    <g stroke={c} {...sw} strokeWidth={3}>
      <rect x={-9} y={-12} width={18} height={24} rx={3} fill={c} fillOpacity={0.3} />
      <rect x={-44} y={-10} width={28} height={20} fill={c} fillOpacity={0.15} />
      <rect x={16} y={-10} width={28} height={20} fill={c} fillOpacity={0.15} />
      <path d="M-16,0 L-9,0 M9,0 L16,0 M0,12 L0,22 M-8,30 C-4,24 4,24 8,30" />
    </g>
  ),
  globe: (c) => (
    <g stroke={c} {...sw} strokeWidth={3}>
      <circle r={38} fill={c} fillOpacity={0.12} />
      <ellipse rx={16} ry={38} />
      <path d="M-38,0 L38,0 M-32,-20 L32,-20 M-32,20 L32,20" />
    </g>
  ),
  ship: (c) => (
    <g stroke={c} {...sw} strokeWidth={3.2}>
      <path d="M-44,8 L44,8 L32,30 L-36,30 Z" fill={c} fillOpacity={0.2} />
      <path d="M-24,8 L-24,-10 L10,-10 L10,8 M-14,-10 L-14,-26 L0,-26 L0,-10" />
    </g>
  ),
  plane: (c) => (
    <g stroke={c} {...sw} strokeWidth={3}>
      <path d="M0,-44 C6,-44 6,-30 6,-18 L42,6 L42,14 L6,4 L6,26 L18,36 L18,42 L0,36 L-18,42 L-18,36 L-6,26 L-6,4 L-42,14 L-42,6 L-6,-18 C-6,-30 -6,-44 0,-44 Z" fill={c} fillOpacity={0.2} />
    </g>
  ),
  shark: (c) => (
    <g stroke={c} {...sw} strokeWidth={3}>
      <path d="M-44,6 C-20,-10 18,-14 40,2 C20,14 -18,16 -44,6 Z" fill={c} fillOpacity={0.2} />
      <path d="M-6,-8 L2,-30 L12,-8 M-44,6 L-50,-8 M-44,6 L-50,18 M22,4 L26,8" />
    </g>
  ),
  snake: (c) => (
    <g stroke={c} {...sw} strokeWidth={6}>
      <path d="M-40,30 C-20,30 -20,10 0,10 C20,10 20,-10 0,-12 C-16,-14 -14,-32 6,-32 L24,-32" />
      <circle cx={28} cy={-32} r={6} fill={c} stroke="none" />
    </g>
  ),
  house: (c) => (
    <g stroke={c} {...sw} strokeWidth={3.2}>
      <path d="M-36,0 L0,-34 L36,0 M-26,-8 L-26,38 L26,38 L26,-8" fill={c} fillOpacity={0.15} />
      <rect x={-8} y={12} width={16} height={26} />
    </g>
  ),
  bolt: (c) => <path d="M8,-44 L-24,6 L-2,6 L-10,44 L24,-8 L2,-8 Z" fill={c} fillOpacity={0.3} stroke={c} strokeWidth={3.2} strokeLinejoin="round" />,
  check: (c) => <path d="M-30,2 L-8,24 L32,-22" fill="none" stroke={c} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" />,
  cross: (c) => <path d="M-26,-26 L26,26 M26,-26 L-26,26" fill="none" stroke={c} strokeWidth={9} strokeLinecap="round" />,
  nobite: (c) => (
    <g stroke={c} {...sw} strokeWidth={5}>
      <circle r={36} />
      <path d="M-25,-25 L25,25" />
    </g>
  ),
  dot: (c) => <circle r={30} fill={c} />,
};

/** <g> with a glyph scaled to `size` px, at (x,y). Unknown names fall back to a dot. */
export const GlyphAt: React.FC<{ name: string; x?: number; y?: number; size: number; color: string; fill?: string; rot?: number; opacity?: number }> = ({
  name,
  x = 0,
  y = 0,
  size,
  color,
  fill,
  rot = 0,
  opacity = 1,
}) => (
  <g transform={`translate(${x},${y}) rotate(${rot}) scale(${size / 100})`} opacity={opacity}>
    {(GLYPHS[name] ?? GLYPHS.dot)(color, fill ?? color)}
  </g>
);

/* ------------------------------------------------------------------ helpers */
/** Semantic tones of the blueprint palette ("good", "danger", "accent", "male"...), a hex, or a palette key. */
export const tone = (key: string | undefined, ctx: ElementCtx, fallback = "#FFFFFF"): string => {
  if (!key) return fallback;
  if (key.startsWith("#")) return key;
  const bp = palette(ctx.assets.style, "blueprint");
  if (bp[key]) return bp[key];
  if (key === "accent") return ctx.assets.style.accent ?? "#FFE600";
  return resolveColor(key, ctx.assets.colors).fill;
};

const ease3 = (x: number) => 1 - Math.pow(1 - clamp01(x), 3);
const easeIO = (x: number) => {
  const t = clamp01(x);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};

/** Timing for a child item that may carry its own at_word / t, else a stagger slot. */
const childStartF = (item: Record<string, any>, ctx: ElementCtx, startF: number, i: number, stepS: number) =>
  item.at_word || item.t !== undefined ? Math.round(ctx.clock.at(item) * ctx.fps) : startF + Math.round(i * stepS * ctx.fps);

/** Screen px per km at the current camera for a lngLat (for radius_km). */
const pxPerKm = (ctx: ElementCtx, ll: LngLat) => (ctx.vp.world / (40075.016 * Math.cos((ll[1] * Math.PI) / 180))) * ctx.vp.depthScale(ll);

const Svg: React.FC<{ ctx: ElementCtx; children: React.ReactNode; opacity?: number }> = ({ ctx, children, opacity = 1 }) => (
  <svg width={ctx.vp.W} height={ctx.vp.H} viewBox={`0 0 ${ctx.vp.W} ${ctx.vp.H}`} style={{ position: "absolute", inset: 0, overflow: "visible", opacity }}>
    {children}
  </svg>
);

/* ------------------------------------------------------------------ blueprint stage (mode: "blueprint") */
/**
 * Flat blue blueprint-grid "lab" set (no map): deep blue ground, major + minor grid, soft centre glow.
 * The grid itself drifts with scene.blueprint.drift so the set never feels frozen.
 */
export const BlueprintStage: React.FC<{ pal: Record<string, string>; W: number; H: number; dx: number; dy: number; grid?: number }> = ({ pal, W, H, dx, dy, grid = 96 }) => {
  const minor = grid / 4;
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 46%, ${pal.ground_light} 0%, ${pal.ground} 52%, ${pal.ground_deep} 100%)` }}>
      <AbsoluteFill
        style={{
          backgroundImage: `linear-gradient(${pal.grid_minor} 1px, transparent 1px), linear-gradient(90deg, ${pal.grid_minor} 1px, transparent 1px)`,
          backgroundSize: `${minor}px ${minor}px`,
          backgroundPosition: `${dx % minor}px ${dy % minor}px`,
          opacity: 0.55,
        }}
      />
      <AbsoluteFill
        style={{
          backgroundImage: `linear-gradient(${pal.grid} 2px, transparent 2px), linear-gradient(90deg, ${pal.grid} 2px, transparent 2px)`,
          backgroundSize: `${grid}px ${grid}px`,
          backgroundPosition: `${dx % grid}px ${dy % grid}px`,
          opacity: 0.9,
        }}
      />
      <AbsoluteFill style={{ boxShadow: `inset 0 0 ${Math.round(W * 0.25)}px rgba(0,10,30,0.55)`, width: W, height: H }} />
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ IconSwarm */
/**
 * A swarm of line-art icons that fly in (staggered) and settle into an area, then wander.
 *   { "type": "IconSwarm", "icon": "mosquito", "count": 36, "area_pct": [8, 24, 92, 66], "from": "left" }
 *   map-anchored: "at": [lng, lat], "radius_km": 120  (or "radius_px")
 *   variant: line (default, white strokes) | badge (filled circle + white glyph: "good bugs") | dot
 */
export const IconSwarm: React.FC<ElementProps> = ({ spec, ctx, startF, endF }) => {
  const n = Math.max(1, Math.min(160, (spec.count as number) ?? 24));
  const size = (spec.size as number) ?? 64;
  const variant = (spec.variant as string) ?? "line";
  const color = tone(spec.color as string | undefined, ctx, variant === "line" ? "#FFFFFF" : tone("good", ctx));
  const seed = (spec.seed as string) ?? `${spec.icon}-${startF}`;
  const stagger = ((spec.stagger_s as number) ?? Math.min(0.06, 1.2 / n)) * ctx.fps;
  const flyF = Math.round(((spec.fly_s as number) ?? 0.7) * ctx.fps);
  const wander = (spec.wander as number) ?? 12;
  const pOut = presence(ctx.frame, startF, endF, 1, 10);
  // area: screen rect, or a circle around a (map-following) point
  const c = point(spec, ctx);
  const ll = Array.isArray(spec.at) ? (spec.at as LngLat) : null;
  const rad = c ? ((spec.radius_km as number) && ll ? (spec.radius_km as number) * pxPerKm(ctx, ll) : ((spec.radius_px as number) ?? 220)) : 0;
  const [x0, y0, x1, y1] = ((spec.area_pct as number[]) ?? [10, 24, 90, 68]).map((v, i) => (v / 100) * (i % 2 === 0 ? ctx.vp.W : ctx.vp.H));
  const from = (spec.from as string) ?? (c ? "center" : "left");
  const items = Array.from({ length: n }, (_, i) => {
    let tx: number, ty: number;
    if (c) {
      const a = random(`${seed}-a-${i}`) * Math.PI * 2;
      const r = Math.sqrt(random(`${seed}-r-${i}`)) * rad;
      tx = c[0] + Math.cos(a) * r;
      ty = c[1] + Math.sin(a) * r * ((spec.squash as number) ?? 0.8);
    } else {
      // jittered grid -> even spread
      const cols = Math.ceil(Math.sqrt((n * (x1 - x0)) / Math.max(1, y1 - y0)));
      const rows = Math.ceil(n / cols);
      const gx = i % cols, gy = Math.floor(i / cols);
      tx = x0 + ((gx + 0.5 + (random(`${seed}-x-${i}`) - 0.5) * 0.8) / cols) * (x1 - x0);
      ty = y0 + ((gy + 0.5 + (random(`${seed}-y-${i}`) - 0.5) * 0.8) / rows) * (y1 - y0);
    }
    const order = Math.floor(random(`${seed}-o-${i}`) * n);
    const s0 = startF + order * stagger;
    const k = ease3((ctx.frame - s0) / flyF);
    if (ctx.frame < s0) return null;
    const W = ctx.vp.W, H = ctx.vp.H;
    const src: [number, number] =
      from === "right" ? [W + 120, ty + (random(`${seed}-s-${i}`) - 0.5) * 300]
      : from === "top" ? [tx + (random(`${seed}-s-${i}`) - 0.5) * 300, -120]
      : from === "bottom" ? [tx + (random(`${seed}-s-${i}`) - 0.5) * 300, H + 120]
      : from === "center" ? (c ?? [W / 2, H / 2])
      : [-120, ty + (random(`${seed}-s-${i}`) - 0.5) * 300];
    const tt = (ctx.frame - s0) / ctx.fps;
    const wx = Math.sin(tt * 2.1 + i * 1.7) * wander * k;
    const wy = Math.cos(tt * 1.7 + i * 2.3) * wander * 0.7 * k;
    const x = lerp(src[0], tx, k) + wx;
    const y = lerp(src[1], ty, k) + wy;
    const heading = from === "right" ? 180 : 0;
    const rot = variant === "line" ? lerp(heading + (from === "center" ? (random(`${seed}-h-${i}`) - 0.5) * 360 : 0), (random(`${seed}-h-${i}`) - 0.5) * 50, k) + Math.sin(tt * 9 + i) * 4 : 0;
    const sc = (0.75 + random(`${seed}-z-${i}`) * 0.5) * (variant === "line" ? 1 : settle(ctx.frame, s0, 12));
    return { x, y, rot, sc, k, i };
  }).filter(Boolean) as { x: number; y: number; rot: number; sc: number; k: number; i: number }[];
  return (
    <Svg ctx={ctx} opacity={pOut}>
      {items.map((it) =>
        variant === "badge" ? (
          <g key={it.i} transform={`translate(${it.x},${it.y}) scale(${it.sc})`}>
            <circle r={size * 0.5} fill={color} stroke="#FFFFFF" strokeWidth={Math.max(2, size * 0.06)} />
            <GlyphAt name={(spec.icon as string) ?? "mosquito"} size={size * 0.62} color="#FFFFFF" />
          </g>
        ) : variant === "dot" ? (
          <g key={it.i} transform={`translate(${it.x},${it.y}) scale(${it.sc})`}>
            <circle r={size * 0.42} fill={color} opacity={0.35} />
            <circle r={size * 0.22} fill={color} stroke="#FFFFFF" strokeWidth={2} />
          </g>
        ) : (
          <GlyphAt key={it.i} name={(spec.icon as string) ?? "mosquito"} x={it.x} y={it.y} size={size * it.sc} color={color} rot={it.rot} opacity={0.35 + 0.65 * it.k} />
        ),
      )}
    </Svg>
  );
};

/* ------------------------------------------------------------------ LensCallout */
/**
 * Magnifier lens: ring draws on, a big glyph pops inside, italic label underneath,
 * optional count badge ("3,500") that counts up.
 *   { "type": "LensCallout", "at_pct": [50, 42], "icon": "mosquito", "label": "Aedes aegypti", "badge_value": 3500, "badge_label": "species" }
 */
export const LensCallout: React.FC<ElementProps> = ({ spec, ctx, startF, endF }) => {
  const pt = point(spec, ctx) ?? [ctx.vp.W / 2, ctx.vp.H * 0.42];
  const p = presence(ctx.frame, startF, endF, 6, 8);
  const r = (spec.radius as number) ?? 200;
  const ring = tone(spec.ring_color as string | undefined, ctx, "#FFFFFF");
  const acc = tone((spec.color as string) ?? "orange", ctx, "#EB932A");
  const draw = ease3((ctx.frame - startF) / (0.45 * ctx.fps));
  const s = settle(ctx.frame, startF, 16);
  const iconS = settle(ctx.frame, startF + 6, 14);
  const bob = Math.sin((ctx.frame - startF) / 9) * 4;
  const f = fonts(ctx);
  const val = spec.badge_value as number | undefined;
  const k = ease3((ctx.frame - startF - 8) / (0.8 * ctx.fps));
  const badge = val !== undefined ? `${spec.badge_prefix ?? ""}${Math.round(val * k).toLocaleString("en-US")}${spec.badge_suffix ?? ""}` : (spec.badge as string | undefined);
  const bS = settle(ctx.frame, startF + 8, 14);
  const lbl = easeIn(ctx.frame, startF + 10, 14);
  const id = `lens-${startF}`;
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: ctx.vp.W, height: ctx.vp.H, opacity: p }}>
      <svg width={ctx.vp.W} height={ctx.vp.H} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        <defs>
          <radialGradient id={id} cx="50%" cy="40%" r="60%">
            <stop offset="0%" stopColor="#5FA2E0" stopOpacity={0.55} />
            <stop offset="100%" stopColor="#0B4A8E" stopOpacity={0.85} />
          </radialGradient>
        </defs>
        <g transform={`translate(${pt[0]},${pt[1] + bob}) scale(${s})`}>
          <circle r={r * 1.18} fill="none" stroke={acc} strokeWidth={4} opacity={0.35 * draw} strokeDasharray="10 14" transform={`rotate(${(ctx.frame - startF) * 0.6})`} />
          <circle r={r} fill={`url(#${id})`} />
          <circle r={r} fill="none" stroke={ring} strokeWidth={10} pathLength={1} strokeDasharray={`${draw} 1`} transform="rotate(-90)" />
          <path d={`M${r * 0.7},${r * 0.7} L${r * 1.05},${r * 1.05}`} stroke={ring} strokeWidth={22} strokeLinecap="round" opacity={draw} />
          <g transform={`scale(${iconS})`}>
            <GlyphAt name={(spec.icon as string) ?? "mosquito"} size={r * 1.25} color="#FFFFFF" rot={(spec.icon_rot as number) ?? 0} />
          </g>
        </g>
      </svg>
      {badge ? (
        <div
          style={{
            position: "absolute",
            left: pt[0] - r * 0.95,
            top: pt[1] - r * 1.05,
            transform: `translate(-50%,-50%) scale(${bS}) rotate(-4deg)`,
            background: acc,
            color: inkOn(acc),
            fontFamily: f.title,
            fontWeight: 900,
            fontSize: 92,
            lineHeight: 1,
            padding: "14px 30px 12px",
            borderRadius: 20,
            boxShadow: "0 14px 34px rgba(0,0,0,0.45)",
            whiteSpace: "nowrap",
            textAlign: "center",
          }}
        >
          {badge}
          {spec.badge_label ? <div style={{ ...KICKER, fontSize: 30, marginTop: 6, opacity: 0.85 }}>{spec.badge_label as string}</div> : null}
        </div>
      ) : null}
      {spec.label ? (
        <div
          style={{
            position: "absolute",
            left: pt[0],
            top: pt[1] + r * 1.22,
            transform: `translate(-50%, 0) translateY(${(1 - lbl) * 24}px)`,
            opacity: lbl,
            fontFamily: f.title,
            fontWeight: 900,
            fontStyle: "italic",
            fontSize: (spec.label_size as number) ?? 76,
            color: acc,
            textShadow: SOFT_TEXT_SHADOW,
            whiteSpace: "nowrap",
          }}
        >
          {spec.label as string}
        </div>
      ) : null}
    </div>
  );
};

/* ------------------------------------------------------------------ IconRow */
/**
 * A row of round icon tokens that pop in one by one; optional highlight ring on one item.
 *   { "type": "IconRow", "y_pct": 62, "items": [{ "icon": "shark", "label": "Sharks" }, { "icon": "mosquito", "label": "Mosquitoes", "color": "danger" }], "highlight": 1 }
 *   items may carry their own at_word / t; else step_s apart. Works as "virus labels" too (icon "virus", label "ZIKA").
 */
export const IconRow: React.FC<ElementProps> = ({ spec, ctx, startF, endF }) => {
  const items = (spec.items as Record<string, any>[]) ?? [];
  const p = presence(ctx.frame, startF, endF, 4, 8);
  const y = (((spec.y_pct as number) ?? 60) / 100) * ctx.vp.H;
  const size = (spec.size as number) ?? Math.min(200, (ctx.vp.W - 120) / Math.max(1, items.length) - 30);
  const gap = (ctx.vp.W - 120) / Math.max(1, items.length);
  const hi = spec.highlight as number | undefined;
  const hiF = spec.highlight_word || spec.highlight_t !== undefined ? Math.round(ctx.clock.at({ at_word: spec.highlight_word, t: spec.highlight_t }) * ctx.fps) : startF + Math.round((items.length * ((spec.step_s as number) ?? 0.3) + 0.3) * ctx.fps);
  const hk = hi !== undefined ? ease3((ctx.frame - hiF) / 10) : 0;
  const f = fonts(ctx);
  return (
    <div style={{ position: "absolute", left: 60, top: y, width: ctx.vp.W - 120, height: 0, opacity: p }}>
      {items.map((it, i) => {
        const s0 = childStartF(it, ctx, startF, i, (spec.step_s as number) ?? 0.3);
        if (ctx.frame < s0) return null;
        const s = settle(ctx.frame, s0, 14);
        const col = tone(it.color as string | undefined, ctx, "#FFFFFF");
        const isHi = hi === i;
        const dim = hi !== undefined && !isHi ? 1 - 0.45 * hk : 1;
        const big = isHi ? 1 + 0.18 * hk : 1;
        return (
          <div key={i} style={{ position: "absolute", left: gap * (i + 0.5), top: 0, transform: `translate(-50%,-50%) scale(${s * big})`, opacity: dim, display: "flex", flexDirection: "column", alignItems: "center" }}>
            <svg width={size} height={size} viewBox={`${-size / 2} ${-size / 2} ${size} ${size}`} style={{ overflow: "visible" }}>
              <circle r={size * 0.47} fill="rgba(8,30,60,0.72)" stroke={isHi ? ctx.assets.style.accent : col} strokeWidth={isHi ? 8 : 5} />
              <GlyphAt name={it.icon ?? "dot"} size={size * 0.62} color={col} />
            </svg>
            {it.label ? (
              <div style={{ ...KICKER, marginTop: 10, fontFamily: f.ui, fontSize: (spec.label_size as number) ?? Math.max(24, size * 0.2), color: isHi ? ctx.assets.style.accent : "#FFFFFF", textShadow: SOFT_TEXT_SHADOW, whiteSpace: "nowrap" }}>
                {it.label}
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
};

/* ------------------------------------------------------------------ LinkedBadges */
/**
 * Org-chart / cause-effect badges: round nodes pop in (each on its own word) and links draw
 * between them as soon as both ends exist. Nodes sit at at_pct or follow the map with at.
 *   { "type": "LinkedBadges", "nodes": [
 *       { "id": "lab", "text": "LAB", "sub": "Debug team", "color": "#2D7FF9", "at_pct": [34, 34], "at_word": "team" },
 *       { "id": "parent", "text": "HQ", "sub": "Parent company", "color": "#FFFFFF", "at_pct": [66, 34], "at_word": "part" },
 *       { "id": "bugs", "icon": "mosquito", "sub": "Good bugs", "color": "good", "at_pct": [50, 54], "at_word": "good" } ],
 *     "links": [["lab", "parent"], ["lab", "bugs"]] }
 */
export const LinkedBadges: React.FC<ElementProps> = ({ spec, ctx, startF, endF }) => {
  const nodes = (spec.nodes as Record<string, any>[]) ?? [];
  const p = presence(ctx.frame, startF, endF, 4, 8);
  const r = (spec.radius as number) ?? 104;
  const f = fonts(ctx);
  const pos = new Map<string, { x: number; y: number; s0: number }>();
  nodes.forEach((n, i) => {
    const pt = point({ type: "node", ...n }, ctx) ?? [ctx.vp.W / 2, ctx.vp.H / 2];
    pos.set(n.id ?? String(i), { x: pt[0], y: pt[1], s0: childStartF(n, ctx, startF, i, (spec.step_s as number) ?? 0.45) });
  });
  const linkCol = tone(spec.link_color as string | undefined, ctx, "#FFFFFF");
  return (
    <div style={{ position: "absolute", inset: 0, opacity: p }}>
      <svg width={ctx.vp.W} height={ctx.vp.H} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        {((spec.links as [string, string][]) ?? []).map(([a, b], i) => {
          const A = pos.get(a), B = pos.get(b);
          if (!A || !B) return null;
          const k = ease3((ctx.frame - Math.max(A.s0, B.s0) - 4) / 10);
          if (k <= 0) return null;
          const d = Math.hypot(B.x - A.x, B.y - A.y) || 1;
          const [ux, uy] = [(B.x - A.x) / d, (B.y - A.y) / d];
          const [sx, sy] = [A.x + ux * r, A.y + uy * r];
          const [ex, ey] = [B.x - ux * r, B.y - uy * r];
          return (
            <g key={i}>
              <line x1={sx} y1={sy} x2={lerp(sx, ex, k)} y2={lerp(sy, ey, k)} stroke="rgba(0,0,0,0.45)" strokeWidth={14} strokeLinecap="round" />
              <line x1={sx} y1={sy} x2={lerp(sx, ex, k)} y2={lerp(sy, ey, k)} stroke={linkCol} strokeWidth={7} strokeLinecap="round" strokeDasharray={spec.dashed ? "2 16" : undefined} />
            </g>
          );
        })}
        {nodes.map((n, i) => {
          const P = pos.get(n.id ?? String(i))!;
          if (ctx.frame < P.s0) return null;
          const s = settle(ctx.frame, P.s0, 14);
          const col = tone(n.color as string | undefined, ctx, "#2D7FF9");
          const ink = inkOn(col.startsWith("#") ? col : "#2D7FF9");
          const rr = (n.radius as number) ?? r;
          return (
            <g key={i} transform={`translate(${P.x},${P.y}) scale(${s})`}>
              <circle r={rr + 10} fill="rgba(0,0,0,0.35)" />
              <circle r={rr} fill={col} stroke="#FFFFFF" strokeWidth={8} />
              {n.icon ? <GlyphAt name={n.icon} size={rr * 1.25} color={ink} /> : null}
              {n.text ? (
                <text textAnchor="middle" dominantBaseline="central" fontFamily={f.title} fontWeight={900} fontSize={(n.text_size as number) ?? Math.min(rr * 0.9, (rr * 3.2) / Math.max(1, String(n.text).length))} fill={ink}>
                  {n.text}
                </text>
              ) : null}
            </g>
          );
        })}
      </svg>
      {nodes.map((n, i) => {
        const P = pos.get(n.id ?? String(i))!;
        if (!n.sub || ctx.frame < P.s0 + 4) return null;
        const e = easeIn(ctx.frame, P.s0 + 4, 12);
        const rr = (n.radius as number) ?? r;
        return (
          <div
            key={`s${i}`}
            style={{
              position: "absolute",
              left: P.x,
              top: P.y + rr + 26,
              transform: `translate(-50%,0) translateY(${(1 - e) * 16}px)`,
              opacity: e,
              ...KICKER,
              fontFamily: f.ui,
              fontSize: 30,
              color: "#FFFFFF",
              background: "rgba(6,20,40,0.78)",
              border: `2px solid ${GLASS_EDGE}`,
              borderRadius: 14,
              padding: "8px 16px",
              whiteSpace: "nowrap",
            }}
          >
            {n.sub}
          </div>
        );
      })}
    </div>
  );
};

/* ------------------------------------------------------------------ LineChartPanel */
/**
 * Translucent dark chart card over the map: lines draw on one after another, end dots + value
 * labels, optional x labels and a big headline value; shrinks away at its end.
 *   { "type": "LineChartPanel", "title": "Dengue cases", "at_pct": [50, 40],
 *     "series": [{ "label": "Mosquitoes", "color": "danger", "values": [100, 92, 60, 31, 18] },
 *                { "label": "Dengue", "color": "orange", "values": [100, 95, 70, 40, 22] }],
 *     "x_labels": ["2018", "2020", "2022"], "headline": "-80%" }
 */
export const LineChartPanel: React.FC<ElementProps> = ({ spec, ctx, startF, endF }) => {
  const pt = point(spec, ctx) ?? [ctx.vp.W / 2, ctx.vp.H * 0.4];
  const W = (spec.width as number) ?? 880;
  const H = (spec.height as number) ?? 560;
  const series = (spec.series as { label?: string; color?: string; values: number[] }[]) ?? [];
  const all = series.flatMap((s) => s.values);
  const lo = (spec.y_min as number) ?? Math.min(0, ...all);
  const hi = (spec.y_max as number) ?? Math.max(1, ...all);
  const pad = { l: 40, r: 150, t: 120, b: 80 };
  const iw = W - pad.l - pad.r, ih = H - pad.t - pad.b;
  const inK = ease3((ctx.frame - startF) / 12);
  const outK = ease3((ctx.frame - (endF - 10)) / 10);
  const s = (0.85 + 0.15 * inK) * (1 - outK * 0.8);
  const op = inK * (1 - outK);
  const drawF = ((spec.draw_s as number) ?? 1.4) * ctx.fps;
  const stepF = ((spec.series_step_s as number) ?? 0.35) * ctx.fps;
  const f = fonts(ctx);
  const xy = (v: number, i: number, n: number): [number, number] => [pad.l + (n > 1 ? i / (n - 1) : 0.5) * iw, pad.t + ih - ((v - lo) / (hi - lo || 1)) * ih];
  const fmt = (v: number) => `${spec.y_prefix ?? ""}${Math.round(v).toLocaleString("en-US")}${spec.y_suffix ?? ""}`;
  const hl = spec.headline as string | undefined;
  const hlK = settle(ctx.frame, startF + Math.round(drawF + stepF * series.length), 14);
  return (
    <div
      style={{
        position: "absolute",
        left: pt[0],
        top: pt[1],
        width: W,
        height: H,
        transform: `translate(-50%,-50%) scale(${s})`,
        opacity: op,
        background: "linear-gradient(180deg, rgba(10,16,24,0.78), rgba(6,10,16,0.84))",
        border: `2px solid ${GLASS_EDGE}`,
        borderRadius: 30,
        boxShadow: "0 24px 60px rgba(0,0,0,0.5)",
        fontFamily: f.ui,
      }}
    >
      <div style={{ position: "absolute", left: 40, top: 30, ...KICKER, fontSize: 32, color: "#FFFFFF" }}>{(spec.title as string) ?? ""}</div>
      {spec.subtitle ? <div style={{ position: "absolute", left: 40, top: 74, fontSize: 24, fontWeight: 700, color: "rgba(255,255,255,0.6)" }}>{spec.subtitle as string}</div> : null}
      <svg width={W} height={H} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        {[0, 0.25, 0.5, 0.75, 1].map((g) => (
          <line key={g} x1={pad.l} x2={pad.l + iw} y1={pad.t + ih * g} y2={pad.t + ih * g} stroke="rgba(255,255,255,0.12)" strokeWidth={2} strokeDasharray={g === 1 ? undefined : "4 8"} />
        ))}
        {series.map((se, si) => {
          const col = tone(se.color, ctx, ["#E5383B", "#F28C28", "#3AA0FF", "#1BB85F"][si % 4]);
          const k = clamp01((ctx.frame - startF - 8 - si * stepF) / drawF);
          if (k <= 0) return null;
          const n = se.values.length;
          const pts = se.values.map((v, i) => xy(v, i, n));
          const d = pts.map((q, i) => `${i ? "L" : "M"}${q[0].toFixed(1)},${q[1].toFixed(1)}`).join(" ");
          const e = easeIO(k);
          // head position along the polyline
          const segF = e * (n - 1);
          const i0 = Math.min(n - 2, Math.floor(segF));
          const head = n > 1 ? [lerp(pts[i0][0], pts[i0 + 1][0], segF - i0), lerp(pts[i0][1], pts[i0 + 1][1], segF - i0)] : pts[0];
          const val = n > 1 ? lerp(se.values[i0], se.values[i0 + 1], segF - i0) : se.values[0];
          return (
            <g key={si}>
              <path d={d} fill="none" stroke={col} strokeWidth={14} strokeOpacity={0.25} pathLength={1} strokeDasharray={`${e} 1`} strokeLinecap="round" strokeLinejoin="round" />
              <path d={d} fill="none" stroke={col} strokeWidth={6} pathLength={1} strokeDasharray={`${e} 1`} strokeLinecap="round" strokeLinejoin="round" />
              <circle cx={head[0]} cy={head[1]} r={11} fill={col} stroke="#FFFFFF" strokeWidth={4} />
              <text x={head[0] + 20} y={head[1] - 2} fill={col} fontFamily={f.title} fontWeight={900} fontSize={34} dominantBaseline="central">
                {fmt(val)}
              </text>
              {se.label ? (
                <text x={head[0] + 20} y={head[1] + 32} fill="rgba(255,255,255,0.75)" fontFamily={f.ui} fontWeight={700} fontSize={22} dominantBaseline="central" letterSpacing="0.1em">
                  {se.label.toUpperCase()}
                </text>
              ) : null}
            </g>
          );
        })}
        {((spec.x_labels as string[]) ?? []).map((xl, i, arr) => (
          <text key={i} x={pad.l + (arr.length > 1 ? i / (arr.length - 1) : 0.5) * iw} y={pad.t + ih + 46} textAnchor="middle" fill="rgba(255,255,255,0.6)" fontWeight={700} fontSize={26} fontFamily={f.ui}>
            {xl}
          </text>
        ))}
      </svg>
      {hl ? (
        <div
          style={{
            position: "absolute",
            right: 34,
            top: 24,
            transform: `scale(${hlK})`,
            transformOrigin: "100% 0%",
            background: ctx.assets.style.accent,
            color: inkOn(ctx.assets.style.accent),
            fontFamily: f.title,
            fontWeight: 900,
            fontSize: 64,
            lineHeight: 1,
            padding: "10px 22px 8px",
            borderRadius: 16,
          }}
        >
          {hl}
        </div>
      ) : null}
    </div>
  );
};

/* ------------------------------------------------------------------ HeroIcon */
/**
 * One big prop that swings in on its pivot with motion-blur ghosts, gets a label chip,
 * and whips out at its end: the "project Debug -> fly swatter" visual pun.
 *   { "type": "HeroIcon", "icon": "swatter", "at_pct": [56, 46], "size": 520, "color": "#F28C28", "chip": "Debug", "at_word": "Debug", "until_word": "see" }
 *   enter: swing (default) | pop | drop; exit: whip (default) | fade
 */
export const HeroIcon: React.FC<ElementProps> = ({ spec, ctx, startF, endF }) => {
  const pt = point(spec, ctx) ?? [ctx.vp.W / 2, ctx.vp.H * 0.45];
  const size = (spec.size as number) ?? 480;
  const fill = tone((spec.color as string) ?? "orange", ctx, "#F28C28");
  const ink = (spec.ink as string) ?? "#1B1B1B";
  const enter = (spec.enter as string) ?? "swing";
  const inF = Math.round(0.42 * ctx.fps);
  const x = clamp01((ctx.frame - startF) / inF);
  // back-out swing: -75deg -> +8 -> 0
  const back = x <= 0 ? 0 : 1 + 2.4 * Math.pow(x - 1, 3) + 1.4 * Math.pow(x - 1, 2);
  const exitF = Math.round(0.3 * ctx.fps);
  const ox = (spec.exit as string) === "fade" ? 0 : ease3((ctx.frame - (endF - exitF)) / exitF);
  const fadeOut = (spec.exit as string) === "fade" ? presence(ctx.frame, startF, endF, 1, 8) : 1;
  const angleAt = (k: number, o: number) => (enter === "swing" ? lerp(-75, 0, k) : 0) + o * 95;
  const ang = angleAt(back, ox);
  const sc = enter === "pop" ? settle(ctx.frame, startF, 14) : 1;
  const dy = enter === "drop" ? (1 - ease3(x)) * -ctx.vp.H * 0.6 : 0;
  const pivot: [number, number] = [pt[0], pt[1] + size * 0.45];
  const vel = Math.abs(angleAt(back, ox) - angleAt(clamp01((ctx.frame - 1 - startF) / inF), ease3((ctx.frame - 1 - (endF - exitF)) / exitF)));
  const chipK = settle(ctx.frame, startF + inF - 2, 12);
  const f = fonts(ctx);
  const ghosts = enter === "swing" && vel > 3 ? [0.33, 0.66].map((g) => ({ a: ang - Math.sign(ang - angleAt(back, 0) || -1) * vel * g * 2.2, o: 0.28 * (1 - g) })) : [];
  const glyph = (a: number, o: number, key: string) => (
    <g key={key} opacity={o} transform={`rotate(${a} ${pivot[0]} ${pivot[1]}) translate(0 ${dy})`}>
      <GlyphAt name={(spec.icon as string) ?? "swatter"} x={pt[0]} y={pt[1]} size={size} color={ink} fill={fill} />
    </g>
  );
  return (
    <div style={{ position: "absolute", inset: 0, opacity: fadeOut * (1 - 0.6 * ox) }}>
      <svg width={ctx.vp.W} height={ctx.vp.H} style={{ position: "absolute", inset: 0, overflow: "visible", filter: "drop-shadow(0 18px 24px rgba(0,0,0,0.45))" }}>
        {ghosts.map((g, i) => glyph(g.a, g.o, `g${i}`))}
        <g transform={`translate(${pt[0]} ${pt[1]}) scale(${sc}) translate(${-pt[0]} ${-pt[1]})`}>{glyph(ang, 1, "main")}</g>
      </svg>
      {spec.chip && ox < 0.5 ? (
        <div
          style={{
            position: "absolute",
            left: pt[0],
            top: pt[1] - size * 0.28,
            transform: `translate(-50%,-50%) rotate(${ang * 0.6 - 4}deg) scale(${chipK})`,
            background: tone((spec.chip_color as string) ?? "#2D7FF9", ctx),
            color: "#FFFFFF",
            fontFamily: f.title,
            fontWeight: 900,
            fontSize: (spec.chip_size as number) ?? 72,
            padding: "10px 30px 8px",
            borderRadius: 18,
            boxShadow: "0 12px 30px rgba(0,0,0,0.45)",
            whiteSpace: "nowrap",
          }}
        >
          {spec.chip as string}
        </div>
      ) : null}
    </div>
  );
};

/* ------------------------------------------------------------------ HeatSpots (map plane) */
/**
 * Soft danger / coverage zones that bloom on the ground (inside the pitched map plane), one after another.
 *   { "type": "HeatSpots", "color": "danger", "points": [[-80.2, 25.8, 180], [-90.1, 29.9, 140]], "stagger_s": 0.18, "grow_s": 0.8 }
 *   each point = [lng, lat, radius_km]; "pulse": true breathes the opacity.
 */
export const HeatSpots: React.FC<ElementProps> = ({ spec, ctx, startF, endF }) => {
  const pts = (spec.points as [number, number, number?][]) ?? [];
  const col = tone((spec.color as string) ?? "danger", ctx, "#DA1A1C");
  const p = presence(ctx.frame, startF, endF, 4, 12);
  const stg = ((spec.stagger_s as number) ?? 0.16) * ctx.fps;
  const grow = ((spec.grow_s as number) ?? 0.8) * ctx.fps;
  const op = (spec.opacity as number) ?? 0.62;
  const id = `heat-${startF}`;
  return (
    <g opacity={p}>
      <defs>
        <radialGradient id={id}>
          <stop offset="0%" stopColor={col} stopOpacity={op} />
          <stop offset="55%" stopColor={col} stopOpacity={op * 0.75} />
          <stop offset="100%" stopColor={col} stopOpacity={0} />
        </radialGradient>
      </defs>
      {pts.map((q, i) => {
        const k = ease3((ctx.frame - startF - i * stg) / grow);
        if (k <= 0) return null;
        const ll: LngLat = [q[0], q[1]];
        const [x, y] = ctx.vp.plane(ll);
        const rpx = (q[2] ?? 150) * (ctx.vp.world / (40075.016 * Math.cos((ll[1] * Math.PI) / 180)));
        const breathe = spec.pulse ? 0.85 + 0.15 * Math.sin((ctx.frame - startF) / 8 + i) : 1;
        return <circle key={i} cx={x} cy={y} r={Math.max(2, rpx * k)} fill={`url(#${id})`} opacity={breathe} />;
      })}
    </g>
  );
};
