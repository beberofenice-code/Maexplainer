import React from "react";
import { AbsoluteFill } from "remotion";
import { clamp01, pop, presence } from "../lib/anim";
import { FleurPath, NationFlagArt } from "./Flags";
import { flagOf, fonts, point, shade, type ElementCtx, type ElementProps } from "./ctx";

/*
 * OverSimplified-style chibi vector puppet (original design): big round head, flag-colored tunic,
 * expressive eyebrows/eyes, black stick arms with poses, headwear and props.
 *
 *   { "type": "CharacterPuppet", "country": "england", "at_pct": [30, 64], "panel": 0,
 *     "headwear": "crown" | "knight_helmet" | "peasant_scarf" | "hood" | "modern_suit" | "bicorne" | "tricorne" | "none",
 *     "hair": "short" | "bob" | "long" | "bald", "hair_color": "#5A3A1E", "beard": true,
 *     "expression": "neutral" | "happy" | "angry" | "smug" | "worried" | "shocked" | "determined",
 *     "pose": "idle" | "wave" | "point" | "raise" | "hold" | "swing" | "shrug" | "cross" | "draw_bow",
 *     "prop": "sword" | "bow" | "banner" | "scroll" | "none",  "mount": "war_horse",
 *     "emblem": "cross" | "fleur" | "saltire" | "stripe" | "none",
 *     "speaker": "edward" (talks while dialogue words with this speaker play), "bubble": "Heh, boy",
 *     "facing": "right" | "left", "scale": 1, "enter": "pop" | "slide" | "drop" }
 */

type Pt = [number, number];
const STICK = { stroke: "#111", strokeWidth: 10, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, fill: "none" };
const SH_L: Pt = [-44, -146];
const SH_R: Pt = [44, -146];

const poseArms = (pose: string, t: number): { l: [Pt, Pt]; r: [Pt, Pt] } => {
  const sw = Math.sin(t * 2.4) * 5;
  switch (pose) {
    case "wave":
      return { l: [[-62, -112], [-60, -76 + sw]], r: [[78, -178], [96 + Math.sin(t * 10) * 18, -236]] };
    case "point":
      return { l: [[-62, -112], [-60, -76 + sw]], r: [[96, -152], [146, -160]] };
    case "raise":
      return { l: [[-80, -190], [-92 + sw, -244]], r: [[80, -190], [92 - sw, -244]] };
    case "hold":
      return { l: [[-62, -112], [-58, -78 + sw]], r: [[78, -110], [84, -128]] };
    case "swing": {
      const a = -1.2 + (Math.sin(t * 7) + 1) * 0.9;
      return { l: [[-62, -112], [-58, -78]], r: [[44 + Math.cos(a) * 46, -146 + Math.sin(a) * 46], [44 + Math.cos(a) * 92, -146 + Math.sin(a) * 92]] };
    }
    case "shrug":
      return { l: [[-82, -112], [-104, -150]], r: [[82, -112], [104, -150]] };
    case "cross":
      return { l: [[-30, -104], [26, -116]], r: [[30, -100], [-26, -112]] };
    case "draw_bow":
      return { l: [[10, -150], [-24, -150]], r: [[92, -150], [140, -150]] };
    default:
      return { l: [[-62, -110], [-62, -74 + sw]], r: [[62, -110], [62, -74 - sw]] };
  }
};

const Brows: React.FC<{ e: string; t: number }> = ({ e, t }) => {
  const lift = e === "shocked" ? -14 : e === "worried" ? -4 : 0;
  const tw = Math.sin(t * 6) * 1.5;
  const L =
    e === "angry" || e === "determined" ? "M-40,-28 L-12,-18" : e === "worried" ? "M-40,-20 L-14,-30" : e === "happy" ? "M-40,-24 Q-26,-34 -12,-26" : "M-40,-26 L-12,-26";
  const R =
    e === "angry" || e === "determined" ? "M40,-28 L12,-18" : e === "worried" ? "M40,-20 L14,-30" : e === "smug" ? "M40,-36 Q26,-44 12,-34" : e === "happy" ? "M40,-24 Q26,-34 12,-26" : "M40,-26 L12,-26";
  return (
    <g transform={`translate(0,${lift + tw})`}>
      <path d={L} stroke="#111" strokeWidth={8} strokeLinecap="round" fill="none" />
      <path d={R} stroke="#111" strokeWidth={8} strokeLinecap="round" fill="none" />
    </g>
  );
};

