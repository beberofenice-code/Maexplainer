import React from "react";
import { AbsoluteFill } from "remotion";
import { clamp01, lerp, presence } from "../../lib/anim";
import { fonts, point, type ElementProps } from "../ctx";
import { HaloInkIcon, InkBadge, InkIcon, SciDefs } from "./InkArt";
import { easeInOutCubic, easeOutBack, easeOutCubic, itemStartF, pctPoint, SCI, SCI_SHADOW } from "./theme";

/*
 * Concept overlays for science-blueprint explainers (screen-space). Default timings are mirrored in
 * scripts/sound_engine.py so the auto SFX (tech_blip / bio_chime / prop_slap …) land on the motion.
 */
export const CHAIN_DEFAULTS = { step_s: 0.55 };
export const EQ_DEFAULTS = { offsets: [0, 0.35, 0.6, 1.0, 1.3] }; // a, op, b, "=", result
export const COMPARE_DEFAULTS = { delay_s: 0.4, step_s: 0.18 };
export const SLAP_DEFAULTS = { slap_s: 0.9, swing_s: 0.2, hold_s: 0.35 };

type Item = { icon: string; label?: string; at_word?: string; t?: number; color?: string; value?: string; cross?: boolean; check?: boolean };

const Svg: React.FC<{ W: number; H: number; children: React.ReactNode }> = ({ W, H, children }) => (
  <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
    <SciDefs />
    {children}
  </svg>
);

const Caption: React.FC<{ x: number; y: number; text: string; size?: number; color?: string; opacity?: number; family: string; italic?: boolean; width?: number }> = ({
  x,
  y,
  text,
  size = 40,
  color = "#FFFFFF",
  opacity = 1,
  family,
  italic,
  width = 340,
}) => (
  <div
    style={{
      position: "absolute",
      left: x - width / 2,
      width,
      top: y,
      textAlign: "center",
      fontFamily: family,
      fontWeight: 900,
      fontStyle: italic ? "italic" : "normal",
      fontSize: size,
      lineHeight: 1.05,
      color,
      textTransform: italic ? "none" : "uppercase",
      textShadow: SCI_SHADOW,
      opacity,
    }}
  >
    {text}
  </div>
);

/** Full-frame blurred scrim behind concept graphics (map stays readable but recedes). */
const Backdrop: React.FC<{ blur?: number; opacity: number; tint?: string }> = ({ blur = 10, opacity, tint = "rgba(6,22,48,0.38)" }) =>
  blur > 0 || tint ? <AbsoluteFill style={{ backdropFilter: blur > 0 ? `blur(${blur * opacity}px)` : undefined, WebkitBackdropFilter: blur > 0 ? `blur(${blur * opacity}px)` : undefined, background: tint, opacity }} /> : null;

/**
 * Connected white circular badges popping one after another: [A] — [B] — [C].
 *   { "type": "NodeLinkChain", "nodes": [{ "icon": "mosquito", "label": "Mosquito" }, { "icon": "virus", "label": "Virus", "at_word": "virus" }, ...],
 *     "y_pct": 46, "r": 120, "blur": 10 }
 */
