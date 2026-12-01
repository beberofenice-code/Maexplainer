import React from "react";

/** Simplified, recognisable flag artwork (3:2), drawn in a 60x40 box. */
export const FlagArt: React.FC<{ code: string }> = ({ code }) => {
  switch (code.toUpperCase()) {
    case "ES":
      return (
        <g>
          <rect width="60" height="40" fill="#AA151B" />
          <rect y="10" width="60" height="20" fill="#F1BF00" />
          <rect x="13" y="14" width="7" height="12" rx="1.5" fill="#AA151B" opacity="0.85" />
        </g>
      );
    case "FR":
      return (
        <g>
          <rect width="20" height="40" fill="#002395" />
          <rect x="20" width="20" height="40" fill="#FFFFFF" />
          <rect x="40" width="20" height="40" fill="#ED2939" />
        </g>
      );
    case "PT":
      return (
        <g>
          <rect width="60" height="40" fill="#FF0000" />
          <rect width="24" height="40" fill="#006600" />
          <circle cx="24" cy="20" r="8" fill="#FFCC00" />
          <circle cx="24" cy="20" r="4.5" fill="#FF0000" stroke="#FFFFFF" strokeWidth="1" />
        </g>
      );
    case "AD":
      return (
        <g>
          <rect width="20" height="40" fill="#10069F" />
          <rect x="20" width="20" height="40" fill="#FEDF00" />
          <rect x="40" width="20" height="40" fill="#D50032" />
          <rect x="25" y="13" width="10" height="13" rx="2" fill="#C7A951" stroke="#8a6d1d" strokeWidth="1" />
        </g>
      );
    case "GB":
    case "UK":
      return (
        <g>
          <rect width="60" height="40" fill="#012169" />
          <path d="M0,0 L60,40 M60,0 L0,40" stroke="#FFFFFF" strokeWidth="8" />
          <path d="M0,0 L60,40 M60,0 L0,40" stroke="#C8102E" strokeWidth="3" />
          <path d="M30,0 V40 M0,20 H60" stroke="#FFFFFF" strokeWidth="12" />
          <path d="M30,0 V40 M0,20 H60" stroke="#C8102E" strokeWidth="7" />
        </g>
      );
    case "MA":
      return (
        <g>
          <rect width="60" height="40" fill="#C1272D" />
          <path
            d="M30,11 L32.6,18.9 L40.9,18.9 L34.2,23.8 L36.7,31.7 L30,26.8 L23.3,31.7 L25.8,23.8 L19.1,18.9 L27.4,18.9 Z"
            fill="none"
            stroke="#006233"
            strokeWidth="2"
          />
        </g>
      );
    case "US":
      return (
        <g>
          <rect width="60" height="40" fill="#FFFFFF" />
          {Array.from({ length: 7 }).map((_, i) => (
            <rect key={i} y={i * (40 / 6.5)} width="60" height={40 / 13} fill="#B22234" />
          ))}
          <rect width="26" height="21.5" fill="#3C3B6E" />
        </g>
      );
    case "MC":
      return (
        <g>
          <rect width="60" height="20" fill="#CE1126" />
          <rect y="20" width="60" height="20" fill="#FFFFFF" />
        </g>
      );
    default:
      return (
        <g>
          <rect width="60" height="40" fill="#DDDDDD" />
          <text x="30" y="26" fontSize="14" textAnchor="middle" fontWeight="900" fill="#333">
            {code}
          </text>
        </g>
      );
  }
};

export const Flag: React.FC<{ code: string; width: number; wave?: number }> = ({ code, width, wave = 0 }) => (
  <svg width={width} height={(width * 2) / 3} viewBox="0 0 60 40" style={{ overflow: "visible", filter: "drop-shadow(0 6px 10px rgba(0,0,0,0.5))" }}>
    <defs>
      <clipPath id={`flagclip-${code}`}>
        <rect width="60" height="40" rx="3" />
      </clipPath>
    </defs>
    <g clipPath={`url(#flagclip-${code})`} transform={`skewY(${wave})`}>
      <FlagArt code={code} />
      <rect width="60" height="40" fill="url(#none)" stroke="rgba(0,0,0,0.25)" strokeWidth="1.5" />
    </g>
  </svg>
);

/** Fleur-de-lis glyph centered at 0,0 (~1 unit tall), for royal France banners / tunics. */
export const FleurPath = "M0,-0.5 C0.12,-0.32 0.13,-0.15 0.04,0 L0.04,0.08 L0.22,0.08 C0.38,-0.02 0.45,-0.25 0.32,-0.3 C0.42,-0.1 0.3,0.02 0.2,0.0 C0.3,-0.12 0.26,-0.22 0.18,-0.2 C0.2,-0.05 0.1,0.05 0.04,0.04 Z M0,-0.5 C-0.12,-0.32 -0.13,-0.15 -0.04,0 L-0.04,0.08 L-0.22,0.08 C-0.38,-0.02 -0.45,-0.25 -0.32,-0.3 C-0.42,-0.1 -0.3,0.02 -0.2,0.0 C-0.3,-0.12 -0.26,-0.22 -0.18,-0.2 C-0.2,-0.05 -0.1,0.05 -0.04,0.04 Z M-0.26,0.12 L0.26,0.12 L0.26,0.2 L-0.26,0.2 Z M-0.06,0.2 L0.06,0.2 L0.1,0.42 L0,0.5 L-0.1,0.42 Z";

