import React from "react";
import { AbsoluteFill } from "remotion";
import { clamp01, pop, presence } from "../lib/anim";
import { NationFlagArt } from "./Flags";
import { flagOf, point, type ElementCtx, type ElementProps } from "./ctx";

/*
 * Helmeted flag-fighters: a waving national flag with a helmet, angry eyes, black stick arms + legs
 * and a sword. `FlagFight` stages two of them clashing over a map point, with spark bursts on
 * every impact and an optional cartoon dust-cloud brawl.
 *
 * Timing (mirrored by sound_engine.py for the sword_clash cues):
 *   approach  APPROACH_S, then an impact every `clash_period_s` (default 0.36 s), `clashes` times
 *   (default 4), then the brawl cloud (if `brawl: true`) or idle sparring.
 */
export const APPROACH_S = 0.4;

const STICK = { stroke: "#111", strokeWidth: 9, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, fill: "none" };

const Sword: React.FC<{ len?: number }> = ({ len = 92 }) => (
  <g>
    <path d={`M0,-6 L${len},-3 L${len + 12},0 L${len},3 L0,6 Z`} fill="#E6EBEF" stroke="#2A2F36" strokeWidth={3} strokeLinejoin="round" />
    <line x1={len * 0.15} y1={-1} x2={len} y2={0} stroke="#FFFFFF" strokeWidth={2} opacity={0.8} />
    <rect x={-6} y={-18} width={10} height={36} rx={4} fill="#C9A13B" stroke="#2A2F36" strokeWidth={3} />
    <rect x={-26} y={-5} width={22} height={10} rx={4} fill="#6B4423" stroke="#2A2F36" strokeWidth={3} />
  </g>
);

/** One flag-fighter facing +x, origin at its feet. `swing` in degrees, `walk` 0..1 phase. */
export const FlagFighterFigure: React.FC<{ nation: string; colors: string[]; t: number; swing: number; walk: number; helmet?: string; angry?: boolean; id: string }> = ({
  nation,
  colors,
  t,
  swing,
  walk,
  helmet = "knight",
  angry = true,
  id,
}) => {
  const wave = Math.sin(t * 7) * 4;
  const legA = Math.sin(walk * Math.PI * 2) * 14;
  const bob = Math.abs(Math.sin(walk * Math.PI * 2)) * -5;
  const plume = colors[1] ?? "#C8102E";
  return (
    <g transform={`translate(0,${bob})`}>
      {/* legs */}
      <path d={`M-18,-48 L${-22 + legA},0 L${-8 + legA},0`} {...STICK} />
      <path d={`M18,-48 L${22 - legA},0 L${34 - legA},0`} {...STICK} />
      {/* back arm (shield fist) */}
      <path d={`M-58,-96 L-80,-74 L-70,-56`} {...STICK} />
      {/* flag body: 2x NationFlagArt with a wave */}
      <g transform={`translate(-60,-130) skewY(${wave * 0.4})`}>
        <clipPath id={`ff-clip-${id}`}>
          <path d={`M0,0 Q30,${-wave} 60,0 T120,0 L120,80 Q90,${80 + wave} 60,80 T0,80 Z`} />
        </clipPath>
        <g clipPath={`url(#ff-clip-${id})`}>
          <g transform="scale(2)">
            <NationFlagArt nation={nation} colors={colors} />
          </g>
        </g>
        <path d={`M0,0 Q30,${-wave} 60,0 T120,0 L120,80 Q90,${80 + wave} 60,80 T0,80 Z`} fill="none" stroke="#111" strokeWidth={5} strokeLinejoin="round" />
        {/* face on the flag */}
        <g transform="translate(60,30)">
          <ellipse cx={-17} cy={0} rx={11} ry={12} fill="#FFFFFF" stroke="#111" strokeWidth={3.5} />
          <ellipse cx={17} cy={0} rx={11} ry={12} fill="#FFFFFF" stroke="#111" strokeWidth={3.5} />
          <circle cx={-13} cy={2} r={5} fill="#111" />
          <circle cx={21} cy={2} r={5} fill="#111" />
          <path d={angry ? "M-30,-18 L-6,-8 M30,-18 L6,-8" : "M-28,-16 L-8,-17 M28,-16 L8,-17"} stroke="#111" strokeWidth={6} strokeLinecap="round" />
          <path d={angry ? "M-12,26 Q0,18 12,26" : "M-12,22 Q0,30 12,22"} stroke="#111" strokeWidth={5} fill="none" strokeLinecap="round" />
        </g>
      </g>
      {/* helmet */}
      {helmet === "knight" ? (
        <g transform="translate(0,-132)">
          <path d={`M-6,-46 Q${-24 + wave},-78 ${-40 + wave * 2},-70`} stroke={plume} strokeWidth={12} fill="none" strokeLinecap="round" />
          <path d="M-40,0 Q-40,-50 0,-52 Q40,-50 40,0 Z" fill="#AEB6BF" stroke="#111" strokeWidth={5} strokeLinejoin="round" />
          <path d="M-30,-14 L30,-14" stroke="#111" strokeWidth={5} />
          <path d="M-6,-50 L-6,-2 M6,-50 L6,-2" stroke="#7E8892" strokeWidth={3} />
          <path d="M-30,-30 Q-26,-44 -12,-46" stroke="#FFFFFF" strokeWidth={4} opacity={0.6} fill="none" strokeLinecap="round" />
        </g>
      ) : helmet === "crown" ? (
        <path d="M-34,-132 L-34,-162 L-18,-146 L0,-170 L18,-146 L34,-162 L34,-132 Z" fill="#F2C230" stroke="#111" strokeWidth={5} strokeLinejoin="round" transform="translate(0,0)" />
      ) : null}
      {/* sword arm */}
      <g transform={`translate(56,-96) rotate(${swing})`}>
        <path d="M0,0 L30,-10 L48,8" {...STICK} />
        <g transform="translate(50,8) rotate(-60)">
          <Sword />
        </g>
      </g>
    </g>
  );
};

