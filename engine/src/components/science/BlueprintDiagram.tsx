import React from "react";
import { clamp01, lerp, presence } from "../../lib/anim";
import { fonts, type ElementProps } from "../ctx";
import { InkBadge, InkIcon, SciDefs } from "./InkArt";
import { easeInOutCubic, easeOutBack, easeOutCubic, fmtNum, pctPoint, SCI, SCI_SHADOW } from "./theme";

/*
 * Modular etched technical diagrams for blueprint scenes (screen-space, DOM + SVG, CPU-cheap).
 * Timing constants are mirrored in scripts/sound_engine.py (resolve_cues) so SFX land on the motion.
 */
export const SORT_DEFAULTS = { delay_s: 0.3, step_s: 0.7, grab_u: 0.22, drop_u: 0.72 };
export const INJECT_DEFAULTS = { delay_s: 0.4, step_s: 0.55, hit_u: 0.6 };

const FullSvg: React.FC<{ W: number; H: number; children: React.ReactNode; opacity?: number }> = ({ W, H, children, opacity = 1 }) => (
  <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0, overflow: "visible", opacity }}>
    <SciDefs />
    {children}
  </svg>
);

/**
 * Big orange-backed number with a ring of icon silhouettes ("3,500 species").
 *   { "type": "BigStatCluster", "value": 3500, "text": "mosquito species", "icon": "mosquito", "icons": 12,
 *     "at_pct": [50, 44], "ring_r": 390, "count_s": 1.2, "size": 200 }
 */
export const BigStatCluster: React.FC<ElementProps> = ({ spec, ctx, startF, endF }) => {
  const { W, H } = ctx.vp;
  const f = fonts(ctx);
  const [cx, cy] = pctPoint(ctx, spec.at_pct as [number, number], [50, 44]);
  const p = presence(ctx.frame, startF, endF, 6, 10);
  const local = ctx.frame - startF;
  const k = easeOutCubic(local / Math.max(1, Math.round(ctx.fps * ((spec.count_s as number) ?? 1.2))));
  const value = (spec.value as number) ?? 0;
  const shown = spec.count === false ? value : Math.round(lerp((spec.from as number) ?? 0, value, k));
  const big = spec.big ? (spec.big as string) : `${spec.prefix ?? ""}${fmtNum(shown)}${spec.suffix ?? ""}`;
  const n = (spec.icons as number) ?? 12;
  const ringR = (spec.ring_r as number) ?? 390;
  const s = easeOutBack(local / Math.max(1, Math.round(ctx.fps * 0.45)), 1.8);
  const t = local / ctx.fps;
  const size = (spec.size as number) ?? 200;
  const orange = (spec.bar_color as string) ?? SCI.statOrange;
  return (
    <div style={{ position: "absolute", inset: 0, opacity: p }}>
      <FullSvg W={W} H={H}>
        {Array.from({ length: n }, (_, i) => {
          const s0 = Math.round(ctx.fps * 0.15) + i * 2;
          const g = easeOutBack((local - s0) / 9, 2);
          if (g <= 0) return null;
          const a = (i / n) * Math.PI * 2 - Math.PI / 2 + t * 0.12;
          const bob = Math.sin(t * 3 + i) * 10;
          const r = ringR * (i % 2 ? 1.0 : 0.86);
          return (
            <g key={i} opacity={0.92}>
              <InkIcon name={(spec.icon as string) ?? "mosquito"} size={(spec.icon_size as number) ?? 120} x={cx + Math.cos(a) * r} y={cy + Math.sin(a) * r * 0.92 + bob} rotate={(a * 180) / Math.PI + 90} paper="#FFFFFF" ink="#FFFFFF" t={t + i} weight={0.8} />
            </g>
          );
        })}
      </FullSvg>
      <div style={{ position: "absolute", left: 0, right: 0, top: cy, transform: `translateY(-50%) scale(${Math.max(0.001, s)})`, textAlign: "center" }}>
        <div style={{ display: "inline-block", position: "relative", padding: "0 44px" }}>
          <div style={{ position: "absolute", left: 0, right: 0, top: "16%", bottom: "10%", background: orange, transform: "skewX(-8deg)", borderRadius: 10, boxShadow: "0 14px 0 rgba(0,0,0,0.35)" }} />
          <div style={{ position: "relative", fontFamily: f.title, fontWeight: 900, fontSize: size, lineHeight: 1.05, color: "#FFFFFF", letterSpacing: -3, textShadow: "0 6px 0 rgba(0,0,0,0.35)" }}>{big}</div>
        </div>
        {spec.text ? (
          <div style={{ fontFamily: f.title, fontWeight: 900, fontSize: (spec.text_size as number) ?? 66, color: "#FFFFFF", textTransform: "uppercase", marginTop: 18, textShadow: SCI_SHADOW, letterSpacing: 1 }}>
            {spec.text as string}
          </div>
        ) : null}
      </div>
    </div>
  );
};

