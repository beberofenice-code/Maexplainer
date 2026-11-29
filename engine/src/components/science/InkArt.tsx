import React from "react";
import { SCI } from "./theme";

/*
 * Etched black-and-white scientific ink-line illustrations (original vector art).
 * Every icon is drawn in a 100 x 100 box centred on (0,0): wrap it in <g transform="scale(k)">.
 *   paper  = fill color (white for ink drawings, the badge color for silhouettes)
 *   ink    = line color
 *   t      = seconds (wing flutter, wiggles) — pass ctx time for life, 0 for static
 */
export interface InkProps {
  paper?: string;
  ink?: string;
  t?: number;
  /** 1 = default line weight */
  weight?: number;
}

type Icon = (p: Required<InkProps>) => React.ReactNode;

const hatch = (x0: number, y0: number, x1: number, y1: number, n: number, ink: string, w: number) =>
  Array.from({ length: n }, (_, i) => {
    const k = (i + 1) / (n + 1);
    return <line key={i} x1={x0 + (x1 - x0) * k} y1={y0} x2={x0 + (x1 - x0) * k - 4} y2={y1} stroke={ink} strokeWidth={w * 0.8} strokeOpacity={0.55} />;
  });

const mosquito: Icon = ({ paper, ink, t, weight: w }) => {
  const flap = Math.sin(t * 60) * 7; // fast wing flutter (deg)
  const leg = (sx: number, pts: number[][]) => {
    const d = pts.map(([x, y], i) => `${i ? "L" : "M"}${x * sx},${y}`).join(" ");
    return (
      <g key={`${sx}-${pts[0][1]}`}>
        <path d={d} fill="none" stroke={ink} strokeWidth={2.6 * w} strokeLinecap="round" strokeLinejoin="round" />
        {/* Aedes white leg bands */}
        <path d={d} fill="none" stroke={paper} strokeWidth={1.1 * w} strokeDasharray="2.5 5" strokeLinecap="round" />
      </g>
    );
  };
  const legs = [
    [[5, -15], [20, -27], [30, -44]],
    [[6, -11], [26, -10], [46, -2]],
    [[5, -6], [22, 9], [38, 42]],
  ];
  return (
    <g>
      {[-1, 1].flatMap((sx) => legs.map((pts) => leg(sx, pts)))}
      {/* wings */}
      {[-1, 1].map((sx) => (
        <g key={sx} transform={`translate(${sx * 4},-10) rotate(${sx * (24 + flap)})`}>
          <ellipse cx={0} cy={20} rx={7.5} ry={23} fill={paper} fillOpacity={0.88} stroke={ink} strokeWidth={1.8 * w} />
          <path d="M0,0 L0,40 M0,12 L-5,30 M0,12 L5,30 M0,22 L-4,36" fill="none" stroke={ink} strokeWidth={0.9 * w} strokeOpacity={0.7} />
        </g>
      ))}
      {/* abdomen with segment bands */}
      <ellipse cx={0} cy={14} rx={5.4} ry={21} fill={paper} stroke={ink} strokeWidth={2.2 * w} />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <path key={i} d={`M-5,${2 + i * 5.6} Q0,${4.5 + i * 5.6} 5,${2 + i * 5.6}`} fill="none" stroke={ink} strokeWidth={1.6 * w} />
      ))}
      {/* thorax with lyre marking */}
      <ellipse cx={0} cy={-12} rx={8.2} ry={9.5} fill={paper} stroke={ink} strokeWidth={2.4 * w} />
      <path d="M-3.5,-18 Q-6,-12 -3,-6 M3.5,-18 Q6,-12 3,-6 M0,-19 L0,-6" fill="none" stroke={ink} strokeWidth={1.2 * w} />
      {/* head, eyes, proboscis, antennae, palps */}
      <circle cx={0} cy={-25} r={5.6} fill={ink} />
      <circle cx={-2} cy={-26} r={1.4} fill={paper} />
      <line x1={0} y1={-30} x2={0} y2={-49} stroke={ink} strokeWidth={2 * w} strokeLinecap="round" />
      <path d="M-2,-29 Q-8,-38 -13,-46 M2,-29 Q8,-38 13,-46" fill="none" stroke={ink} strokeWidth={1.4 * w} strokeLinecap="round" />
      {[-1, 1].map((sx) => (
        <g key={sx}>
          {[0, 1, 2, 3].map((k) => (
            <line key={k} x1={sx * (4 + k * 2.2)} y1={-34 - k * 3} x2={sx * (6.5 + k * 2.2)} y2={-33 - k * 3} stroke={ink} strokeWidth={0.9 * w} />
          ))}
        </g>
      ))}
    </g>
  );
};