const Eyes: React.FC<{ e: string; t: number; look: number }> = ({ e, t, look }) => {
  const blink = (t % 3.3) > 3.18;
  const ry = blink ? 1.5 : e === "shocked" ? 15 : e === "smug" ? 7 : 12;
  const pr = e === "shocked" ? 4 : 6;
  return (
    <g>
      {[-24, 24].map((x) => (
        <g key={x}>
          <ellipse cx={x} cy={-4} rx={12} ry={ry} fill="#FFFFFF" stroke="#111" strokeWidth={3.5} />
          {!blink ? <circle cx={x + look * 4} cy={-3} r={pr} fill="#111" /> : null}
          {e === "smug" && !blink ? <path d={`M${x - 13},-9 L${x + 13},-9`} stroke="#111" strokeWidth={4} /> : null}
        </g>
      ))}
    </g>
  );
};

const Mouth: React.FC<{ e: string; talk: number }> = ({ e, talk }) => {
  if (talk > 0.05) {
    const h = 6 + talk * 16;
    return <ellipse cx={0} cy={30} rx={13} ry={h / 2 + 3} fill="#5A1A1A" stroke="#111" strokeWidth={4} />;
  }
  const d =
    e === "happy" ? "M-18,24 Q0,44 18,24 Z" : e === "angry" ? "M-16,34 Q0,24 16,34" : e === "worried" ? "M-14,34 Q0,26 14,34" : e === "smug" ? "M-16,30 Q4,38 20,24" : e === "shocked" ? "" : e === "determined" ? "M-14,30 L14,30" : "M-12,30 Q0,36 12,30";
  if (e === "shocked") return <ellipse cx={0} cy={32} rx={9} ry={12} fill="#5A1A1A" stroke="#111" strokeWidth={4} />;
  return <path d={d} stroke="#111" strokeWidth={5} fill={e === "happy" ? "#5A1A1A" : "none"} strokeLinecap="round" strokeLinejoin="round" />;
};

const Hair: React.FC<{ kind: string; color: string }> = ({ kind, color }) => {
  if (kind === "bald" || kind === "none") return null;
  if (kind === "bob")
    return <path d="M-68,10 Q-74,-64 0,-70 Q74,-64 68,10 L52,12 Q56,-30 30,-42 Q-6,-30 -40,-40 Q-56,-20 -52,12 Z" fill={color} stroke="#111" strokeWidth={4} strokeLinejoin="round" />;
  if (kind === "long")
    return <path d="M-66,60 Q-80,-66 0,-70 Q80,-66 66,60 L48,40 Q56,-30 30,-42 Q-6,-30 -40,-40 Q-56,-20 -48,40 Z" fill={color} stroke="#111" strokeWidth={4} strokeLinejoin="round" />;
  return <path d="M-60,-16 Q-64,-66 0,-68 Q64,-66 60,-16 Q40,-48 0,-44 Q-40,-48 -60,-16 Z" fill={color} stroke="#111" strokeWidth={4} strokeLinejoin="round" />;
};

