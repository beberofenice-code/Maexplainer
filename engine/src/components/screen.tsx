import React from "react";
import { AbsoluteFill } from "remotion";
import { clamp01, lerp, pop, presence } from "../lib/anim";
import { formatDistance, haversineKm } from "../lib/mercator";
import { colorOf, FONT, lngLatOf, point, type ElementProps } from "./ctx";
import { easeIn, GLASS_BG, GLASS_EDGE, GLASS_SHADOW, inkOn, KICKER, rise, settle, SOFT_TEXT_SHADOW } from "../lib/ui";

const Svg: React.FC<{ children: React.ReactNode; W: number; H: number }> = ({ children, W, H }) => (
  <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
    <defs>
      <filter id="scr-glow" x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur stdDeviation="6" />
      </filter>
      <filter id="scr-shadow" x="-50%" y="-50%" width="200%" height="200%">
        <feDropShadow dx="0" dy="6" stdDeviation="7" floodColor="#000" floodOpacity="0.5" />
      </filter>
    </defs>
    {children}
  </svg>
);

const Pill: React.FC<{ x: number; y: number; text: string; sub?: string; scale?: number; color?: string; opacity?: number; size?: number; blur?: number; ty?: number }> = ({
  x,
  y,
  text,
  sub,
  scale = 1,
  color = "#FFFFFF",
  opacity = 1,
  size = 46,
  blur = 0,
  ty = 0,
}) => (
  // frosted glass card: accent rail on the left, big value, tracked accent caption underneath
  <div
    style={{
      position: "absolute",
      left: x,
      top: y,
      transform: `translate(-50%, -50%) translateY(${ty}px) scale(${scale})`,
      opacity,
      filter: blur > 0.3 ? `blur(${blur}px)` : undefined,
      display: "flex",
      alignItems: "stretch",
      gap: Math.round(size * 0.36),
      background: GLASS_BG,
      border: `2px solid ${GLASS_EDGE}`,
      borderRadius: Math.round(size * 0.5),
      padding: `${Math.round(size * 0.3)}px ${Math.round(size * 0.62)}px ${Math.round(size * 0.3)}px ${Math.round(size * 0.4)}px`,
      boxShadow: `${GLASS_SHADOW}, 0 0 40px ${color}26`,
      fontFamily: FONT,
      whiteSpace: "nowrap",
    }}
  >
    <div style={{ width: Math.max(6, Math.round(size * 0.14)), borderRadius: 99, background: color, boxShadow: `0 0 18px ${color}99` }} />
    <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", textAlign: "left" }}>
      <div style={{ fontWeight: 900, color: "#FFFFFF", fontSize: size, lineHeight: 1.04, letterSpacing: "-0.01em" }}>{text}</div>
      {sub ? <div style={{ ...KICKER, fontSize: Math.max(22, size * 0.4), color, marginTop: Math.round(size * 0.12) }}>{sub}</div> : null}
    </div>
  </div>
);

/** Clean map label (country / place name): tracked type, soft shadow, growing accent underline. */
export const Label: React.FC<ElementProps> = ({ spec, ctx, startF, endF }) => {
  const pt = point(spec, ctx);
  if (!pt) return null;
  const p = presence(ctx.frame, startF, endF, 10, 8);
  const r = rise(ctx.frame, startF, 14, 22);
  const size = (spec.size as number) ?? 64;
  const bar = easeIn(ctx.frame, startF + 6, 14);
  const accent = (spec.text_color as string) ?? ctx.assets.style.accent ?? "#FFE600";
  return (
    <div
      style={{
        position: "absolute",
        left: pt[0],
        top: pt[1],
        transform: `translate(-50%, -50%) translateY(${r.ty}px) scale(${r.s})`,
        opacity: p,
        filter: r.blur > 0.3 ? `blur(${r.blur}px)` : undefined,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        fontFamily: FONT,
        fontWeight: 900,
        fontSize: size,
        lineHeight: 1,
        color: (spec.text_color as string) ?? "#FFFFFF",
        letterSpacing: spec.uppercase === false ? "0.01em" : "0.08em",
        textTransform: spec.uppercase === false ? "none" : "uppercase",
        textShadow: SOFT_TEXT_SHADOW,
        whiteSpace: "nowrap",
      }}
    >
      {spec.text as string}
      <div style={{ marginTop: Math.round(size * 0.16), height: Math.max(4, Math.round(size * 0.08)), width: `${bar * 42}%`, minWidth: 0, borderRadius: 99, background: accent, boxShadow: "0 2px 8px rgba(0,0,0,0.5)" }} />
    </div>
  );
};

