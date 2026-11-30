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
    case "switzerland":
      return (
        <g>
          <rect width="60" height="40" fill="#DA291C" />
          <rect x="26" y="8" width="8" height="24" fill="#FFFFFF" />
          <rect x="18" y="16" width="24" height="8" fill="#FFFFFF" />
        </g>
      );
    case "italy":
    case "kingdom_of_italy":
    case "fascist_italy":
      return (
        <g>
          <rect width="20" height="40" fill="#009246" />
          <rect x="20" width="20" height="40" fill="#FFFFFF" />
          <rect x="40" width="20" height="40" fill="#CE2B37" />
        </g>
      );
    case "nazi_germany":
    case "third_reich":
    case "german_reich":
      // plain Reich colours (black-white-red bands), deliberately no party symbols
      return (
        <g>
          <rect width="60" height="14" fill="#1A1A1A" />
          <rect y="13" width="60" height="14" fill="#FFFFFF" />
          <rect y="26" width="60" height="14" fill="#C8102E" />
          <rect x="1" y="1" width="58" height="38" fill="none" stroke="#9A9A9A" strokeWidth="2" />
        </g>
      );
    case "japan":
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