const Headwear: React.FC<{ kind: string; colors: string[]; t: number }> = ({ kind, colors, t }) => {
  switch (kind) {
    case "crown":
      return (
        <g>
          <path d="M-46,-46 L-50,-98 L-26,-70 L0,-108 L26,-70 L50,-98 L46,-46 Z" fill="#F2C230" stroke="#111" strokeWidth={5} strokeLinejoin="round" />
          <rect x={-48} y={-56} width={96} height={14} rx={5} fill="#E0A91E" stroke="#111" strokeWidth={4} />
          {[-28, 0, 28].map((x, i) => (
            <circle key={x} cx={x} cy={-49} r={5} fill={i === 1 ? "#C8102E" : "#1C64C8"} stroke="#111" strokeWidth={2} />
          ))}
        </g>
      );
    case "knight_helmet":
      return (
        <g>
          <path d={`M-4,-70 Q${-30 + Math.sin(t * 5) * 6},-110 ${-58 + Math.sin(t * 5) * 10},-96`} stroke={colors[1]} strokeWidth={14} fill="none" strokeLinecap="round" />
          <path d="M-70,24 Q-76,-72 0,-74 Q76,-72 70,24 L52,24 L52,-16 Q30,-26 0,-26 Q-30,-26 -52,-16 L-52,24 Z" fill="#AEB6BF" stroke="#111" strokeWidth={5} strokeLinejoin="round" />
          <path d="M0,-72 L0,-30" stroke="#7E8892" strokeWidth={4} />
          <path d="M-54,-40 Q-48,-62 -22,-66" stroke="#FFFFFF" strokeWidth={5} opacity={0.55} fill="none" strokeLinecap="round" />
        </g>
      );
    case "peasant_scarf":
      return (
        <g>
          <path d="M-70,6 Q-74,-70 0,-74 Q74,-70 70,6 Q56,-40 0,-44 Q-56,-40 -70,6 Z" fill={colors[1] === "#FFFFFF" ? "#B5651D" : colors[1]} stroke="#111" strokeWidth={5} strokeLinejoin="round" />
          <path d="M58,-6 L84,18 L66,26 Z" fill={colors[1] === "#FFFFFF" ? "#B5651D" : colors[1]} stroke="#111" strokeWidth={4} strokeLinejoin="round" />
        </g>
      );
    case "hood":
      return (
        <path
          d="M-80,70 Q-92,-86 0,-88 Q92,-86 80,70 L60,70 Q66,-46 0,-48 Q-66,-46 -60,70 Z"
          fill={shade(colors[0], -0.45)}
          stroke="#111"
          strokeWidth={5}
          strokeLinejoin="round"
        />
      );
    case "bicorne":
      // Napoleonic bicorne worn "en bataille" (sideways) with a tricolour cockade
      return (
        <g>
          <path d="M-112,-46 Q-70,-62 -40,-104 Q0,-128 40,-104 Q70,-62 112,-46 Q60,-30 0,-34 Q-60,-30 -112,-46 Z" fill="#1A1A1E" stroke="#111" strokeWidth={5} strokeLinejoin="round" />
          <path d="M-100,-46 Q-50,-36 0,-38 Q50,-36 100,-46" stroke="#C9A13B" strokeWidth={4} fill="none" />
          <circle cx={0} cy={-78} r={17} fill="#0055A4" stroke="#111" strokeWidth={3} />
          <circle cx={0} cy={-78} r={11} fill="#FFFFFF" />
          <circle cx={0} cy={-78} r={5.5} fill="#EF4135" />
        </g>
      );
    case "tricorne":
      return (
        <g>
          <path d="M-84,-40 Q-80,-96 0,-100 Q80,-96 84,-40 Q40,-62 0,-60 Q-40,-62 -84,-40 Z" fill="#2B2420" stroke="#111" strokeWidth={5} strokeLinejoin="round" />
          <path d="M-90,-38 Q-40,-74 0,-50 Q40,-74 90,-38 Q44,-30 0,-34 Q-44,-30 -90,-38 Z" fill="#3A302A" stroke="#111" strokeWidth={5} strokeLinejoin="round" />
          <path d="M-86,-40 Q-40,-70 0,-48 Q40,-70 86,-40" stroke="#C9A13B" strokeWidth={3} fill="none" />
        </g>
      );
    default:
      return null;
  }
};