const Sparks: React.FC<{ age: number; x: number; y: number }> = ({ age, x, y }) => {
  if (age < 0 || age > 0.3) return null;
  const k = age / 0.3;
  const r0 = 12 + k * 70;
  return (
    <g transform={`translate(${x},${y})`} opacity={1 - k}>
      <circle r={28 * (1 - k) + 6} fill="#FFF6B0" opacity={0.85} />
      {Array.from({ length: 10 }).map((_, i) => {
        const a = (i / 10) * Math.PI * 2 + 0.3;
        const len = i % 2 ? 26 : 44;
        return (
          <line
            key={i}
            x1={Math.cos(a) * r0}
            y1={Math.sin(a) * r0}
            x2={Math.cos(a) * (r0 + len * (1 - k * 0.5))}
            y2={Math.sin(a) * (r0 + len * (1 - k * 0.5))}
            stroke={i % 3 ? "#FFD23F" : "#FFFFFF"}
            strokeWidth={7}
            strokeLinecap="round"
          />
        );
      })}
    </g>
  );
};

/** Cartoon dust-cloud brawl: wobbling puffs with limbs, swords, flags and stars poking out. */
export const BrawlCloud: React.FC<{ t: number; colorsA: string[]; colorsB: string[]; nationA: string; nationB: string }> = ({ t, colorsA, colorsB, nationA, nationB }) => {
  const puffs = [
    [-120, -60, 78], [-40, -110, 92], [60, -100, 86], [130, -50, 74], [80, 10, 70], [-10, 20, 80], [-110, 20, 66], [0, -50, 100],
  ];
  const pokes = [
    { a: -2.6, kind: "leg" }, { a: -1.9, kind: "sword" }, { a: -1.1, kind: "flagA" }, { a: -0.4, kind: "star" },
    { a: 0.5, kind: "arm" }, { a: 1.3, kind: "flagB" }, { a: 2.2, kind: "star" }, { a: 2.9, kind: "sword" },
  ];
  return (
    <g>
      {pokes.map((p, i) => {
        const out = 0.5 + 0.5 * Math.sin(t * 9 + i * 2.1);
        const r = 120 + out * 70;
        const x = Math.cos(p.a + Math.sin(t * 3 + i) * 0.15) * r;
        const y = Math.sin(p.a + Math.sin(t * 3 + i) * 0.15) * r * 0.75 - 40;
        const rot = (p.a * 180) / Math.PI;
        if (out < 0.35) return null;
        if (p.kind === "star")
          return <path key={i} d="M0,-26 L7,-7 L26,0 L7,7 L0,26 L-7,7 L-26,0 L-7,-7 Z" transform={`translate(${x},${y}) rotate(${t * 200})`} fill="#FFD23F" stroke="#111" strokeWidth={3} />;
        if (p.kind === "sword")
          return (
            <g key={i} transform={`translate(${x},${y}) rotate(${rot + Math.sin(t * 14 + i) * 25})`}>
              <Sword len={70} />
            </g>
          );
        if (p.kind === "flagA" || p.kind === "flagB")
          return (
            <g key={i} transform={`translate(${x - 30},${y - 20}) rotate(${Math.sin(t * 10 + i) * 18})`}>
              <NationFlagArt nation={p.kind === "flagA" ? nationA : nationB} colors={p.kind === "flagA" ? colorsA : colorsB} />
              <rect width="60" height="40" fill="none" stroke="#111" strokeWidth="3" />
            </g>
          );
        return <path key={i} d={`M${x * 0.7},${y * 0.7 - 10} L${x},${y} L${x + 18},${y + (p.kind === "leg" ? 4 : -12)}`} {...STICK} />;
      })}
      {puffs.map(([x, y, r], i) => (
        <circle key={i} cx={x + Math.sin(t * 11 + i) * 8} cy={y + Math.cos(t * 9 + i * 1.7) * 8} r={r * (1 + 0.06 * Math.sin(t * 13 + i))} fill={i % 2 ? "#E9DCC3" : "#D8C8A8"} stroke="#5A4A33" strokeWidth={5} />
      ))}
      {puffs.slice(0, 5).map(([x, y, r], i) => (
        <path key={`h${i}`} d={`M${x - r * 0.5},${y - r * 0.3} q${r * 0.3},${-r * 0.35} ${r * 0.7},${-r * 0.1}`} stroke="#FFFFFF" strokeWidth={6} fill="none" opacity={0.6} strokeLinecap="round" />
      ))}
    </g>
  );
};

