import React, { useMemo } from "react";
import { geoArea, geoGraticule10, geoOrthographic, geoPath } from "d3-geo";
import { clamp01, lerp, presence } from "../lib/anim";
import { fonts, TEXT_SHADOW, type ElementCtx, type ElementProps } from "./ctx";
import type { TimeSpec } from "../types";

/* Geology toolkit: continental drift on an orthographic globe + a mantle-convection cross-section. */

// ----------------------------------------------------------------------------- quaternion helpers
type Q = [number, number, number, number]; // w, x, y, z
const D2R = Math.PI / 180;
const vecOf = (lng: number, lat: number): [number, number, number] => [Math.cos(lat * D2R) * Math.cos(lng * D2R), Math.cos(lat * D2R) * Math.sin(lng * D2R), Math.sin(lat * D2R)];
const qAxis = (pole: [number, number], angleDeg: number): Q => {
  const [x, y, z] = vecOf(pole[0], pole[1]);
  const h = (angleDeg * D2R) / 2;
  const s = Math.sin(h);
  return [Math.cos(h), x * s, y * s, z * s];
};
const qMul = (a: Q, b: Q): Q => [
  a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3],
  a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2],
  a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1],
  a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0],
];
const qInv = (q: Q): Q => [q[0], -q[1], -q[2], -q[3]];
const I: Q = [1, 0, 0, 0];
/** q^f (rotation about the same axis by f × angle); f may be negative (extrapolate) or > 1. */
const qPow = (q: Q, f: number): Q => {
  let [w, x, y, z] = q;
  if (w < 0) [w, x, y, z] = [-w, -x, -y, -z];
  const half = Math.acos(Math.min(1, w));
  const s = Math.sin(half);
  if (s < 1e-9) return I;
  const h2 = half * f;
  const k = Math.sin(h2) / s;
  return [Math.cos(h2), x * k, y * k, z * k];
};
const qRot = (q: Q, lng: number, lat: number): [number, number] => {
  const v = vecOf(lng, lat);
  const [w, x, y, z] = q;
  // v' = v + 2w(u×v) + 2u×(u×v)
  const cx = y * v[2] - z * v[1], cy = z * v[0] - x * v[2], cz = x * v[1] - y * v[0];
  const vx = v[0] + 2 * (w * cx + (y * cz - z * cy));
  const vy = v[1] + 2 * (w * cy + (z * cx - x * cz));
  const vz = v[2] + 2 * (w * cz + (x * cy - y * cx));
  return [Math.atan2(vy, vx) / D2R, Math.asin(Math.max(-1, Math.min(1, vz))) / D2R];
};
const mapCoords = (c: any, fn: (p: [number, number]) => [number, number]): any => (typeof c[0] === "number" ? fn(c as [number, number]) : c.map((x: any) => mapCoords(x, fn)));

const ease = (k: number, name?: string) => {
  const x = clamp01(k);
  if (name === "linear") return x;
  if (name === "easeOutQuart") return 1 - Math.pow(1 - x, 4);
  if (name === "easeInQuad") return x * x;
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};

/** Piecewise interpolation of timed keys ({t|at_word, ...value}) at scene-local seconds. */
const keyed = <T,>(ctx: ElementCtx, keys: (TimeSpec & { easing?: string } & T)[], t: number, pick: (k: T) => number[]): number[] => {
  const ks = keys.map((k) => ({ at: ctx.clock.at(k), v: pick(k), e: k.easing })).sort((a, b) => a.at - b.at);
  if (!ks.length) return [];
  if (t <= ks[0].at) return ks[0].v;
  for (let i = 1; i < ks.length; i++) {
    if (t <= ks[i].at) {
      const a = ks[i - 1], b = ks[i];
      const e = ease((t - a.at) / Math.max(1e-6, b.at - a.at), b.e);
      return a.v.map((x, j) => lerp(x, b.v[j], e));
    }
  }
  return ks[ks.length - 1].v;
};