export const NodeLinkChain: React.FC<ElementProps> = ({ spec, ctx, startF, endF }) => {
  const { W, H } = ctx.vp;
  const f = fonts(ctx);
  const p = presence(ctx.frame, startF, endF, 8, 10);
  const nodes = (spec.nodes as Item[]) ?? [];
  const n = Math.max(1, nodes.length);
  const r = (spec.r as number) ?? (n > 3 ? 100 : 120);
  const y = (((spec.y_pct as number) ?? 46) / 100) * H;
  const gap = Math.min(340, (W - 2 * r - 60) / Math.max(1, n - 1));
  const xs = nodes.map((_, i) => W / 2 + (i - (n - 1) / 2) * gap);
  const ys = nodes.map((_, i) => y + (spec.zigzag ? (i % 2 ? 90 : -90) : 0));
  const stepF = Math.round(((spec.step_s as number) ?? CHAIN_DEFAULTS.step_s) * ctx.fps);
  const starts = nodes.map((nd, i) => itemStartF(ctx, nd, startF + i * stepF));
  const t = (ctx.frame - startF) / ctx.fps;
  return (
    <div style={{ position: "absolute", inset: 0, opacity: p }}>
      {spec.blur === false ? null : <Backdrop blur={(spec.blur as number) ?? 10} opacity={p} />}
      <Svg W={W} H={H}>
        {nodes.slice(1).map((_, k) => {
          const i = k + 1;
          const a0 = starts[i - 1], a1 = starts[i];
          const d = easeInOutCubic((ctx.frame - a0 - 4) / Math.max(4, a1 - a0));
          if (d <= 0) return null;
          const x0 = xs[i - 1] + r, x1 = xs[i] - r;
          const yy0 = ys[i - 1], yy1 = ys[i];
          const xm = lerp(x0, x1, d), ym = lerp(yy0, yy1, d);
          const dot = ((ctx.frame - a1) / 24) % 1;
          return (
            <g key={k}>
              <line x1={x0} y1={yy0} x2={xm} y2={ym} stroke="#FFFFFF" strokeWidth={10} strokeLinecap="round" />
              <line x1={x0} y1={yy0} x2={xm} y2={ym} stroke={SCI.ink} strokeWidth={3} strokeDasharray="4 12" strokeLinecap="round" />
              {d >= 1 && ctx.frame > a1 ? <circle cx={lerp(x0, x1, dot)} cy={lerp(yy0, yy1, dot)} r={9} fill={SCI.accentYellow} /> : null}
            </g>
          );
        })}
        {nodes.map((nd, i) => {
          const g = easeOutBack((ctx.frame - starts[i]) / 10, 2);
          if (g <= 0) return null;
          return (
            <g key={i} transform={`translate(${xs[i]},${ys[i]}) scale(${g})`}>
              <InkBadge icon={nd.icon} r={r} fill={nd.color ?? "#FFFFFF"} ring="#FFFFFF" t={t} glow={nd.color} />
            </g>
          );
        })}
      </Svg>
      {nodes.map((nd, i) =>
        nd.label ? <Caption key={i} x={xs[i]} y={ys[i] + r + 28} text={nd.label} family={f.title} size={40} opacity={clamp01((ctx.frame - starts[i] - 4) / 6)} width={gap + 40} /> : null,
      )}
    </div>
  );
};

/**
 * Centered icon formula: [Icon A] + [Icon B] = [Outcome] (op "+" or "heart"; result may carry a red cross).
 *   { "type": "VisualEquation", "a": { "icon": "mosquito", "label": "Wolbachia male", "color": "#19C356" },
 *     "op": "heart", "b": { "icon": "mosquito", "label": "Wild female" }, "result": { "icon": "egg", "label": "No babies", "cross": true },
 *     "y_pct": 44 }
 */