/** Hook title: accent word in a solid highlight chip, headline in clean white below. */
export const HookTitle: React.FC<ElementProps> = ({ spec, ctx, startF, endF }) => {
  const p = presence(ctx.frame, startF, endF, 8, 8);
  const hl = colorOf({ ...spec, color: spec.color ?? "highlight" }, ctx);
  const text = (spec.text as string) ?? "";
  const accent = (spec.accent as string) ?? "";
  const y = ((spec.y_pct as number) ?? 15) * (ctx.vp.H / 100);
  const size = (spec.size as number) ?? 84;
  const a = rise(ctx.frame, startF, 14, 30);
  const b = rise(ctx.frame, startF + (accent ? 5 : 0), 16, 36);
  const chipS = settle(ctx.frame, startF, 16);
  // the accent chip stays on one line: shrink long phrases (Montserrat 900 ≈ 0.8em per uppercase glyph)
  const chipSize = Math.min(size * 1.15, (ctx.vp.W - 220) / Math.max(1, accent.length * 0.8));
  return (
    <div
      style={{
        position: "absolute",
        left: ctx.vp.W / 2,
        top: y,
        width: ctx.vp.W - 120,
        transform: "translate(-50%, -50%)",
        opacity: p,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: Math.round(size * 0.22),
        fontFamily: FONT,
        fontWeight: 900,
        textAlign: "center",
        textTransform: "uppercase",
      }}
    >
      {accent ? (
        <div
          style={{
            transform: `translateY(${a.ty}px) scale(${chipS}) rotate(-2deg)`,
            background: hl.fill,
            color: inkOn(hl.fill),
            fontSize: chipSize,
            lineHeight: 1,
            whiteSpace: "nowrap",
            letterSpacing: "0.02em",
            padding: `${Math.round(chipSize * 0.13)}px ${Math.round(chipSize * 0.3)}px ${Math.round(chipSize * 0.09)}px`,
            borderRadius: Math.round(chipSize * 0.2),
            boxShadow: `0 16px 40px rgba(0,0,0,0.45), 0 0 48px ${hl.fill}55`,
          }}
        >
          {accent}
        </div>
      ) : null}
      <div
        style={{
          transform: `translateY(${b.ty}px)`,
          filter: b.blur > 0.3 ? `blur(${b.blur}px)` : undefined,
          opacity: b.e,
          fontSize: size,
          lineHeight: 1.04,
          letterSpacing: "0.01em",
          color: "#FFFFFF",
          textShadow: SOFT_TEXT_SHADOW,
        }}
      >
        {text}
      </div>
    </div>
  );
};

