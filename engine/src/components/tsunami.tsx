import React from "react";
import { clamp01, presence } from "../lib/anim";
import { featurePath } from "../lib/paths";
import { colorOf, fonts, TEXT_SHADOW, type ElementCtx, type ElementProps } from "./ctx";
import type { LngLat } from "../types";

/*
 * Tsunami propagation: wave fronts racing outward from an earthquake rupture, masked to the
 * ocean (land = every context/feature polygon). Simulated time runs at `hours_per_s` sim-hours
 * per video second from `start_h`; front radius = speed_kmh * hours (+ a slow-down on the
 * trailing rings for a wave-train look). A line rupture (`rupture_km`, `rupture_bearing`)
 * gives the true capsule-shaped front of a megathrust quake instead of a circle.
 *   { "type": "TsunamiWave", "epicenter": [94.2, 7.5], "rupture_km": 1300, "rupture_bearing": 340,
 *     "speed_kmh": 750, "hours_per_s": 0.33, "start_h": 0, "max_km": 6000, "rings": 4, "at_word": "jet" }
 * `hours_keys: [[0, 0], [5.4, 0.33], [8.5, 2.0]]` (video s from element start -> sim hours) overrides the linear clock.
 */

const R_EARTH = 6371;
const toRad = (d: number) => (d * Math.PI) / 180;
const toDeg = (r: number) => (r * 180) / Math.PI;

/** Great-circle destination from `o` going `km` along compass bearing `brgDeg`. */
const dest = (o: LngLat, brgDeg: number, km: number): LngLat => {
  const d = km / R_EARTH;
  const b = toRad(brgDeg);
  const la1 = toRad(o[1]);
  const lo1 = toRad(o[0]);
  const la2 = Math.asin(Math.sin(la1) * Math.cos(d) + Math.cos(la1) * Math.sin(d) * Math.cos(b));
  const lo2 = lo1 + Math.atan2(Math.sin(b) * Math.sin(d) * Math.cos(la1), Math.cos(d) - Math.sin(la1) * Math.sin(la2));
  return [toDeg(lo2), toDeg(la2)];
};

/** Distance from the rupture centre to the capsule (segment buffer) boundary along angle phi. */
const capsule = (r: number, h: number, phi: number) => {
  const s = Math.abs(Math.sin(phi));
  const c = Math.abs(Math.cos(phi));
  if (h <= 0) return r;
  if (s > 1e-6 && (r * c) / s <= h) return r / s;
  return h * c + Math.sqrt(Math.max(0, r * r - h * h * s * s));
};

/** Simulated hours since the quake at the current frame. */
export const waveHours = (spec: Record<string, unknown>, ctx: ElementCtx, startF: number) => {
  const t = Math.max(0, (ctx.frame - startF) / ctx.fps);
  // optional piecewise-linear time map [[video_s, sim_hours], ...] (lets arrivals land on spoken words)
  const keys = spec.hours_keys as [number, number][] | undefined;
  if (Array.isArray(keys) && keys.length > 1) {
    for (let i = 1; i < keys.length; i++) {
      const [t0, h0] = keys[i - 1];
      const [t1, h1] = keys[i];
      if (t <= t1 || i === keys.length - 1) return h0 + ((h1 - h0) * (t - t0)) / Math.max(1e-6, t1 - t0);
    }
  }
  return ((spec.start_h as number) ?? 0) + t * ((spec.hours_per_s as number) ?? 0.3);
};

const frontPath = (ctx: ElementCtx, o: LngLat, rKm: number, hKm: number, brg: number) => {
  let d = "";
  for (let i = 0; i <= 180; i++) {
    const th = (i / 180) * 360;
    const km = capsule(rKm, hKm, toRad(th - brg));
    const [x, y] = ctx.vp.plane(dest(o, th, Math.min(km, 19000)));
    d += `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`;
  }
  return d + "Z";
};

