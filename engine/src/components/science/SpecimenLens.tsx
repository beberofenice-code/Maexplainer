import React from "react";
import { clamp01, presence } from "../../lib/anim";
import { fonts, point, type ElementProps } from "../ctx";
import { InkBadge, InkIcon, SciDefs } from "./InkArt";
import { easeOutBack, itemStartF, SCI, SCI_SHADOW } from "./theme";

/**
 * Circular blue-tinted magnifying badge (white ring + drop shadow) holding a black-and-white ink-line
 * specimen illustration, with orbiting circular hazard / category badges.
 *   { "type": "SpecimenLens", "specimen": "mosquito", "at_pct": [50, 46], "radius": 300,
 *     "label": "Aedes aegypti", "handle": true, "rotate": -20,
 *     "badges": [{ "icon": "virus", "color": "#FF2A1A", "label": "DENGUE", "at_word": "dengue" }, ...],
 *     "orbit_deg_s": 8, "orbit_start_deg": -150, "badge_r": 74 }
 */
export const SpecimenLens: React.FC<ElementProps> = ({ spec, ctx, startF, endF }) => {
  const pt = point(spec, ctx) ?? [ctx.vp.W / 2, ctx.vp.H * 0.46];
  const R = (spec.radius as number) ?? 300;
  const f = fonts(ctx);
  const p = presence(ctx.frame, startF, endF, 8, 10);
  const s = easeOutBack((ctx.frame - startF) / Math.max(1, Math.round(ctx.fps * 0.5)), 1.6);
  const t = (ctx.frame - startF) / ctx.fps;
  const badges = (spec.badges as { icon: string; color?: string; label?: string; at_word?: string; t?: number }[]) ?? [];
  const orbitR = (spec.orbit_r as number) ?? R + 110;
  const br = (spec.badge_r as number) ?? 74;
  const a0 = (spec.orbit_start_deg as number) ?? -150;
  const spread = (spec.orbit_spread_deg as number) ?? Math.min(300, badges.length * 62);
  const omega = (spec.orbit_deg_s as number) ?? 8;
  const tint = (spec.tint as string) ?? SCI.lensTint;
  const breathe = 1 + 0.015 * Math.sin(t * 2.2);
  const box = (orbitR + br + 40) * 2;
  return (
    <div style={{ position: "absolute", left: pt[0] - box / 2, top: pt[1] - box / 2, width: box, height: box, opacity: p, transform: `scale(${Math.max(0.001, s)})` }}>
      <svg width={box} height={box} viewBox={`${-box / 2} ${-box / 2} ${box} ${box}`} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        <SciDefs />
        <defs>
          <radialGradient id="sci-lens-tint" cx="42%" cy="38%" r="70%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity={0.95} />
            <stop offset="55%" stopColor={tint} stopOpacity={0.35} />
            <stop offset="100%" stopColor={tint} stopOpacity={0.75} />
          </radialGradient>
          <clipPath id="sci-lens-clip">
            <circle r={R} />
          </clipPath>
        </defs>
        {/* handle */}
        {spec.handle ? (
          <g transform="rotate(42)">
            <rect x={-26} y={R + 4} width={52} height={R * 0.85} rx={22} fill="#1B2430" stroke="#FFFFFF" strokeWidth={8} filter="url(#sci-shadow)" />
            <rect x={-34} y={R - 6} width={68} height={42} rx={10} fill="#E8EEF5" stroke="#0B0F14" strokeWidth={4} />
          </g>
        ) : null}
        {/* shadow + lens */}
        <circle r={R + 16} fill="rgba(0,0,0,0.38)" transform="translate(0,22)" filter="url(#sci-soft)" />
        <circle r={R} fill="#F4F8FC" />
        <g clipPath="url(#sci-lens-clip)">
          {/* faint etched grid inside the lens */}
          {Array.from({ length: 13 }, (_, i) => -R + (i * 2 * R) / 12).map((v) => (
            <g key={v} stroke="#3C8DDB" strokeOpacity={0.18} strokeWidth={2}>
              <line x1={v} y1={-R} x2={v} y2={R} />
              <line x1={-R} y1={v} x2={R} y2={v} />
            </g>
          ))}
          <g transform={`scale(${breathe})`}>
            <InkIcon name={(spec.specimen as string) ?? "mosquito"} size={R * 1.62} rotate={(spec.rotate as number) ?? -20} t={spec.animate === false ? 0 : t} weight={0.9} />
          </g>
          <circle r={R} fill="url(#sci-lens-tint)" style={{ mixBlendMode: "multiply" }} />
          {/* glass glare */}
          <path d={`M${-R * 0.72},${-R * 0.25} A${R * 0.78},${R * 0.78} 0 0 1 ${-R * 0.2},${-R * 0.74}`} fill="none" stroke="#FFFFFF" strokeOpacity={0.75} strokeWidth={R * 0.06} strokeLinecap="round" />
        </g>
        <circle r={R} fill="none" stroke="#FFFFFF" strokeWidth={Math.max(14, R * 0.06)} />
        <circle r={R + Math.max(7, R * 0.03)} fill="none" stroke="rgba(11,15,20,0.35)" strokeWidth={3} />
        {/* scale ticks around the ring */}
        {Array.from({ length: 48 }, (_, i) => {
          const a = (i / 48) * Math.PI * 2;
          const r0 = R + 26, r1 = R + (i % 4 === 0 ? 46 : 36);
          return <line key={i} x1={Math.cos(a) * r0} y1={Math.sin(a) * r0} x2={Math.cos(a) * r1} y2={Math.sin(a) * r1} stroke="#FFFFFF" strokeOpacity={0.55} strokeWidth={3} />;
        })}
        {/* orbiting badges */}
        {badges.map((b, i) => {
          const s0 = itemStartF(ctx, b, startF + Math.round(ctx.fps * (0.45 + i * 0.32)));
          const k = easeOutBack((ctx.frame - s0) / Math.max(1, Math.round(ctx.fps * 0.4)), 2);
          if (k <= 0) return null;
          const ang = ((a0 + (badges.length > 1 ? (spread * i) / (badges.length - 1) : 0) + omega * t) * Math.PI) / 180;
          const x = Math.cos(ang) * orbitR, y = Math.sin(ang) * orbitR;
          return (
            <g key={i} transform={`translate(${x},${y}) scale(${Math.max(0.001, k)})`}>
              <line x1={-Math.cos(ang) * (br + 8)} y1={-Math.sin(ang) * (br + 8)} x2={-Math.cos(ang) * (orbitR - R - 8)} y2={-Math.sin(ang) * (orbitR - R - 8)} stroke="#FFFFFF" strokeWidth={4} strokeDasharray="6 8" />
              <InkBadge icon={b.icon} r={br} fill={b.color ?? SCI.heatRed} ring="#FFFFFF" ink="#0B0F14" paper="#FFFFFF" t={t} glow={b.color ?? SCI.heatRed} />
              {b.label ? (
                <text y={br + 46} textAnchor="middle" fontFamily={f.title} fontWeight={900} fontSize={34} fill="#FFFFFF" stroke="#0B0F14" strokeWidth={7} paintOrder="stroke" letterSpacing={1}>
                  {b.label}
                </text>
              ) : null}
            </g>
          );
        })}
      </svg>
      {spec.label ? (
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: box / 2 + R + 64,
            textAlign: "center",
            fontFamily: f.title,
            fontStyle: "italic",
            fontWeight: 800,
            fontSize: (spec.label_size as number) ?? 66,
            color: SCI.sciGold,
            textShadow: SCI_SHADOW,
            opacity: clamp01((ctx.frame - startF - 8) / 8),
          }}
        >
          {spec.label as string}
        </div>
      ) : null}
    </div>
  );
};