const Emblem: React.FC<{ kind: string; colors: string[] }> = ({ kind, colors }) => {
  const c = colors[1];
  switch (kind) {
    case "cross":
      return <path d="M-8,-136 L8,-136 L8,-112 L30,-112 L30,-96 L8,-96 L8,-48 L-8,-48 L-8,-96 L-30,-96 L-30,-112 L-8,-112 Z" fill={c} stroke="#111" strokeWidth={2.5} />;
    case "fleur":
      return <path d={FleurPath} transform="translate(0,-96) scale(58)" fill="#F7D117" stroke="#111" strokeWidth={0.04} />;
    case "saltire":
      return <path d="M-34,-136 L34,-52 M34,-136 L-34,-52" stroke={c} strokeWidth={12} strokeLinecap="round" />;
    case "stripe":
      return <rect x={-14} y={-140} width={28} height={92} fill={c} />;
    default:
      return null;
  }
};

const Prop: React.FC<{ kind: string; pose: string; hand: Pt; nation: string; colors: string[]; t: number }> = ({ kind, pose, hand, nation, colors, t }) => {
  const [x, y] = hand;
  if (kind === "sword")
    return (
      <g transform={`translate(${x},${y}) rotate(${pose === "swing" ? -40 + Math.sin(t * 7) * 60 : pose === "raise" ? -80 : -70})`}>
        <path d="M0,-6 L110,-3 L124,0 L110,3 L0,6 Z" fill="#E6EBEF" stroke="#2A2F36" strokeWidth={3} strokeLinejoin="round" />
        <rect x={-6} y={-20} width={11} height={40} rx={4} fill="#C9A13B" stroke="#2A2F36" strokeWidth={3} />
        <rect x={-28} y={-6} width={24} height={12} rx={4} fill="#6B4423" stroke="#2A2F36" strokeWidth={3} />
      </g>
    );
  if (kind === "bow") {
    const pull = pose === "draw_bow" ? 40 + Math.sin(t * 2) * 6 : 0;
    return (
      <g transform={`translate(${x},${y})`}>
        <path d="M0,-80 Q44,0 0,80" stroke="#6B4423" strokeWidth={8} fill="none" strokeLinecap="round" />
        <path d={`M0,-80 L${-pull},0 L0,80`} stroke="#EEE" strokeWidth={2.5} fill="none" />
        {pose === "draw_bow" ? <line x1={-pull} y1={0} x2={70} y2={0} stroke="#6B4423" strokeWidth={4} /> : null}
        {pose === "draw_bow" ? <path d="M70,-8 L88,0 L70,8 Z" fill="#AEB6BF" stroke="#111" strokeWidth={2} /> : null}
      </g>
    );
  }
  if (kind === "banner")
    return (
      <g transform={`translate(${x},${y})`}>
        <line x1={0} y1={90} x2={0} y2={-230} stroke="#5B3A1E" strokeWidth={9} strokeLinecap="round" />
        <circle cx={0} cy={-234} r={8} fill="#F2C230" stroke="#111" strokeWidth={3} />
        <g transform={`translate(4,-226) skewY(${Math.sin(t * 5) * 5}) scale(1.9)`}>
          <NationFlagArt nation={nation} colors={colors} />
          <rect width="60" height="40" fill="none" stroke="#111" strokeWidth="2.5" />
        </g>
      </g>
    );
  if (kind === "money_bag")
    return (
      <g transform={`translate(${x},${y + 10}) rotate(${Math.sin(t * 3) * 6})`}>
        <path d="M-14,-46 L14,-46 L24,-30 Q66,-6 58,46 Q50,80 0,80 Q-50,80 -58,46 Q-66,-6 -24,-30 Z" fill="#C9A86A" stroke="#111" strokeWidth={4} strokeLinejoin="round" />
        <path d="M-26,-30 Q0,-20 26,-30" stroke="#6B4423" strokeWidth={6} fill="none" strokeLinecap="round" />
        <text x={0} y={52} textAnchor="middle" fontFamily="Montserrat, sans-serif" fontWeight={900} fontSize={58} fill="#2E6B2E" stroke="#111" strokeWidth={1.5}>$</text>
      </g>
    );
  if (kind === "scroll")
    return (
      <g transform={`translate(${x - 40},${y - 30})`}>
        <rect x={0} y={0} width={80} height={100} fill="#F1E3C0" stroke="#111" strokeWidth={4} />
        {[18, 34, 50, 66, 82].map((yy) => (
          <line key={yy} x1={12} y1={yy} x2={68 - (yy % 3) * 6} y2={yy} stroke="#7A6548" strokeWidth={3} />
        ))}
        <rect x={-6} y={-10} width={92} height={14} rx={7} fill="#E2CFA0" stroke="#111" strokeWidth={4} />
        <rect x={-6} y={96} width={92} height={14} rx={7} fill="#E2CFA0" stroke="#111" strokeWidth={4} />
      </g>
    );
  return null;
};