/**
 * Flag artwork for ANY palette key, in a 60x40 box: hand-drawn heraldry for the common
 * history/geo actors, 2-letter FlagArt codes, otherwise a triband from the resolved flag colors.
 */
export const NationFlagArt: React.FC<{ nation: string; colors: string[] }> = ({ nation, colors }) => {
  const k = nation.toLowerCase();
  const [p, s, a] = colors;
  switch (k) {
    case "england":
    case "kingdom_of_england":
      return (
        <g>
          <rect width="60" height="40" fill="#FFFFFF" />
          <rect x="25" width="10" height="40" fill="#CE1124" />
          <rect y="15" width="60" height="10" fill="#CE1124" />
        </g>
      );
    case "scotland":
      return (
        <g>
          <rect width="60" height="40" fill="#005EB8" />
          <path d="M0,0 L60,40 M60,0 L0,40" stroke="#FFFFFF" strokeWidth="7" />
        </g>
      );
    case "kingdom_of_france":
    case "medieval_france":
      return (
        <g>
          <rect width="60" height="40" fill="#1C3F94" />
          {[[15, 13], [45, 13], [30, 29]].map(([x, y], i) => (
            <path key={i} d={FleurPath} transform={`translate(${x},${y}) scale(15)`} fill="#F7D117" />
          ))}
        </g>
      );
    case "burgundy":
      return (
        <g>
          <rect width="60" height="40" fill="#FFFFFF" />
          <path d="M6,4 L54,36 M54,4 L6,36" stroke="#C8102E" strokeWidth="6" strokeLinecap="round" strokeDasharray="7 3" />
        </g>
      );
    case "united_kingdom":
    case "uk":
      return <FlagArt code="GB" />;
    case "france":
      return <FlagArt code="FR" />;
    case "spain":
      return <FlagArt code="ES" />;
    case "portugal":
      return <FlagArt code="PT" />;
    case "united_states":
    case "usa":
      return <FlagArt code="US" />;
    case "south_korea":
    case "korea":
      return (
        <g>
          <rect width="60" height="40" fill="#FFFFFF" />
          <g transform="translate(30,20) rotate(33.7)">
            <path d="M-10,0 A10,10 0 0 1 10,0 A5,5 0 0 1 0,0 A5,5 0 0 0 -10,0 Z" fill="#CD2E3A" />
            <path d="M-10,0 A10,10 0 0 0 10,0 A5,5 0 0 1 0,0 A5,5 0 0 0 -10,0 Z" fill="#0047A0" />
          </g>
          {[[-1, -1], [1, 1], [1, -1], [-1, 1]].map(([dx, dy], i) => (
            <g key={i} transform={`translate(${30 + dx * 19},${20 + dy * 12.5}) rotate(${dx * dy > 0 ? 56.3 : -56.3})`}>
              {[-2.6, 0, 2.6].map((y) => (
                <rect key={y} x="-4.5" y={y - 0.9} width="9" height="1.8" fill="#000000" />
              ))}
            </g>
          ))}
        </g>
      );
    case "north_korea":
      return (
        <g>
          <rect width="60" height="40" fill="#024FA2" />
          <rect y="6" width="60" height="28" fill="#FFFFFF" />
          <rect y="7.5" width="60" height="25" fill="#ED1C27" />
          <circle cx="21" cy="20" r="8" fill="#FFFFFF" />
          <path d="M21,13 L22.9,18.3 L28.5,18.3 L24,21.6 L25.7,26.9 L21,23.7 L16.3,26.9 L18,21.6 L13.5,18.3 L19.1,18.3 Z" fill="#ED1C27" />
        </g>
      );
    case "china":
      return (
        <g>
          <rect width="60" height="40" fill="#EE1C25" />
          <path d="M10,4 L12.4,11 L19.8,11 L13.8,15.3 L16.1,22.3 L10,18 L3.9,22.3 L6.2,15.3 L0.2,11 L7.6,11 Z" transform="translate(1,0) scale(0.95)" fill="#FFFF00" />
          {[[20, 4], [24, 8], [24, 14], [20, 18]].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="1.6" fill="#FFFF00" />
          ))}
        </g>
      );
    case "ussr":
    case "soviet_union":
      return (
        <g>
          <rect width="60" height="40" fill="#CC0000" />
          <path d="M8,4 L9,7 L12,7 L9.6,8.8 L10.5,11.8 L8,10 L5.5,11.8 L6.4,8.8 L4,7 L7,7 Z" fill="none" stroke="#FFD700" strokeWidth="0.8" />
          <path d="M5,20 L13,12 M6,13 C11,13 14,17 11,21" stroke="#FFD700" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        </g>
      );
    case "japan":
    case "empire_of_japan":
      return (
        <g>
          <rect width="60" height="40" fill="#FFFFFF" />
          <circle cx="30" cy="20" r="11" fill="#BC002D" />
        </g>
      );
    default:
      if (/^[A-Za-z]{2}$/.test(nation)) return <FlagArt code={nation} />;
      return (
        <g>
          <rect width="60" height="14" fill={p} />
          <rect y="13" width="60" height="14" fill={s} />
          <rect y="26" width="60" height="14" fill={a} />
        </g>
      );
  }
};