/** Curved hand-drawn arrow with draw-on animation and optional label at its tail. */
export const CalloutArrow: React.FC<ElementProps> = ({ spec, ctx, startF, endF }) => {
  const a = point(spec, ctx, "from");
  const b = point(spec, ctx, "to");
  if (!a || !b) return null;
  const c = colorOf(spec, ctx, "highlight");
  const p = presence(ctx.frame, startF, endF, 4, 8);
  const draw = clamp01((ctx.frame - startF) / Math.round(ctx.fps * 0.55));
  const ease = 1 - Math.pow(1 - draw, 3);
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy) || 1;
  const bend = (spec.curve as number) ?? 0.3;
  const shorten = (spec.gap as number) ?? 26;
  const bx = b[0] - (dx / len) * shorten;
  const by = b[1] - (dy / len) * shorten;
  const cx = (a[0] + bx) / 2 - (dy / len) * len * bend;
  const cy = (a[1] + by) / 2 + (dx / len) * len * bend;
  const d = `M${a[0]},${a[1]} Q${cx},${cy} ${bx},${by}`;
  // arrow head orientation = tangent at end
  const tx = bx - cx;
  const ty = by - cy;
  const ang = (Math.atan2(ty, tx) * 180) / Math.PI;
  const headS = clamp01((ease - 0.85) / 0.15);
  return (
    <AbsoluteFill style={{ opacity: p }}>
      <Svg W={ctx.vp.W} H={ctx.vp.H}>
        <g filter="url(#scr-shadow)">
          <circle cx={a[0]} cy={a[1]} r={9 * clamp01(ease * 4)} fill={c.fill} stroke="#FFFFFF" strokeWidth={3} />
          <path d={d} pathLength={1} strokeDasharray={`${ease} 1`} fill="none" stroke={c.fill} strokeWidth={8} strokeLinecap="round" />
          <g transform={`translate(${bx},${by}) rotate(${ang}) scale(${headS})`}>
            <path d="M-30,-20 L6,0 L-30,20 Z" fill={c.fill} stroke={c.fill} strokeWidth={6} strokeLinejoin="round" />
          </g>
        </g>
      </Svg>
      {spec.label ? <Pill x={a[0]} y={a[1] - 10} text={spec.label as string} color={c.fill} scale={settle(ctx.frame, startF, 14)} size={42} /> : null}
    </AbsoluteFill>
  );
};