export const VisualEquation: React.FC<ElementProps> = ({ spec, ctx, startF, endF }) => {
  const { W, H } = ctx.vp;
  const f = fonts(ctx);
  const p = presence(ctx.frame, startF, endF, 8, 10);
  const y = (((spec.y_pct as number) ?? 44) / 100) * H;
  const r = (spec.r as number) ?? 118;
  const a = spec.a as Item, b = spec.b as Item, res = spec.result as Item;
  const op = (spec.op as string) ?? "+";
  const off = EQ_DEFAULTS.offsets.map((s) => startF + Math.round(s * ctx.fps));
  const sA = itemStartF(ctx, a, off[0]), sOp = off[1] + (sA - off[0]), sB = itemStartF(ctx, b, off[2]), sEq = off[3] + (sB - off[2]), sR = itemStartF(ctx, res, off[4] + (sB - off[2]));
  const t = (ctx.frame - startF) / ctx.fps;
  // layout: A op B on the top row, "=" + result centred below (fits a 1080-wide vertical frame)
  const xA = W / 2 - 300, xB = W / 2 + 300, yTop = y - 150, yRes = y + 260;
  const g = (s: number) => easeOutBack((ctx.frame - s) / 10, 2);
  const beat = 1 + 0.12 * Math.max(0, Math.sin((ctx.frame - sOp) / 4.5));
  return (
    <div style={{ position: "absolute", inset: 0, opacity: p }}>
      {spec.blur ? <Backdrop blur={spec.blur as number} opacity={p} /> : null}
      <Svg W={W} H={H}>
        {[[a, xA, yTop, sA], [b, xB, yTop, sB]].map(([it, x, yy, s], i) =>
          g(s as number) > 0 ? (
            <g key={i} transform={`translate(${x},${yy}) scale(${g(s as number)})`}>
              <InkBadge icon={(it as Item).icon} r={r} fill={(it as Item).color ?? "#FFFFFF"} glow={(it as Item).color} t={t + i} />
            </g>
          ) : null,
        )}
        {g(sOp) > 0 ? (
          <g transform={`translate(${W / 2},${yTop}) scale(${g(sOp) * (op === "heart" ? beat : 1)})`}>
            {op === "heart" ? (
              <InkIcon name="heart" size={120} paper="#FF4D6D" ink="#FFFFFF" weight={1.4} />
            ) : (
              <g stroke="#FFFFFF" strokeWidth={20} strokeLinecap="round">
                <line x1={-40} y1={0} x2={40} y2={0} />
                <line x1={0} y1={-40} x2={0} y2={40} />
              </g>
            )}
          </g>
        ) : null}
        {g(sEq) > 0 ? (
          <g transform={`translate(${W / 2},${yRes - r - 70}) scale(${g(sEq)})`} stroke="#FFFFFF" strokeWidth={18} strokeLinecap="round">
            <line x1={-46} y1={-14} x2={46} y2={-14} />
            <line x1={-46} y1={14} x2={46} y2={14} />
          </g>
        ) : null}
        {g(sR) > 0 ? (
          <g transform={`translate(${W / 2},${yRes}) scale(${g(sR)})`}>
            <InkBadge icon={res.icon} r={r * 1.15} fill={res.color ?? "#FFFFFF"} glow={res.color ?? SCI.accentYellow} t={t} />
            {res.cross ? (
              <g opacity={clamp01((ctx.frame - sR - 6) / 4)}>
                <InkIcon name="cross" size={r * 1.9} ink={SCI.heatRed} />
              </g>
            ) : null}
            {res.check ? <InkIcon name="check" size={r * 1.6} ink={SCI.bioGreen} /> : null}
          </g>
        ) : null}
      </Svg>
      {a?.label ? <Caption x={xA} y={yTop + r + 22} text={a.label} family={f.title} opacity={clamp01((ctx.frame - sA - 4) / 6)} /> : null}
      {b?.label ? <Caption x={xB} y={yTop + r + 22} text={b.label} family={f.title} opacity={clamp01((ctx.frame - sB - 4) / 6)} /> : null}
      {res?.label ? <Caption x={W / 2} y={yRes + r * 1.15 + 24} text={res.label} family={f.title} size={56} color={res.cross ? SCI.accentYellow : "#FFFFFF"} opacity={clamp01((ctx.frame - sR - 4) / 6)} width={700} /> : null}
    </div>
  );
};

/**
 * A glowing target circle with a row of 5 etched monochrome comparison badges beneath it and a curved
 * yellow arrow pointing from the row up to the target ("deadlier than all of these").
 *   { "type": "ComparisonIconRow", "target": { "icon": "mosquito", "label": "Mosquito" },
 *     "items": [{ "icon": "human", "label": "Humans" }, { "icon": "snake" }, ...], "target_y_pct": 30, "row_y_pct": 62 }
 */
