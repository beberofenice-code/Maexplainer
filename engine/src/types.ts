/**
 * Storyboard schema shared by the Python pipeline (fetch_geo_and_tiles.py,
 * sound_engine.py, qa_check.py) and this Remotion engine.
 * See .claude/skills/map-explainer-pro/references/storyboard-schema.md
 */

export type LngLat = [number, number];
export type Pct = [number, number];
export type Easing = "linear" | "easeInOutCubic" | "easeOutQuart" | "easeInOutQuart" | "easeOutBack";

/** Any timed thing can be placed by seconds-from-scene-start (`t`) or by a narration word. */
export interface TimeSpec {
  t?: number;
  at_word?: string;
  occurrence?: number;
  offset?: number;
}

export interface EndSpec {
  until_t?: number;
  until_word?: string;
  until_occurrence?: number;
  until_offset?: number;
  duration?: number;
}

export interface CameraKeyframe extends TimeSpec {
  center: LngLat;
  zoom: number;
  pitch?: number;
  bearing?: number;
  easing?: Easing;
}

export type LayerStyle =
  | "parchment" // parchment: flat flag fill + double ink border
  | "game" // strategy_hud: flat saturated fill + thin dark border
  | "tactical" // dark_tactical: translucent fill + glowing edge
  | "tint" // satellite: locked 0.55 RGBA tint + white border + glow
  | "outline" // border only
  | "highlight" // yellow highlight glow border + tint
  | "hatch" // dark_cutaway: lifted diagonal white-hatched polygon
  | "flat" // solid locked fill
  | "silhouette" // mystery dark silhouette with dashed outline
  | "line"; // line feature (borders, routes)

export interface LayerSpec extends TimeSpec, EndSpec {
  feature: string;
  style?: LayerStyle;
  color?: string; // color key or hex override
  opacity?: number;
  lift?: number; // px lift for hatch style
  glow?: boolean;
  width?: number;
}

export interface ElementBase extends TimeSpec, EndSpec {
  type: string;
  id?: string;
  sfx?: string | null;
  color?: string;
}

export type ElementSpec = ElementBase & Record<string, any>;

export interface SfxCue extends TimeSpec {
  name: string;
  gain_db?: number;
}

/**
 * Map / stage modes.
 *  satellite      Esri imagery + 0.55 flag tints              (all styles)
 *  dark_cutaway   dark land, lifted hatched polygons          (modern-geography)
 *  parchment      sepia vintage map, ink borders              (history-comedy)
 *  strategy_hud   grand-strategy game map + HUD chrome         (history-comedy)
 *  dark_tactical  navy tactical map, cyan grid, glowing edges  (geopolitics-modern)
 *  cutaway        2.5D illustrated parallax scene, no map     (history-comedy; see SceneCutaway)
 *  blueprint      engineering blueprint canvas (#0F52A8 grid)  (science-blueprint; see components/science)
 */
export type MapMode = "satellite" | "dark_cutaway" | "parchment" | "strategy_hud" | "dark_tactical" | "cutaway" | "blueprint";

/** science-blueprint: options for `mode: "blueprint"` scenes (all optional). */
export interface BlueprintSpec {
  /** also draw the map plane (context outlines, layers, plane elements) over the blueprint grid */
  map?: boolean;
  /** iris centre for blueprint <-> map transitions, % of frame */
  origin_pct?: [number, number];
  /** iris duration in seconds (default 0.7) */
  iris_s?: number;
  /** small title block in the corner, e.g. "FIG. 02 — SPECIMEN" */
  label?: string;
  /** grid zoom factor (1 = 200 px major cells) */
  grid_zoom?: number;
  /** underlay used while the iris opens: "satellite" (default, tiles are cached for it) or "none" */
  underlay?: "satellite" | "none";
}

export interface CutawaySpec {
  backdrop: "battlefield" | "village" | "court" | "parliament" | "fleet";
  /** stage width in screens; characters pick a `panel` (0-based) */
  panels?: number;
  /** whip-pans between panels: [{ at_word: "French", panel: 1, duration_s: 0.35 }] */
  pans?: (TimeSpec & { panel: number; duration_s?: number })[];
  start_panel?: number;
  time_of_day?: "day" | "dusk" | "night";
  /** parallax drift in px/s for the whole stage (slow "camera breathing") */
  drift?: number;
}

