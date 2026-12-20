import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { useProjectAssets, type ProjectAssets } from "./lib/assets";
import { cameraAt } from "./lib/camera";
import { ensureFonts } from "./lib/fonts";
import { makeViewport, PERSPECTIVE } from "./lib/mercator";
import { SceneClock } from "./lib/timing";
import { TileLayer } from "./layers/TileLayer";
import { ContextLayer, FeatureLayer, PlaneDefs } from "./layers/GeoLayer";
import { Subtitles } from "./components/Subtitles";
import { CalloutArrow, Counter, DistanceRuler, HookTitle, HotspotPin, Label, QuestionMarks, StatBadge, TravelArc } from "./components/screen";
import { FlagWithTugArms } from "./components/FlagWithTugArms";
import { GlowingBorderBar, ShiftingBorderSpline, TerritoryConquestWipe, TrueScaleCityCompare } from "./components/plane";
import { CharacterPuppet } from "./components/CharacterPuppet";
import { FlagFight, FlagFighter } from "./components/FlagFighter";
import { SceneCutaway, stageAt } from "./components/SceneCutaway";
import { AlertBanner, DateStamp, EraLabel, FIRE_DEFAULT_S, FireBurnTransition, HookBigStat, MoralePulse, RpgStatCard } from "./components/storyfx";
import { NationHealthBar, NotificationToast, StrategyChat, StrategyHud } from "./components/StrategyHud";
import { BlueprintStage, EarthCutaway, HeatSpots, HeroIcon, IconRow, IconSwarm, LensCallout, LineChartPanel, LinkedBadges } from "./components/sciencefx";
import { flagOf, type ElementProps } from "./components/ctx";
import { palette } from "./lib/style";
import type { MapMode, ProjectData, SceneSpec, SceneTiming } from "./types";

export const SCREEN_ELEMENTS: Record<string, React.FC<ElementProps>> = {
  CalloutArrow,
  QuestionMarks,
  DistanceRuler,
  TravelArc,
  FlagWithTugArms,
  StatBadge,
  HotspotPin,
  Counter,
  Label,
  HookTitle,
  // history-comedy / geopolitics toolkit
  CharacterPuppet,
  FlagFighter,
  FlagFight,
  HookBigStat,
  RpgStatCard,
  MoralePulse,
  EraLabel,
  DateStamp,
  AlertBanner,
  StrategyHud,
  NationHealthBar,
  NotificationToast,
  StrategyChat,
  // science-explainer toolkit
  IconSwarm,
  LensCallout,
  IconRow,
  LinkedBadges,
  LineChartPanel,
  HeroIcon,
  EarthCutaway,
};
/** Drawn last, above subtitles-level UI (full-screen transitions). */
export const TOP_ELEMENTS: Record<string, React.FC<ElementProps>> = { FireBurnTransition };
/** Elements that live on the cutaway stage (whip-pan motion blur applies to them too). */
const STAGE_ELEMENTS = new Set(["CharacterPuppet", "FlagFighter", "FlagFight"]);
export const PLANE_ELEMENTS: Record<string, React.FC<ElementProps>> = {
  GlowingBorderBar,
  ShiftingBorderSpline,
  TrueScaleCityCompare,
  TerritoryConquestWipe,
  HeatSpots,
};

/** Mode at scene-local time t: scene.mode, then mode_at cuts, then FireBurnTransition midpoints. */
const modeAt = (scene: SceneSpec, clock: SceneClock, t: number): MapMode => {
  const cuts: { at: number; mode: MapMode }[] = (scene.mode_at ?? []).map((m) => ({ at: clock.at(m), mode: m.mode }));
  for (const el of scene.elements ?? []) {
    if (el.type === "FireBurnTransition" && el.switch_to) cuts.push({ at: clock.at(el) + ((el.duration_s as number) ?? FIRE_DEFAULT_S) / 2, mode: el.switch_to as MapMode });
  }
  cuts.sort((a, b) => a.at - b.at);
  let mode = scene.mode;
  for (const c of cuts) if (t >= c.at) mode = c.mode;
  return mode;
};

/** Mystery silhouette helper: a feature drawn as `silhouette` style + QuestionMarks — see storyboard docs. */

