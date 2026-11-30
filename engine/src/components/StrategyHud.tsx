import React from "react";
import { AbsoluteFill } from "remotion";
import { clamp01, lerp, pop, presence } from "../lib/anim";
import { featurePath } from "../lib/paths";
import { lngLatToNorm, makeViewport } from "../lib/mercator";
import { palette } from "../lib/style";
import { flagOf, fonts, type ElementProps } from "./ctx";
import { FlagChip } from "./storyfx";

/*
 * Grand-strategy game chrome (original, generic design) for `strategy_hud` scenes:
 *   StrategyHud        top resource bar (flag, gold/manpower/prestige, ticking date, speed) +
 *                      bottom icon tabs + mini-map of the scene's layers
 *   NationHealthBar    stacked country health bars that animate between values
 *   NotificationToast  sliding alert panel ("Burgundy has allied with England") + ping
 *   StrategyChat       multiplayer chat box; messages pop in on words, then `zoom_at_word` punches
 *                      the box to the center for the gag
 */

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const panelStyle = (pp: Record<string, string>): React.CSSProperties => ({
  background: `linear-gradient(180deg, ${pp.ui ?? "#1C1A17"}EE, #0E0D0BEE)`,
  border: `4px solid ${pp.ui_edge ?? "#B08D57"}`,
  boxShadow: "0 8px 24px rgba(0,0,0,0.55), inset 0 0 0 2px rgba(0,0,0,0.6)",
});

const Res: React.FC<{ icon: string; value: string; f: string }> = ({ icon, value, f }) => (
  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
    <svg width={40} height={40} viewBox="-20 -20 40 40">
      {icon === "gold" ? <circle r={15} fill="#F2C230" stroke="#111" strokeWidth={3} /> : null}
      {icon === "men" ? <path d="M0,-16 a7,7 0 1,1 0.1,0 Z M-14,16 Q0,-8 14,16 Z" fill="#C9D3DC" stroke="#111" strokeWidth={2.5} /> : null}
      {icon === "prestige" ? <path d="M0,-17 L5,-5 L17,-5 L7,3 L11,16 L0,8 L-11,16 L-7,3 L-17,-5 L-5,-5 Z" fill="#FFD23F" stroke="#111" strokeWidth={2.5} /> : null}
    </svg>
    <span style={{ fontFamily: f, fontWeight: 700, fontSize: 36, color: "#F3E9D2" }}>{value}</span>
  </div>
);