const Tweezers: React.FC<{ x: number; y: number; open: number; rot?: number }> = ({ x, y, open, rot = 0 }) => {
  const gap = lerp(5, 26, open);
  return (
    <g transform={`translate(${x},${y}) rotate(${rot})`} filter="url(#sci-shadow)">
      {[-1, 1].map((sx) => (
        <path key={sx} d={`M${sx * 14},-330 L${sx * 24},-320 L${sx * (gap + 6)},-8 L${sx * gap},0 Z`} fill="#E6ECF2" stroke="#0B0F14" strokeWidth={4} strokeLinejoin="round" />
      ))}
      <rect x={-26} y={-352} width={52} height={30} rx={10} fill="#C3CDD8" stroke="#0B0F14" strokeWidth={4} />
      {[-1, 1].map((sx) => (
        <line key={`g${sx}`} x1={sx * 20} y1={-250} x2={sx * (gap + 9) * 0.6 + sx * 8} y2={-170} stroke="#0B0F14" strokeWidth={2} strokeOpacity={0.5} />
      ))}
    </g>
  );
};

/**
 * Two glowing spotlight zones (cyan vs magenta) with animated tweezers sorting tokens into them.
 *   { "type": "SpotlightSortZones", "zones": [{ "label": "MALES", "color": "#38BDF8" }, { "label": "FEMALES", "color": "#D946EF" }],
 *     "tokens": [0, 1, 0, 1, 1, 0], "token_icon": "mosquito", "step_s": 0.7, "at_pct": [50, 54] }
 */
