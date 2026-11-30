import React from "react";
import { AbsoluteFill } from "remotion";
import { clamp01, lerp, pop, presence } from "../lib/anim";
import { FONT, TEXT_SHADOW, type ElementProps } from "./ctx";
import type { TimeSpec } from "../types";

/**
 * SunlightDiagram — side view of Earth lit by parallel sun rays (science explainers).
 *
 * Phases (each a TimeSpec {at_word|t,...}; omitted = never shown):
 *   rays     sun + parallel rays draw in (default: element start)
 *   equator  equal-width beam hits the equator -> small, hot footprint
 *   pole     same beam at `pole_lat` -> footprint ~1/cos(lat) longer (label "2x AREA")
 *   air      atmosphere thickens; the part of each beam inside the air lights up (short vs long trip)
 *   tilt     Earth leans `tilt_deg` (23.5) away from the sun; beams fade out
 *   night    Arctic cap in darkness ("POLAR NIGHT") + Antarctic cap lit ("MIDNIGHT SUN")
 * Other fields: at_pct (globe center, default [55, 45]), radius (270), pole_lat (60), beam_w (64),
 *   backdrop (true: starfield covers the map), labels {equator, pole, air_short, air_long, night, day}.
 */
const HOT = "#FF5A1F";
const COLD = "#9BE7FF";
const SUN = "#FFD23F";

const rand = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

const PillLabel: React.FC<{ x: number; y: number; text: string; sub?: string; color: string; scale: number; opacity: number; anchor?: "center" | "left" }> = ({
  x,
  y,
  text,
  sub,
  color,
  scale,
  opacity,
  anchor = "center",
}) => (
  <div
    style={{
      position: "absolute",
      left: x,
      top: y,
      transform: `translate(${anchor === "center" ? "-50%" : "0"}, -50%) scale(${scale})`,
      transformOrigin: anchor === "center" ? "50% 50%" : "0% 50%",
      opacity,
      background: "rgba(8,10,16,0.86)",
      border: `4px solid ${color}`,
      borderRadius: 20,
      padding: "10px 24px",
      fontFamily: FONT,
      fontWeight: 900,
      fontSize: 40,
      color: "#FFFFFF",
      textAlign: "center",
      whiteSpace: "nowrap",
      lineHeight: 1.05,
      textTransform: "uppercase",
      boxShadow: `0 10px 26px rgba(0,0,0,0.55), 0 0 26px ${color}66`,
    }}
  >
    {text}
    {sub ? <div style={{ fontSize: 26, fontWeight: 700, color, marginTop: 4, letterSpacing: 1 }}>{sub}</div> : null}
  </div>
);