/** Popping, bobbing "?" glyphs around a point. */
export const QuestionMarks: React.FC<ElementProps> = ({ spec, ctx, startF, endF }) => {
  const pt = point(spec, ctx);
  if (!pt) return null;
  const n = (spec.count as number) ?? 3;
  const r = (spec.radius as number) ?? 120;
  const c = colorOf(spec, ctx, "highlight");
  const p = presence(ctx.frame, startF, endF, 6, 8);
  const offsets = [
    [-1, -0.6, -16],
    [0.15, -1.05, 8],
    [1, -0.45, 18],
    [-0.6, 0.6, -6],
    [0.8, 0.65, 12],
  ];
  return (
    <AbsoluteFill style={{ opacity: p }}>
      {Array.from({ length: n }).map((_, i) => {
        const [ox, oy, rot] = offsets[i % offsets.length];
        const s = pop(ctx.frame, startF + i * 4, 10);
        const bob = Math.sin((ctx.frame - startF) / 7 + i * 1.7) * 8;
        const size = (spec.size as number) ?? 120 - i * 10;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: pt[0] + ox * r,
              top: pt[1] + oy * r + bob,
              transform: `translate(-50%, -50%) rotate(${rot}deg) scale(${s})`,
              width: size * 0.9,
              height: size * 0.9,
              borderRadius: "50%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: c.fill,
              color: inkOn(c.fill),
              border: "4px solid rgba(255,255,255,0.9)",
              boxShadow: `0 12px 30px rgba(0,0,0,0.45), 0 0 30px ${c.fill}66`,
              fontFamily: FONT,
              fontWeight: 900,
              fontSize: size * 0.62,
              lineHeight: 1,
            }}
          >
            ?
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/** Dashed measurement line with end ticks and an auto-computed "km (mi)" badge. */
export const DistanceRuler: React.FC<ElementProps> = ({ spec, ctx, startF, endF }) => {
  const a = point(spec, ctx, "from");
  const b = point(spec, ctx, "to");
  const la = lngLatOf(spec, ctx, "from");
  const lb = lngLatOf(spec, ctx, "to");
  if (!a || !b) return null;
  const c = colorOf({ ...spec, color: spec.color ?? "#FFFFFF" }, ctx);
  const p = presence(ctx.frame, startF, endF, 4, 8);
  const draw = 1 - Math.pow(1 - clamp01((ctx.frame - startF) / Math.round(ctx.fps * 0.7)), 3);
  const ex = lerp(a[0], b[0], draw);
  const ey = lerp(a[1], b[1], draw);
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const nx = -Math.sin(ang) * 22;
  const ny = Math.cos(ang) * 22;
  const label = (spec.label as string) ?? (la && lb ? formatDistance(haversineKm(la, lb)) : "");
  const off = (spec.label_offset as number) ?? -70;
  const mx = (a[0] + b[0]) / 2 + (-Math.sin(ang) * off);
  const my = (a[1] + b[1]) / 2 + (Math.cos(ang) * off);
  const s = settle(ctx.frame, startF + Math.round(ctx.fps * 0.5), 14);
  return (
    <AbsoluteFill style={{ opacity: p }}>
      <Svg W={ctx.vp.W} H={ctx.vp.H}>
        <g filter="url(#scr-shadow)">
          <line x1={a[0]} y1={a[1]} x2={ex} y2={ey} stroke={c.fill} strokeWidth={7} strokeDasharray="18 12" strokeLinecap="round" />
          <line x1={a[0] - nx} y1={a[1] - ny} x2={a[0] + nx} y2={a[1] + ny} stroke={c.fill} strokeWidth={7} strokeLinecap="round" />
          {draw > 0.98 ? <line x1={b[0] - nx} y1={b[1] - ny} x2={b[0] + nx} y2={b[1] + ny} stroke={c.fill} strokeWidth={7} strokeLinecap="round" /> : null}
        </g>
      </Svg>
      {label ? <Pill x={mx} y={my} text={label} scale={s} color={colorOf({ ...spec, color: spec.badge_color ?? "highlight" }, ctx).fill} size={40} /> : null}
    </AbsoluteFill>
  );
};

/** Lifted travel arc between two places with a moving head dot / plane. */
export const TravelArc: React.FC<ElementProps> = ({ spec, ctx, startF, endF }) => {
  const a = point(spec, ctx, "from");
  const b = point(spec, ctx, "to");
  if (!a || !b) return null;
  const c = colorOf(spec, ctx, "highlight");
  const p = presence(ctx.frame, startF, endF, 4, 10);
  const drawF = Math.round(((spec.draw_s as number) ?? 1.4) * ctx.fps);
  const x = clamp01((ctx.frame - startF) / drawF);
  const e = x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const h = ((spec.height as number) ?? 0.35) * len;
  // perpendicular to the chord, pointing "up" (or right for near-vertical chords); `side: -1` flips it
  let px = (b[1] - a[1]) / len;
  let py = -(b[0] - a[0]) / len;
  if (py > 0.2 || (Math.abs(py) <= 0.2 && px < 0)) {
    px = -px;
    py = -py;
  }
  const side = (spec.side as number) ?? 1;
  const cx = (a[0] + b[0]) / 2 + px * h * 2 * side;
  const cy = (a[1] + b[1]) / 2 + py * h * 2 * side;
  const d = `M${a[0]},${a[1]} Q${cx},${cy} ${b[0]},${b[1]}`;
  const q = (t: number) => [
    (1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * cx + t * t * b[0],
    (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * cy + t * t * b[1],
  ];
  const [hx, hy] = q(e);
  const la = lngLatOf(spec, ctx, "from");
  const lb = lngLatOf(spec, ctx, "to");
  const label = spec.label === "auto" && la && lb ? formatDistance(haversineKm(la, lb)) : (spec.label as string | undefined);
  /** "trade" = marching dashes, "military" = thick arc with arrowhead (geopolitics-modern) */
  const variant = (spec.variant as string) ?? "travel";
  return (
    <AbsoluteFill style={{ opacity: p }}>
      <Svg W={ctx.vp.W} H={ctx.vp.H}>
        <path d={d} pathLength={1} strokeDasharray={`${e} 1`} fill="none" stroke={c.fill} strokeWidth={18} strokeOpacity={0.5} filter="url(#scr-glow)" />
        {variant === "trade" ? (
          // trade route: marching dashes after the draw-in
          <path d={d} pathLength={100} strokeDasharray={e < 1 ? `${e * 100} 100` : "3 2.2"} strokeDashoffset={e < 1 ? 0 : -((ctx.frame - startF) * 0.25)} fill="none" stroke={c.fill} strokeWidth={8} strokeLinecap="round" />
        ) : (
          <path d={d} pathLength={1} strokeDasharray={`${e} 1`} fill="none" stroke={c.fill} strokeWidth={variant === "military" ? 12 : 7} strokeLinecap="round" />
        )}
        <circle cx={a[0]} cy={a[1]} r={12} fill="#FFFFFF" stroke={c.fill} strokeWidth={5} />
        {e > 0 && variant === "military" ? (
          // arrowhead pointing along the arc tangent
          (() => {
            const [tx, ty] = q(Math.min(1, e + 0.01));
            const ang = (Math.atan2(ty - hy, tx - hx) * 180) / Math.PI;
            return <path d="M-26,-24 L22,0 L-26,24 L-14,0 Z" transform={`translate(${hx},${hy}) rotate(${ang})`} fill={c.fill} stroke="#FFFFFF" strokeWidth={4} strokeLinejoin="round" />;
          })()
        ) : e > 0 ? (
          <circle cx={hx} cy={hy} r={15} fill={c.fill} stroke="#FFFFFF" strokeWidth={5} />
        ) : null}
      </Svg>
      {label ? <Pill x={(a[0] + b[0]) / 4 + cx / 2} y={(a[1] + b[1]) / 4 + cy / 2} text={label} color={c.fill} scale={settle(ctx.frame, startF + drawF / 2, 14)} size={38} /> : null}
    </AbsoluteFill>
  );
};

/** Pill stat badge with count-up number. */
export const StatBadge: React.FC<ElementProps> = ({ spec, ctx, startF, endF }) => {
  const pt = point(spec, ctx) ?? [ctx.vp.W / 2, ctx.vp.H * 0.2];
  const c = colorOf(spec, ctx, "highlight");
  const p = presence(ctx.frame, startF, endF, 6, 8);
  const r = rise(ctx.frame, startF, 14, 30);
  let text = (spec.text as string) ?? "";
  if (typeof spec.value === "number") {
    const cu = spec.count_up === false ? 1 : clamp01((ctx.frame - startF) / Math.round(ctx.fps * 0.9));
    const eased = 1 - Math.pow(1 - cu, 3);
    const v = (spec.value as number) * eased;
    const dec = (spec.decimals as number) ?? 0;
    text = `${spec.prefix ?? ""}${v.toLocaleString("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec })}${spec.suffix ?? ""}`;
  }
  return <Pill x={pt[0]} y={pt[1]} text={text} sub={spec.label as string} scale={r.s} ty={r.ty} blur={r.blur} color={c.fill} opacity={p} size={(spec.size as number) ?? 64} />;
};

/** Teardrop pin that drops in, with pulsing rings and a label. */
export const HotspotPin: React.FC<ElementProps> = ({ spec, ctx, startF, endF }) => {
  const pt = point(spec, ctx);
  if (!pt) return null;
  const c = colorOf(spec, ctx, "highlight");
  const p = presence(ctx.frame, startF, endF, 6, 8);
  const s = pop(ctx.frame, startF, 12);
  const drop = (1 - clamp01((ctx.frame - startF) / 9)) * -60;
  const t = (ctx.frame - startF) / ctx.fps;
  const rings = [0, 0.5].map((o) => ((t + o) % 1.0 + 1) % 1.0);
  const size = (spec.size as number) ?? 1;
  return (
    <AbsoluteFill style={{ opacity: p }}>
      <Svg W={ctx.vp.W} H={ctx.vp.H}>
        <ellipse cx={pt[0]} cy={pt[1]} rx={16 * size} ry={7 * size} fill="#000" opacity={0.35 * s} />
        {rings.map((r, i) => (
          <ellipse key={i} cx={pt[0]} cy={pt[1]} rx={18 + r * 70 * size} ry={(18 + r * 70 * size) * 0.55} fill={c.fill} fillOpacity={(1 - r) * 0.12} stroke={c.fill} strokeWidth={4} opacity={(1 - r) * 0.85} />
        ))}
        <g transform={`translate(${pt[0]},${pt[1] + drop}) scale(${s * size})`} filter="url(#scr-shadow)">
          <path d="M0,0 C-10,-22 -32,-38 -32,-62 A32,32 0 1 1 32,-62 C32,-38 10,-22 0,0 Z" fill={c.fill} stroke="#FFFFFF" strokeWidth={4} />
          <circle cx={0} cy={-62} r={13} fill="#FFFFFF" />
          <circle cx={0} cy={-62} r={6} fill={c.fill} />
        </g>
      </Svg>
      {spec.label ? (
        <div
          style={{
            position: "absolute",
            left: pt[0] + ((spec.label_dx as number) ?? 0),
            top: pt[1] - 150 * size + ((spec.label_dy as number) ?? 0),
            transform: `translate(-50%, -50%) scale(${settle(ctx.frame, startF + 4, 14)})`,
            display: "flex",
            alignItems: "center",
            gap: 14,
            padding: "12px 26px 12px 20px",
            background: GLASS_BG,
            border: `2px solid ${GLASS_EDGE}`,
            borderRadius: 999,
            boxShadow: GLASS_SHADOW,
            fontFamily: FONT,
            fontWeight: 900,
            fontSize: ((spec.label_size as number) ?? 52) * 0.82,
            letterSpacing: "0.05em",
            color: "#FFFFFF",
            whiteSpace: "nowrap",
            textTransform: "uppercase",
          }}
        >
          <span style={{ width: 16, height: 16, borderRadius: "50%", background: c.fill, boxShadow: `0 0 12px ${c.fill}` }} />
          {spec.label as string}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

/** Top yellow counter (dark_cutaway signature), steps keyed to words. */
export const Counter: React.FC<ElementProps> = ({ spec, ctx, startF, endF }) => {
  const steps = ((spec.steps as any[]) ?? []).map((st) => ({ f: Math.round(ctx.clock.at(st) * ctx.fps), v: st.value as number | string }));
  const active = steps.filter((st) => st.f <= ctx.frame);
  if (active.length === 0) return null;
  const cur = active[active.length - 1];
  const p = presence(ctx.frame, startF, endF, 6, 8);
  const s = settle(ctx.frame, cur.f, 12);
  const c = colorOf(spec, ctx, "highlight");
  const y = ((spec.y_pct as number) ?? 13) * (ctx.vp.H / 100);
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: y, textAlign: "center", opacity: p, fontFamily: FONT, transform: "translateY(-50%)" }}>
      <div style={{ fontSize: (spec.size as number) ?? 210, fontWeight: 900, color: c.fill, lineHeight: 1, transform: `scale(${s})`, letterSpacing: "-0.02em", fontVariantNumeric: "tabular-nums", textShadow: `0 12px 36px rgba(0,0,0,0.55), 0 0 60px ${c.fill}55` }}>
        {cur.v}
      </div>
      {spec.label ? (
        <div
          style={{
            display: "inline-block",
            marginTop: 18,
            padding: "12px 30px",
            background: GLASS_BG,
            border: `2px solid ${GLASS_EDGE}`,
            borderRadius: 999,
            boxShadow: GLASS_SHADOW,
            ...KICKER,
            fontSize: 44,
            fontWeight: 900,
            color: "#FFFFFF",
          }}
        >
          {spec.label as string}
        </div>
      ) : null}
    </div>
  );
};