export const ComparisonIconRow: React.FC<ElementProps> = ({ spec, ctx, startF, endF }) => {
  const { W, H } = ctx.vp;
  const f = fonts(ctx);
  const p = presence(ctx.frame, startF, endF, 8, 10);
  const target = (spec.target as Item) ?? { icon: "mosquito" };
  const items = ((spec.items as Item[]) ?? []).slice(0, 5);
  const ty = (((spec.target_y_pct as number) ?? 30) / 100) * H;
  const ry = (((spec.row_y_pct as number) ?? 62) / 100) * H;
  const tr = (spec.target_r as number) ?? 170;
  const br = (spec.item_r as number) ?? 84;
  const gap = (W - 120) / Math.max(1, items.length);
  const xs = items.map((_, i) => 60 + gap * (i + 0.5));
  const delayF = Math.round(((spec.delay_s as number) ?? COMPARE_DEFAULTS.delay_s) * ctx.fps);
  const stepF = Math.round(((spec.step_s as number) ?? COMPARE_DEFAULTS.step_s) * ctx.fps);
  const starts = items.map((it, i) => itemStartF(ctx, it, startF + delayF + i * stepF));
  const arrowF = Math.max(...starts, startF) + 8;
  const arrowK = easeInOutCubic((ctx.frame - arrowF) / 14);
  const t = (ctx.frame - startF) / ctx.fps;
  const tg = easeOutBack((ctx.frame - startF) / 12, 1.8);
  const glow = (target.color as string) ?? SCI.accentYellow;
  const pulse = 1 + 0.05 * Math.sin(t * 5) * clamp01(arrowK);
  // curved arrow from the row (right side) sweeping up into the target's right flank
  const ax0 = W / 2 + gap * 1.2, ay0 = ry - br - 30;
  const ax1 = W / 2 + tr + 26, ay1 = ty + 40;
  const cx1 = W - 70, cy1 = (ay0 + ay1) / 2 + 40;
  const path = `M${ax0},${ay0} Q${cx1},${cy1} ${ax1},${ay1}`;
  return (
    <div style={{ position: "absolute", inset: 0, opacity: p }}>
      {spec.blur ? <Backdrop blur={spec.blur as number} opacity={p} /> : null}
      <Svg W={W} H={H}>
        <g transform={`translate(${W / 2},${ty}) scale(${Math.max(0.001, tg) * pulse})`}>
          <circle r={tr * 1.25} fill={glow} opacity={0.5} filter="url(#sci-glow)" />
          <InkBadge icon={target.icon} r={tr} fill="#FFFFFF" ring={glow} ringWidth={14} t={t} />
        </g>
        {items.map((it, i) => {
          const g = easeOutBack((ctx.frame - starts[i]) / 10, 2);
          return g > 0 ? (
            <g key={i} transform={`translate(${xs[i]},${ry}) scale(${g})`}>
              <InkBadge icon={it.icon} r={br} fill="#E9EEF3" ring="#FFFFFF" t={t + i} />
            </g>
          ) : null;
        })}
        {arrowK > 0 ? (
          <g>
            <path d={path} pathLength={1} strokeDasharray={`${arrowK} 1`} fill="none" stroke="#0B0F14" strokeOpacity={0.45} strokeWidth={22} strokeLinecap="round" />
            <path d={path} pathLength={1} strokeDasharray={`${arrowK} 1`} fill="none" stroke={SCI.accentYellow} strokeWidth={14} strokeLinecap="round" />
            {arrowK >= 0.98 ? <path d={`M${ax1 - 8},${ay1 - 34} L${ax1 - 14},${ay1 + 12} L${ax1 + 36},${ay1 + 4} Z`} fill={SCI.accentYellow} stroke="#0B0F14" strokeWidth={3} transform={`rotate(-20 ${ax1} ${ay1})`} /> : null}
          </g>
        ) : null}
      </Svg>
      {target.label ? <Caption x={W / 2} y={ty + tr + 30} text={target.label} family={f.title} size={58} color={glow} opacity={clamp01((ctx.frame - startF - 6) / 6)} width={700} /> : null}
      {items.map((it, i) => (
        <React.Fragment key={i}>
          {it.label ? <Caption x={xs[i]} y={ry + br + 20} text={it.label} family={f.title} size={30} opacity={clamp01((ctx.frame - starts[i] - 4) / 6)} width={gap} /> : null}
          {it.value ? (
            <div style={{ position: "absolute", left: xs[i] - gap / 2, width: gap, top: ry + br + 62, textAlign: "center", opacity: clamp01((ctx.frame - starts[i] - 6) / 6) }}>
              <span style={{ background: SCI.statOrange, color: "#FFFFFF", fontFamily: f.title, fontWeight: 900, fontSize: 28, padding: "2px 10px", borderRadius: 6 }}>{it.value}</span>
            </div>
          ) : null}
        </React.Fragment>
      ))}
    </div>
  );
};