const WarHorse: React.FC<{ colors: string[]; t: number }> = ({ colors, t }) => {
  const g = t * 9;
  const leg = (x: number, ph: number) => {
    const a = Math.sin(g + ph) * 22;
    return <path key={x} d={`M${x},-60 L${x + a * 0.6},-24 L${x + a},0`} stroke="#3A2414" strokeWidth={13} strokeLinecap="round" fill="none" />;
  };
  return (
    <g transform={`translate(0,${Math.abs(Math.sin(g)) * -6})`}>
      {leg(-70, 0)}
      {leg(-40, 2)}
      {leg(50, 1)}
      {leg(80, 3)}
      <ellipse cx={0} cy={-80} rx={112} ry={46} fill="#8A5A34" stroke="#111" strokeWidth={5} />
      <path d="M86,-104 Q110,-170 150,-176 Q176,-168 170,-146 L136,-128 Q120,-96 100,-70 Z" fill="#8A5A34" stroke="#111" strokeWidth={5} strokeLinejoin="round" />
      <circle cx={152} cy={-160} r={5} fill="#111" />
      <path d="M118,-176 Q100,-150 96,-110" stroke="#2A1A0E" strokeWidth={14} fill="none" strokeLinecap="round" />
      <path d={`M-108,-92 Q-150,${-70 + Math.sin(g) * 10} -140,-30`} stroke="#2A1A0E" strokeWidth={14} fill="none" strokeLinecap="round" />
      {/* caparison in flag colors */}
      <path d="M-96,-100 L84,-100 L94,-48 L64,-36 L34,-48 L4,-36 L-26,-48 L-56,-36 L-86,-48 Z" fill={colors[0]} stroke="#111" strokeWidth={4} strokeLinejoin="round" />
      <path d="M-96,-100 L84,-100 L86,-88 L-94,-88 Z" fill={colors[1]} stroke="#111" strokeWidth={3} />
    </g>
  );
};

export interface PuppetLook {
  nation: string;
  colors: string[];
  headwear?: string;
  hair?: string;
  hairColor?: string;
  beard?: boolean;
  expression?: string;
  pose?: string;
  prop?: string;
  mount?: string;
  emblem?: string;
  skin?: string;
}