export const StrategyHud: React.FC<ElementProps> = ({ spec, ctx, startF, endF }) => {
  const p = presence(ctx.frame, startF, endF, 8, 8);
  const k = clamp01((ctx.frame - startF) / 10);
  const ek = 1 - Math.pow(1 - k, 3);
  const f = fonts(ctx);
  const pp = palette(ctx.assets.style, "strategy_hud");
  const player = (spec.player as string) ?? "kingdom_of_france";
  const colors = flagOf(player, ctx);
  const t = (ctx.frame - startF) / ctx.fps;
  // ticking date: start [y, m, d], days per second
  const [y0, m0, d0] = (spec.date as number[]) ?? [1428, 10, 12];
  const days = Math.floor(t * ((spec.days_per_s as number) ?? 6));
  const dt = new Date(Date.UTC(2000, m0 - 1, d0 + days));
  const year = y0 + (dt.getUTCFullYear() - 2000);
  const res = (spec.resources as Record<string, number>) ?? { gold: 312, men: 18400, prestige: -42 };
  const drift = (v: number, i: number) => Math.round(v + Math.sin(t * 2 + i) * Math.abs(v) * 0.01 + (spec.resource_trend as number ?? 0) * t);
  const fmt = (v: number) => (Math.abs(v) >= 10000 ? `${(v / 1000).toFixed(1)}k` : `${v}`);
  const W = ctx.vp.W;
  const H = ctx.vp.H;
  // mini-map: scene layers rendered small with a fixed overview camera
  const mm = (spec.minimap as { center: [number, number]; zoom: number }) ?? null;
  const mmW = 300;
  const mmH = 220;
  const mvp = mm ? (() => {
    const [u, v] = lngLatToNorm(mm.center);
    return makeViewport(mmW, mmH, { u, v, zoom: mm.zoom, pitch: 0, bearing: 0 });
  })() : null;
  const layers = (ctx.clock.scene.layers ?? []).map((l) => ctx.assets.features.get(l.feature)).filter(Boolean);
  return (
    <AbsoluteFill style={{ opacity: p, pointerEvents: "none" }}>
      {/* top bar */}
      <div style={{ position: "absolute", left: 16, right: 16, top: 16 - (1 - ek) * 160, height: 96, borderRadius: 14, display: "flex", alignItems: "center", padding: "0 22px", gap: 30, ...panelStyle(pp) }}>
        <FlagChip nation={player} colors={colors} w={96} />
        <Res icon="gold" value={fmt(drift(res.gold ?? 0, 0))} f={f.ui} />
        <Res icon="men" value={fmt(drift(res.men ?? 0, 1))} f={f.ui} />
        <Res icon="prestige" value={fmt(drift(res.prestige ?? 0, 2))} f={f.ui} />
        <div style={{ flex: 1 }} />
        <div style={{ fontFamily: f.ui, fontWeight: 700, fontSize: 34, color: "#F3E9D2", background: "#00000066", padding: "6px 16px", borderRadius: 8, border: `2px solid ${pp.ui_edge}` }}>
          {dt.getUTCDate()} {MONTHS[dt.getUTCMonth()]} {year}
        </div>
        <div style={{ display: "flex", gap: 4 }}>
          {[0, 1, 2].map((i) => (
            <svg key={i} width={22} height={30} viewBox="0 0 22 30">
              <path d="M2,2 L20,15 L2,28 Z" fill={i < 2 ? "#7CD37A" : "#555"} stroke="#111" strokeWidth={2} />
            </svg>
          ))}
        </div>
      </div>
      {/* bottom tabs */}
      <div style={{ position: "absolute", left: 16, bottom: 16 - (1 - ek) * 200, display: "flex", gap: 12 }}>
        {["⚔", "⚖", "✉", "⛪", "⚒"].map((g, i) => (
          <div key={i} style={{ width: 96, height: 96, borderRadius: 14, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 48, color: i === 0 ? "#FFD23F" : "#E8DCC0", ...panelStyle(pp) }}>
            {g}
          </div>
        ))}
      </div>
      {/* mini-map */}
      {mvp ? (
        <div style={{ position: "absolute", right: 16, bottom: 16 - (1 - ek) * 300, width: mmW, height: mmH, borderRadius: 12, overflow: "hidden", ...panelStyle(pp) }}>
          <svg width={mmW} height={mmH} style={{ position: "absolute", inset: 0, background: pp.ocean }}>
            {ctx.assets.context.map((c) => (
              <path key={c.id} d={featurePath(c, mvp)} fill={pp.land} stroke={pp.border} strokeWidth={1} />
            ))}
            {layers.map((lf, i) => (
              <path key={i} d={featurePath(lf!, mvp)} fill={flagOf(lf!.colorKey ?? lf!.id, ctx)[0]} stroke="#111" strokeWidth={1} />
            ))}
          </svg>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

/** Stacked nation health bars: bars: [{ country, label, value, to?, at_word?/t? (when the change starts) }]. */
export const NationHealthBar: React.FC<ElementProps> = ({ spec, ctx, startF, endF }) => {
  const p = presence(ctx.frame, startF, endF, 8, 8);
  const f = fonts(ctx);
  const pp = palette(ctx.assets.style, "strategy_hud");
  const bars = (spec.bars as any[]) ?? [{ country: spec.country, label: spec.label, value: spec.value ?? 100, to: spec.to, at_word: spec.change_at_word }];
  const top = ((spec.y_pct as number) ?? 10) / 100 * ctx.vp.H;
  return (
    <div style={{ position: "absolute", left: 30, top, width: (spec.width as number) ?? 620, opacity: p, display: "flex", flexDirection: "column", gap: 14 }}>
      {bars.map((b, i) => {
        const colors = flagOf(b.country, ctx);
        const changeF = b.at_word || b.t !== undefined ? Math.round(ctx.clock.at(b) * ctx.fps) : startF;
        const k = clamp01((ctx.frame - changeF) / (ctx.fps * (b.duration_s ?? 0.8)));
        const v = b.to !== undefined ? lerp(b.value, b.to, 1 - Math.pow(1 - k, 3)) : b.value;
        const hit = b.to !== undefined && b.to < b.value && k > 0 && k < 1;
        const s = pop(ctx.frame, startF + i * 4, 10);
        const shake = hit ? Math.sin(ctx.frame * 2.9) * 6 : 0;
        return (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: 14, transform: `translateX(${shake}px) scale(${s})`, transformOrigin: "left center", ...panelStyle(pp), borderRadius: 12, padding: "10px 14px" }}>
            <FlagChip nation={b.country} colors={colors} w={72} />
            <div style={{ flex: 1 }}>
              <div style={{ fontFamily: f.ui, fontWeight: 700, fontSize: 30, color: "#F3E9D2", textTransform: "uppercase", marginBottom: 4 }}>{b.label ?? b.country}</div>
              <div style={{ position: "relative", height: 26, background: "#2A0E0E", borderRadius: 6, border: "2px solid #000", overflow: "hidden" }}>
                {hit ? <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${b.value}%`, background: "#FFFFFF", opacity: 0.6 }} /> : null}
                <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${Math.max(0, v)}%`, background: v > 50 ? "linear-gradient(180deg,#7CD37A,#3E9A3C)" : v > 25 ? "linear-gradient(180deg,#F2C230,#C08A12)" : "linear-gradient(180deg,#FF5A4E,#B5221B)" }} />
              </div>
            </div>
            <div style={{ fontFamily: f.ui, fontWeight: 700, fontSize: 40, color: "#FFFFFF", width: 96, textAlign: "right" }}>{Math.round(v)}%</div>
          </div>
        );
      })}
    </div>
  );
};

/** Sliding notification toast with icon + title + body. */
export const NotificationToast: React.FC<ElementProps> = ({ spec, ctx, startF, endF }) => {
  const p = presence(ctx.frame, startF, endF, 6, 8);
  const k = clamp01((ctx.frame - startF) / 9);
  const ek = 1 - Math.pow(1 - k, 3);
  const f = fonts(ctx);
  const pp = palette(ctx.assets.style, "strategy_hud");
  const nation = spec.country as string | undefined;
  const top = ((spec.y_pct as number) ?? 22) / 100 * ctx.vp.H;
  return (
    <div
      style={{
        position: "absolute",
        right: 24,
        top,
        width: (spec.width as number) ?? 700,
        transform: `translateX(${(1 - ek) * 800}px)`,
        opacity: p,
        borderRadius: 16,
        padding: "20px 24px",
        display: "flex",
        gap: 20,
        alignItems: "center",
        ...panelStyle(pp),
        borderColor: (spec.tone as string) === "bad" ? "#E5383B" : pp.ui_edge,
      }}
    >
      {nation ? <FlagChip nation={nation} colors={flagOf(nation, ctx)} w={110} /> : <div style={{ fontSize: 70 }}>⚠</div>}
      <div>
        <div style={{ fontFamily: f.era, fontWeight: 900, fontSize: 38, color: "#FFD23F", letterSpacing: 1 }}>{(spec.title as string) ?? "NEW ALLIANCE"}</div>
        <div style={{ fontFamily: f.ui, fontWeight: 700, fontSize: 36, color: "#F3E9D2", lineHeight: 1.15 }}>{spec.text as string}</div>
      </div>
    </div>
  );
};

/**
 * Multiplayer chat gag. messages: [{ from: "ENGLAND", country: "england", text: "gg ez", at_word }],
 * `zoom_at_word` punches the box to screen center at ~1.6x (`zoom_y_pct` sets its top, default 36).
 */
export const StrategyChat: React.FC<ElementProps> = ({ spec, ctx, startF, endF }) => {
  const p = presence(ctx.frame, startF, endF, 6, 8);
  const f = fonts(ctx);
  const pp = palette(ctx.assets.style, "strategy_hud");
  const msgs = (spec.messages as any[]) ?? [];
  const zoomF = spec.zoom_at_word || spec.zoom_t !== undefined ? Math.round(ctx.clock.at({ at_word: spec.zoom_at_word as string, t: spec.zoom_t as number, offset: spec.zoom_offset as number }) * ctx.fps) : Infinity;
  const zk = clamp01((ctx.frame - zoomF) / 8);
  const zoom = 1 - Math.pow(1 - zk, 3);
  const W0 = 620;
  const x = lerp(30, (ctx.vp.W - W0 * 1.6) / 2, zoom);
  const y = lerp(ctx.vp.H * 0.6, ctx.vp.H * (((spec.zoom_y_pct as number) ?? 36) / 100), zoom);
  const sc = lerp(1, 1.6, zoom);
  return (
    <div style={{ position: "absolute", left: x, top: y, width: W0, transform: `scale(${sc})`, transformOrigin: "0 0", opacity: p }}>
      <div style={{ borderRadius: 14, overflow: "hidden", ...panelStyle(pp), background: "rgba(10,10,10,0.78)" }}>
        <div style={{ fontFamily: f.ui, fontWeight: 700, fontSize: 26, color: "#B9AE97", padding: "8px 18px", background: "#00000088", letterSpacing: 2 }}>ALL CHAT</div>
        <div style={{ padding: "10px 18px 16px", display: "flex", flexDirection: "column", gap: 8, minHeight: 120 }}>
          {msgs.map((m, i) => {
            const mf = Math.round(ctx.clock.at(m) * ctx.fps);
            if (ctx.frame < mf) return null;
            const s = pop(ctx.frame, mf, 8);
            const c = flagOf(m.country, ctx)[0];
            return (
              <div key={i} style={{ fontFamily: f.ui, fontWeight: 700, fontSize: 36, color: "#FFFFFF", transform: `scale(${s})`, transformOrigin: "left center" }}>
                <span style={{ color: c === "#FFFFFF" ? "#DDD" : c, filter: "brightness(1.35)" }}>[{m.from}]</span> {m.text}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