export const SpotlightSortZones: React.FC<ElementProps> = ({ spec, ctx, startF, endF }) => {
  const { W, H } = ctx.vp;
  const f = fonts(ctx);
  const [cx, cy] = pctPoint(ctx, spec.at_pct as [number, number], [50, 54]);
  const p = presence(ctx.frame, startF, endF, 8, 10);
  const zones = (spec.zones as { label?: string; color?: string; icon?: string }[]) ?? [{ label: "MALES", color: SCI.sortCyan }, { label: "FEMALES", color: SCI.sortMagenta }];
  const tokens = ((spec.tokens as (number | string)[]) ?? [0, 1, 0, 1, 1, 0]).map((v) => (v === "R" || v === "right" || v === 1 ? 1 : 0));
  const stepF = Math.round(((spec.step_s as number) ?? SORT_DEFAULTS.step_s) * ctx.fps);
  const delayF = Math.round(((spec.delay_s as number) ?? SORT_DEFAULTS.delay_s) * ctx.fps);
  const zr = (spec.zone_r as number) ?? 200;
  const dxz = (spec.zone_dx as number) ?? 270;
  const zc: [number, number][] = [[cx - dxz, cy + 150], [cx + dxz, cy + 150]];
  const pile: [number, number] = [cx, cy - 360];
  const tokR = (spec.token_r as number) ?? 46;
  const icon = (spec.token_icon as string) ?? "mosquito";
  const local = ctx.frame - startF - delayF;
  const t = (ctx.frame - startF) / ctx.fps;
  const slot = (zone: number, j: number): [number, number] => {
    const ring = [[0, 0], [-1, -0.8], [1, -0.8], [-1, 0.8], [1, 0.8], [0, -1.6], [0, 1.6], [-2, 0], [2, 0]][j % 9];
    return [zc[zone][0] + ring[0] * tokR * 1.25, zc[zone][1] + ring[1] * tokR * 1.25];
  };
  const js = tokens.map((z, i) => tokens.slice(0, i).filter((v) => v === z).length);
  const total = tokens.length;
  const raw = local < 0 ? -1 : Math.floor(local / stepF);
  const done = raw >= total;
  const cur = done ? total - 1 : raw;
  const u = local < 0 ? 0 : done ? 1 : local / stepF - raw;
  const { grab_u: gu, drop_u: du } = SORT_DEFAULTS;
  const rest: [number, number] = [pile[0], pile[1] - 140];
  const placed: { zone: number; j: number; tok: number }[] = [];
  for (let i = 0; i < cur; i++) placed.push({ zone: tokens[i], j: js[i], tok: i });
  let tweezer: [number, number] = rest;
  let open = 1;
  let carried: number | null = null;
  if (cur >= 0) {
    const dst = slot(tokens[cur], js[cur]);
    const prev = cur === 0 ? rest : slot(tokens[cur - 1], js[cur - 1]);
    if (u < gu) {
      const k = easeInOutCubic(u / gu);
      tweezer = [lerp(prev[0], pile[0], k), lerp(prev[1], pile[1], k)];
    } else if (u < du) {
      const k = easeInOutCubic((u - gu) / (du - gu));
      tweezer = [lerp(pile[0], dst[0], k), lerp(pile[1], dst[1], k) - Math.sin(k * Math.PI) * 180];
      open = 0;
      carried = cur;
    } else {
      tweezer = done ? [lerp(dst[0], rest[0], easeInOutCubic((local - total * stepF) / stepF)), lerp(dst[1], rest[1], easeInOutCubic((local - total * stepF) / stepF))] : dst;
      open = clamp01((u - du) / 0.08);
      placed.push({ zone: tokens[cur], j: js[cur], tok: cur });
    }
  }
  const remaining = cur < 0 ? total : total - (cur + 1) + (u < gu ? 1 : 0);
  return (
    <div style={{ position: "absolute", inset: 0, opacity: p }}>
      <FullSvg W={W} H={H}>
        {zc.map(([x, y], k) => {
          const col = zones[k]?.color ?? (k ? SCI.sortMagenta : SCI.sortCyan);
          const pulse = 0.75 + 0.25 * Math.sin(t * 4 + k);
          return (
            <g key={k}>
              <circle cx={x} cy={y} r={zr * 1.15} fill={col} opacity={0.35 * pulse} filter="url(#sci-glow)" />
              <circle cx={x} cy={y} r={zr} fill={col} fillOpacity={0.18} stroke={col} strokeWidth={8} />
              <circle cx={x} cy={y} r={zr - 18} fill="none" stroke="#FFFFFF" strokeOpacity={0.5} strokeWidth={2} strokeDasharray="10 10" />
            </g>
          );
        })}
        {/* the pile of unsorted tokens */}
        {Array.from({ length: Math.max(0, remaining) }, (_, i) => (
          <InkBadge key={`pile${i}`} icon={icon} r={tokR} x={pile[0] + ((i % 3) - 1) * tokR * 1.1} y={pile[1] + Math.floor(i / 3) * -tokR * 0.9} fill="#FFFFFF" t={t + i} />
        ))}
        {placed.map((pl) => {
          const [x, y] = slot(pl.zone, pl.j);
          const col = zones[pl.zone]?.color ?? SCI.sortCyan;
          return <InkBadge key={`pl${pl.tok}`} icon={icon} r={tokR} x={x} y={y} fill="#FFFFFF" ring={col} t={t + pl.tok} />;
        })}
        {carried !== null ? <InkBadge icon={icon} r={tokR} x={tweezer[0]} y={tweezer[1] + tokR * 0.6} fill="#FFFFFF" t={t} /> : null}
        <Tweezers x={tweezer[0]} y={tweezer[1]} open={open} rot={-8} />
      </FullSvg>
      {zc.map(([x, y], k) =>
        zones[k]?.label ? (
          <div key={k} style={{ position: "absolute", left: x - 220, width: 440, top: y + zr + 26, textAlign: "center", fontFamily: f.title, fontWeight: 900, fontSize: 52, color: zones[k]?.color ?? "#FFFFFF", textShadow: SCI_SHADOW, letterSpacing: 2 }}>
            {zones[k].label}
          </div>
        ) : null,
      )}
    </div>
  );
};

/**
 * Syringe + bacterium: tokens turn green one by one (e.g. "infect with Wolbachia").
 *   { "type": "InjectionTransform", "count": 6, "columns": 3, "token_icon": "mosquito", "agent": "bacterium",
 *     "agent_label": "Wolbachia", "color": "#19C356", "step_s": 0.55, "at_pct": [50, 58] }
 */