export const SunlightDiagram: React.FC<ElementProps> = ({ spec, ctx, startF, endF }) => {
  const { W, H } = ctx.vp;
  const fps = ctx.fps;
  const f = ctx.frame;
  const phases = (spec.phases as Record<string, TimeSpec> | undefined) ?? {};
  const ph = (k: string): number | null => (phases[k] ? Math.round(ctx.clock.at(phases[k]) * fps) : null);
  const rays = ph("rays") ?? startF;
  const eq = ph("equator");
  const po = ph("pole");
  const air = ph("air");
  const tilt = ph("tilt");
  const night = ph("night");
  // instant: phases already reached at the element start are shown fully formed (continuation scenes)
  const instant = spec.instant === true;
  const on = (s: number | null, durS = 0.45) => (s === null ? 0 : instant && s <= startF ? (f >= s ? 1 : 0) : clamp01((f - s) / (durS * fps)));
  const ease = (x: number) => 1 - Math.pow(1 - x, 3);
  const inOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

  const pres = instant ? Math.min(1, clamp01((endF - f) / 10)) : presence(f, startF, endF, 10, 10);
  const pct = (spec.at_pct as [number, number]) ?? [55, 45];
  const cx = (pct[0] / 100) * W;
  const cy = (pct[1] / 100) * H;
  const R = (spec.radius as number) ?? 270;
  const tiltDeg = (spec.tilt_deg as number) ?? 23.5;
  const poleLat = (spec.pole_lat as number) ?? 60;
  const bw = (spec.beam_w as number) ?? 64;
  const labels = (spec.labels as Record<string, string>) ?? {};

  const globeIn = instant ? 1 : ease(clamp01((f - startF) / (0.5 * fps)));
  const raysP = ease(on(rays, 0.7));
  const tiltP = inOut(on(tilt, 1.3));
  const ang = tiltDeg * tiltP;
  const beamsOut = tilt === null ? 1 : 1 - clamp01((f - tilt) / (0.35 * fps));
  const airP = ease(on(air, 0.6));
  const atm = lerp(26, 70, airP);
  const nightP = ease(on(night, 0.5));

  const sunX = -150;
  const sunR = 250;
  const rayX0 = sunX + sunR + 10;
  const surfX = (dy: number, r = R) => cx - Math.sqrt(Math.max(0, r * r - dy * dy));

  // beam polygon between dy1..dy2 from rayX0 to the sphere surface of radius r
  const beamPath = (dyc: number, r = R, reveal = 1) => {
    const d1 = dyc - bw / 2;
    const d2 = dyc + bw / 2;
    const xEnd = (dy: number) => lerp(rayX0, surfX(dy, r), reveal);
    const pts: string[] = [`M${rayX0},${cy + d1}`, `L${xEnd(d1)},${cy + d1}`];
    for (let i = 1; i <= 16; i++) {
      const dy = d1 + ((d2 - d1) * i) / 16;
      pts.push(`L${xEnd(dy)},${cy + dy}`);
    }
    pts.push(`L${rayX0},${cy + d2}`, "Z");
    return pts.join(" ");
  };
  // footprint arc on the sphere surface between dy1..dy2
  const footprint = (dyc: number) => {
    const a1 = Math.asin((dyc - bw / 2) / R);
    const a2 = Math.asin((dyc + bw / 2) / R);
    const pts: string[] = [];
    for (let i = 0; i <= 20; i++) {
      const a = a1 + ((a2 - a1) * i) / 20;
      pts.push(`${i === 0 ? "M" : "L"}${cx - R * Math.cos(a)},${cy + R * Math.sin(a)}`);
    }
    return pts.join(" ");
  };
  const poleDy = -R * Math.sin((poleLat * Math.PI) / 180);
  const eqP = ease(on(eq, 0.55));
  const poP = ease(on(po, 0.55));

  // latitude chord (side view) in the Earth frame
  const chord = (lat: number) => {
    const y = -R * Math.sin((lat * Math.PI) / 180);
    const x = R * Math.cos((lat * Math.PI) / 180);
    return { x1: -x, x2: x, y };
  };
  const capPath = (lat: number, north: boolean) => {
    const c = chord(lat);
    const sweep = north ? 1 : 0;
    const y = north ? c.y : -c.y;
    return `M${c.x1},${y} A${R},${R} 0 0 ${sweep} ${c.x2},${y} Z`;
  };

  const stars = Array.from({ length: 70 }, (_, i) => ({ x: rand(i) * W, y: rand(i + 100) * H, r: 1 + rand(i + 200) * 2.4, tw: rand(i + 300) }));
  const lblIn = (s: number | null) => (s === null ? { o: 0, s: 0 } : instant && s <= startF ? { o: 1, s: 1 } : { o: clamp01((f - s - 0.25 * fps) / 6), s: pop(f, s + Math.round(0.25 * fps), 12) });
  const eqL = lblIn(eq);
  const poL = lblIn(po);
  const airL = lblIn(air);
  const niL = lblIn(night);
  const tiL = lblIn(tilt === null ? null : tilt + Math.round(0.9 * fps));
  const beamLabelsOut = tilt === null ? 1 : 1 - clamp01((f - tilt) / (0.25 * fps));

  return (
    <AbsoluteFill style={{ opacity: pres }}>
      {spec.backdrop !== false ? (
        <AbsoluteFill style={{ background: "radial-gradient(ellipse at 60% 45%, #10203A 0%, #070B16 55%, #03050A 100%)" }} />
      ) : null}
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        <defs>
          <radialGradient id="sd-sun" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFFBE0" />
            <stop offset="45%" stopColor={SUN} />
            <stop offset="100%" stopColor="#FF8A00" />
          </radialGradient>
          <radialGradient id="sd-sunglow" cx="50%" cy="50%" r="50%">
            <stop offset="55%" stopColor="#FFC83F" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#FFC83F" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="sd-ocean" cx="35%" cy="40%" r="75%">
            <stop offset="0%" stopColor="#3FA4E8" />
            <stop offset="60%" stopColor="#1B5FA8" />
            <stop offset="100%" stopColor="#0C2F63" />
          </radialGradient>
          <radialGradient id="sd-atm" cx="50%" cy="50%" r="50%">
            <stop offset={`${(R / (R + atm)) * 100}%`} stopColor="#7FD3FF" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#7FD3FF" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="sd-beam" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0%" stopColor="#FFF4B0" stopOpacity="0.95" />
            <stop offset="100%" stopColor={SUN} stopOpacity="0.75" />
          </linearGradient>
          <filter id="sd-glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="9" />
          </filter>
          <clipPath id="sd-globe">
            <circle cx={cx} cy={cy} r={R} />
          </clipPath>
          <mask id="sd-annulus">
            <circle cx={cx} cy={cy} r={R + atm} fill="#fff" />
            <circle cx={cx} cy={cy} r={R} fill="#000" />
          </mask>
        </defs>

        {spec.backdrop !== false
          ? stars.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#FFFFFF" opacity={0.25 + 0.5 * Math.abs(Math.sin(f / 18 + s.tw * 6))} />)
          : null}

        {/* sun */}
        <g opacity={raysP}>
          <circle cx={sunX} cy={cy} r={sunR * 1.55} fill="url(#sd-sunglow)" />
          <circle cx={sunX} cy={cy} r={sunR} fill="url(#sd-sun)" />
        </g>

        {/* parallel rays */}
        {Array.from({ length: 11 }, (_, i) => {
          const dy = -R * 1.05 + (2.1 * R * i) / 10;
          const end = Math.abs(dy) < R ? surfX(dy) : W + 40;
          const x2 = lerp(rayX0, end, clamp01(raysP * 1.15 - i * 0.012));
          return (
            <g key={i} opacity={0.75 * raysP}>
              <line x1={rayX0} y1={cy + dy} x2={x2} y2={cy + dy} stroke={SUN} strokeWidth={4} strokeDasharray="22 12" strokeDashoffset={-f * 3} />
            </g>
          );
        })}

        {/* atmosphere */}
        <circle cx={cx} cy={cy} r={(R + atm) * globeIn} fill="url(#sd-atm)" />

        {/* Earth (rotates with tilt) */}
        <g transform={`translate(${cx},${cy}) rotate(${ang}) scale(${globeIn})`}>
          <circle cx={0} cy={0} r={R} fill="url(#sd-ocean)" />
          {/* stylised land blobs */}
          <g clipPath="url(#sd-globe-local)" opacity={0.95}>
            <path d={`M${-R * 0.45},${-R * 0.45} q${R * 0.3},${-R * 0.2} ${R * 0.55},${R * 0.02} q${R * 0.05},${R * 0.3} ${-R * 0.22},${R * 0.42} q${-R * 0.25},${R * 0.05} ${-R * 0.33},${-R * 0.44} Z`} fill="#3E8E4A" />
            <path d={`M${R * 0.05},${R * 0.02} q${R * 0.3},${-R * 0.1} ${R * 0.42},${R * 0.12} q${-R * 0.02},${R * 0.35} ${-R * 0.25},${R * 0.48} q${-R * 0.2},${-R * 0.25} ${-R * 0.17},${-R * 0.6} Z`} fill="#C9A65A" />
            <path d={`M${-R * 0.62},${R * 0.15} q${R * 0.2},${-R * 0.05} ${R * 0.28},${R * 0.15} q${-R * 0.05},${R * 0.25} ${-R * 0.15},${R * 0.3} q${-R * 0.15},${-R * 0.15} ${-R * 0.13},${-R * 0.45} Z`} fill="#3E8E4A" />
          </g>
          {/* ice caps */}
          <path d={capPath(72, true)} fill="#EEF6FF" />
          <path d={capPath(70, false)} fill="#EEF6FF" />
          {/* latitude lines */}
          {[23.5, -23.5, 66.5, -66.5].map((lat) => {
            const c = chord(lat);
            return <line key={lat} x1={c.x1} y1={c.y} x2={c.x2} y2={c.y} stroke="#FFFFFF" strokeOpacity={0.4} strokeWidth={2} strokeDasharray="8 8" />;
          })}
          <line x1={-R} y1={0} x2={R} y2={0} stroke="#FFE600" strokeWidth={4} strokeDasharray="16 10" />
          {/* axis */}
          <line x1={0} y1={-R - 70} x2={0} y2={R + 70} stroke="#FFFFFF" strokeWidth={4} strokeOpacity={0.9} />
          <circle cx={0} cy={-R - 70} r={7} fill="#FFFFFF" />
          {/* night-side cap highlight in the Earth frame */}
          <path d={capPath(66.5, true)} fill="#2C3E8F" opacity={0.55 * nightP} />
          <path d={capPath(66.5, false)} fill="#FFE27A" opacity={0.45 * nightP} />
        </g>
        <defs>
          <clipPath id="sd-globe-local">
            <circle cx={0} cy={0} r={R} />
          </clipPath>
        </defs>

        {/* night side: terminator is vertical (sun on the left) */}
        <g clipPath="url(#sd-globe)" opacity={raysP * globeIn}>
          <rect x={cx} y={cy - R} width={R} height={2 * R} fill="#02040C" opacity={0.62} />
          <rect x={cx - 24} y={cy - R} width={24} height={2 * R} fill="url(#sd-term)" />
        </g>
        <defs>
          <linearGradient id="sd-term" x1="0" x2="1">
            <stop offset="0%" stopColor="#02040C" stopOpacity="0" />
            <stop offset="100%" stopColor="#02040C" stopOpacity="0.62" />
          </linearGradient>
        </defs>

        {/* beams */}
        {eq !== null && f >= eq ? (
          <g opacity={beamsOut}>
            <path d={beamPath(0, R, eqP)} fill="url(#sd-beam)" />
            <path d={beamPath(0, R, eqP)} fill="none" stroke="#FFFFFF" strokeWidth={2.5} />
            {airP > 0 ? <path d={beamPath(0, R, 1)} fill={HOT} opacity={0.9 * airP} mask="url(#sd-annulus)" /> : null}
            <path d={footprint(0)} stroke={HOT} strokeWidth={18} fill="none" strokeLinecap="round" opacity={eqP >= 1 ? 1 : 0} filter="url(#sd-glow)" />
            <path d={footprint(0)} stroke="#05070D" strokeWidth={24} fill="none" strokeLinecap="round" opacity={eqP >= 1 ? 0.9 : 0} />
            <path d={footprint(0)} stroke={HOT} strokeWidth={14} fill="none" strokeLinecap="round" opacity={eqP >= 1 ? 1 : 0} />
          </g>
        ) : null}
        {po !== null && f >= po ? (
          <g opacity={beamsOut}>
            <path d={beamPath(poleDy, R, poP)} fill="url(#sd-beam)" />
            <path d={beamPath(poleDy, R, poP)} fill="none" stroke="#FFFFFF" strokeWidth={2.5} />
            {airP > 0 ? <path d={beamPath(poleDy, R, 1)} fill={HOT} opacity={0.9 * airP} mask="url(#sd-annulus)" /> : null}
            <path d={footprint(poleDy)} stroke={COLD} strokeWidth={18} fill="none" strokeLinecap="round" opacity={poP >= 1 ? 1 : 0} filter="url(#sd-glow)" />
            <path d={footprint(poleDy)} stroke="#05070D" strokeWidth={24} fill="none" strokeLinecap="round" opacity={poP >= 1 ? 0.9 : 0} />
            <path d={footprint(poleDy)} stroke={COLD} strokeWidth={14} fill="none" strokeLinecap="round" opacity={poP >= 1 ? 1 : 0} />
          </g>
        ) : null}

        {/* tilt angle annotation */}
        {tilt !== null && f >= tilt ? (
          <g opacity={clamp01((f - tilt) / 8)} transform={`translate(${cx},${cy})`}>
            <line x1={0} y1={-R - 120} x2={0} y2={-R + 30} stroke="#FFFFFF" strokeWidth={3} strokeDasharray="10 8" strokeOpacity={0.8} />
            <path
              d={`M0,${-R - 100} A${R + 100},${R + 100} 0 0 1 ${(R + 100) * Math.sin((ang * Math.PI) / 180)},${-(R + 100) * Math.cos((ang * Math.PI) / 180)}`}
              stroke="#FFE600"
              strokeWidth={6}
              fill="none"
            />
          </g>
        ) : null}
      </svg>

      {/* labels */}
      {eq !== null ? (
        <PillLabel x={cx - R + 52} y={cy + 4} anchor="left" text={labels.equator ?? "Concentrated"} sub={labels.equator_sub ?? "small spot = HOT"} color={HOT} scale={eqL.s} opacity={eqL.o * beamLabelsOut * (1 - airL.o)} />
      ) : null}
      {po !== null ? (
        <PillLabel x={cx - 10} y={cy - R - 120} text={labels.pole ?? "Spread thin"} sub={labels.pole_sub ?? "same beam, 2× the area"} color={COLD} scale={poL.s} opacity={poL.o * beamLabelsOut * (1 - airL.o)} />
      ) : null}
      {air !== null ? (
        <>
          <PillLabel x={cx - R + 60} y={cy + 4} anchor="left" text={labels.air_short ?? "Short trip"} sub={labels.air_short_sub ?? "through the air"} color={HOT} scale={airL.s} opacity={airL.o * beamLabelsOut} />
          <PillLabel x={cx - 10} y={cy - R - 140} text={labels.air_long ?? "Long trip"} sub={labels.air_long_sub ?? "more air soaks up heat"} color={COLD} scale={airL.s} opacity={airL.o * beamLabelsOut} />
        </>
      ) : null}
      {tilt !== null ? (
        <div
          style={{
            position: "absolute",
            left: cx + 70,
            top: cy - R - 175,
            transform: `translate(-50%,-50%) scale(${tiL.s})`,
            opacity: tiL.o,
            fontFamily: FONT,
            fontWeight: 900,
            fontSize: 72,
            color: "#FFE600",
            textShadow: TEXT_SHADOW,
          }}
        >
          {labels.tilt ?? "23.5°"}
        </div>
      ) : null}
      {night !== null ? (
        <>
          <PillLabel x={cx + R * 0.55} y={cy - R * 0.35} text={labels.night ?? "Polar night"} sub={labels.night_sub ?? "no sunrise for weeks"} color="#8FA2FF" scale={niL.s} opacity={niL.o} />
          <PillLabel x={cx - R * 0.15} y={cy + R + 95} text={labels.day ?? "Midnight sun"} sub={labels.day_sub ?? "…but at a low, weak angle"} color="#FFD23F" scale={niL.s} opacity={niL.o} />
        </>
      ) : null}
    </AbsoluteFill>
  );
};