/** Piecewise-linear schedule [[ma, f], ...] (any order) evaluated at `ma`. */
const sched = (pts: [number, number][], ma: number) => {
  const s = [...pts].sort((a, b) => b[0] - a[0]); // oldest first
  if (ma >= s[0][0]) return s[0][1];
  for (let i = 1; i < s.length; i++) {
    if (ma >= s[i][0]) {
      const k = (s[i - 1][0] - ma) / (s[i - 1][0] - s[i][0]);
      return lerp(s[i - 1][1], s[i][1], k);
    }
  }
  return s[s.length - 1][1];
};

interface PlateSpec {
  feature: string;
  color: string;
  /** Euler pole [lng, lat] + angle (deg): present-day coords -> Pangea pose (absolute, Africa-fixed frame). */
  pole?: [number, number];
  angle?: number;
  parent?: string;
  /** Fraction of the Pangea pose relative to the parent: [[ma, f], ...]; 1 = still attached, 0 = present. */
  f?: [number, number][];
}

/**
 * Continental drift on an orthographic globe. Each plate carries a finite rotation from today to
 * its Pangea pose; `ma_keys` drive geologic time and every plate's pose is
 *   T(ma) = T_parent(ma) · (T_parent(pangea)^-1 · T_pangea)^f(ma)
 * so children ride on their parent until they rift. Moving plates get a molten rift glow.
 *   { "type": "DriftGlobe", "plates": [...], "ma_keys": [{"t":0,"ma":0},{"at_word":"Pangea","ma":200}],
 *     "view_keys": [{"t":0,"rotate":[10,5],"radius":470}], "center_pct": [50,44],
 *     "labels": [{"text":"PANGEA","plate":"africa","at":[20,5],"at_word":"Pangea"}], "highlights": [...] }
 */