const fighterColors = (ctx: ElementCtx, nation: string) => flagOf(nation, ctx);

/** Single fighter on the map or a cutaway (`country`, `at`/`at_pct`, `facing`, `scale`, `helmet`). */
export const FlagFighter: React.FC<ElementProps> = ({ spec, ctx, startF, endF }) => {
  const pt = point(spec, ctx) ?? [ctx.vp.W / 2, ctx.vp.H * 0.55];
  const t = (ctx.frame - startF) / ctx.fps;
  const s = pop(ctx.frame, startF, 12) * ((spec.scale as number) ?? 1);
  const nation = (spec.country as string) ?? "england";
  const facing = spec.facing === "left" ? -1 : 1;
  return (
    <AbsoluteFill style={{ opacity: presence(ctx.frame, startF, endF, 6, 8) }}>
      <svg width={ctx.vp.W} height={ctx.vp.H} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        <g transform={`translate(${pt[0]},${pt[1]}) scale(${s * facing},${s})`} style={{ filter: "drop-shadow(0 10px 8px rgba(0,0,0,0.45))" }}>
          <ellipse cx={0} cy={4} rx={70} ry={14} fill="rgba(0,0,0,0.3)" />
          <FlagFighterFigure id={`${startF}-${nation}`} nation={nation} colors={fighterColors(ctx, nation)} t={t} swing={-20 + Math.sin(t * 5) * 12} walk={t * 1.2} helmet={spec.helmet as string} />
        </g>
      </svg>
    </AbsoluteFill>
  );
};