const Scene: React.FC<{ scene: SceneSpec; timing: SceneTiming; data: ProjectData; assets: ProjectAssets; index: number }> = ({
  scene,
  timing,
  data,
  assets,
  index,
}) => {
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const clock = new SceneClock(scene, timing, data.timestamps.words);
  const t = frame / fps;
  const cam = cameraAt(scene.camera, clock, t);
  const tr = scene.transition ?? assets.style.transition ?? "dip";
  // scene-in: dip from black + zoom settle (default), whip-pan (fast slide + horizontal blur), or hard cut
  const inP = index === 0 || tr === "cut" ? 1 : Math.min(1, frame / (tr === "whip_pan" ? 9 : tr === "zoom" ? 10 : 8));
  // zoom: the new picture punches in from 1.5x with a blur + brightness flash (map "zoom transition")
  const zoomK = tr === "zoom" && index > 0 ? Math.pow(1 - inP, 2) : 0;
  const punch = tr === "dip" ? 1 + (1 - inP) * 0.06 : 1 + zoomK * 0.5;
  const zoomFilter = zoomK > 0.01 ? `blur(${(zoomK * 16).toFixed(1)}px) brightness(${(1 + zoomK * 0.7).toFixed(2)})` : undefined;
  const whipX = tr === "whip_pan" && index > 0 ? Math.pow(1 - inP, 2.2) * W * 0.9 : 0;
  const whipBlur = tr === "whip_pan" && index > 0 ? Math.round((1 - inP) * 40) : 0;
  const vp = makeViewport(W, H, cam);
  const dc = assets.colors.defaults.dark_cutaway;
  const mode = modeAt(scene, clock, t);
  const stage = mode === "cutaway" ? stageAt(scene.cutaway, clock, t, W, fps) : { x: 0, v: 0 };
  // blueprint "lab" set: slow camera breathing (drift px/s + zoom %/s) applied to grid and elements
  const bp = scene.blueprint ?? {};
  const bpDrift = bp.drift ?? [-14, 0];
  const bpZoom = mode === "blueprint" ? 1 + ((bp.zoom_per_s ?? 0.012) * t) : 1;
  const bpX = mode === "blueprint" ? bpDrift[0] * t : 0;
  const bpY = mode === "blueprint" ? bpDrift[1] * t : 0;
  const ctx = { vp, assets, clock, frame, fps, mode, stageX: stage.x, stageV: stage.v };
  const elements = scene.elements ?? [];
  const timed = (el: any) => {
    const startF = Math.round(clock.at(el) * fps);
    const endF = Math.round(clock.until(el) * fps);
    return { startF, endF, visible: frame >= startF && frame <= endF + 12 };
  };
  const pp = palette(assets.style, mode);
  const bg =
    mode === "dark_cutaway" ? dc.background : mode === "parchment" ? pp.ocean : mode === "strategy_hud" ? pp.ocean : mode === "dark_tactical" ? pp.background : mode === "blueprint" ? pp.ground : "#05070A";
  const renderScreen = (filter: (type: string) => boolean, reg: Record<string, React.FC<ElementProps>>) =>
    elements.map((el, i) => {
      const C = reg[el.type];
      if (!C || !filter(el.type)) return null;
      const tm = timed(el);
      return tm.visible ? <C key={i} spec={el} ctx={ctx} startF={tm.startF} endF={tm.endF} /> : null;
    });
  const stageBlur = Math.round(Math.min(1, Math.abs(stage.v) / 120) * 34);
  const accent = ((): [string, string] => {
    const keys = [...new Set(elements.map((e) => e.country as string).filter(Boolean))];
    return [flagOf(keys[0] ?? "england", ctx)[0], flagOf(keys[1] ?? keys[0] ?? "kingdom_of_france", ctx)[0]];
  })();
  return (
    <AbsoluteFill style={{ backgroundColor: bg, overflow: "hidden" }}>
      <svg width={0} height={0} style={{ position: "absolute" }}>
        <filter id={`scene-whip-${index}`} x="-10%" y="0%" width="120%" height="100%">
          <feGaussianBlur stdDeviation={`${Math.max(whipBlur, stageBlur)} 0`} />
        </filter>
      </svg>
      <AbsoluteFill style={{ transform: `translateX(${whipX}px) scale(${punch})`, filter: whipBlur > 1 ? `url(#scene-whip-${index})` : zoomFilter }}>
        {mode === "cutaway" && scene.cutaway ? (
          <SceneCutaway spec={scene.cutaway} stageX={stage.x} stageV={stage.v} t={t} W={W} H={H} accent={accent} />
        ) : mode === "blueprint" ? (
          <BlueprintStage pal={pp} W={W} H={H} dx={bpX} dy={bpY} grid={bp.grid} />
        ) : (
          <AbsoluteFill style={{ perspective: `${PERSPECTIVE}px`, perspectiveOrigin: "50% 50%" }}>
            {mode === "dark_tactical" ? (
              <AbsoluteFill
                style={{
                  backgroundImage: `linear-gradient(${pp.grid} 2px, transparent 2px), linear-gradient(90deg, ${pp.grid} 2px, transparent 2px)`,
                  backgroundSize: "120px 120px",
                  opacity: 0.7,
                }}
              />
            ) : null}
            <div
              style={{
                position: "absolute",
                left: 0,
                top: 0,
                width: W,
                height: H,
                transformOrigin: "50% 50%",
                transform: `rotateX(${cam.pitch}deg) rotateZ(${-cam.bearing}deg)`,
                transformStyle: "flat",
              }}
            >
              {mode === "satellite" ? <TileLayer vp={vp} tiles={assets.tiles} maxZoom={assets.maxTileZoom} /> : null}
              <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
                <PlaneDefs hatch={dc.hatch} />
                <ContextLayer vp={vp} assets={assets} mode={mode} show={scene.show_context_borders ?? true} />
                {(scene.layers ?? []).map((l, i) => (
                  <FeatureLayer key={`${l.feature}-${i}`} spec={l} vp={vp} assets={assets} clock={clock} frame={frame} fps={fps} mode={mode} />
                ))}
                {elements.map((el, i) => {
                  const C = PLANE_ELEMENTS[el.type];
                  if (!C) return null;
                  const tm = timed(el);
                  return tm.visible ? <C key={i} spec={el} ctx={ctx} startF={tm.startF} endF={tm.endF} /> : null;
                })}
              </svg>
            </div>
          </AbsoluteFill>
        )}
        {mode === "satellite" ? <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.45) 100%)" }} /> : null}
        {mode === "parchment" ? (
          // aged paper grade: warm multiply wash, fibre lines, burnt vignette
          <>
            <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, rgba(232,220,192,0.0) 40%, rgba(120,80,30,0.55) 100%)", mixBlendMode: "multiply" }} />
            <AbsoluteFill style={{ backgroundImage: "repeating-linear-gradient(12deg, rgba(90,60,20,0.05) 0 2px, transparent 2px 9px), repeating-linear-gradient(-70deg, rgba(255,240,210,0.06) 0 1px, transparent 1px 13px)", mixBlendMode: "multiply" }} />
          </>
        ) : null}
        {mode === "strategy_hud" ? <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 60%, rgba(0,0,0,0.5) 100%)" }} /> : null}
        {mode === "dark_tactical" ? (
          <AbsoluteFill style={{ backgroundImage: "repeating-linear-gradient(0deg, rgba(53,208,255,0.05) 0 2px, transparent 2px 6px)", boxShadow: "inset 0 0 220px rgba(0,0,0,0.85)" }} />
        ) : null}
        {mode === "cutaway" ? (
          <AbsoluteFill style={{ filter: stageBlur > 1 ? `url(#scene-whip-${index})` : undefined }}>{renderScreen((ty) => STAGE_ELEMENTS.has(ty), SCREEN_ELEMENTS)}</AbsoluteFill>
        ) : (
          renderScreen((ty) => STAGE_ELEMENTS.has(ty), SCREEN_ELEMENTS)
        )}
        {mode === "blueprint" ? (
          <AbsoluteFill style={{ transform: `translate(${bpX * 0.5}px, ${bpY * 0.5}px) scale(${bpZoom})` }}>{renderScreen((ty) => !STAGE_ELEMENTS.has(ty), SCREEN_ELEMENTS)}</AbsoluteFill>
        ) : (
          renderScreen((ty) => !STAGE_ELEMENTS.has(ty), SCREEN_ELEMENTS)
        )}
      </AbsoluteFill>
      {index > 0 && tr === "dip" ? <AbsoluteFill style={{ backgroundColor: "#000", opacity: (1 - inP) * 0.55, pointerEvents: "none" }} /> : null}
      {renderScreen(() => true, TOP_ELEMENTS)}
      {tr === "fire_burn" && index > 0 && frame < Math.round(FIRE_DEFAULT_S * 0.5 * fps) ? (
        // scene-entrance variant: start at the midpoint (fully charred) and burn away into this scene
        <FireBurnTransition spec={{ type: "FireBurnTransition" }} ctx={ctx} startF={-Math.round(FIRE_DEFAULT_S * 0.5 * fps)} endF={Math.round(FIRE_DEFAULT_S * fps)} />
      ) : null}
    </AbsoluteFill>
  );
};

export const MapExplainer: React.FC<ProjectData & { audio?: boolean } & Record<string, unknown>> = (data) => {
  ensureFonts();
  const assets = useProjectAssets();
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  if (!assets) return null;
  const { storyboard: sb, timestamps: ts } = data;
  const sub = sb.meta.subtitles ?? {};
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {sb.scenes.map((scene, i) => {
        const timing = ts.scenes.find((s) => s.id === scene.id);
        if (!timing) return null;
        const from = Math.round(timing.start * fps);
        const dur = Math.max(1, Math.round(timing.end * fps) - from);
        return (
          <Sequence key={scene.id} from={from} durationInFrames={dur} name={scene.id}>
            <Scene scene={scene} timing={timing} data={data} assets={assets} index={i} />
          </Sequence>
        );
      })}
      <Subtitles words={ts.words} t={frame / fps} W={W} H={H} yPct={sub.y_pct} maxWords={sub.max_words} style={assets.style} colors={assets.colors} />
      {data.audio ? <Audio src={staticFile("assets/audio/mix.wav")} /> : null}
    </AbsoluteFill>
  );
};