export const DriftGlobe: React.FC<ElementProps> = ({ spec, ctx, startF, endF }) => {
  const plates = (spec.plates as PlateSpec[]) ?? [];
  const t = ctx.frame / ctx.fps;
  const p = presence(ctx.frame, startF, endF, 10, 10);
  const f = fonts(ctx);
  const maKeys = (spec.ma_keys as any[]) ?? [{ t: 0, ma: 0 }];
  const ma = keyed(ctx, maKeys, t, (k: any) => [k.ma])[0] ?? 0;
  const maPrev = keyed(ctx, maKeys, t - 1 / ctx.fps, (k: any) => [k.ma])[0] ?? 0;
  const view = keyed(ctx, (spec.view_keys as any[]) ?? [{ t: 0, rotate: [10, 0], radius: 470 }], t, (k: any) => [k.rotate[0], k.rotate[1], k.radius ?? 470]);
  const [cxp, cyp] = (spec.center_pct as [number, number]) ?? [50, 44];
  const cx = (cxp / 100) * ctx.vp.W;
  const cy = (cyp / 100) * ctx.vp.H;
  const R = view[2] * (0.92 + 0.08 * p);

  // ring winding fixed once for d3's spherical convention (exterior rings clockwise)
  const geoms = useMemo(() => {
    const m = new Map<string, any>();
    for (const pl of plates) {
      const fe = ctx.assets.features.get(pl.feature);
      if (!fe?.rawGeometry) continue;
      const polys = fe.rawGeometry.type === "MultiPolygon" ? fe.rawGeometry.coordinates : [fe.rawGeometry.coordinates];
      const fixed = polys.map((poly: any) => {
        const g = { type: "Polygon", coordinates: poly };
        return geoArea(g as any) > 2 * Math.PI ? poly.map((r: any) => [...r].reverse()) : poly;
      });
      m.set(pl.feature, { type: "MultiPolygon", coordinates: fixed });
    }
    return m;
  }, [ctx.assets, plates.length]);

  const pangeaQ = useMemo(() => {
    const m = new Map<string, Q>();
    for (const pl of plates) m.set(pl.feature, pl.pole && pl.angle ? qAxis(pl.pole, pl.angle) : I);
    return m;
  }, [plates.length]);

  const poseAt = (age: number) => {
    const out = new Map<string, Q>();
    const get = (id: string, depth = 0): Q => {
      if (out.has(id)) return out.get(id)!;
      const pl = plates.find((x) => x.feature === id);
      if (!pl || depth > 8) return I;
      const parentQ = pl.parent ? get(pl.parent, depth + 1) : I;
      const parentP = pl.parent ? pangeaQ.get(pl.parent) ?? I : I;
      const rel = qMul(qInv(parentP), pangeaQ.get(id) ?? I);
      const fr = pl.f ? sched(pl.f, age) : clamp01(age / 200);
      const q = qMul(parentQ, qPow(rel, fr));
      out.set(id, q);
      return q;
    };
    for (const pl of plates) get(pl.feature);
    return out;
  };
  const pose = poseAt(ma);
  const posePrev = poseAt(maPrev);

  const proj = geoOrthographic().rotate([-view[0], -view[1]]).scale(R).translate([cx, cy]).clipAngle(90).precision(0.6);
  const path = geoPath(proj);
  const grat = path(geoGraticule10()) ?? "";
  const sphere = path({ type: "Sphere" } as any) ?? "";

  const hl = (id: string) => {
    let a = 0;
    for (const h of (spec.highlights as any[]) ?? []) {
      if (h.plate !== id) continue;
      const s = Math.round(ctx.clock.at(h) * ctx.fps);
      const e = Math.round(ctx.clock.until(h) * ctx.fps);
      if (ctx.frame >= s && ctx.frame <= e + 10) a = Math.max(a, presence(ctx.frame, s, e, 8, 10));
    }
    return a;
  };
  const glowOn = spec.rift_glow !== false;
  const pulse = 0.75 + 0.25 * Math.sin(ctx.frame / 3.2);

  const drawn = plates.map((pl) => {
    const q = pose.get(pl.feature) ?? I;
    const g = geoms.get(pl.feature);
    if (!g) return null;
    const moved = { type: g.type, coordinates: mapCoords(g.coordinates, ([lo, la]) => qRot(q, lo, la)) };
    const d = path(moved as any) ?? "";
    // plate speed in "degrees per frame" (a probe point) -> molten glow
    const q0 = posePrev.get(pl.feature) ?? I;
    const a = qRot(q, 20, 0), b = qRot(q0, 20, 0);
    const speed = Math.hypot(a[0] - b[0], a[1] - b[1]);
    const glow = glowOn ? clamp01(speed * 3.2) : 0;
    return { pl, d, glow, h: hl(pl.feature) };
  });

  const labels = ((spec.labels as any[]) ?? []).map((lb, i) => {
    const s = Math.round(ctx.clock.at(lb) * ctx.fps);
    const e = Math.round(ctx.clock.until(lb) * ctx.fps);
    if (ctx.frame < s || ctx.frame > e + 10) return null;
    const lp = presence(ctx.frame, s, e, 8, 8);
    const q = lb.plate ? pose.get(lb.plate) ?? I : I;
    const ll = qRot(q, lb.at[0], lb.at[1]);
    // hide on the far side
    const vis = Math.cos(ll[1] * D2R) * Math.cos(view[1] * D2R) * Math.cos((ll[0] - view[0]) * D2R) + Math.sin(ll[1] * D2R) * Math.sin(view[1] * D2R);
    if (vis < 0.12) return null;
    const xy = proj(ll as [number, number]);
    if (!xy) return null;
    const sc = 0.7 + 0.3 * (1 - Math.pow(1 - lp, 3));
    return (
      <div
        key={i}
        style={{
          position: "absolute",
          left: xy[0] + (lb.dx ?? 0),
          top: xy[1] + (lb.dy ?? 0),
          transform: `translate(-50%,-50%) scale(${sc})`,
          opacity: lp * clamp01((vis - 0.12) * 5),
          fontFamily: f.title,
          fontWeight: 900,
          fontSize: lb.size ?? 46,
          color: lb.color ?? "#FFFFFF",
          letterSpacing: 1,
          textTransform: "uppercase",
          whiteSpace: "nowrap",
          textShadow: TEXT_SHADOW,
        }}
      >
        {lb.text}
      </div>
    );
  });

  const stamp = spec.date_stamp !== false;
  const absMa = Math.abs(ma);
  const shownMa = absMa < 1 ? 0 : absMa > 20 ? Math.round(absMa / 5) * 5 : Math.round(absMa);
  const dateText = shownMa === 0 ? "TODAY" : ma > 0 ? `${shownMa} MILLION YEARS AGO` : `IN ${shownMa} MILLION YEARS`;
  const accent = ctx.assets.style.accent ?? "#FFE600";

  return (
    <div style={{ position: "absolute", inset: 0, opacity: p }}>
      <svg width={ctx.vp.W} height={ctx.vp.H} style={{ position: "absolute", left: 0, top: 0 }}>
        <defs>
          <radialGradient id="dg-ocean" cx="42%" cy="38%" r="70%">
            <stop offset="0%" stopColor="#1F6FA8" />
            <stop offset="55%" stopColor="#123F6E" />
            <stop offset="100%" stopColor="#071B33" />
          </radialGradient>
          <radialGradient id="dg-shade" cx="38%" cy="32%" r="75%">
            <stop offset="55%" stopColor="rgba(0,0,0,0)" />
            <stop offset="100%" stopColor="rgba(0,0,0,0.55)" />
          </radialGradient>
          <radialGradient id="dg-atmo" cx="50%" cy="50%" r="50%">
            <stop offset="86%" stopColor="rgba(80,170,255,0)" />
            <stop offset="93%" stopColor="rgba(80,170,255,0.38)" />
            <stop offset="100%" stopColor="rgba(80,170,255,0)" />
          </radialGradient>
          <filter id="dg-blur" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="9" />
          </filter>
          <clipPath id="dg-clip">
            <path d={sphere} />
          </clipPath>
        </defs>
        <circle cx={cx} cy={cy} r={R * 1.09} fill="url(#dg-atmo)" />
        <path d={sphere} fill="url(#dg-ocean)" />
        <path d={grat} fill="none" stroke="rgba(160,210,255,0.16)" strokeWidth={1.4} />
        <g clipPath="url(#dg-clip)">
          {drawn.map((x) =>
            x && x.glow > 0.02 ? (
              <path key={`g-${x.pl.feature}`} d={x.d} fill="none" stroke="#FF6A1A" strokeOpacity={0.85 * x.glow * pulse} strokeWidth={22} filter="url(#dg-blur)" strokeLinejoin="round" />
            ) : null,
          )}
          {drawn.map((x) =>
            x ? (
              <g key={x.pl.feature}>
                <path d={x.d} fill={x.pl.color} stroke="rgba(0,0,0,0.35)" strokeWidth={5} strokeLinejoin="round" transform="translate(4,6)" opacity={0.5} />
                <path d={x.d} fill={x.pl.color} stroke={x.glow > 0.05 ? `rgba(255,${Math.round(220 - 120 * x.glow)},80,1)` : "rgba(255,255,255,0.9)"} strokeWidth={x.glow > 0.05 ? 3 + 2.5 * x.glow : 2.6} strokeLinejoin="round" />
                {x.h > 0 ? (
                  <>
                    <path d={x.d} fill="#FFFFFF" fillOpacity={0.16 * x.h * pulse} stroke={accent} strokeOpacity={x.h} strokeWidth={14} filter="url(#dg-blur)" />
                    <path d={x.d} fill="none" stroke={accent} strokeOpacity={x.h} strokeWidth={5} strokeLinejoin="round" />
                  </>
                ) : null}
              </g>
            ) : null,
          )}
        </g>
        <path d={sphere} fill="url(#dg-shade)" />
        <path d={sphere} fill="none" stroke="rgba(170,220,255,0.55)" strokeWidth={3} />
      </svg>
      {labels}
      {stamp ? (
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: (((spec.stamp_y_pct as number) ?? 12) / 100) * ctx.vp.H,
            textAlign: "center",
            transform: "translateY(-50%)",
          }}
        >
          <span
            style={{
              display: "inline-block",
              fontFamily: f.title,
              fontWeight: 900,
              fontSize: 52,
              color: "#111",
              background: accent,
              padding: "10px 30px",
              borderRadius: 14,
              boxShadow: "0 8px 0 rgba(0,0,0,0.55)",
              letterSpacing: 1,
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {dateText}
          </span>
        </div>
      ) : null}
    </div>
  );
};

