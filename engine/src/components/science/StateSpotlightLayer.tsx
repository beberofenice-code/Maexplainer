import React from "react";
import { clamp01, presence } from "../../lib/anim";
import { featurePath } from "../../lib/paths";
import { fonts, type ElementProps } from "../ctx";
import type { LngLat } from "../../types";
import { easeOutBack, easeOutCubic, itemStartF, SCI } from "./theme";

/* Map-plane spotlight layer for the science-blueprint style (drawn inside the pitched map SVG). */

/**
 * Icy-blue country wash + white spotlight target states + pulsing alert pins.
 *   { "type": "StateSpotlightLayer", "wash": ["usa"], "t": 0,
 *     "targets": [{ "feature": "california", "at_word": "California", "label": "CALIFORNIA" }, ...],
 *     "pins": [{ "at": [-119.8, 36.7], "at_word": "Fresno", "label": "Fresno" }],
 *     "tint": "rgba(110,175,225,0.45)", "spot": "#F0F4F8" }
 */
export const StateSpotlightLayer: React.FC<ElementProps> = ({ spec, ctx, startF, endF }) => {
  const p = presence(ctx.frame, startF, endF, 12, 10);
  const f = fonts(ctx);
  const tint = (spec.tint as string) ?? SCI.countryTint;
  const spot = (spec.spot as string) ?? SCI.spotlightFill;
  const wash = (spec.wash as string[]) ?? [];
  const targets = (spec.targets as { feature: string; at_word?: string; t?: number; label?: string; label_at?: LngLat }[]) ?? [];
  const pins = (spec.pins as { at: LngLat; at_word?: string; t?: number; label?: string; color?: string }[]) ?? [];
  const step = Math.round(((spec.step_s as number) ?? 0.6) * ctx.fps);
  const pathOf = (id: string) => {
    const ft = ctx.assets.features.get(id) ?? ctx.assets.context.find((c) => c.id === id || c.adm0 === id);
    return ft ? featurePath(ft, ctx.vp) : "";
  };
  return (
    <g opacity={p}>
      {wash.map((id) => {
        const d = pathOf(id);
        return d ? (
          <g key={`w-${id}`}>
            <path d={d} fill={tint} fillRule="evenodd" />
            <path d={d} fill="none" stroke="rgba(255,255,255,0.85)" strokeWidth={2.4} strokeLinejoin="round" />
          </g>
        ) : null;
      })}
      {targets.map((tg, i) => {
        const s0 = itemStartF(ctx, tg, startF + Math.round(ctx.fps * 0.3) + i * step);
        const k = easeOutCubic((ctx.frame - s0) / Math.max(1, Math.round(ctx.fps * 0.45)));
        if (k <= 0) return null;
        const d = pathOf(tg.feature);
        if (!d) return null;
        const ft = ctx.assets.features.get(tg.feature);
        const ll: LngLat | undefined = tg.label_at ?? (ft ? [(ft.bboxLL[0] + ft.bboxLL[2]) / 2, (ft.bboxLL[1] + ft.bboxLL[3]) / 2] : undefined);
        const glowPulse = 0.6 + 0.4 * Math.sin((ctx.frame - s0) / 6);
        return (
          <g key={`t-${i}`}>
            <path d={d} fill="none" stroke="#FFFFFF" strokeWidth={22} strokeOpacity={0.5 * k * glowPulse} filter="url(#mxp-glow)" strokeLinejoin="round" />
            <path d={d} fill={spot} fillOpacity={0.96 * k} fillRule="evenodd" />
            <path d={d} fill="none" stroke="#FFFFFF" strokeWidth={4} strokeLinejoin="round" opacity={k} />
            {tg.label && ll ? (
              <text
                x={ctx.vp.plane(ll)[0]}
                y={ctx.vp.plane(ll)[1]}
                textAnchor="middle"
                dominantBaseline="middle"
                fontFamily={f.title}
                fontWeight={900}
                fontSize={(spec.label_size as number) ?? 44}
                fill="#0F3B73"
                opacity={k}
                letterSpacing={1}
              >
                {tg.label}
              </text>
            ) : null}
          </g>
        );
      })}
      {pins.map((pn, i) => {
        const s0 = itemStartF(ctx, pn, startF + Math.round(ctx.fps * 0.5) + i * step);
        const local = ctx.frame - s0;
        if (local < 0) return null;
        const [x, y] = ctx.vp.plane(pn.at);
        const drop = easeOutBack(local / Math.max(1, Math.round(ctx.fps * 0.35)), 2.2);
        const col = pn.color ?? SCI.alertRed;
        const rings = [0, 1, 2].map((k) => ((local / ctx.fps + k * 0.45) % 1.35) / 1.35);
        return (
          <g key={`p-${i}`} transform={`translate(${x},${y})`}>
            {rings.map((r, k) => (
              <circle key={k} r={14 + r * 70} fill="none" stroke={col} strokeWidth={5 * (1 - r)} opacity={(1 - r) * 0.9} />
            ))}
            <g transform={`translate(0,${-(1 - Math.min(1, drop)) * 80}) scale(${Math.max(0.01, drop)})`}>
              <path d="M0,0 C-8,-14 -22,-26 -22,-42 C-22,-56 -12,-64 0,-64 C12,-64 22,-56 22,-42 C22,-26 8,-14 0,0 Z" fill={col} stroke="#FFFFFF" strokeWidth={4} />
              <circle cy={-42} r={8} fill="#FFFFFF" />
            </g>
            {pn.label ? (
              <text x={30} y={-40} fontFamily={f.title} fontWeight={900} fontSize={40} fill="#FFFFFF" stroke="#0B0F14" strokeWidth={6} paintOrder="stroke" opacity={clamp01(local / 8)}>
                {pn.label}
              </text>
            ) : null}
          </g>
        );
      })}
    </g>
  );
};
