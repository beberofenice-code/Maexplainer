import React from "react";
import { AbsoluteFill } from "remotion";
import { clamp01 } from "../lib/anim";
import type { SceneClock } from "../lib/timing";
import type { CutawaySpec } from "../types";

/*
 * 2.5D illustrated scene cutaways: layered SVG backdrops (sky / far / mid / ground / foreground)
 * that parallax against a horizontal stage of `panels` screens. Whip-pans between panels
 * (cutaway.pans) move the stage fast with a horizontal motion-blur smear, so a narrator line like
 * "the English ... versus the French" can cut from one army to the other.
 * All vector, CPU-cheap: no textures, no WebGL.
 */

const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

/** Stage pan (px) + velocity (px/frame) at scene-local time t. */
export const stageAt = (spec: CutawaySpec | undefined, clock: SceneClock, t: number, W: number, fps: number) => {
  if (!spec) return { x: 0, v: 0 };
  const at = (tt: number) => {
    let x = (spec.start_panel ?? 0) * W;
    for (const p of spec.pans ?? []) {
      const s = clock.at(p);
      const d = p.duration_s ?? 0.35;
      const target = p.panel * W;
      if (tt >= s + d) x = target;
      else if (tt > s) x = x + (target - x) * easeInOut((tt - s) / d);
    }
    return x + (spec.drift ?? 14) * tt;
  };
  const x = at(t);
  return { x, v: x - at(t - 1 / fps) };
};

const SKY: Record<string, [string, string]> = {
  day: ["#8EC9F0", "#DDF1FA"],
  dusk: ["#3A4C8C", "#F3A35C"],
  night: ["#0B1230", "#2A3A6A"],
};

/** Repeating silhouette band: `seed` shapes per screen width, scrolled by parallax factor. */
const hills = (w: number, base: number, amp: number, seed: number) => {
  let d = `M0,${base}`;
  for (let x = 0; x <= w; x += 60) {
    const y = base - amp * (0.55 + 0.45 * Math.sin(x * 0.004 + seed) * Math.sin(x * 0.0017 + seed * 2.3));
    d += ` L${x},${y.toFixed(1)}`;
  }
  return d + ` L${w},3000 L0,3000 Z`;
};

const Layer: React.FC<{ x: number; factor: number; W: number; H: number; children: React.ReactNode; haze?: number }> = ({ x, factor, W, H, children, haze = 0 }) => (
  <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
    <g transform={`translate(${(-x * factor).toFixed(1)},0)`} opacity={1 - haze * 0.25}>
      {children}
    </g>
  </svg>
);

const Banner: React.FC<{ x: number; y: number; c: string; t: number; h?: number }> = ({ x, y, c, t, h = 160 }) => (
  <g transform={`translate(${x},${y})`}>
    <line x1={0} y1={0} x2={0} y2={-h} stroke="#3A2414" strokeWidth={6} />
    <path d={`M0,${-h} L70,${-h + 6 + Math.sin(t * 4 + x) * 5} L62,${-h + 30} L70,${-h + 54 + Math.sin(t * 4 + x) * 5} L0,${-h + 48} Z`} fill={c} stroke="#2A1A0E" strokeWidth={3} />
  </g>
);

const Tent: React.FC<{ x: number; y: number; c: string; s?: number }> = ({ x, y, c, s = 1 }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <path d="M-90,0 L0,-120 L90,0 Z" fill={c} stroke="#2A1A0E" strokeWidth={4} />
    <path d="M-20,0 L0,-120 L20,0 Z" fill="#00000033" />
    <line x1={0} y1={-120} x2={0} y2={-150} stroke="#2A1A0E" strokeWidth={4} />
  </g>
);

const House: React.FC<{ x: number; y: number; s?: number; roof?: string }> = ({ x, y, s = 1, roof = "#8C4A2F" }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <rect x={-80} y={-130} width={160} height={130} fill="#E9DCC0" stroke="#3A2414" strokeWidth={5} />
    <path d="M-80,-130 L-80,0 M80,-130 L80,0 M-80,-70 L80,-70 M-30,-130 L-30,0 M30,-130 L30,0" stroke="#5B3A1E" strokeWidth={8} />
    <path d="M-100,-128 L0,-220 L100,-128 Z" fill={roof} stroke="#3A2414" strokeWidth={5} strokeLinejoin="round" />
    <rect x={-14} y={-50} width={28} height={50} fill="#5B3A1E" />
  </g>
);