const virus: Icon = ({ paper, ink, t, weight: w }) => {
  const spin = t * 18;
  return (
    <g transform={`rotate(${spin})`}>
      {Array.from({ length: 14 }, (_, i) => {
        const a = (i / 14) * Math.PI * 2;
        const x0 = Math.cos(a) * 24, y0 = Math.sin(a) * 24, x1 = Math.cos(a) * 38, y1 = Math.sin(a) * 38;
        return (
          <g key={i}>
            <line x1={x0} y1={y0} x2={x1} y2={y1} stroke={ink} strokeWidth={3.2 * w} strokeLinecap="round" />
            <circle cx={x1} cy={y1} r={4.6} fill={paper} stroke={ink} strokeWidth={2.2 * w} />
          </g>
        );
      })}
      <circle r={25} fill={paper} stroke={ink} strokeWidth={3.2 * w} />
      <circle r={16} fill="none" stroke={ink} strokeWidth={1.4 * w} strokeDasharray="3 4" />
      {[[-8, -6], [7, -9], [0, 6], [10, 7], [-10, 9]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={2.8} fill={ink} />
      ))}
    </g>
  );
};

const bacterium: Icon = ({ paper, ink, t, weight: w }) => {
  const wig = Math.sin(t * 8) * 4;
  return (
    <g transform="rotate(-18)">
      <path d={`M24,0 C32,${-8 + wig} 38,${8 - wig} 46,${-2 + wig}`} fill="none" stroke={ink} strokeWidth={2 * w} strokeLinecap="round" />
      <path d={`M18,9 C26,${18 - wig} 34,${10 + wig} 42,${22 - wig}`} fill="none" stroke={ink} strokeWidth={1.6 * w} strokeLinecap="round" />
      <rect x={-34} y={-15} width={62} height={30} rx={15} fill={paper} stroke={ink} strokeWidth={3.2 * w} />
      <rect x={-27} y={-8} width={48} height={16} rx={8} fill="none" stroke={ink} strokeWidth={1.3 * w} strokeDasharray="4 3" />
      {hatch(-22, -6, 16, 6, 7, ink, w)}
      <circle cx={-14} cy={0} r={3} fill={ink} />
      <circle cx={6} cy={-2} r={2.4} fill={ink} />
    </g>
  );
};

const human: Icon = ({ paper, ink, weight: w }) => (
  <g>
    <path d="M-30,44 C-30,14 -18,6 0,6 C18,6 30,14 30,44 Z" fill={paper} stroke={ink} strokeWidth={3 * w} strokeLinejoin="round" />
    <path d="M-8,8 L0,22 L8,8" fill="none" stroke={ink} strokeWidth={2 * w} />
    <circle cx={0} cy={-16} r={17} fill={paper} stroke={ink} strokeWidth={3 * w} />
    <path d="M-16,-22 C-12,-38 12,-38 16,-22 C8,-28 -6,-30 -16,-22 Z" fill={ink} />
    {hatch(-26, 20, 26, 42, 8, ink, w)}
  </g>
);

const snake: Icon = ({ paper, ink, t, weight: w }) => {
  const tongue = Math.sin(t * 10) > 0.2;
  return (
    <g>
      <path d="M-40,32 C-20,40 -4,26 -10,12 C-16,-2 -34,-6 -22,-22 C-12,-34 12,-30 20,-24" fill="none" stroke={ink} strokeWidth={17 * w} strokeLinecap="round" />
      <path d="M-40,32 C-20,40 -4,26 -10,12 C-16,-2 -34,-6 -22,-22 C-12,-34 12,-30 20,-24" fill="none" stroke={paper} strokeWidth={11 * w} strokeLinecap="round" />
      <path d="M-40,32 C-20,40 -4,26 -10,12 C-16,-2 -34,-6 -22,-22 C-12,-34 12,-30 20,-24" fill="none" stroke={ink} strokeWidth={1.4 * w} strokeDasharray="2 5" />
      <ellipse cx={26} cy={-24} rx={13} ry={9} fill={paper} stroke={ink} strokeWidth={3 * w} />
      <circle cx={29} cy={-27} r={2.4} fill={ink} />
      {tongue ? <path d="M38,-23 L46,-23 L50,-27 M46,-23 L50,-19" fill="none" stroke={SCI.heatRed} strokeWidth={2 * w} strokeLinecap="round" /> : null}
    </g>
  );
};

const dog: Icon = ({ paper, ink, weight: w }) => (
  <g>
    <path
      d="M-38,8 C-38,-6 -24,-10 -10,-8 L16,-8 L22,-26 L28,-22 L32,-30 L36,-20 C44,-18 46,-10 40,-6 L30,-2 L26,14 L26,34 L18,34 L16,16 L-18,16 L-20,34 L-28,34 L-30,14 C-36,12 -44,0 -46,-12"
      fill={paper}
      stroke={ink}
      strokeWidth={3 * w}
      strokeLinejoin="round"
      strokeLinecap="round"
    />
    <circle cx={33} cy={-16} r={2.2} fill={ink} />
    {hatch(-26, -4, 18, 14, 9, ink, w)}
  </g>
);