const Swatter: React.FC<{ len: number; head: number }> = ({ len, head }) => {
  const hw = head * 0.9, hh = head;
  return (
    <g>
      {/* handle runs from the pivot (0,0) along +x to the head */}
      <rect x={0} y={-16} width={len - hh * 0.5} height={32} rx={16} fill="#F97316" stroke="#0B0F14" strokeWidth={6} />
      <rect x={30} y={-22} width={220} height={44} rx={20} fill="#C2410C" stroke="#0B0F14" strokeWidth={6} />
      <g transform={`translate(${len},0)`}>
        <rect x={-hh / 2} y={-hw / 2} width={hh} height={hw} rx={hw * 0.22} fill="#FDBA74" fillOpacity={0.92} stroke="#0B0F14" strokeWidth={8} />
        {Array.from({ length: 7 }, (_, i) => -hh / 2 + ((i + 1) * hh) / 8).map((x) => (
          <line key={`x${x}`} x1={x} y1={-hw / 2 + 12} x2={x} y2={hw / 2 - 12} stroke="#C2410C" strokeWidth={4} />
        ))}
        {Array.from({ length: 6 }, (_, i) => -hw / 2 + ((i + 1) * hw) / 7).map((y) => (
          <line key={`y${y}`} x1={-hh / 2 + 12} y1={y} x2={hh / 2 - 12} y2={y} stroke="#C2410C" strokeWidth={4} />
        ))}
      </g>
    </g>
  );
};

/**
 * Foreground prop slap: a giant fly-swatter (or rubber stamp) swings across the frame on the beat.
 * Optional buzzing insect that gets squashed on impact.
 *   { "type": "ForegroundPropSlap", "prop": "swatter" | "stamp", "at_pct": [52, 38], "slap_s": 0.9,
 *     "insect": true, "text": "SPLAT!", "stamp_text": "DEADLIEST" }
 */