export const InjectionTransform: React.FC<ElementProps> = ({ spec, ctx, startF, endF }) => {
  const { W, H } = ctx.vp;
  const f = fonts(ctx);
  const [cx, cy] = pctPoint(ctx, spec.at_pct as [number, number], [50, 58]);
  const p = presence(ctx.frame, startF, endF, 8, 10);
  const n = (spec.count as number) ?? 6;
  const cols = (spec.columns as number) ?? 3;
  const green = (spec.color as string) ?? SCI.bioGreen;
  const stepF = Math.round(((spec.step_s as number) ?? INJECT_DEFAULTS.step_s) * ctx.fps);
  const delayF = Math.round(((spec.delay_s as number) ?? INJECT_DEFAULTS.delay_s) * ctx.fps);
  const tokR = (spec.token_r as number) ?? 70;
  const gx = (spec.gap_x as number) ?? 250;
  const gy = (spec.gap_y as number) ?? 230;
  const rows = Math.ceil(n / cols);
  const pos = (i: number): [number, number] => [cx + ((i % cols) - (cols - 1) / 2) * gx, cy + (Math.floor(i / cols) - (rows - 1) / 2) * gy];
  const local = ctx.frame - startF - delayF;
  const t = (ctx.frame - startF) / ctx.fps;
  const hu = INJECT_DEFAULTS.hit_u;
  const cur = Math.floor(local / stepF);
  const u = local / stepF - cur;
  const home: [number, number] = [cx - gx * 1.6, cy - gy * 1.9];
  let sx = home[0], sy = home[1], plunger = 0;
  if (local >= 0 && cur < n) {
    const [tx, ty] = pos(cur);
    const from: [number, number] = cur === 0 ? home : pos(cur - 1);
    const above: [number, number] = [tx, ty - tokR - 20];
    if (u < 0.35) {
      const k = easeInOutCubic(u / 0.35);
      sx = lerp(from[0], above[0], k);
      sy = lerp(from[1] - tokR - 20, above[1], k) - Math.sin(k * Math.PI) * 60;
    } else if (u < 0.5) {
      sx = above[0];
      sy = above[1] + easeOutCubic((u - 0.35) / 0.15) * 34;
    } else if (u < 0.75) {
      sx = above[0];
      sy = above[1] + 34;
      plunger = clamp01((u - 0.5) / 0.2);
    } else {
      sx = above[0];
      sy = above[1] + 34 - easeOutCubic((u - 0.75) / 0.25) * 40;
      plunger = 1;
    }
  } else if (cur >= n) {
    const [tx, ty] = pos(n - 1);
    sx = tx + 140;
    sy = ty - tokR - 120;
  }
  const liquid = local < 0 ? 1 : 1 - clamp01((Math.min(cur, n - 1) + Math.min(1, plunger)) / n);
  return (
    <div style={{ position: "absolute", inset: 0, opacity: p }}>
      <FullSvg W={W} H={H}>
        {Array.from({ length: n }, (_, i) => {
          const hitF = i * stepF + Math.round(hu * stepF);
          const g = clamp01((local - hitF) / 6);
          const pulse = g > 0 && local - hitF < 12 ? 1 + 0.18 * Math.sin(((local - hitF) / 12) * Math.PI) : 1;
          const [x, y] = pos(i);
          return (
            <g key={i} transform={`translate(${x},${y}) scale(${pulse})`}>
              {g > 0 ? <circle r={tokR * 1.25} fill={green} opacity={0.45 * g} filter="url(#sci-glow)" /> : null}
              <InkBadge icon={(spec.token_icon as string) ?? "mosquito"} r={tokR} fill={g > 0.5 ? green : "#FFFFFF"} ring={g > 0.5 ? "#FFFFFF" : "#FFFFFF"} paper="#FFFFFF" t={t + i} />
              {g > 0 ? (
                <g transform={`translate(${tokR * 0.72},${-tokR * 0.72}) scale(${easeOutBack(g, 2)})`}>
                  <circle r={26} fill="#FFFFFF" stroke={green} strokeWidth={5} />
                  <InkIcon name={(spec.agent as string) ?? "bacterium"} size={40} ink={green} paper="#FFFFFF" />
                </g>
              ) : null}
            </g>
          );
        })}
        {/* syringe (pointing down), liquid level drops as it injects */}
        <g transform={`translate(${sx},${sy}) rotate(-12)`} filter="url(#sci-shadow)">
          <line x1={0} y1={0} x2={0} y2={-70} stroke="#C9D3DD" strokeWidth={6} strokeLinecap="round" />
          <rect x={-34} y={-310} width={68} height={240} rx={12} fill="rgba(255,255,255,0.88)" stroke="#0B0F14" strokeWidth={5} />
          <rect x={-26} y={-78 - 216 * liquid} width={52} height={216 * liquid} rx={8} fill={green} opacity={0.85} />
          {[0, 1, 2, 3, 4, 5].map((k) => (
            <line key={k} x1={-34} y1={-110 - k * 34} x2={-14} y2={-110 - k * 34} stroke="#0B0F14" strokeWidth={3} />
          ))}
          <g transform={`translate(0,${-200 + 50 * (1 - liquid)}) scale(0.9)`}>
            <InkIcon name={(spec.agent as string) ?? "bacterium"} size={70} paper="#FFFFFF" t={t} />
          </g>
          <rect x={-56} y={-326} width={112} height={18} rx={8} fill="#E6ECF2" stroke="#0B0F14" strokeWidth={4} />
          <rect x={-10} y={-400 + 216 * (1 - liquid)} width={20} height={86} fill="#E6ECF2" stroke="#0B0F14" strokeWidth={4} />
          <rect x={-40} y={-414 + 216 * (1 - liquid)} width={80} height={18} rx={8} fill="#E6ECF2" stroke="#0B0F14" strokeWidth={4} />
        </g>
      </FullSvg>
      {spec.agent_label ? (
        <div style={{ position: "absolute", left: 0, right: 0, top: cy + (rows / 2) * gy + 30, textAlign: "center", fontFamily: f.title, fontStyle: "italic", fontWeight: 800, fontSize: 64, color: SCI.sciGold, textShadow: SCI_SHADOW }}>
          {spec.agent_label as string}
        </div>
      ) : null}
    </div>
  );
};