const crocodile: Icon = ({ paper, ink, weight: w }) => (
  <g>
    <path
      d="M-48,8 C-36,0 -20,-6 0,-6 L30,-8 L48,-4 L48,2 L30,4 L26,8 L4,10 L2,18 L-6,18 L-8,10 L-24,10 L-26,18 L-34,18 L-34,10 C-40,12 -46,12 -48,8 Z"
      fill={paper}
      stroke={ink}
      strokeWidth={3 * w}
      strokeLinejoin="round"
    />
    <path d="M30,0 L48,0" stroke={ink} strokeWidth={1.6 * w} />
    {[-30, -20, -10, 0, 10].map((x) => (
      <path key={x} d={`M${x},-6 l4,-6 l4,6`} fill={paper} stroke={ink} strokeWidth={2 * w} strokeLinejoin="round" />
    ))}
    <circle cx={24} cy={-10} r={2.6} fill={ink} />
    {hatch(-30, -2, 20, 8, 10, ink, w)}
  </g>
);

const shark: Icon = ({ paper, ink, weight: w }) => (
  <g>
    <path
      d="M-46,2 C-30,-12 -4,-16 18,-12 L4,-34 L28,-10 C38,-8 46,-2 48,4 C38,10 20,12 4,10 L-8,24 L-10,10 C-24,10 -36,8 -40,6 L-50,16 L-48,2 L-50,-12 Z"
      fill={paper}
      stroke={ink}
      strokeWidth={3 * w}
      strokeLinejoin="round"
    />
    <circle cx={34} cy={-2} r={2.4} fill={ink} />
    <path d="M24,0 l2,6 M20,0 l2,6 M16,0 l2,6" stroke={ink} strokeWidth={1.6 * w} />
    {hatch(-30, 2, 20, 9, 8, ink, w)}
  </g>
);

const egg: Icon = ({ paper, ink, weight: w }) => (
  <g>
    {[-18, 0, 18].map((x, i) => (
      <g key={i} transform={`translate(${x},${i === 1 ? -8 : 8}) rotate(${(i - 1) * 18})`}>
        <ellipse rx={8} ry={20} fill={paper} stroke={ink} strokeWidth={2.6 * w} />
        <path d="M-4,-12 Q-6,0 -4,12" fill="none" stroke={ink} strokeWidth={1.2 * w} strokeOpacity={0.6} />
      </g>
    ))}
  </g>
);

const heart: Icon = ({ paper, ink, weight: w }) => (
  <path d="M0,34 C-46,4 -36,-34 -14,-34 C-4,-34 0,-24 0,-18 C0,-24 4,-34 14,-34 C36,-34 46,4 0,34 Z" fill={paper} stroke={ink} strokeWidth={3.4 * w} strokeLinejoin="round" />
);

const dna: Icon = ({ paper, ink, t, weight: w }) => {
  const ph = t * 3;
  const pts = Array.from({ length: 11 }, (_, i) => -40 + i * 8);
  return (
    <g>
      {pts.map((y, i) => {
        const x = Math.sin(ph + i * 0.6) * 18;
        return <line key={i} x1={-x} y1={y} x2={x} y2={y} stroke={ink} strokeWidth={2 * w} />;
      })}
      <path d={pts.map((y, i) => `${i ? "L" : "M"}${Math.sin(ph + i * 0.6) * 18},${y}`).join(" ")} fill="none" stroke={ink} strokeWidth={4 * w} />
      <path d={pts.map((y, i) => `${i ? "L" : "M"}${-Math.sin(ph + i * 0.6) * 18},${y}`).join(" ")} fill="none" stroke={ink} strokeWidth={4 * w} />
      {pts.map((y, i) => (
        <circle key={`c${i}`} cx={Math.sin(ph + i * 0.6) * 18} cy={y} r={3} fill={paper} stroke={ink} strokeWidth={1.4 * w} />
      ))}
    </g>
  );
};

const thermometer: Icon = ({ paper, ink, weight: w }) => (
  <g>
    <rect x={-8} y={-42} width={16} height={60} rx={8} fill={paper} stroke={ink} strokeWidth={3 * w} />
    <circle cx={0} cy={28} r={14} fill={SCI.heatRed} stroke={ink} strokeWidth={3 * w} />
    <rect x={-3} y={-20} width={6} height={44} fill={SCI.heatRed} />
    {[-34, -26, -18, -10].map((y) => (
      <line key={y} x1={8} y1={y} x2={16} y2={y} stroke={ink} strokeWidth={2 * w} />
    ))}
  </g>
);