export const ForegroundPropSlap: React.FC<ElementProps> = ({ spec, ctx, startF, endF }) => {
  const { W, H } = ctx.vp;
  const f = fonts(ctx);
  const local = ctx.frame - startF;
  const t = local / ctx.fps;
  const slapS = (spec.slap_s as number) ?? SLAP_DEFAULTS.slap_s;
  const swingS = (spec.swing_s as number) ?? SLAP_DEFAULTS.swing_s;
  const holdS = (spec.hold_s as number) ?? SLAP_DEFAULTS.hold_s;
  const [tx, ty] = point(spec, ctx) ?? pctPoint(ctx, undefined, [52, 38]);
  const fade = clamp01((endF - ctx.frame) / 8);
  const hitT = slapS;
  const since = t - hitT;
  const prop = (spec.prop as string) ?? "swatter";
  // insect: buzzes around the target until the hit, then lies squashed
  let insect: React.ReactNode = null;
  if (spec.insect !== false) {
    const k = clamp01(t / Math.max(0.01, hitT));
    const rad = lerp(170, 40, k);
    const ix = since < 0 ? tx + Math.sin(t * 7.3) * rad + Math.sin(t * 17) * 14 : tx;
    const iy = since < 0 ? ty + Math.sin(t * 5.1 + 1) * rad * 0.6 + Math.cos(t * 21) * 10 : ty;
    const squash = since >= 0;
    insect = (
      <g transform={`translate(${ix},${iy}) rotate(${squash ? 28 : Math.sin(t * 9) * 25 - 10}) scale(${squash ? 1.25 : 1}, ${squash ? 0.42 : 1})`}>
        <HaloInkIcon name={(spec.insect_icon as string) ?? "mosquito"} size={(spec.insect_size as number) ?? 150} t={squash ? 0 : t} />
      </g>
    );
  }
  const burst =
    since >= 0 && since < 0.5 ? (
      <g transform={`translate(${tx},${ty})`} opacity={1 - since / 0.5}>
        {Array.from({ length: 12 }, (_, i) => {
          const a = (i / 12) * Math.PI * 2;
          const r0 = 120 + since * 500, r1 = r0 + 90;
          return <line key={i} x1={Math.cos(a) * r0} y1={Math.sin(a) * r0} x2={Math.cos(a) * r1} y2={Math.sin(a) * r1} stroke="#FFFFFF" strokeWidth={14} strokeLinecap="round" />;
        })}
      </g>
    ) : null;
  let propEl: React.ReactNode = null;
  if (prop === "stamp") {
    const k = since < 0 ? easeInOutCubic(clamp01((t - (hitT - swingS)) / swingS)) : since < holdS ? 1 : 1 - easeInOutCubic((since - holdS) / 0.3);
    const y = lerp(-500, ty, k);
    propEl = (
      <g transform={`translate(${tx},${y}) rotate(-8)`}>
        <rect x={-60} y={-430} width={120} height={300} rx={40} fill="#7C2D12" stroke="#0B0F14" strokeWidth={8} />
        <rect x={-230} y={-140} width={460} height={110} rx={18} fill="#F97316" stroke="#0B0F14" strokeWidth={8} />
        <rect x={-250} y={-34} width={500} height={34} rx={8} fill="#B91C1C" stroke="#0B0F14" strokeWidth={6} />
      </g>
    );
  } else {
    const pivot: [number, number] = [(spec.pivot_pct ? (spec.pivot_pct as number[])[0] / 100 : 1.08) * W, (spec.pivot_pct ? (spec.pivot_pct as number[])[1] / 100 : 1.02) * H];
    const len = Math.hypot(tx - pivot[0], ty - pivot[1]);
    const aHit = (Math.atan2(ty - pivot[1], tx - pivot[0]) * 180) / Math.PI;
    const aRest = aHit + ((spec.swing_deg as number) ?? 72);
    let ang = aRest;
    let ghosts: number[] = [];
    if (since < 0) {
      const k = clamp01((t - (hitT - swingS)) / swingS);
      ang = lerp(aRest, aHit, k * k);
      if (k > 0 && k < 1) ghosts = [0.25, 0.5].map((g) => lerp(aRest, aHit, Math.max(0, k - g) ** 2));
    } else if (since < holdS) ang = aHit + Math.sin(since * 40) * 2 * (1 - since / holdS);
    else {
      const k = easeInOutCubic((since - holdS) / 0.35);
      ang = lerp(aHit, aRest + 10, k);
    }
    const head = (spec.head_px as number) ?? 440;
    propEl = (
      <g transform={`translate(${pivot[0]},${pivot[1]})`}>
        {ghosts.map((g, i) => (
          <g key={i} transform={`rotate(${g})`} opacity={0.18 + i * 0.12}>
            <Swatter len={len} head={head} />
          </g>
        ))}
        <g transform={`rotate(${ang})`}>
          <Swatter len={len} head={head} />
        </g>
      </g>
    );
  }
  const stampText = prop === "stamp" && since >= 0 ? ((spec.stamp_text as string) ?? (spec.text as string)) : null;
  return (
    <div style={{ position: "absolute", inset: 0, opacity: fade }}>
      <Svg W={W} H={H}>
        {insect}
        {burst}
        {stampText ? (
          <g transform={`translate(${tx},${ty}) rotate(-8) scale(${easeOutBack(since / 0.15, 2.4)})`}>
            <rect x={-300} y={-70} width={600} height={140} rx={14} fill="none" stroke="#DC2626" strokeWidth={12} />
            <text textAnchor="middle" dominantBaseline="central" fontFamily={f.title} fontWeight={900} fontSize={96} fill="#DC2626" letterSpacing={6}>
              {stampText}
            </text>
          </g>
        ) : null}
        {propEl}
      </Svg>
      {prop !== "stamp" && spec.text && since >= 0 ? (
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: ty + ((spec.text_dy as number) ?? 190),
            textAlign: "center",
            fontFamily: f.title,
            fontWeight: 900,
            fontSize: 150,
            color: SCI.accentYellow,
            WebkitTextStroke: "8px #0B0F14",
            paintOrder: "stroke fill",
            transform: `rotate(-6deg) scale(${easeOutBack(since / 0.18, 2.4)})`,
            textShadow: "0 10px 0 rgba(0,0,0,0.5)",
          }}
        >
          {spec.text as string}
        </div>
      ) : null}
    </div>
  );
};

/** Small ink insect buzzing around a point (hooks, maps).  { "type": "BuzzingInsect", "at_pct": [60, 40], "radius": 140 } */
export const BuzzingInsect: React.FC<ElementProps> = ({ spec, ctx, startF, endF }) => {
  const { W, H } = ctx.vp;
  const p = presence(ctx.frame, startF, endF, 6, 8);
  const [cx, cy] = point(spec, ctx) ?? pctPoint(ctx, undefined, [55, 40]);
  const t = (ctx.frame - startF) / ctx.fps;
  const r = (spec.radius as number) ?? 140;
  const trail = Array.from({ length: 10 }, (_, k) => {
    const tt = t - k * 0.05;
    return [cx + Math.sin(tt * 4.1) * r, cy + Math.sin(tt * 6.3 + 1) * r * 0.55] as [number, number];
  });
  const [x, y] = trail[0];
  const dx = Math.cos(t * 4.1) * 4.1;
  return (
    <div style={{ position: "absolute", inset: 0, opacity: p }}>
      <Svg W={W} H={H}>
        {spec.trail === false ? null : <path d={trail.map(([a, b], i) => `${i ? "L" : "M"}${a},${b}`).join(" ")} fill="none" stroke="#FFFFFF" strokeOpacity={0.6} strokeWidth={4} strokeDasharray="6 10" />}
        <g transform={`translate(${x},${y}) rotate(${dx > 0 ? 70 : -70})`}>
          <HaloInkIcon name={(spec.icon as string) ?? "mosquito"} size={(spec.size as number) ?? 120} t={t} />
        </g>
      </Svg>
    </div>
  );
};