// ----------------------------------------------------------------------------- mantle section
/**
 * Cross-section of the crust/mantle/core: two convection cells circulate under a supercontinent
 * lid; at `heat` trapped heat glows under the lid, at `bulge` it domes up, at `crack` it splits
 * apart with magma welling up into a new ocean.
 *   { "type": "MantleSection", "at_word": "Heat", "heat": {"at_word": "lid"}, "bulge": {"at_word": "bulges"},
 *     "crack": {"at_word": "cracks"}, "lid_label": "PANGEA", "center_pct": [50, 45] }
 */
export const MantleSection: React.FC<ElementProps> = ({ spec, ctx, startF, endF }) => {
  const W = ctx.vp.W;
  const H = ctx.vp.H;
  const f = fonts(ctx);
  const fps = ctx.fps;
  const p = presence(ctx.frame, startF, endF, 10, 10);
  const local = (ctx.frame - startF) / fps;
  const tAbs = ctx.frame / fps;
  const phase = (k: string, dur: number) => {
    const ts = spec[k] as TimeSpec | undefined;
    if (!ts) return 0;
    return clamp01((tAbs - ctx.clock.at(ts)) / dur);
  };
  const heat = ease(phase("heat", 1.4), "easeOutQuart");
  const bulge = ease(phase("bulge", 1.2));
  const crackK = phase("crack", 1.6);
  const crack = ease(crackK, "easeOutQuart");
  const cracking = crackK > 0;
  const [cxp, cyp] = (spec.center_pct as [number, number]) ?? [50, 45];
  const cx = (cxp / 100) * W;
  const top = (cyp / 100) * H - 360; // surface line at the centre
  const shake = cracking && crackK < 0.35 ? Math.sin(ctx.frame * 2.9) * 10 * (1 - crackK / 0.35) : 0;

  // geometry (gentle planetary curvature)
  const curve = (x: number) => 0.00022 * (x - cx) * (x - cx);
  const surfY = (x: number) => top + curve(x);
  const x0 = 30, x1 = W - 30;
  const crustT = 46;
  const mantleB = top + 640;
  const arc = (yOff: number) => {
    let d = "";
    for (let x = x0; x <= x1; x += 20) d += `${x === x0 ? "M" : "L"}${x},${(surfY(x) + yOff).toFixed(1)} `;
    return d;
  };
  const bandPath = (a: number, b: number) => `${arc(a)} L${x1},${(surfY(x1) + b).toFixed(1)} ${(() => {
    let d = "";
    for (let x = x1; x >= x0; x -= 20) d += `L${x},${(surfY(x) + b).toFixed(1)} `;
    return d;
  })()} Z`;

  // supercontinent lid: two halves that drift apart on crack
  const lidHalf = 330;
  const gap = crack * 150;
  const dome = bulge * 46 * (1 - crack * 0.7);
  const lidThick = 62;
  const lid = (side: -1 | 1) => {
    const inner = cx + side * gap;
    const outer = cx + side * (lidHalf + gap);
    const xs: number[] = [];
    for (let i = 0; i <= 16; i++) xs.push(lerp(inner, outer, i / 16));
    const yTop = (x: number) => surfY(x) - lidThick * 0.55 - dome * Math.exp(-Math.pow((x - cx) / 190, 2)) - (side * (x - cx) < gap + 8 ? 0 : 0);
    const yBot = (x: number) => surfY(x) + crustT * 0.6 - dome * 0.6 * Math.exp(-Math.pow((x - cx) / 190, 2));
    let d = `M${xs[0]},${yBot(xs[0])} `;
    // jagged inner edge after the crack
    const jag = cracking ? [6, -10, 8, -6] : [0, 0, 0, 0];
    jag.forEach((j, k) => {
      const yy = lerp(yBot(xs[0]), yTop(xs[0]), (k + 1) / 5);
      d += `L${xs[0] + side * j},${yy} `;
    });
    xs.forEach((x) => (d += `L${x},${yTop(x).toFixed(1)} `));
    [...xs].reverse().forEach((x) => (d += `L${x},${yBot(x).toFixed(1)} `));
    return d + "Z";
  };

  // convection cells: ellipses left and right; upwelling in the middle (under the lid)
  const cellY = top + 300;
  const cellRx = 220, cellRy = 175;
  const cells = [
    { cx: cx - 245, dir: -1 },
    { cx: cx + 245, dir: 1 },
  ];
  const flow = local * 0.35;
  const chevrons = (c: { cx: number; dir: number }) =>
    Array.from({ length: 7 }).map((_, i) => {
      // dir=+1 (right cell): up at its left side (centre), clockwise on screen
      const a = (i / 7) * Math.PI * 2 + flow * 2 * Math.PI * (c.dir > 0 ? 1 : -1);
      const x = c.cx + cellRx * Math.cos(a);
      const y = cellY + cellRy * Math.sin(a);
      const tx = -Math.sin(a) * (c.dir > 0 ? 1 : -1);
      const ty = Math.cos(a) * (c.dir > 0 ? 1 : -1);
      const ang = (Math.atan2(ty * cellRy, tx * cellRx) * 180) / Math.PI;
      return (
        <g key={i} transform={`translate(${x},${y}) rotate(${ang})`}>
          <path d="M-16,-16 L6,0 L-16,16" fill="none" stroke="#FFE2B0" strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" opacity={0.9} />
        </g>
      );
    });

  const labelStyle: React.CSSProperties = { position: "absolute", fontFamily: f.title, fontWeight: 900, color: "#FFFFFF", textShadow: TEXT_SHADOW, letterSpacing: 1, whiteSpace: "nowrap", transform: "translate(-50%,-50%)" };
  const lblIn = (delay: number) => clamp01((local - delay) / 0.35);
  const heatY = top + 70;
  const magmaTop = surfY(cx) - 20 - dome;
  const sparks = cracking
    ? Array.from({ length: 16 }).map((_, i) => {
        const life = (local * 1.6 + i / 16) % 1;
        const sx = cx + Math.sin(i * 12.9) * (20 + gap * 0.5);
        const sy = magmaTop - life * 220;
        return <circle key={i} cx={sx + Math.sin(life * 9 + i) * 14} cy={sy} r={7 * (1 - life)} fill={i % 2 ? "#FFD25A" : "#FF7A1A"} opacity={(1 - life) * clamp01(crackK * 4)} />;
      })
    : null;

  return (
    <div style={{ position: "absolute", inset: 0, opacity: p, transform: `translateX(${shake}px)` }}>
      <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0 }}>
        <defs>
          <linearGradient id="ms-mantle" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#C2410C" />
            <stop offset="55%" stopColor="#9A2A0A" />
            <stop offset="100%" stopColor="#5A1606" />
          </linearGradient>
          <radialGradient id="ms-core" cx="50%" cy="0%" r="90%">
            <stop offset="0%" stopColor="#FFF3B0" />
            <stop offset="45%" stopColor="#FFB020" />
            <stop offset="100%" stopColor="#B4500A" />
          </radialGradient>
          <radialGradient id="ms-heat" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="rgba(255,245,170,0.95)" />
            <stop offset="45%" stopColor="rgba(255,170,40,0.65)" />
            <stop offset="100%" stopColor="rgba(255,90,0,0)" />
          </radialGradient>
          <linearGradient id="ms-ocean" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2F86C9" />
            <stop offset="100%" stopColor="#14466F" />
          </linearGradient>
          <filter id="ms-blur" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="14" />
          </filter>
          <clipPath id="ms-win">
            <rect x={x0} y={top - 260} width={x1 - x0} height={mantleB + 260 - (top - 260)} rx={36} />
          </clipPath>
        </defs>
        <g clipPath="url(#ms-win)">
          {/* sky */}
          <rect x={x0} y={top - 260} width={x1 - x0} height={300} fill="#0B1A2C" />
          {/* core + mantle */}
          <path d={`${bandPath(crustT, 900)}`} fill="url(#ms-core)" />
          <path d={bandPath(crustT, mantleB - top)} fill="url(#ms-mantle)" />
          {/* mantle texture */}
          {Array.from({ length: 22 }).map((_, i) => (
            <circle key={i} cx={x0 + ((i * 197) % (x1 - x0))} cy={top + 120 + ((i * 131) % 460)} r={6 + (i % 4) * 3} fill="#FFB36B" opacity={0.12} />
          ))}
          {/* convection loops */}
          {cells.map((c, i) => (
            <g key={i}>
              <ellipse cx={c.cx} cy={cellY} rx={cellRx} ry={cellRy} fill="none" stroke="#FFD9A0" strokeOpacity={0.35} strokeWidth={6} strokeDasharray="22 18" strokeDashoffset={-local * 60 * c.dir} />
              {chevrons(c)}
            </g>
          ))}
          {/* trapped heat under the lid */}
          <ellipse cx={cx} cy={heatY + 40} rx={170 + heat * 200} ry={80 + heat * 110} fill="url(#ms-heat)" opacity={heat * (0.75 + 0.25 * Math.sin(ctx.frame / 4))} />
          {heat > 0
            ? Array.from({ length: 5 }).map((_, i) => {
                const xx = cx - 160 + i * 80;
                const yy = heatY + 150 - ((local * 70 + i * 37) % 120);
                return <path key={i} d={`M${xx},${yy} q12,-18 0,-36 q-12,-18 0,-36`} fill="none" stroke="#FFF0B0" strokeWidth={6} strokeLinecap="round" opacity={heat * 0.8} />;
              })
            : null}
          {/* crust + oceans */}
          <path d={bandPath(0, crustT)} fill="#4A3B2E" />
          <path d={bandPath(-16, 0)} fill="url(#ms-ocean)" opacity={0.95} />
          {/* magma welling up into the crack */}
          {cracking ? (
            <>
              <ellipse cx={cx} cy={magmaTop + 40} rx={30 + gap * 0.9} ry={80} fill="#FF7A1A" filter="url(#ms-blur)" opacity={0.9} />
              <path d={`M${cx - gap - 6},${surfY(cx) + 50} Q${cx},${magmaTop - 10 - 30 * (1 - crack)} ${cx + gap + 6},${surfY(cx) + 50} Z`} fill="#FFB020" />
              <path d={`M${cx - gap * 0.9},${surfY(cx) - 8} L${cx + gap * 0.9},${surfY(cx) - 8} L${cx + gap * 0.9},${surfY(cx) + 4} L${cx - gap * 0.9},${surfY(cx) + 4} Z`} fill="#2F86C9" opacity={clamp01((crackK - 0.45) * 3)} />
            </>
          ) : null}
          {/* the supercontinent lid */}
          {([-1, 1] as const).map((s) => (
            <g key={s}>
              <path d={lid(s)} fill="#6FA35A" stroke="#1B2B12" strokeWidth={5} strokeLinejoin="round" />
              <path d={lid(s)} fill="url(#mxp-hatch)" opacity={0.25} />
            </g>
          ))}
          {sparks}
        </g>
        <rect x={x0} y={top - 260} width={x1 - x0} height={mantleB + 260 - (top - 260)} rx={36} fill="none" stroke="#FFFFFF" strokeWidth={5} />
      </svg>
      <div style={{ ...labelStyle, left: cx, top: surfY(cx) - 110 - dome, fontSize: 58, color: "#FFFFFF", opacity: lblIn(0.15) * (1 - clamp01(crackK * 3)) }}>
        {(spec.lid_label as string) ?? "PANGEA"}
      </div>
      <div style={{ ...labelStyle, left: x0 + 150, top: top + 190, fontSize: 40, opacity: lblIn(0.4) }}>MANTLE</div>
      <div style={{ ...labelStyle, left: cx, top: mantleB - 50, fontSize: 40, color: "#3A1A00", textShadow: "none", opacity: lblIn(0.6) }}>CORE</div>
      <div style={{ ...labelStyle, left: cx, top: heatY + 40, fontSize: 46, color: "#FFF6C8", opacity: heat * (1 - clamp01(crackK * 2)) }}>TRAPPED HEAT</div>
      {cracking ? (
        <div style={{ ...labelStyle, left: cx, top: surfY(cx) - 120, fontSize: 52, color: ctx.assets.style.accent ?? "#FFE600", opacity: clamp01((crackK - 0.35) * 3) }}>
          {(spec.crack_label as string) ?? "NEW OCEAN"}
        </div>
      ) : null}
    </div>
  );
};