/** Puppet drawing (origin at the feet, facing +x, ~300 px tall at scale 1). */
export const PuppetFigure: React.FC<PuppetLook & { t: number; talk: number; look?: number }> = (L) => {
  const { t, talk, colors } = L;
  const pose = L.pose ?? (L.prop === "banner" || L.prop === "scroll" ? "hold" : L.prop === "bow" ? "draw_bow" : "idle");
  const arms = poseArms(pose, t);
  const e = L.expression ?? "neutral";
  const skin = L.skin ?? "#F2C9A0";
  const suit = L.headwear === "modern_suit";
  const bob = Math.sin(t * 3) * 3 + (talk > 0.05 ? Math.sin(t * 22) * 2 : 0);
  const mounted = L.mount === "war_horse";
  const emblem = L.emblem ?? (L.nation === "england" ? "cross" : L.nation === "kingdom_of_france" ? "fleur" : L.nation === "scotland" || L.nation === "burgundy" ? "saltire" : "stripe");
  const tunic = suit ? "#2B2F36" : colors[0];
  const body = (
    <g transform={`translate(0,${bob})`}>
      {/* legs */}
      {!mounted ? (
        <>
          <path d="M-20,-46 L-24,0 L-8,0" {...STICK} />
          <path d="M20,-46 L24,0 L40,0" {...STICK} />
        </>
      ) : (
        <path d="M-10,-50 L-34,-12 L-20,-4" {...STICK} />
      )}
      {/* back arm */}
      <path d={`M${SH_L[0]},${SH_L[1]} L${arms.l[0][0]},${arms.l[0][1]} L${arms.l[1][0]},${arms.l[1][1]}`} {...STICK} />
      {/* tunic */}
      <path d="M-46,-152 Q0,-164 46,-152 L60,-44 Q0,-32 -60,-44 Z" fill={tunic} stroke="#111" strokeWidth={5} strokeLinejoin="round" />
      {suit ? (
        <g>
          <path d="M-18,-156 L0,-104 L18,-156 Z" fill="#FFFFFF" stroke="#111" strokeWidth={3} />
          <path d="M-6,-150 L6,-150 L10,-100 L0,-88 L-10,-100 Z" fill={colors[0]} stroke="#111" strokeWidth={3} />
        </g>
      ) : (
        <g>
          <clipPath id={`tunic-${L.nation}`}>
            <path d="M-46,-152 Q0,-164 46,-152 L60,-44 Q0,-32 -60,-44 Z" />
          </clipPath>
          <g clipPath={`url(#tunic-${L.nation})`}>
            <Emblem kind={emblem} colors={colors} />
            <rect x={-70} y={-62} width={140} height={14} fill={shade(colors[0], -0.35)} />
          </g>
          <path d="M-46,-152 Q0,-164 46,-152 L60,-44 Q0,-32 -60,-44 Z" fill="none" stroke="#111" strokeWidth={5} strokeLinejoin="round" />
        </g>
      )}
      {/* head */}
      <g transform="translate(0,-218)">
        {L.headwear === "hood" ? <Headwear kind="hood" colors={colors} t={t} /> : null}
        <circle r={64} fill={skin} stroke="#111" strokeWidth={5} />
        <circle cx={-40} cy={20} r={10} fill="#F08A8A" opacity={0.35} />
        <circle cx={40} cy={20} r={10} fill="#F08A8A" opacity={0.35} />
        {L.headwear !== "knight_helmet" && L.headwear !== "hood" && L.headwear !== "peasant_scarf" ? <Hair kind={L.hair ?? "short"} color={L.hairColor ?? "#5A3A1E"} /> : null}
        {L.headwear === "knight_helmet" && L.hair === "bob" ? <Hair kind="bob" color={L.hairColor ?? "#5A3A1E"} /> : null}
        {L.beard ? <path d="M-54,14 Q-50,72 0,76 Q50,72 54,14 Q30,46 0,46 Q-30,46 -54,14 Z" fill={L.hairColor ?? "#6B4423"} stroke="#111" strokeWidth={4} /> : null}
        <Eyes e={e} t={t} look={L.look ?? 1} />
        <Brows e={e} t={t} />
        <Mouth e={e} talk={talk} />
        {L.headwear && L.headwear !== "hood" ? <Headwear kind={L.headwear} colors={colors} t={t} /> : null}
      </g>
      {/* front arm + prop */}
      <Prop kind={L.prop ?? "none"} pose={pose} hand={arms.r[1]} nation={L.nation} colors={colors} t={t} />
      <path d={`M${SH_R[0]},${SH_R[1]} L${arms.r[0][0]},${arms.r[0][1]} L${arms.r[1][0]},${arms.r[1][1]}`} {...STICK} />
      <circle cx={arms.r[1][0]} cy={arms.r[1][1]} r={9} fill="#111" />
      <circle cx={arms.l[1][0]} cy={arms.l[1][1]} r={9} fill="#111" />
    </g>
  );
  return mounted ? (
    <g>
      <WarHorse colors={colors} t={t} />
      <g transform="translate(-10,-92)">{body}</g>
    </g>
  ) : (
    body
  );
};