const Gear: React.FC<{ x: number; y: number; r: number; rot: number }> = ({ x, y, r, rot }) => (
  <g transform={`translate(${x},${y}) rotate(${rot})`}>
    {Array.from({ length: 10 }, (_, i) => (
      <rect key={i} x={-r * 0.16} y={-r * 1.18} width={r * 0.32} height={r * 0.4} fill="#FFFFFF" transform={`rotate(${i * 36})`} />
    ))}
    <circle r={r} fill="rgba(255,255,255,0.12)" stroke="#FFFFFF" strokeWidth={5} />
    <circle r={r * 0.3} fill="none" stroke="#FFFFFF" strokeWidth={4} />
  </g>
);

/**
 * Simple animated technical factory diagram: hopper -> conveyor (spinning rollers) -> machine stations.
 *   { "type": "MachineConveyor", "stations": [{ "label": "REAR" }, { "label": "SORT", "color": "#38BDF8" }, { "label": "INFECT", "color": "#19C356" }],
 *     "item_icon": "mosquito", "speed": 170, "spacing": 150, "at_pct": [50, 60], "width": 960 }
 */
export const MachineConveyor: React.FC<ElementProps> = ({ spec, ctx, startF, endF }) => {
  const { W, H } = ctx.vp;
  const f = fonts(ctx);
  const [cx, cy] = pctPoint(ctx, spec.at_pct as [number, number], [50, 60]);
  const p = presence(ctx.frame, startF, endF, 10, 10);
  const width = (spec.width as number) ?? 960;
  const x0 = cx - width / 2 + 90, x1 = cx + width / 2 - 40;
  const belt = cy + 80;
  const t = (ctx.frame - startF) / ctx.fps;
  const spin = clamp01(t / 0.6);
  const dist = t * ((spec.speed as number) ?? 170) * spin;
  const spacing = (spec.spacing as number) ?? 150;
  const stations = (spec.stations as { label: string; color?: string }[]) ?? [{ label: "REAR" }, { label: "SORT", color: SCI.sortCyan }, { label: "INFECT", color: SCI.bioGreen }];
  const stX = stations.map((_, i) => lerp(x0 + 170, x1 - 140, stations.length > 1 ? i / (stations.length - 1) : 0.5));
  const rollers = Math.round((x1 - x0) / 80);
  const draw = easeOutCubic(t / 0.8);
  const items: React.ReactNode[] = [];
  for (let k = -1; k < Math.ceil((x1 - x0) / spacing) + 1; k++) {
    const x = x0 + ((dist + k * spacing) % (x1 - x0 + spacing)) - spacing / 2;
    if (x < x0 - 10 || x > x1 + 10) continue;
    let col = "#FFFFFF";
    stX.forEach((sxx, i) => {
      if (x > sxx + 20 && stations[i].color) col = stations[i].color as string;
    });
    items.push(<InkBadge key={k} icon={(spec.item_icon as string) ?? "mosquito"} r={40} x={x} y={belt - 52} fill={col} t={t + k} />);
  }
  return (
    <div style={{ position: "absolute", inset: 0, opacity: p }}>
      <FullSvg W={W} H={H}>
        <g stroke="#FFFFFF" strokeWidth={5} fill="rgba(255,255,255,0.08)" strokeLinejoin="round" opacity={draw}>
          {/* hopper */}
          <path d={`M${x0 - 80},${cy - 260} L${x0 + 80},${cy - 260} L${x0 + 30},${cy - 80} L${x0 - 30},${cy - 80} Z`} />
          <line x1={x0 - 60} y1={cy - 220} x2={x0 + 60} y2={cy - 220} strokeDasharray="10 8" />
          {/* belt */}
          <rect x={x0 - 40} y={belt - 12} width={x1 - x0 + 80} height={56} rx={28} />
          {Array.from({ length: rollers + 1 }, (_, i) => {
            const rx = x0 - 12 + (i * (x1 - x0 + 24)) / rollers;
            const rot = ((dist / 18) * 180) / Math.PI;
            return (
              <g key={i} transform={`translate(${rx},${belt + 16}) rotate(${rot})`}>
                <circle r={20} />
                <line x1={-20} y1={0} x2={20} y2={0} />
                <line x1={0} y1={-20} x2={0} y2={20} />
              </g>
            );
          })}
          {/* legs */}
          {[x0, (x0 + x1) / 2, x1].map((lx) => (
            <path key={lx} d={`M${lx - 30},${belt + 190} L${lx},${belt + 44} L${lx + 30},${belt + 190}`} fill="none" />
          ))}
          <line x1={x0 - 80} y1={belt + 190} x2={x1 + 80} y2={belt + 190} />
          {/* output chute */}
          <path d={`M${x1 + 40},${belt + 10} L${x1 + 120},${belt + 110} L${x1 + 120},${belt + 150}`} fill="none" />
        </g>
        {items}
        {stations.map((st, i) => {
          const sxx = stX[i];
          const blink = Math.sin(t * 8 + i * 2) > 0;
          const col = st.color ?? "#FFFFFF";
          return (
            <g key={i} opacity={draw}>
              <rect x={sxx - 95} y={cy - 250} width={190} height={190} rx={14} fill="rgba(8,47,102,0.85)" stroke="#FFFFFF" strokeWidth={5} />
              <line x1={sxx} y1={cy - 60} x2={sxx} y2={belt - 100} stroke="#FFFFFF" strokeWidth={5} />
              <path d={`M${sxx - 26},${belt - 100} L${sxx + 26},${belt - 100} L${sxx + 14},${belt - 86} L${sxx - 14},${belt - 86} Z`} fill="#FFFFFF" />
              <Gear x={sxx - 30} y={cy - 160} r={34} rot={t * 140 * (i % 2 ? -1 : 1)} />
              <Gear x={sxx + 38} y={cy - 118} r={22} rot={-t * 220 * (i % 2 ? -1 : 1) + 18} />
              <circle cx={sxx + 62} cy={cy - 224} r={10} fill={blink ? col : "rgba(255,255,255,0.2)"} stroke="#FFFFFF" strokeWidth={3} />
            </g>
          );
        })}
      </FullSvg>
      {stations.map((st, i) => (
        <div key={i} style={{ position: "absolute", left: stX[i] - 140, width: 280, top: cy - 330, textAlign: "center", fontFamily: f.title, fontWeight: 900, fontSize: 42, color: st.color ?? "#FFFFFF", textShadow: SCI_SHADOW, letterSpacing: 2, opacity: draw }}>
          {st.label}
        </div>
      ))}
    </div>
  );
};
