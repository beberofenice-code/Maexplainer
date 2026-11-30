import React from "react";
import { AbsoluteFill } from "remotion";
import { clamp01, lerp, pop, presence } from "../lib/anim";
import { colorOf, flagOf, fonts, point, shade, TEXT_SHADOW, type ElementProps } from "./ctx";
import { NationFlagArt } from "./Flags";

/* Story FX for history-comedy / geopolitics shorts (all screen-space, CPU-cheap DOM + SVG). */

/** Giant yellow number + white line under it ("116 YEARS" / "of war over one throne"). */
export const HookBigStat: React.FC<ElementProps> = ({ spec, ctx, startF, endF }) => {
  const p = presence(ctx.frame, startF, endF, 6, 8);
  const s = pop(ctx.frame, startF, 14);
  const f = fonts(ctx);
  const value = spec.value as number | undefined;
  const countS = (spec.count_s as number) ?? 0.9;
  const k = clamp01((ctx.frame - startF) / (ctx.fps * countS));
  const eased = 1 - Math.pow(1 - k, 3);
  const shown = value !== undefined ? Math.round(lerp((spec.from as number) ?? 0, value, spec.count === false ? 1 : eased)) : undefined;
  const big = shown !== undefined ? `${spec.prefix ?? ""}${shown.toLocaleString("en-US")}${spec.suffix ?? ""}` : (spec.big as string);
  const shake = ctx.frame - startF < 8 ? Math.sin(ctx.frame * 2.7) * (8 - (ctx.frame - startF)) : 0;
  const y = ((spec.y_pct as number) ?? 30) / 100 * ctx.vp.H;
  const color = (spec.text_color as string) ?? ctx.assets.style.accent ?? "#FFE600";
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: y, textAlign: "center", opacity: p, transform: `translate(${shake}px,-50%) scale(${s})` }}>
      <div
        style={{
          fontFamily: f.title,
          fontWeight: 900,
          fontSize: (spec.size as number) ?? 250,
          lineHeight: 0.95,
          color,
          letterSpacing: -4,
          textShadow: "0 10px 0 rgba(0,0,0,0.85), 0 0 40px rgba(0,0,0,0.6)",
          WebkitTextStroke: "6px #111",
          paintOrder: "stroke fill",
        }}
      >
        {big}
      </div>
      {spec.text ? (
        <div style={{ fontFamily: f.title, fontWeight: 900, fontSize: (spec.text_size as number) ?? 74, color: "#FFFFFF", textTransform: "uppercase", textShadow: TEXT_SHADOW, marginTop: 10, padding: "0 60px" }}>
          {spec.text as string}
        </div>
      ) : null}
    </div>
  );
};

const ICONS: Record<string, (c: string) => React.ReactNode> = {
  sword: (c) => (
    <g>
      <path d="M-4,-34 L4,-34 L4,14 L-4,14 Z" fill="#E6EBEF" stroke="#111" strokeWidth={3} />
      <rect x={-16} y={12} width={32} height={8} rx={3} fill={c} stroke="#111" strokeWidth={3} />
      <rect x={-4} y={20} width={8} height={14} fill="#6B4423" stroke="#111" strokeWidth={3} />
    </g>
  ),
  crown: (c) => <path d="M-28,18 L-30,-14 L-14,0 L0,-22 L14,0 L30,-14 L28,18 Z" fill="#F2C230" stroke="#111" strokeWidth={3.5} strokeLinejoin="round" />,
  faith: () => (
    <g>
      <circle r={26} fill="none" stroke="#FFE38A" strokeWidth={5} />
      <path d="M-5,-22 L5,-22 L5,-6 L18,-6 L18,4 L5,4 L5,24 L-5,24 L-5,4 L-18,4 L-18,-6 L-5,-6 Z" fill="#FFFFFF" stroke="#111" strokeWidth={3} />
    </g>
  ),
  shield: (c) => <path d="M0,-28 L24,-18 Q24,14 0,28 Q-24,14 -24,-18 Z" fill={c} stroke="#111" strokeWidth={3.5} />,
  coin: () => (
    <g>
      <circle r={24} fill="#F2C230" stroke="#111" strokeWidth={3.5} />
      <circle r={15} fill="none" stroke="#B38A12" strokeWidth={3} />
    </g>
  ),
  heart: () => <path d="M0,24 C-34,0 -26,-26 -12,-26 C-4,-26 0,-18 0,-14 C0,-18 4,-26 12,-26 C26,-26 34,0 0,24 Z" fill="#E5383B" stroke="#111" strokeWidth={3.5} />,
  star: () => <path d="M0,-26 L7,-8 L26,-8 L11,4 L16,24 L0,12 L-16,24 L-11,4 L-26,-8 L-7,-8 Z" fill="#FFD23F" stroke="#111" strokeWidth={3} />,
  book: () => (
    <g>
      <rect x={-22} y={-26} width={44} height={52} rx={4} fill="#7B3F2B" stroke="#111" strokeWidth={3.5} />
      <line x1={-12} y1={-14} x2={12} y2={-14} stroke="#F2C230" strokeWidth={3} />
    </g>
  ),
  horse: () => <path d="M-22,22 L-20,-2 Q-24,-22 -4,-26 L10,-30 L22,-18 L14,-12 L6,-14 L8,22 Z" fill="#8A5A34" stroke="#111" strokeWidth={3.5} strokeLinejoin="round" />,
  people: () => (
    <g>
      <circle cx={-12} cy={-12} r={10} fill="#F2C9A0" stroke="#111" strokeWidth={3} />
      <circle cx={12} cy={-12} r={10} fill="#F2C9A0" stroke="#111" strokeWidth={3} />
      <path d="M-26,24 Q-12,-6 2,24 Z M-2,24 Q12,-6 26,24 Z" fill="#5B6B7A" stroke="#111" strokeWidth={3} />
    </g>
  ),
};