const Ship: React.FC<{ x: number; y: number; s?: number; c: string; t: number }> = ({ x, y, s = 1, c, t }) => (
  <g transform={`translate(${x},${y + Math.sin(t * 1.6 + x) * 8}) rotate(${Math.sin(t * 1.2 + x) * 2.5}) scale(${s})`}>
    <path d="M-150,-10 L150,-10 L110,50 L-120,50 Z" fill="#6B4423" stroke="#2A1A0E" strokeWidth={5} strokeLinejoin="round" />
    <line x1={0} y1={-10} x2={0} y2={-260} stroke="#3A2414" strokeWidth={8} />
    <path d="M-90,-240 Q0,-200 90,-240 L80,-60 Q0,-90 -80,-60 Z" fill="#F3EBD8" stroke="#2A1A0E" strokeWidth={4} />
    <path d={`M0,-260 L70,${-250 + Math.sin(t * 5) * 6} L0,-228 Z`} fill={c} stroke="#2A1A0E" strokeWidth={3} />
  </g>
);

const Backdrop: React.FC<{ spec: CutawaySpec; x: number; t: number; W: number; H: number; accent: [string, string] }> = ({ spec, x, t, W, H, accent }) => {
  const tod = spec.time_of_day ?? (spec.backdrop === "battlefield" ? "dusk" : "day");
  const [s0, s1] = SKY[tod];
  const panels = spec.panels ?? 2;
  const SW = W * (panels + 1.5); // stage width incl. drift margin
  const [cA, cB] = accent;
  const sky = (
    <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
      <defs>
        <linearGradient id="cw-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={s0} />
          <stop offset="1" stopColor={s1} />
        </linearGradient>
        <radialGradient id="cw-sun" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#FFF3C4" stopOpacity="0.95" />
          <stop offset="1" stopColor="#FFF3C4" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width={W} height={H} fill="url(#cw-sky)" />
      <circle cx={W * 0.72 - x * 0.03} cy={H * 0.3} r={tod === "dusk" ? 260 : 180} fill="url(#cw-sun)" />
    </svg>
  );
  const horizon = H * 0.58;
  if (spec.backdrop === "court" || spec.backdrop === "parliament") {
    const court = spec.backdrop === "court";
    return (
      <AbsoluteFill>
        <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
          <defs>
            <linearGradient id="cw-wall" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={court ? "#3B342C" : "#40362A"} />
              <stop offset="1" stopColor={court ? "#6A5D4C" : "#76664F"} />
            </linearGradient>
            <radialGradient id="cw-candle" cx="0.5" cy="0.5" r="0.5">
              <stop offset="0" stopColor="#FFD58A" stopOpacity="0.55" />
              <stop offset="1" stopColor="#FFD58A" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width={W} height={H} fill="url(#cw-wall)" />
        </svg>
        <Layer x={x} factor={0.35} W={W} H={H}>
          {Array.from({ length: Math.ceil(SW / 360) + 1 }).map((_, i) => (
            <g key={i} transform={`translate(${i * 360},0)`}>
              <path d={`M60,${horizon} L60,520 Q180,330 300,520 L300,${horizon} Z`} fill="#2A241E" opacity={0.55} />
              <rect x={40} y={480} width={22} height={horizon - 480} fill="#8A7B66" />
              <rect x={298} y={480} width={22} height={horizon - 480} fill="#8A7B66" />
              <Banner x={180} y={720} c={i % 2 ? cA : cB} t={t} h={240} />
            </g>
          ))}
        </Layer>
        <Layer x={x} factor={0.7} W={W} H={H}>
          {Array.from({ length: Math.ceil(SW / 260) + 1 }).map((_, i) => (
            <g key={i}>
              <circle cx={i * 260 + 120} cy={760} r={120} fill="url(#cw-candle)" opacity={0.6 + 0.4 * Math.sin(t * 9 + i)} />
              <rect x={i * 260 + 114} y={760} width={12} height={40} fill="#F3E3C0" />
              <path d={`M${i * 260 + 120},${742 + Math.sin(t * 12 + i) * 3} q6,10 0,18 q-6,-8 0,-18`} fill="#FFB84A" />
            </g>
          ))}
          {court ? (
            // raised tribunal bench in the middle of panel 1
            <g transform={`translate(${W * 1.5},${horizon + 40})`}>
              <rect x={-360} y={-200} width={720} height={240} fill="#6B4423" stroke="#2A1A0E" strokeWidth={6} />
              <rect x={-380} y={-224} width={760} height={30} fill="#8A5A34" stroke="#2A1A0E" strokeWidth={5} />
              {[-240, -80, 80, 240].map((xx) => (
                <rect key={xx} x={xx - 50} y={-170} width={100} height={160} fill="#5A3A1E" stroke="#2A1A0E" strokeWidth={4} />
              ))}
            </g>
          ) : (
            Array.from({ length: 4 }).map((_, r) => (
              <path key={r} d={`M${-200},${horizon + 40 + r * 90} Q${SW / 2},${horizon - 60 + r * 90} ${SW + 200},${horizon + 40 + r * 90} L${SW + 200},${horizon + 100 + r * 90} Q${SW / 2},${horizon + r * 90} -200,${horizon + 100 + r * 90} Z`} fill={r % 2 ? "#2E6B3F" : "#3D8050"} stroke="#1D3A24" strokeWidth={4} />
            ))
          )}
        </Layer>
        <Layer x={x} factor={1} W={W} H={H}>
          <rect x={-W} y={horizon + 140} width={SW + 2 * W} height={H} fill={court ? "#4A3A2A" : "#3B2F25"} />
          {Array.from({ length: Math.ceil(SW / 160) + 8 }).map((_, i) => (
            <path key={i} d={`M${i * 160 - W},${horizon + 140} L${i * 160 - W - 120},${H}`} stroke="#00000033" strokeWidth={4} />
          ))}
        </Layer>
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill>
      {sky}
      {/* clouds */}
      <Layer x={x} factor={0.08} W={W} H={H}>
        {Array.from({ length: 6 }).map((_, i) => (
          <g key={i} transform={`translate(${i * 520 + ((t * 12) % 520)},${220 + (i % 3) * 90})`} opacity={0.75}>
            <ellipse rx={150} ry={42} fill="#FFFFFF" />
            <ellipse cx={-70} cy={12} rx={90} ry={34} fill="#FFFFFF" />
            <ellipse cx={80} cy={10} rx={100} ry={30} fill="#FFFFFF" />
          </g>
        ))}
      </Layer>
      {spec.backdrop === "fleet" ? (
        <>
          <Layer x={x} factor={0.3} W={W} H={H}>
            <rect x={-W} y={horizon - 40} width={SW + 2 * W} height={H} fill="#2F5F86" />
            {Array.from({ length: 4 }).map((_, i) => (
              <Ship key={i} x={i * 640 + 200} y={horizon - 30} s={0.45} c={i % 2 ? cA : cB} t={t} />
            ))}
          </Layer>
          <Layer x={x} factor={0.65} W={W} H={H}>
            {Array.from({ length: 3 }).map((_, i) => (
              <Ship key={i} x={i * 900 + 420} y={horizon + 130} s={0.9} c={i % 2 ? cB : cA} t={t + 1} />
            ))}
          </Layer>
          <Layer x={x} factor={1} W={W} H={H}>
            {Array.from({ length: 5 }).map((_, r) => {
              let d = `M${-W},${horizon + 260 + r * 120}`;
              for (let xx = -W; xx <= SW + W; xx += 40) d += ` L${xx},${(horizon + 260 + r * 120 + Math.sin(xx * 0.012 + t * 2 + r) * 16).toFixed(1)}`;
              return <path key={r} d={d + ` L${SW + W},${H} L${-W},${H} Z`} fill={["#3B77A6", "#2F6A99", "#255C88", "#1D4F77", "#164266"][r]} />;
            })}
          </Layer>
        </>
      ) : (
        <>
          <Layer x={x} factor={0.2} W={W} H={H} haze={1}>
            <path d={hills(SW, horizon - 40, 220, 1.3)} fill={tod === "dusk" ? "#5D5A8A" : "#8FB3A0"} />
          </Layer>
          <Layer x={x} factor={0.45} W={W} H={H}>
            <path d={hills(SW, horizon + 30, 140, 4.1)} fill={tod === "dusk" ? "#4E6A4A" : "#6FA060"} />
            {spec.backdrop === "village"
              ? Array.from({ length: Math.ceil(SW / 420) }).map((_, i) => <House key={i} x={i * 420 + 160} y={horizon + 60} s={0.8} roof={i % 2 ? "#8C4A2F" : "#6F5B3E"} />)
              : Array.from({ length: Math.ceil(SW / 380) }).map((_, i) => <Tent key={i} x={i * 380 + 150} y={horizon + 70} c={i < (SW / 380) / 2 ? cA : cB} s={0.7} />)}
            {spec.backdrop === "village" ? (
              <g transform={`translate(${W * 0.9},${horizon + 60})`}>
                <rect x={-50} y={-300} width={100} height={300} fill="#D9CCB0" stroke="#3A2414" strokeWidth={5} />
                <path d="M-60,-300 L0,-440 L60,-300 Z" fill="#5A4A3A" stroke="#3A2414" strokeWidth={5} />
              </g>
            ) : null}
          </Layer>
          <Layer x={x} factor={0.75} W={W} H={H}>
            <path d={hills(SW, horizon + 190, 60, 7.7)} fill={tod === "dusk" ? "#5F7F3C" : "#7DAF4C"} />
            {spec.backdrop === "battlefield"
              ? Array.from({ length: panels * 6 }).map((_, i) => <Banner key={i} x={i * (W / 6) + 60} y={horizon + 200} c={i < panels * 3 ? cA : cB} t={t} />)
              : null}
            {spec.backdrop === "battlefield"
              ? Array.from({ length: 7 }).map((_, i) => (
                  <circle key={`s${i}`} cx={i * 520 + ((t * 30) % 300)} cy={horizon + 120 - ((t * 20 + i * 40) % 160)} r={70 + (i % 3) * 20} fill="#D8D2C4" opacity={0.35} />
                ))
              : null}
          </Layer>
          <Layer x={x} factor={1} W={W} H={H}>
            <rect x={-W} y={horizon + 300} width={SW + 2 * W} height={H} fill={spec.backdrop === "village" ? "#B79A6B" : tod === "dusk" ? "#6E8A3E" : "#86B256"} />
            {Array.from({ length: Math.ceil(SW / 90) + 22 }).map((_, i) => {
              const gx = i * 90 - W + ((i * 37) % 40);
              const gy = horizon + 340 + ((i * 53) % 560);
              return <path key={i} d={`M${gx},${gy} l8,-26 l6,26 l8,-18 l4,18`} stroke="#3F5A22" strokeWidth={4} fill="none" strokeLinecap="round" />;
            })}
          </Layer>
        </>
      )}
    </AbsoluteFill>
  );
};

/** Full-screen cutaway stage. Elements (puppets, fighters) are drawn by the scene on top. */
export const SceneCutaway: React.FC<{ spec: CutawaySpec; stageX: number; stageV: number; t: number; W: number; H: number; accent: [string, string] }> = ({
  spec,
  stageX,
  stageV,
  t,
  W,
  H,
  accent,
}) => {
  const blur = clamp01(Math.abs(stageV) / 120) * 34;
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <AbsoluteFill style={{ filter: blur > 1 ? `url(#cw-whip-${Math.round(blur)})` : undefined }}>
        <Backdrop spec={spec} x={stageX} t={t} W={W} H={H} accent={accent} />
      </AbsoluteFill>
      {blur > 1 ? (
        <svg width={0} height={0} style={{ position: "absolute" }}>
          <filter id={`cw-whip-${Math.round(blur)}`} x="-10%" y="0%" width="120%" height="100%">
            <feGaussianBlur stdDeviation={`${Math.round(blur)} 0`} />
          </filter>
        </svg>
      ) : null}
      {/* warm storybook grade + vignette */}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 50%, rgba(20,10,0,0.45) 100%)", pointerEvents: "none" }} />
    </AbsoluteFill>
  );
};
