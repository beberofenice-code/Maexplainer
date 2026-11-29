import React from "react";
import { geoMercator, geoPath } from "d3-geo";
import { clamp01, lerp, presence } from "../../lib/anim";
import { fonts, type ElementProps } from "../ctx";
import { SciDefs } from "./InkArt";
import { easeInOutCubic, easeOutCubic, fmtNum, SCI, SCI_SHADOW } from "./theme";

export const CHART_DEFAULTS = { expand_s: 0.8, draw_s: 1.8 };

interface Series {
  label?: string;
  values: number[];
  color?: string;
  /** two-stop gradient line, e.g. ["#FF2A1A", "#FFE600"] */
  gradient?: [string, string];
  suffix?: string;
  decimals?: number;
}

/**
 * A country / region silhouette lifts off the map and expands into a dark charcoal mask (#181D20) that
 * holds an animated dual-line chart (gradient line + cyan line, grid, X/Y labels, riding value labels).
 *   { "type": "MapMaskedChart", "feature": "singapore", "box_pct": [6, 24, 88, 40],
 *     "title": "Aedes population", "x_labels": ["2019", "2020", "2021", "2022"], "y_max": 100, "y_suffix": "%",
 *     "series": [{ "label": "Untreated", "values": [100, 96, 104, 98], "gradient": ["#FF2A1A", "#FFE600"] },
 *                { "label": "Wolbachia", "values": [100, 40, 12, 4], "color": "#00C8FF" }],
 *     "mask": "silhouette" | "box", "expand_s": 0.8, "draw_s": 1.8 }
 */