/** Two flag-fighters clashing swords (`left`, `right` palette keys) + sparks + optional dust-cloud brawl. */
export const FlagFight: React.FC<ElementProps> = ({ spec, ctx, startF, endF }) => {
  const pt = point(spec, ctx) ?? [ctx.vp.W / 2, ctx.vp.H * 0.58];
  const t = (ctx.frame - startF) / ctx.fps;
  const p = presence(ctx.frame, startF, endF, 6, 8);
  const scale = (spec.scale as number) ?? 1;
  const L = (spec.left as string) ?? "england";
  const R = (spec.right as string) ?? "kingdom_of_france";
  const cL = fighterColors(ctx, L);
  const cR = fighterColors(ctx, R);
  const period = (spec.clash_period_s as number) ?? 0.36;
  const clashes = (spec.clashes as number) ?? 4;
  const gap = (spec.gap as number) ?? 150;
  const brawlAt = spec.brawl ? APPROACH_S + clashes * period : Infinity;
  const app = clamp01(t / APPROACH_S);
  const ease = 1 - Math.pow(1 - app, 3);
  const off = gap + (1 - ease) * 420;
  // swing: wind up between impacts, slam at each impact
  const since = t - APPROACH_S;
  const ph = since < 0 ? 0 : (since % period) / period;
  // slam down at each impact (ph = 0), then wind back up
  const swing = since < 0 ? -70 : 20 - 95 * Math.pow(ph, 0.6);
  const lastImpact = since < 0 ? -1 : since - (Math.floor(since / period)) * period;
  const impactsDone = since < 0 ? 0 : Math.floor(since / period) + 1;
  const showSpark = since >= 0 && (!spec.brawl || impactsDone <= clashes);
  const shake = showSpark && lastImpact < 0.08 ? Math.sin(ctx.frame * 3.1) * 6 : 0;
  const inBrawl = t >= brawlAt;
  const brawlPop = inBrawl ? pop(ctx.frame, startF + Math.round(brawlAt * ctx.fps), 10) : 0;
  return (
    <AbsoluteFill style={{ opacity: p }}>
      <svg width={ctx.vp.W} height={ctx.vp.H} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        <g transform={`translate(${pt[0] + shake},${pt[1]}) scale(${scale})`} style={{ filter: "drop-shadow(0 10px 8px rgba(0,0,0,0.5))" }}>
          {!inBrawl ? (
            <>
              <ellipse cx={-off} cy={4} rx={70} ry={14} fill="rgba(0,0,0,0.3)" />
              <ellipse cx={off} cy={4} rx={70} ry={14} fill="rgba(0,0,0,0.3)" />
              <g transform={`translate(${-off},0)`}>
                <FlagFighterFigure id={`L${startF}`} nation={L} colors={cL} t={t} swing={swing} walk={app < 1 ? t * 3 : t * 0.6} />
              </g>
              <g transform={`translate(${off},0) scale(-1,1)`}>
                <FlagFighterFigure id={`R${startF}`} nation={R} colors={cR} t={t + 0.4} swing={swing} walk={app < 1 ? t * 3 + 0.5 : t * 0.6 + 0.5} />
              </g>
              {showSpark ? <Sparks age={lastImpact} x={0} y={-150} /> : null}
            </>
          ) : (
            <g transform={`translate(0,-60) scale(${brawlPop})`}>
              <BrawlCloud t={t} colorsA={cL} colorsB={cR} nationA={L} nationB={R} />
            </g>
          )}
        </g>
      </svg>
    </AbsoluteFill>
  );
};