/** Italic gold scientific term with an optional leader line:  { "type": "SciLabel", "text": "Aedes aegypti", "at_pct": [50, 20], "to_pct": [55, 40] } */
export const SciLabel: React.FC<ElementProps> = ({ spec, ctx, startF, endF }) => {
  const { W, H } = ctx.vp;
  const f = fonts(ctx);
  const p = presence(ctx.frame, startF, endF, 8, 8);
  const pt = point(spec, ctx) ?? pctPoint(ctx, undefined, [50, 20]);
  const to = point(spec, ctx, "to");
  const k = easeOutCubic((ctx.frame - startF) / 12);
  const size = (spec.size as number) ?? 66;
  const col = (spec.text_color as string) ?? SCI.sciGold;
  return (
    <div style={{ position: "absolute", inset: 0, opacity: p }}>
      {to ? (
        <Svg W={W} H={H}>
          <line x1={pt[0]} y1={pt[1] + size * 0.55} x2={lerp(pt[0], to[0], k)} y2={lerp(pt[1] + size * 0.55, to[1], k)} stroke={col} strokeWidth={5} />
          {k >= 1 ? <circle cx={to[0]} cy={to[1]} r={12} fill={col} stroke="#0B0F14" strokeWidth={3} /> : null}
        </Svg>
      ) : null}
      <div
        style={{
          position: "absolute",
          left: pt[0] - 500,
          width: 1000,
          top: pt[1] - size * 0.6,
          textAlign: "center",
          fontFamily: f.title,
          fontStyle: "italic",
          fontWeight: 800,
          fontSize: size,
          color: col,
          textShadow: SCI_SHADOW,
          transform: `translateY(${(1 - k) * 20}px)`,
        }}
      >
        {spec.text as string}
        {spec.sub ? <div style={{ fontStyle: "normal", fontWeight: 700, fontSize: size * 0.45, color: "#FFFFFF", letterSpacing: 2, textTransform: "uppercase" }}>{spec.sub as string}</div> : null}
      </div>
    </div>
  );
};

/** Orange-backed bold number callout:  { "type": "NumberCallout", "text": "-95%", "caption": "mosquitoes", "at_pct": [50, 30] } */
export const NumberCallout: React.FC<ElementProps> = ({ spec, ctx, startF, endF }) => {
  const f = fonts(ctx);
  const p = presence(ctx.frame, startF, endF, 6, 8);
  const pt = point(spec, ctx) ?? pctPoint(ctx, undefined, [50, 30]);
  const s = easeOutBack((ctx.frame - startF) / 12, 2);
  const size = (spec.size as number) ?? 120;
  return (
    <div style={{ position: "absolute", left: pt[0], top: pt[1], transform: `translate(-50%,-50%) scale(${Math.max(0.001, s)}) rotate(${(spec.rotate as number) ?? -3}deg)`, opacity: p, textAlign: "center", whiteSpace: "nowrap" }}>
      <div style={{ display: "inline-block", background: (spec.bar_color as string) ?? SCI.statOrange, padding: "4px 34px", borderRadius: 12, boxShadow: "0 10px 0 rgba(0,0,0,0.35)", border: "5px solid #FFFFFF" }}>
        <span style={{ fontFamily: f.title, fontWeight: 900, fontSize: size, color: "#FFFFFF", lineHeight: 1.1 }}>{spec.text as string}</span>
      </div>
      {spec.caption ? <div style={{ fontFamily: f.title, fontWeight: 900, fontSize: size * 0.38, color: "#FFFFFF", textTransform: "uppercase", marginTop: 12, textShadow: SCI_SHADOW }}>{spec.caption as string}</div> : null}
    </div>
  );
};