export const MapMaskedChart: React.FC<ElementProps> = ({ spec, ctx, startF, endF }) => {
  const { W, H } = ctx.vp;
  const f = fonts(ctx);
  const p = presence(ctx.frame, startF, endF, 4, 10);
  const local = ctx.frame - startF;
  const expandF = Math.max(1, Math.round(((spec.expand_s as number) ?? CHART_DEFAULTS.expand_s) * ctx.fps));
  const drawF = Math.max(1, Math.round(((spec.draw_s as number) ?? CHART_DEFAULTS.draw_s) * ctx.fps));
  const ek = easeInOutCubic(local / expandF);
  const dk = easeOutCubic((local - expandF - 4) / drawF);
  const [bx, by, bw, bh] = ((spec.box_pct as number[]) ?? [6, 24, 88, 40]).map((v, i) => (v / 100) * (i % 2 ? H : W));
  const feat = ctx.assets.features.get(spec.feature as string) ?? ctx.assets.context.find((c) => c.id === spec.feature || c.adm0 === spec.feature);
  const useSil = (spec.mask as string) !== "box" && !!feat;
  const gid = `mmc-${(spec.id as string) ?? (spec.feature as string) ?? "box"}`;

  // silhouette fitted to the target box, and its starting place / size on the live map
  let silD = "";
  let from = { x: bx + bw / 2, y: by + bh / 2, s: 0.05 };
  if (useSil && feat) {
    const proj = geoMercator().fitExtent(
      [
        [bx, by],
        [bx + bw, by + bh],
      ],
      feat.rawGeometry as any,
    );
    silD = geoPath(proj)(feat.rawGeometry as any) ?? "";
    const [x0, y0, x1, y1] = feat.bboxLL;
    const c = [ctx.vp.screen([x0, y1]), ctx.vp.screen([x1, y0])];
    const mw = Math.max(4, Math.abs(c[1][0] - c[0][0]));
    const fit = geoPath(proj).bounds(feat.rawGeometry as any);
    const fw = Math.max(1, fit[1][0] - fit[0][0]);
    // fitExtent centres the silhouette in the box, so only the map bbox centre + width ratio are needed
    from = { x: (c[0][0] + c[1][0]) / 2, y: (c[0][1] + c[1][1]) / 2, s: mw / fw };
  }
  const boxD = `M${bx},${by + 30} Q${bx},${by} ${bx + 30},${by} L${bx + bw - 30},${by} Q${bx + bw},${by} ${bx + bw},${by + 30} L${bx + bw},${by + bh - 30} Q${bx + bw},${by + bh} ${bx + bw - 30},${by + bh} L${bx + 30},${by + bh} Q${bx},${by + bh} ${bx},${by + bh - 30} Z`;
  const shape = useSil ? silD : boxD;
  const tcx = bx + bw / 2, tcy = by + bh / 2;
  const s = lerp(from.s, 1, ek);
  const cxNow = lerp(from.x, tcx, ek), cyNow = lerp(from.y, tcy, ek);
  const xf = `translate(${cxNow},${cyNow}) scale(${s}) translate(${-tcx},${-tcy})`;
  const fill = ek < 1 ? `rgba(${Math.round(lerp(110, 24, ek))},${Math.round(lerp(175, 29, ek))},${Math.round(lerp(225, 32, ek))},${lerp(0.6, 1, ek)})` : (spec.mask_color as string) ?? SCI.chartMask;

  // chart geometry (inner plot area, inset so the silhouette edge doesn't eat the lines)
  const inset = useSil ? 0.14 : 0.1;
  const px0 = bx + bw * inset + 40, px1 = bx + bw * (1 - inset), py0 = by + bh * (inset + 0.06), py1 = by + bh * (1 - inset);
  const series = (spec.series as Series[]) ?? [];
  const yMax = (spec.y_max as number) ?? Math.max(1, ...series.flatMap((sr) => sr.values));
  const yMin = (spec.y_min as number) ?? 0;
  const nPts = Math.max(2, ...series.map((sr) => sr.values.length));
  const X = (i: number) => lerp(px0, px1, i / (nPts - 1));
  const Y = (v: number) => lerp(py1, py0, (v - yMin) / Math.max(1e-6, yMax - yMin));
  const xLabels = (spec.x_labels as string[]) ?? [];
  const ySuffix = (spec.y_suffix as string) ?? "";
  const ticks = (spec.y_ticks as number) ?? 4;
  const chartOn = local >= expandF;
  const seriesPath = (sr: Series) => sr.values.map((v, i) => `${i ? "L" : "M"}${X(i)},${Y(v)}`).join(" ");
  const head = (sr: Series) => {
    const u = dk * (sr.values.length - 1);
    const i = Math.min(sr.values.length - 2, Math.floor(u));
    const k = u - i;
    const v = lerp(sr.values[i], sr.values[i + 1], k);
    return { x: lerp(X(i), X(i + 1), k), y: Y(v), v };
  };
  return (
    <div style={{ position: "absolute", inset: 0, opacity: p }}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        <SciDefs />
        <defs>
          <clipPath id={`${gid}-clip`}>
            <path d={shape} />
          </clipPath>
          {series.map((sr, i) =>
            sr.gradient ? (
              <linearGradient key={i} id={`${gid}-g${i}`} gradientUnits="userSpaceOnUse" x1={px0} y1={0} x2={px1} y2={0}>
                <stop offset="0%" stopColor={sr.gradient[0]} />
                <stop offset="100%" stopColor={sr.gradient[1]} />
              </linearGradient>
            ) : null,
          )}
        </defs>
        <g transform={xf}>
          <path d={shape} fill="rgba(0,0,0,0.45)" transform="translate(0,18)" filter="url(#sci-soft)" />
          <path d={shape} fill={fill} />
          {chartOn ? (
            <g clipPath={`url(#${gid}-clip)`} opacity={clamp01((local - expandF) / 8)}>
              {Array.from({ length: ticks + 1 }, (_, k) => {
                const yy = lerp(py1, py0, k / ticks);
                return <line key={`h${k}`} x1={px0} y1={yy} x2={px1} y2={yy} stroke="#FFFFFF" strokeOpacity={k === 0 ? 0.55 : 0.12} strokeWidth={k === 0 ? 3 : 2} />;
              })}
              {Array.from({ length: nPts }, (_, i) => (
                <line key={`v${i}`} x1={X(i)} y1={py0} x2={X(i)} y2={py1} stroke="#FFFFFF" strokeOpacity={0.08} strokeWidth={2} />
              ))}
              {series.map((sr, i) => {
                const col = sr.gradient ? `url(#${gid}-g${i})` : sr.color ?? SCI.chartCyan;
                return (
                  <g key={i}>
                    <path d={seriesPath(sr)} pathLength={1} strokeDasharray={`${dk} 1`} fill="none" stroke={sr.gradient ? sr.gradient[1] : sr.color ?? SCI.chartCyan} strokeWidth={22} strokeOpacity={0.25} filter="url(#sci-soft)" strokeLinejoin="round" strokeLinecap="round" />
                    <path d={seriesPath(sr)} pathLength={1} strokeDasharray={`${dk} 1`} fill="none" stroke={col} strokeWidth={10} strokeLinejoin="round" strokeLinecap="round" />
                  </g>
                );
              })}
            </g>
          ) : null}
          <path d={shape} fill="none" stroke="#FFFFFF" strokeWidth={6 / Math.max(0.05, s)} strokeLinejoin="round" />
        </g>
        {chartOn && dk > 0
          ? series.map((sr, i) => {
              const h = head(sr);
              const col = sr.gradient ? sr.gradient[1] : sr.color ?? SCI.chartCyan;
              return <circle key={i} cx={h.x} cy={h.y} r={14} fill={col} stroke="#FFFFFF" strokeWidth={5} />;
            })
          : null}
      </svg>
      {chartOn ? (
        <>
          {spec.title ? (
            <div style={{ position: "absolute", left: bx, width: bw, top: by - 92, textAlign: "center", fontFamily: f.title, fontWeight: 900, fontSize: 54, color: "#FFFFFF", textTransform: "uppercase", textShadow: SCI_SHADOW }}>
              {spec.title as string}
            </div>
          ) : null}
          {xLabels.map((l, i) => (
            <div key={i} style={{ position: "absolute", left: X(i) - 80, width: 160, top: py1 + 14, textAlign: "center", fontFamily: f.body, fontWeight: 800, fontSize: 30, color: "rgba(255,255,255,0.85)" }}>
              {l}
            </div>
          ))}
          {Array.from({ length: ticks + 1 }, (_, k) => (
            <div key={k} style={{ position: "absolute", left: px0 - 130, width: 110, top: lerp(py1, py0, k / ticks) - 18, textAlign: "right", fontFamily: f.body, fontWeight: 800, fontSize: 26, color: "rgba(255,255,255,0.7)" }}>
              {fmtNum(lerp(yMin, yMax, k / ticks))}
              {ySuffix}
            </div>
          ))}
          {spec.y_label ? (
            <div style={{ position: "absolute", left: px0 - 10, top: py0 - 52, fontFamily: f.body, fontWeight: 800, fontSize: 28, color: "rgba(255,255,255,0.8)", letterSpacing: 2, textTransform: "uppercase" }}>{spec.y_label as string}</div>
          ) : null}
          {dk > 0
            ? series.map((sr, i) => {
                const h = head(sr);
                const col = sr.gradient ? sr.gradient[1] : sr.color ?? SCI.chartCyan;
                return (
                  <div key={i} style={{ position: "absolute", left: Math.min(h.x + 20, px1 - 40), top: h.y - (i === 0 ? 74 : -14), fontFamily: f.title, fontWeight: 900, fontSize: 44, color: col, textShadow: SCI_SHADOW, whiteSpace: "nowrap" }}>
                    {fmtNum(h.v, sr.decimals ?? 0)}
                    {sr.suffix ?? ySuffix}
                  </div>
                );
              })
            : null}
          <div style={{ position: "absolute", left: bx, width: bw, top: by + bh + 30, display: "flex", justifyContent: "center", gap: 48, opacity: clamp01((local - expandF) / 10) }}>
            {series.map((sr, i) => (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 14, fontFamily: f.title, fontWeight: 900, fontSize: 36, color: "#FFFFFF", textTransform: "uppercase", textShadow: SCI_SHADOW }}>
                <span style={{ width: 52, height: 12, borderRadius: 6, background: sr.gradient ? `linear-gradient(90deg, ${sr.gradient[0]}, ${sr.gradient[1]})` : sr.color ?? SCI.chartCyan }} />
                {sr.label}
              </div>
            ))}
          </div>
        </>
      ) : null}
    </div>
  );
};