export const TsunamiWave: React.FC<ElementProps> = ({ spec, ctx, startF, endF }) => {
  const o = spec.epicenter as LngLat;
  if (!Array.isArray(o)) return null;
  const p = presence(ctx.frame, startF, endF, 8, 12);
  const hrs = waveHours(spec, ctx, startF);
  const speed = (spec.speed_kmh as number) ?? 750;
  const hKm = ((spec.rupture_km as number) ?? 0) / 2;
  const brg = (spec.rupture_bearing as number) ?? 0;
  const maxKm = (spec.max_km as number) ?? 8000;
  const rings = (spec.rings as number) ?? 4;
  const gap = (spec.ring_gap_km as number) ?? 140;
  const c = colorOf({ ...spec, color: spec.color ?? "#35D0FF" }, ctx).fill;
  const r0 = Math.min(maxKm, speed * hrs);
  const id = `tsu-${startF}`;
  const [bx0, by0, bx1, by1] = ctx.vp.planeBounds;
  const land = [...ctx.assets.context, ...ctx.assets.features.values()]
    .filter((f) => f.rawGeometry && /Polygon/.test(f.rawGeometry.type))
    .map((f) => featurePath(f, ctx.vp))
    .filter(Boolean);
  const t = (ctx.frame - startF) / ctx.fps;
  const sat = ctx.mode === "satellite";
  return (
    <g opacity={p}>
      <defs>
        <mask id={`${id}-sea`} maskUnits="userSpaceOnUse" x={bx0} y={by0} width={bx1 - bx0} height={by1 - by0}>
          <rect x={bx0} y={by0} width={bx1 - bx0} height={by1 - by0} fill="#fff" />
          {land.map((d, i) => (
            <path key={i} d={d} fill="#000" fillRule="evenodd" />
          ))}
        </mask>
      </defs>
      <g mask={`url(#${id}-sea)`}>
        {r0 > 1 ? <path d={frontPath(ctx, o, r0, hKm, brg)} fill={c} fillOpacity={sat ? 0.16 : 0.12} /> : null}
        {Array.from({ length: rings }).map((_, i) => {
          const r = r0 - i * gap * (1 + 0.15 * Math.sin(t * 3 + i));
          if (r <= 2) return null;
          const d = frontPath(ctx, o, r, hKm, brg);
          const k = 1 - i / rings;
          return (
            <g key={i}>
              {i === 0 ? <path d={d} fill="none" stroke={c} strokeWidth={34} strokeOpacity={0.55} filter="url(#mxp-glow)" strokeLinejoin="round" /> : null}
              <path d={d} fill="none" stroke={i === 0 ? "#FFFFFF" : c} strokeWidth={i === 0 ? 7 : 5 * k + 1.5} strokeOpacity={i === 0 ? 0.95 : 0.35 + 0.5 * k} strokeLinejoin="round" />
            </g>
          );
        })}
      </g>
      {/* rupture line + epicentre throb (over land too) */}
      {hKm > 0 ? (
        (() => {
          const [ax, ay] = ctx.vp.plane(dest(o, brg, hKm));
          const [zx, zy] = ctx.vp.plane(dest(o, brg + 180, hKm));
          return (
            <g>
              <line x1={ax} y1={ay} x2={zx} y2={zy} stroke="#FF3B3B" strokeWidth={22} strokeOpacity={0.5} filter="url(#mxp-glow)" strokeLinecap="round" />
              <line x1={ax} y1={ay} x2={zx} y2={zy} stroke="#FF5A3C" strokeWidth={7} strokeLinecap="round" />
            </g>
          );
        })()
      ) : null}
      {(() => {
        const [ex, ey] = ctx.vp.plane(o);
        const pulse = clamp01(((t * 1.4) % 1));
        return (
          <g>
            <circle cx={ex} cy={ey} r={10 + pulse * 70} fill="none" stroke="#FF3B3B" strokeWidth={5} strokeOpacity={1 - pulse} />
            <circle cx={ex} cy={ey} r={12} fill="#FF3B3B" stroke="#FFFFFF" strokeWidth={4} />
          </g>
        );
      })()}
    </g>
  );
};

/** Screen readout of the simulated time since the quake ("+2 h 05 min"), synced to a TsunamiWave. */
export const WaveClock: React.FC<ElementProps> = ({ spec, ctx, startF, endF }) => {
  const p = presence(ctx.frame, startF, endF, 6, 8);
  const hrs = waveHours(spec, ctx, startF);
  const H = Math.floor(hrs);
  const M = Math.floor((hrs - H) * 60);
  const f = fonts(ctx);
  const c = colorOf({ ...spec, color: spec.color ?? "#35D0FF" }, ctx).fill;
  const y = ((spec.y_pct as number) ?? 11) * (ctx.vp.H / 100);
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: y, display: "flex", justifyContent: "center", opacity: p }}>
      <div style={{ background: "rgba(6,11,20,0.82)", border: `4px solid ${c}`, borderRadius: 18, padding: "10px 34px", textAlign: "center", boxShadow: `0 0 30px ${c}66` }}>
        <div style={{ fontFamily: f.ui, fontWeight: 900, fontSize: 30, letterSpacing: 6, color: c, textTransform: "uppercase" }}>{(spec.label as string) ?? "Time since quake"}</div>
        <div style={{ fontFamily: f.title, fontWeight: 900, fontSize: 96, lineHeight: 1.05, color: "#FFFFFF", textShadow: TEXT_SHADOW, fontVariantNumeric: "tabular-nums" }}>
          +{H} h {String(M).padStart(2, "0")} min
        </div>
      </div>
    </div>
  );
};