const factory: Icon = ({ paper, ink, weight: w }) => (
  <g>
    <path d="M-42,38 L-42,-4 L-20,8 L-20,-4 L2,8 L2,-4 L24,8 L24,-30 L36,-30 L36,38 Z" fill={paper} stroke={ink} strokeWidth={3 * w} strokeLinejoin="round" />
    {[-32, -10, 12].map((x) => (
      <rect key={x} x={x} y={16} width={10} height={10} fill={ink} />
    ))}
    <path d="M30,-34 C26,-42 34,-46 30,-52" fill="none" stroke={ink} strokeWidth={2 * w} strokeLinecap="round" />
  </g>
);

const cross: Icon = ({ ink, weight: w }) => (
  <g>
    <line x1={-30} y1={-30} x2={30} y2={30} stroke={ink} strokeWidth={10 * w} strokeLinecap="round" />
    <line x1={30} y1={-30} x2={-30} y2={30} stroke={ink} strokeWidth={10 * w} strokeLinecap="round" />
  </g>
);

const check: Icon = ({ ink, weight: w }) => <path d="M-30,2 L-8,24 L32,-22" fill="none" stroke={ink} strokeWidth={10 * w} strokeLinecap="round" strokeLinejoin="round" />;

export const INK_ICONS: Record<string, Icon> = {
  mosquito,
  insect: mosquito,
  virus,
  bacterium,
  wolbachia: bacterium,
  human,
  person: human,
  snake,
  dog,
  crocodile,
  shark,
  egg,
  eggs: egg,
  heart,
  dna,
  thermometer,
  factory,
  cross,
  check,
};

/** <InkIcon name="mosquito" size={180} /> renders an icon in a size x size box centred on (x,y). */
export const InkIcon: React.FC<InkProps & { name: string; size?: number; x?: number; y?: number; rotate?: number }> = ({
  name,
  size = 100,
  x = 0,
  y = 0,
  rotate = 0,
  paper = SCI.paper,
  ink = SCI.ink,
  t = 0,
  weight = 1,
}) => {
  const icon = INK_ICONS[name] ?? INK_ICONS.virus;
  return <g transform={`translate(${x},${y}) rotate(${rotate}) scale(${size / 100})`}>{icon({ paper, ink, t, weight })}</g>;
};

/** Ink icon with a soft white halo + outline so thin ink lines stay readable over satellite imagery. */
export const HaloInkIcon: React.FC<InkProps & { name: string; size?: number; rotate?: number; halo?: string }> = ({ name, size = 100, rotate = 0, t = 0, halo = "#FFFFFF", ...rest }) => (
  <g>
    <circle r={size * 0.42} fill={halo} opacity={0.35} filter="url(#sci-soft)" />
    <InkIcon name={name} size={size} rotate={rotate} t={t} paper={halo} ink={halo} weight={2.6} />
    <InkIcon name={name} size={size} rotate={rotate} t={t} {...rest} />
  </g>
);

/** Circular etched badge: colored disc + white ring + ink icon (hazard / category / comparison badges). */
export const InkBadge: React.FC<{
  icon: string;
  r: number;
  x?: number;
  y?: number;
  fill?: string;
  ring?: string;
  ink?: string;
  paper?: string;
  t?: number;
  ringWidth?: number;
  glow?: string;
}> = ({ icon, r, x = 0, y = 0, fill = SCI.paper, ring = SCI.paper, ink = SCI.ink, paper, t = 0, ringWidth, glow }) => (
  <g transform={`translate(${x},${y})`}>
    <circle r={r + 6} fill="rgba(0,0,0,0.35)" transform="translate(0,8)" />
    {glow ? <circle r={r * 1.18} fill={glow} opacity={0.45} filter="url(#sci-glow)" /> : null}
    <circle r={r} fill={fill} stroke={ring} strokeWidth={ringWidth ?? Math.max(4, r * 0.1)} />
    <InkIcon name={icon} size={r * 1.45} paper={paper ?? (fill === SCI.paper ? SCI.paper : fill)} ink={ink} t={t} weight={Math.max(0.8, 90 / Math.max(40, r * 1.45))} />
  </g>
);

/** Shared SVG defs for the science components (glow + drop shadow). Put once inside each science <svg>. */
export const SciDefs: React.FC = () => (
  <defs>
    <filter id="sci-glow" x="-60%" y="-60%" width="220%" height="220%">
      <feGaussianBlur stdDeviation="14" />
    </filter>
    <filter id="sci-soft" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="5" />
    </filter>
    <filter id="sci-shadow" x="-30%" y="-30%" width="160%" height="160%">
      <feDropShadow dx="0" dy="10" stdDeviation="10" floodColor="#000" floodOpacity="0.45" />
    </filter>
  </defs>
);