export interface SceneSpec {
  id: string;
  mode: MapMode;
  /** optional hard cuts between modes inside a scene, e.g. [{ at_word: "Peñón", mode: "satellite" }] */
  mode_at?: (TimeSpec & { mode: MapMode })[];
  cutaway?: CutawaySpec;
  blueprint?: BlueprintSpec;
  /** how this scene enters: dip (default) | whip_pan | cut | fire_burn | blueprint_zoom (science-blueprint iris) */
  transition?: "dip" | "whip_pan" | "cut" | "fire_burn" | "blueprint_zoom";
  /** short character lines inside the narration, voiced with pitch variation by sound_engine.py */
  dialogue?: { text: string; speaker?: string; pitch?: number; gain_db?: number }[];
  narration: string;
  min_duration_s?: number;
  tail_s?: number;
  camera: CameraKeyframe[];
  layers?: LayerSpec[];
  elements?: ElementSpec[];
  sfx?: SfxCue[];
  show_context_borders?: boolean;
  transition_sfx?: string | null;
}

export interface FeatureSpec {
  id: string;
  source: "natural_earth" | "osm" | "nominatim" | "ne_boundary" | "inline";
  /** country / empire key from flag-colors-world.json (historical regions on modern geometry) */
  country?: string;
  /** clip an inline / rough polygon to these NE ADM0 codes' land (historical regions) */
  clip_to?: string[];
  adm0_a3?: string;
  osm?: string;
  nominatim?: string;
  between?: [string, string];
  parent?: string;
  color?: string;
  type?: "Polygon" | "MultiPolygon" | "LineString" | "MultiLineString";
  coordinates?: any;
  fallback_coordinates?: any;
}

export interface Storyboard {
  schema_version: number;
  meta: {
    slug: string;
    title: string;
    fps: number;
    width: number;
    height: number;
    lufs?: number;
    max_tile_zoom?: number;
    voice?: Record<string, any>;
    music?: Record<string, any>;
    subtitles?: { max_words?: number; y_pct?: number };
    /** modern-geography | history-comedy | geopolitics-modern | science-blueprint (references/style-presets.json) */
    story_style?: string;
    colors?: Record<string, any>;
  };
  geo: { context?: string[]; features: FeatureSpec[] };
  scenes: SceneSpec[];
}

export interface Word {
  word: string;
  start: number;
  end: number;
  scene: string;
  /** set by sound_engine.py for words inside a scene.dialogue line */
  style?: "line";
  speaker?: string;
  /** palette key used to tint the italic dialogue subtitle */
  speaker_country?: string;
  pitch?: number;
}

export interface SceneTiming {
  id: string;
  start: number;
  end: number;
  vo_start?: number;
  vo_end?: number;
}

export interface Timestamps {
  fps: number;
  total_s: number;
  provider?: string;
  scenes: SceneTiming[];
  words: Word[];
}

export interface ColorEntry {
  name?: string;
  /** [primary, secondary, accent, stroke] from flag-colors-world.json */
  flag?: string[];
  stroke?: string;
  fill: string;
  tint?: string;
  border?: string;
  glow?: string;
  parent?: string;
}

export interface CountryColors {
  defaults: {
    tint_opacity: number;
    border: string;
    glow: string;
    dark_cutaway: { background: string; land: string; border: string; hatch: string; silhouette: string };
  };
  countries: Record<string, ColorEntry>;
  territories: Record<string, ColorEntry & { parent: string }>;
  overlays: Record<string, ColorEntry>;
  sovereign_codes?: Record<string, string>;
}

/** assets/style.json — the resolved story_style preset (written by fetch_geo_and_tiles.py). */
export interface StyleSpec {
  story_style: string;
  fonts: { title: string; body: string; era: string; ui: string; files?: { family: string; weight: number; file: string }[] };
  accent: string;
  subtitle_case?: "upper" | "none";
  /** default scene entrance for this story style */
  transition?: "dip" | "whip_pan" | "cut" | "fire_burn" | "blueprint_zoom";
  mode_palettes?: Record<string, Record<string, string>>;
}

export interface GeoFeature {
  type: "Feature";
  properties: { id: string; role: "feature" | "context"; adm0_a3?: string; color_key?: string; name?: string };
  geometry: { type: string; coordinates: any };
}

export interface ProjectData {
  storyboard: Storyboard;
  timestamps: Timestamps;
}