/** 0..1 mouth openness while dialogue words of `speaker` are being spoken (from timestamps.json). */
export const talkAmount = (ctx: ElementCtx, speaker: string | undefined) => {
  if (!speaker) return 0;
  const tg = ctx.clock.timing.start + ctx.frame / ctx.fps;
  const w = ctx.clock.words.find((x) => x.speaker === speaker && tg >= x.start - 0.02 && tg <= x.end + 0.04);
  if (!w) return 0;
  return 0.5 + 0.5 * Math.sin(ctx.frame * 1.7);
};

/** Screen position of a puppet / fighter on a cutaway stage (panel offset) or on the map. */
export const stagePoint = (spec: Record<string, any>, ctx: ElementCtx): [number, number] => {
  const base = point(spec as any, ctx) ?? [ctx.vp.W / 2, ctx.vp.H * 0.62];
  if (ctx.mode !== "cutaway" && spec.panel === undefined) return base;
  return [base[0] + (spec.panel ?? 0) * ctx.vp.W - (ctx.stageX ?? 0), base[1]];
};

export const CharacterPuppet: React.FC<ElementProps> = ({ spec, ctx, startF, endF }) => {
  const [x0, y0] = stagePoint(spec, ctx);
  if (x0 < -500 || x0 > ctx.vp.W + 500) return null;
  const t = (ctx.frame - startF) / ctx.fps;
  const p = presence(ctx.frame, startF, endF, 6, 8);
  const scale = (spec.scale as number) ?? 1;
  const enter = (spec.enter as string) ?? "pop";
  const k = clamp01((ctx.frame - startF) / 10);
  const ek = 1 - Math.pow(1 - k, 3);
  const s = enter === "pop" ? pop(ctx.frame, startF, 12) : 1;
  const facing = spec.facing === "left" ? -1 : 1;
  const dx = enter === "slide" ? (1 - ek) * -facing * 500 : 0;
  const dy = enter === "drop" ? (1 - ek) * -700 : 0;
  // lean against whip-pans
  const lean = Math.max(-12, Math.min(12, -(ctx.stageV ?? 0) * 0.15));
  const nation = (spec.country as string) ?? "england";
  const colors = flagOf(nation, ctx);
  const talk = talkAmount(ctx, (spec.speaker as string) ?? (spec.id as string));
  const bubble = spec.bubble as string | undefined;
  const bubbleOn = bubble && (talk > 0 || spec.bubble_always);
  const f = fonts(ctx);
  return (
    <AbsoluteFill style={{ opacity: p }}>
      <svg width={ctx.vp.W} height={ctx.vp.H} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        <g transform={`translate(${x0 + dx},${y0 + dy}) rotate(${lean}) scale(${s * scale * facing},${s * scale})`} style={{ filter: "drop-shadow(0 12px 10px rgba(0,0,0,0.45))" }}>
          <ellipse cx={0} cy={4} rx={spec.mount ? 150 : 74} ry={15} fill="rgba(0,0,0,0.32)" />
          <PuppetFigure
            nation={nation}
            colors={colors}
            t={t}
            talk={talk}
            headwear={spec.headwear as string}
            hair={spec.hair as string}
            hairColor={spec.hair_color as string}
            beard={spec.beard as boolean}
            expression={spec.expression as string}
            pose={spec.pose as string}
            prop={spec.prop as string}
            mount={spec.mount as string}
            emblem={spec.emblem as string}
            skin={spec.skin as string}
          />
        </g>
      </svg>
      {bubbleOn ? (
        <div
          style={{
            position: "absolute",
            left: x0 + dx + facing * 40 * scale,
            top: y0 + dy - (spec.mount ? 420 : 330) * scale,
            transform: `translate(-50%, -100%) scale(${0.9 + 0.1 * Math.min(1, talk * 2)})`,
            background: "#FFFFFF",
            color: "#111",
            border: "5px solid #111",
            borderRadius: 30,
            padding: "14px 26px",
            fontFamily: f.body,
            fontStyle: "italic",
            fontWeight: 800,
            fontSize: 46,
            whiteSpace: "nowrap",
            boxShadow: "0 8px 0 rgba(0,0,0,0.35)",
          }}
        >
          {bubble}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