/**
 * RPG character stat card: ribbon with the name, optional flag, and 3 icon counters
 * that count up one after the other ("0 / 0 / 100").
 *   { "type": "RpgStatCard", "title": "JOAN OF ARC", "subtitle": "Peasant, 17", "country": "kingdom_of_france",
 *     "stats": [{ "icon": "sword", "label": "Military training", "value": 0 }, ...], "at_pct": [50, 34] }
 */
export const RpgStatCard: React.FC<ElementProps> = ({ spec, ctx, startF, endF }) => {
  const pt = point(spec, ctx) ?? [ctx.vp.W / 2, ctx.vp.H * 0.34];
  const p = presence(ctx.frame, startF, endF, 8, 8);
  const s = pop(ctx.frame, startF, 14);
  const f = fonts(ctx);
  const nation = (spec.country as string) ?? "highlight";
  const colors = flagOf(nation, ctx);
  const stats = (spec.stats as { icon: string; label: string; value: number; suffix?: string }[]) ?? [];
  const step = (spec.stat_step_s as number) ?? 0.45;
  const W = (spec.width as number) ?? 860;
  return (
    <div style={{ position: "absolute", left: pt[0], top: pt[1], transform: `translate(-50%,-50%) scale(${s})`, opacity: p, width: W }}>
      {/* ribbon */}
      <div style={{ position: "relative", height: 116, marginBottom: -26, zIndex: 2 }}>
        <svg width={W} height={116} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
          <path d={`M0,22 L60,22 L40,58 L60,94 L0,94 Z`} fill={shade(colors[0], -0.4)} stroke="#111" strokeWidth={4} />
          <path d={`M${W},22 L${W - 60},22 L${W - 40},58 L${W - 60},94 L${W},94 Z`} fill={shade(colors[0], -0.4)} stroke="#111" strokeWidth={4} />
          <rect x={40} y={8} width={W - 80} height={96} rx={10} fill={colors[0]} stroke="#111" strokeWidth={5} />
          <rect x={52} y={18} width={W - 104} height={12} rx={6} fill="#FFFFFF" opacity={0.22} />
        </svg>
        <div style={{ position: "absolute", left: 0, right: 0, top: 18, textAlign: "center", fontFamily: f.era, fontWeight: 900, fontSize: 64, color: "#FFFFFF", letterSpacing: 3, textShadow: "0 4px 0 rgba(0,0,0,0.6)" }}>
          {spec.title as string}
        </div>
      </div>
      <div
        style={{
          background: "linear-gradient(180deg, #2B2520 0%, #1B1714 100%)",
          border: "6px solid #C9A45C",
          borderRadius: 24,
          padding: "52px 40px 34px",
          boxShadow: "0 18px 40px rgba(0,0,0,0.6), inset 0 0 0 3px #5A4528",
        }}
      >
        {spec.subtitle ? (
          <div style={{ fontFamily: f.body, fontStyle: "italic", fontWeight: 700, fontSize: 40, color: "#E8DCC0", textAlign: "center", marginBottom: 22 }}>{spec.subtitle as string}</div>
        ) : null}
        <div style={{ display: "flex", justifyContent: "space-around" }}>
          {stats.slice(0, 3).map((st, i) => {
            const t0 = startF + Math.round(ctx.fps * (0.35 + i * step));
            const k = clamp01((ctx.frame - t0) / (ctx.fps * 0.5));
            const v = Math.round(st.value * (1 - Math.pow(1 - k, 3)));
            const sp = pop(ctx.frame, t0, 10);
            const hi = st.value >= 100;
            return (
              <div key={i} style={{ textAlign: "center", width: (W - 80) / 3, transform: `scale(${Math.max(0.001, sp)})` }}>
                <svg width={90} height={90} viewBox="-40 -40 80 80" style={{ overflow: "visible" }}>
                  {(ICONS[st.icon] ?? ICONS.star)(colors[1])}
                </svg>
                <div style={{ fontFamily: f.title, fontWeight: 900, fontSize: 86, color: hi ? "#FFE600" : "#FFFFFF", lineHeight: 1, textShadow: hi ? "0 0 24px rgba(255,230,0,0.7)" : "none" }}>
                  {v}
                  {st.suffix ?? ""}
                </div>
                <div style={{ fontFamily: f.body, fontWeight: 700, fontSize: 30, color: "#BFB29A", textTransform: "uppercase", letterSpacing: 1, marginTop: 6 }}>{st.label}</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/** Radial shockwave + floating "+100" popups (morale boost / rally). */
export const MoralePulse: React.FC<ElementProps> = ({ spec, ctx, startF, endF }) => {
  const pt = point(spec, ctx) ?? [ctx.vp.W / 2, ctx.vp.H * 0.55];
  const t = (ctx.frame - startF) / ctx.fps;
  const p = presence(ctx.frame, startF, endF, 3, 10);
  const c = spec.country ? flagOf(spec.country as string, ctx)[0] : colorOf(spec, ctx, "highlight").fill;
  const f = fonts(ctx);
  const rings = (spec.rings as number) ?? 3;
  const pops = (spec.popups as number) ?? 5;
  const text = (spec.text as string) ?? "+100";
  return (
    <AbsoluteFill style={{ opacity: p }}>
      <svg width={ctx.vp.W} height={ctx.vp.H} style={{ position: "absolute", inset: 0 }}>
        {Array.from({ length: rings }).map((_, i) => {
          const k = clamp01((t - i * 0.18) / 0.9);
          if (k <= 0 || k >= 1) return null;
          return <circle key={i} cx={pt[0]} cy={pt[1]} r={40 + k * 520} fill="none" stroke={i % 2 ? "#FFFFFF" : c} strokeWidth={(1 - k) * 30 + 2} opacity={1 - k} />;
        })}
        {t < 0.35 ? <circle cx={pt[0]} cy={pt[1]} r={120 * (1 - t / 0.35) + 20} fill="#FFFBE0" opacity={0.8 * (1 - t / 0.35)} /> : null}
      </svg>
      {Array.from({ length: pops }).map((_, i) => {
        const d = 0.12 + i * 0.16;
        const k = clamp01((t - d) / 1.1);
        if (k <= 0 || k >= 1) return null;
        const ang = (i / pops) * Math.PI * 2 + 0.6;
        const x = pt[0] + Math.cos(ang) * (110 + i * 18);
        const y = pt[1] + Math.sin(ang) * 80 - k * 260;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x,
              top: y,
              transform: `translate(-50%,-50%) scale(${pop(ctx.frame, startF + Math.round(d * ctx.fps), 8)})`,
              opacity: 1 - Math.pow(k, 3),
              fontFamily: f.title,
              fontWeight: 900,
              fontSize: i === 0 ? 96 : 68,
              color: "#7CFF6B",
              WebkitTextStroke: "5px #0B3A0B",
              paintOrder: "stroke fill",
              textShadow: "0 6px 0 rgba(0,0,0,0.5)",
            }}
          >
            {text}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/** Wobbly blob outline (burn edge) as an SVG path. */
const blob = (cx: number, cy: number, r: number, t: number, seed: number) => {
  let d = "";
  const n = 56;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    const w = 1 + 0.1 * Math.sin(a * 5 + seed + t * 3) + 0.06 * Math.sin(a * 11 - seed * 2 + t * 5) + 0.04 * Math.sin(a * 23 + seed);
    d += `${i ? "L" : "M"}${(cx + Math.cos(a) * r * w).toFixed(1)},${(cy + Math.sin(a) * r * w).toFixed(1)}`;
  }
  return d + "Z";
};

/**
 * Fire-burn transition. Phase 1 (0 → 0.5): burn holes open and char the outgoing picture;
 * at the midpoint the scene switches mode (the element's `switch_to`), phase 2 (0.5 → 1): the char
 * burns away from the center revealing the new mode. Duration `duration_s` (default 1.3 s).
 */
export const FIRE_DEFAULT_S = 1.3;
export const FireBurnTransition: React.FC<ElementProps> = ({ spec, ctx, startF }) => {
  const D = (spec.duration_s as number) ?? FIRE_DEFAULT_S;
  const k = clamp01((ctx.frame - startF) / (ctx.fps * D));
  if (k >= 1) return null;
  const { W, H } = ctx.vp;
  const t = (ctx.frame - startF) / ctx.fps;
  const R = Math.hypot(W, H) * 0.62;
  const seeds: [number, number, number][] = [
    [0.5, 0.95, 0],
    [0.12, 0.6, 1.7],
    [0.88, 0.4, 3.1],
    [0.4, 0.15, 4.4],
  ];
  const id = `burn-${startF}`;
  let holes: React.ReactNode;
  let edges: string[] = [];
  if (k < 0.5) {
    const q = Math.pow(k / 0.5, 1.4);
    edges = seeds.map(([x, y, s], i) => blob(x * W, y * H, R * Math.max(0, q * 1.15 - i * 0.06), t, s));
    holes = edges.map((d, i) => <path key={i} d={d} fill="#FFFFFF" />);
  } else {
    const q = Math.pow((k - 0.5) / 0.5, 1.2);
    edges = [blob(W / 2, H * 0.5, R * 1.1 * q, t, 2.2)];
    holes = (
      <>
        <rect width={W} height={H} fill="#FFFFFF" />
        <path d={edges[0]} fill="#000000" />
      </>
    );
  }
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <mask id={id}>{holes}</mask>
          <radialGradient id={`${id}-char`} cx="0.5" cy="0.5" r="0.7">
            <stop offset="0" stopColor="#1A0E06" />
            <stop offset="0.8" stopColor="#2B1608" />
            <stop offset="1" stopColor="#4A2208" />
          </radialGradient>
          <filter id={`${id}-glow`} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="10" />
          </filter>
        </defs>
        <rect width={W} height={H} fill={`url(#${id}-char)`} mask={`url(#${id})`} />
        {edges.map((d, i) => (
          <g key={i}>
            <path d={d} fill="none" stroke="#FF7A1A" strokeWidth={46} opacity={0.75} filter={`url(#${id}-glow)`} />
            <path d={d} fill="none" stroke="#FFC23D" strokeWidth={14} />
            <path d={d} fill="none" stroke="#FFF3B0" strokeWidth={4} />
          </g>
        ))}
      </svg>
      {/* ember sparks */}
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        {Array.from({ length: 26 }).map((_, i) => {
          const x = ((i * 397) % W) + Math.sin(t * 3 + i) * 30;
          const y = H - ((t * (380 + (i % 5) * 90) + i * 173) % (H + 200));
          return <circle key={i} cx={x} cy={y} r={3 + (i % 4)} fill={i % 2 ? "#FFC23D" : "#FF7A1A"} opacity={0.85} />;
        })}
      </svg>
    </AbsoluteFill>
  );
};

/**
 * Era-matched map label: "ORLÉANS" in the era serif with a smaller "(1429)" date, ink-on-parchment
 * by default (`tone`: ink | gold | white). `pin: true` adds a wax-seal dot.
 */
export const EraLabel: React.FC<ElementProps> = ({ spec, ctx, startF, endF }) => {
  const pt = point(spec, ctx);
  if (!pt) return null;
  const p = presence(ctx.frame, startF, endF, 10, 8);
  const s = pop(ctx.frame, startF, 12);
  const f = fonts(ctx);
  const tone = (spec.tone as string) ?? (ctx.mode === "parchment" ? "ink" : "white");
  const color = tone === "ink" ? "#2E2216" : tone === "gold" ? "#F2C230" : "#FFFFFF";
  const halo =
    tone === "ink"
      ? "0 0 6px #EFE4CC, 0 0 14px #EFE4CC, 0 0 2px #EFE4CC"
      : "0 0 2px #000, 0 4px 0 rgba(0,0,0,0.8), 0 0 16px rgba(0,0,0,0.6)";
  const size = (spec.size as number) ?? 72;
  return (
    <div style={{ position: "absolute", left: pt[0], top: pt[1], transform: `translate(-50%,-50%) scale(${s})`, opacity: p, textAlign: "center", whiteSpace: "nowrap" }}>
      {spec.pin ? <div style={{ width: 30, height: 30, borderRadius: 15, background: "#9E1B1B", border: "4px solid #3A0A0A", margin: "0 auto 8px", boxShadow: "0 4px 6px rgba(0,0,0,0.4)" }} /> : null}
      <span style={{ fontFamily: f.era, fontWeight: 900, fontSize: size, color, letterSpacing: 4, textShadow: halo, textTransform: "uppercase" }}>{spec.text as string}</span>
      {spec.date ? (
        <span style={{ fontFamily: f.era, fontWeight: 700, fontSize: size * 0.62, color, marginLeft: 14, textShadow: halo }}>({spec.date as string})</span>
      ) : null}
    </div>
  );
};

/** Top date stamp for flashbacks ("1337") in the era serif with a parchment plate. */
export const DateStamp: React.FC<ElementProps> = ({ spec, ctx, startF, endF }) => {
  const p = presence(ctx.frame, startF, endF, 8, 8);
  const s = pop(ctx.frame, startF, 12);
  const f = fonts(ctx);
  return (
    <div
      style={{
        position: "absolute",
        left: "50%",
        top: ((spec.y_pct as number) ?? 12) / 100 * ctx.vp.H,
        transform: `translate(-50%,-50%) scale(${s}) rotate(-2deg)`,
        opacity: p,
        background: "#E8DCC0",
        border: "6px solid #3B2F22",
        borderRadius: 10,
        padding: "8px 48px",
        boxShadow: "0 10px 24px rgba(0,0,0,0.45)",
        fontFamily: f.era,
        fontWeight: 900,
        fontSize: (spec.size as number) ?? 110,
        color: "#3B2F22",
        letterSpacing: 8,
      }}
    >
      {spec.text as string}
    </div>
  );
};

/** Geopolitics alert banner: hazard-striped bar with a blinking "⚠ BREAKING" tag. */
export const AlertBanner: React.FC<ElementProps> = ({ spec, ctx, startF, endF }) => {
  const p = presence(ctx.frame, startF, endF, 6, 8);
  const k = clamp01((ctx.frame - startF) / 8);
  const f = fonts(ctx);
  const blink = Math.floor((ctx.frame - startF) / 8) % 2 === 0;
  const c = colorOf({ ...spec, color: spec.color ?? "#FF3B3B" }, ctx).fill;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: ((spec.y_pct as number) ?? 9) / 100 * ctx.vp.H, opacity: p, transform: `translateX(${(1 - k) * -ctx.vp.W}px)` }}>
      <div style={{ height: 18, background: `repeating-linear-gradient(-45deg, ${c} 0 22px, #111 22px 44px)` }} />
      <div style={{ display: "flex", alignItems: "center", background: "rgba(8,10,14,0.92)", padding: "16px 34px", gap: 26 }}>
        <span style={{ fontFamily: f.ui, fontWeight: 700, fontSize: 40, color: "#111", background: blink ? c : "#FFD23F", padding: "4px 18px", borderRadius: 6 }}>{(spec.tag as string) ?? "⚠ ALERT"}</span>
        <span style={{ fontFamily: f.ui, fontWeight: 700, fontSize: 48, color: "#FFFFFF", textTransform: "uppercase", letterSpacing: 1 }}>{spec.text as string}</span>
      </div>
      <div style={{ height: 18, background: `repeating-linear-gradient(-45deg, ${c} 0 22px, #111 22px 44px)` }} />
    </div>
  );
};

/** Small flag chip (used by HUD + cards). */
export const FlagChip: React.FC<{ nation: string; colors: string[]; w?: number }> = ({ nation, colors, w = 60 }) => (
  <svg width={w} height={(w * 2) / 3} viewBox="0 0 60 40" style={{ flex: "none", borderRadius: 4, boxShadow: "0 2px 4px rgba(0,0,0,0.5)" }}>
    <NationFlagArt nation={nation} colors={colors} />
    <rect width="60" height="40" fill="none" stroke="#111" strokeWidth="3" />
  </svg>
);

/**
 * Cartoon coin toss with a best-of scoreboard (e.g. the 1845 Portland/Boston penny).
 *   { "type": "CoinToss", "at_pct": [50, 52], "size": 120, "air_s": 0.9, "height": 520,
 *     "sides": { "heads": { "label": "PORTLAND", "letter": "P", "color": "#..." }, "tails": { "label": "BOSTON", "letter": "B" } },
 *     "title": "BEST 2 OUT OF 3", "score_y_pct": 14,
 *     "flips": [{ "at_word": "first", "result": "heads" }, ...] }
 * Timing mirrored by sound_engine.py: coin_flip at each flip start, coin_land at start + air_s.
 */
export const COIN_AIR_S = 0.9;
export const CoinToss: React.FC<ElementProps> = ({ spec, ctx, startF, endF }) => {
  const p = presence(ctx.frame, startF, endF, 8, 8);
  if (p <= 0) return null;
  const f = fonts(ctx);
  const fps = ctx.fps;
  const airF = Math.round(((spec.air_s as number) ?? COIN_AIR_S) * fps);
  const R = (spec.size as number) ?? 120;
  const H = (spec.height as number) ?? 520;
  const rest = point(spec, ctx) ?? [ctx.vp.W / 2, ctx.vp.H * 0.52];
  const sides = (spec.sides as any) ?? { heads: { label: "HEADS", letter: "H" }, tails: { label: "TAILS", letter: "T" } };
  const accent = ctx.assets.style.accent ?? "#FFE600";
  const sideColor = (k: string) => (sides[k]?.color as string) ?? (k === "heads" ? accent : "#FFFFFF");
  const flips = ((spec.flips as any[]) ?? []).map((fl) => ({ f: Math.round(ctx.clock.at(fl) * fps), result: (fl.result as string) ?? "heads" }));
  // current flip state
  const started = flips.filter((fl) => fl.f <= ctx.frame);
  const cur = started[started.length - 1];
  const landed = flips.filter((fl) => fl.f + airF <= ctx.frame);
  const score: Record<string, number> = { heads: 0, tails: 0 };
  for (const fl of landed) score[fl.result] = (score[fl.result] ?? 0) + 1;
  let y = rest[1];
  let squash = 1; // vertical scale of the face (edge-on spin)
  let face = cur ? cur.result : "heads";
  let tilt = 0;
  let sinceLand = -1;
  if (cur) {
    const u = (ctx.frame - cur.f) / airF;
    if (u < 1) {
      y = rest[1] - H * 4 * u * (1 - u);
      const spins = 5.5;
      const ph = u * spins * Math.PI * 2 + (cur.result === "heads" ? 0 : Math.PI);
      squash = Math.cos(ph);
      face = squash >= 0 ? "heads" : "tails";
      squash = Math.max(0.06, Math.abs(squash));
      tilt = Math.sin(u * Math.PI * 3) * 10;
    } else {
      sinceLand = ctx.frame - (cur.f + airF);
      const b = Math.max(0, 1 - sinceLand / 10);
      y = rest[1] - Math.abs(Math.sin(sinceLand * 0.6)) * 26 * b;
      squash = 1 - 0.12 * Math.sin(Math.min(sinceLand, 6) / 6 * Math.PI);
    }
  }
  const fc = sideColor(face);
  const letter = (sides[face]?.letter as string) ?? face[0].toUpperCase();
  const shadowS = 1 - Math.min(0.7, (rest[1] - y) / H);
  const scoreY = ((spec.score_y_pct as number) ?? 14) / 100 * ctx.vp.H;
  const pill = (k: string) => {
    const n = score[k] ?? 0;
    const bump = landed.length && landed[landed.length - 1].result === k ? pop(ctx.frame, landed[landed.length - 1].f + airF, 10) : 1;
    return (
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", minWidth: 330 }}>
        <div style={{ fontFamily: f.title, fontWeight: 900, fontSize: 58, color: sideColor(k), textShadow: TEXT_SHADOW, letterSpacing: 1 }}>{sides[k]?.label ?? k}</div>
        <div style={{ fontFamily: f.title, fontWeight: 900, fontSize: 132, lineHeight: 1, color: "#FFFFFF", textShadow: TEXT_SHADOW, transform: `scale(${bump})` }}>{n}</div>
      </div>
    );
  };
  const winLabel = sinceLand >= 0 && cur ? sides[cur.result]?.label ?? cur.result : null;
  const winS = sinceLand >= 0 ? pop(ctx.frame, (cur?.f ?? 0) + airF + 2, 12) : 0;
  return (
    <AbsoluteFill style={{ opacity: p, pointerEvents: "none" }}>
      {spec.scoreboard === false ? null : <div style={{ position: "absolute", left: 0, right: 0, top: scoreY, display: "flex", flexDirection: "column", alignItems: "center", transform: "translateY(-30%)" }}>
        {spec.title ? (
          <div style={{ fontFamily: f.title, fontWeight: 900, fontSize: 50, color: "#111", background: accent, padding: "8px 28px", borderRadius: 14, border: "5px solid #111", marginBottom: 14, boxShadow: "0 8px 0 rgba(0,0,0,0.55)" }}>
            {spec.title as string}
          </div>
        ) : null}
        <div style={{ display: "flex", alignItems: "center", gap: 10, background: "rgba(10,12,16,0.72)", border: "5px solid #111", borderRadius: 30, padding: "14px 18px", boxShadow: "0 10px 0 rgba(0,0,0,0.5)" }}>
          {pill("heads")}
          <div style={{ fontFamily: f.title, fontWeight: 900, fontSize: 90, color: "#FFFFFF", opacity: 0.7 }}>–</div>
          {pill("tails")}
        </div>
      </div>}
      <svg width={ctx.vp.W} height={ctx.vp.H} style={{ position: "absolute", left: 0, top: 0 }}>
        <defs>
          <radialGradient id="coin-copper" cx="38%" cy="32%" r="75%">
            <stop offset="0%" stopColor="#F2B27A" />
            <stop offset="55%" stopColor="#C27A3E" />
            <stop offset="100%" stopColor="#7A4A1F" />
          </radialGradient>
        </defs>
        <ellipse cx={rest[0]} cy={rest[1] + R + 26} rx={R * 0.95 * shadowS} ry={R * 0.18 * shadowS} fill="rgba(0,0,0,0.45)" />
        <g transform={`translate(${rest[0]},${y}) rotate(${tilt}) scale(1,${squash})`}>
          <circle r={R + 10} fill="#5A3414" />
          <circle r={R} fill="url(#coin-copper)" stroke="#111" strokeWidth={7} />
          <circle r={R * 0.8} fill="none" stroke="#8C5424" strokeWidth={6} strokeDasharray="3 9" />
          <text y={R * 0.33} textAnchor="middle" fontFamily={f.title} fontWeight={900} fontSize={R * 1.05} fill={squash > 0.35 ? fc : "#8C5424"} stroke="#111" strokeWidth={6} paintOrder="stroke">
            {letter}
          </text>
          <path d={`M${-R * 0.62},${-R * 0.5} A${R * 0.8},${R * 0.8} 0 0 1 ${R * 0.2},${-R * 0.78}`} stroke="rgba(255,255,255,0.55)" strokeWidth={8} fill="none" strokeLinecap="round" />
        </g>
        {sinceLand >= 0 && sinceLand < 14
          ? Array.from({ length: 10 }, (_, i) => {
              const a = (i / 10) * Math.PI * 2;
              const r0 = R * 1.15 + sinceLand * 9;
              return <line key={i} x1={rest[0] + Math.cos(a) * r0} y1={rest[1] + Math.sin(a) * r0} x2={rest[0] + Math.cos(a) * (r0 + 34)} y2={rest[1] + Math.sin(a) * (r0 + 34)} stroke={accent} strokeWidth={8} strokeLinecap="round" opacity={1 - sinceLand / 14} />;
            })
          : null}
      </svg>
      {winLabel ? (
        <div style={{ position: "absolute", left: 0, right: 0, top: rest[1] + R + 60, textAlign: "center", transform: `scale(${winS})` }}>
          <span style={{ fontFamily: f.title, fontWeight: 900, fontSize: 76, color: sideColor(cur!.result), textShadow: TEXT_SHADOW, WebkitTextStroke: "3px #111", paintOrder: "stroke fill" }}>{winLabel}!</span>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
