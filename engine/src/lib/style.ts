import type { StyleSpec } from "../types";

/** Mode palettes (mirrors references/style-presets.json -> mode_palettes). */
export const MODE_PALETTES: Record<string, Record<string, string>> = {
  parchment: { ocean: "#7D93A1", ocean_deep: "#6A8293", land: "#C9B99B", border: "#7A6548", ink: "#3B2F22", paper: "#E8DCC0", halo: "#EFE4CC" },
  strategy_hud: { ocean: "#1E3448", ocean_deep: "#152636", land: "#5C6B57", border: "#1A2026", ui: "#1C1A17", ui_edge: "#B08D57", text: "#F3E9D2" },
  dark_tactical: { background: "#060B14", land: "#0F1B2B", border: "#1F3A55", grid: "#0E2A3F", glow: "#35D0FF", text: "#BFEFFF", alert: "#FF3B3B" },
  blueprint: {
    ground: "#034587", ground_light: "#0A5DAA", ground_deep: "#022F63", grid: "#1A6FC0", grid_minor: "#0E5AA3", line: "#E4F0F5",
    orange: "#EB932A", danger: "#DA1A1C", good: "#1BB85F", male: "#379EF2", female: "#B28CE0", yellow: "#FFD23F",
  },
};

export const DEFAULT_STYLE: StyleSpec = {
  story_style: "modern-geography",
  fonts: { title: "Montserrat", body: "Montserrat", era: "Montserrat", ui: "Montserrat" },
  accent: "#FFE600",
  subtitle_case: "upper",
  mode_palettes: MODE_PALETTES,
};

export const fontStack = (family: string) => `'${family}', 'Montserrat', 'Inter', 'DejaVu Sans', sans-serif`;
export const serifStack = (family: string) => `'${family}', 'Cinzel', 'Trajan Pro', 'Georgia', 'DejaVu Serif', serif`;

export const palette = (style: StyleSpec, mode: string) => ({ ...MODE_PALETTES[mode], ...(style.mode_palettes?.[mode] ?? {}) });
