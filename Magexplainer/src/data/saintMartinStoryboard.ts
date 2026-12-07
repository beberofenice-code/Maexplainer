import { PolygonOverlayConfig, StoryboardConfig } from "../types/scene";
import { THEME } from "../styles/theme";
import {
  AMSTERDAM_TO_ISLAND_ARC,
  BORDER_LINE,
  DUTCH_WALKER_PATH,
  FRENCH_WALKER_PATH,
  ISLAND_POLYGON,
  LAGOON_BORDER_LINE,
  LAND_BORDER_LINE,
  PARIS_TO_ISLAND_ARC,
  PLACES,
  SAINT_MARTIN_FR_POLYGON,
  SINT_MAARTEN_NL_POLYGON,
} from "./saintMartinGeo";

const FPS = 30;
const s = (seconds: number) => Math.round(seconds * FPS);

const FR = THEME.colors.france;
const NL = THEME.colors.sintMaarten;

/**
 * The engine draws `coordinates` as ONE polygon (ring 0 = outer, others = holes).
 * Our shapes are multi-part (main island + Terres Basses / Lowlands), so emit one
 * overlay per ring.
 */
const splitParts = (p: PolygonOverlayConfig): PolygonOverlayConfig[] =>
  p.coordinates.map((ring, i) => ({ ...p, id: `${p.id}-${i}`, coordinates: [ring] }));

/**
 * "The Island Shared by Two Countries – Saint Martin" (62 s @ 30 fps).
 *
 * Beats:
 *  1. Hook: one Caribbean island, two countries (France north / Netherlands south).
 *  2. Both owners are in Europe, ~6,700 km across the Atlantic.
 *  3. 1648 Treaty of Concordia + the wine-vs-gin walking legend; 53 km² vs 34 km².
 *  4. A ~10 km open border: no passport control, just a monument; it even crosses a lagoon.
 *  5. Payoff: the French side is in the EU, the Dutch side is not — one step and you leave the EU.
 */
export const SAINT_MARTIN_STORYBOARD: StoryboardConfig = {
  id: "SaintMartinTwoCountries",
  title: "The Island Shared by Two Countries – Saint Martin",
  fps: FPS,
  width: 1080,
  height: 1920,
  durationInFrames: s(62),

  cameraKeyframes: [
    // Beat 1: Hook (0:00 - 0:09.5)
    { frame: s(0), center: [-64.6, 17.6], zoom: 4.7, pitch: 12, bearing: 0, basemap: "satellite" },
    { frame: s(2.8), center: [-63.075, 18.065], zoom: 11.6, pitch: 14, bearing: -3, basemap: "satellite" },
    { frame: s(3.8), center: [-63.072, 18.063], zoom: 11.9, pitch: 0, bearing: 0, basemap: "dark", easing: "easeOutQuart" },
    { frame: s(9.3), center: [-63.07, 18.062], zoom: 11.98, pitch: 0, bearing: 0, basemap: "dark" },

    // Beat 2: Europe is far away (0:09.5 - 0:19.5)
    { frame: s(12.0), center: [-29.5, 36.3], zoom: 2.78, pitch: 0, bearing: 0, basemap: "dark" },
    { frame: s(19.2), center: [-29.0, 36.5], zoom: 2.85, pitch: 0, bearing: 0, basemap: "dark" },

    // Beat 3: 1648 treaty + walking legend (0:19.5 - 0:37)
    { frame: s(22.3), center: [-63.072, 18.063], zoom: 11.9, pitch: 0, bearing: 0, basemap: "dark" },
    { frame: s(29.0), center: [-63.071, 18.062], zoom: 11.94, pitch: 0, bearing: 0, basemap: "dark" },
    { frame: s(37.0), center: [-63.068, 18.06], zoom: 12.05, pitch: 0, bearing: 0, basemap: "dark" },

    // Beat 4: Open border, monument, lagoon (0:37 - 0:50.3)
    { frame: s(39.8), center: [-63.067, 18.059], zoom: 12.1, pitch: 0, bearing: 0, basemap: "dark" },
    { frame: s(42.3), center: PLACES.borderMonument, zoom: 16.3, pitch: 34, bearing: -8, basemap: "satellite" },
    { frame: s(46.8), center: [-63.0862, 18.0472], zoom: 16.6, pitch: 38, bearing: -3, basemap: "satellite" },
    { frame: s(48.8), center: [-63.109, 18.0465], zoom: 13.8, pitch: 0, bearing: 0, basemap: "satellite" },
    { frame: s(50.3), center: [-63.108, 18.0465], zoom: 13.9, pitch: 0, bearing: 0, basemap: "satellite" },

    // Beat 5: One step and you leave the EU (0:50.3 - 1:02)
    { frame: s(53.0), center: PLACES.borderMonument, zoom: 16.8, pitch: 40, bearing: 0, basemap: "satellite" },
    { frame: s(62.0), center: PLACES.borderMonument, zoom: 17.4, pitch: 46, bearing: 5, basemap: "satellite", easing: "linear" },
  ],

  polygons: ([
    // Hook: the whole island glows on satellite
    {
      id: "island-glow",
      startFrame: s(1.2),
      endFrame: s(3.5),
      fillColor: THEME.colors.accentYellow,
      fillOpacity: 0.18,
      strokeColor: "#FFFFFF",
      strokeWidth: 4,
      glowColor: THEME.colors.accentYellow,
      coordinates: ISLAND_POLYGON,
    },
    // Hatched halves on the dark map
    {
      id: "fr-hatch",
      startFrame: s(3.9),
      endFrame: s(9.7),
      fillColor: FR,
      fillOpacity: 0.88,
      strokeColor: THEME.colors.franceStroke,
      strokeWidth: 4,
      hatched: true,
      coordinates: SAINT_MARTIN_FR_POLYGON,
    },
    {
      id: "nl-hatch",
      startFrame: s(5.6),
      endFrame: s(9.7),
      fillColor: NL,
      fillOpacity: 0.88,
      strokeColor: THEME.colors.sintMaartenStroke,
      strokeWidth: 4,
      hatched: true,
      coordinates: SINT_MAARTEN_NL_POLYGON,
    },
    // Area reveal after the legend
    {
      id: "fr-tint-area",
      startFrame: s(34.0),
      endFrame: s(37.2),
      fillColor: FR,
      fillOpacity: 0.85,
      hatched: true,
      strokeColor: "#FFFFFF",
      strokeWidth: 3,
      coordinates: SAINT_MARTIN_FR_POLYGON,
    },
    {
      id: "nl-tint-area",
      startFrame: s(34.0),
      endFrame: s(37.2),
      fillColor: NL,
      fillOpacity: 0.85,
      hatched: true,
      strokeColor: "#FFFFFF",
      strokeWidth: 3,
      coordinates: SINT_MAARTEN_NL_POLYGON,
    },
    // Street-level halves at the monument / EU finale
    {
      id: "fr-tint-monument",
      startFrame: s(44.4),
      endFrame: s(47.4),
      fillColor: FR,
      fillOpacity: 0.32,
      strokeWidth: 0,
      coordinates: SAINT_MARTIN_FR_POLYGON,
    },
    {
      id: "nl-tint-monument",
      startFrame: s(44.4),
      endFrame: s(47.4),
      fillColor: NL,
      fillOpacity: 0.32,
      strokeWidth: 0,
      coordinates: SINT_MAARTEN_NL_POLYGON,
    },
    {
      id: "fr-tint-eu",
      startFrame: s(52.2),
      endFrame: s(62),
      fillColor: THEME.colors.euBlue,
      fillOpacity: 0.42,
      strokeWidth: 0,
      coordinates: SAINT_MARTIN_FR_POLYGON,
    },
    {
      id: "nl-tint-eu",
      startFrame: s(54.6),
      endFrame: s(62),
      fillColor: NL,
      fillOpacity: 0.38,
      strokeWidth: 0,
      coordinates: SINT_MAARTEN_NL_POLYGON,
    },
  ] as PolygonOverlayConfig[]).flatMap(splitParts),

  lines: [
    // Beat 2: arcs from Europe
    {
      id: "arc-paris",
      startFrame: s(12.0),
      endFrame: s(19.6),
      color: "#FFFFFF",
      glowColor: FR,
      width: 5,
      drawRange: [s(12.0), s(14.0)],
      coordinates: PARIS_TO_ISLAND_ARC,
    },
    {
      id: "arc-amsterdam",
      startFrame: s(12.6),
      endFrame: s(19.6),
      color: "#FFFFFF",
      glowColor: NL,
      width: 5,
      drawRange: [s(12.6), s(14.6)],
      coordinates: AMSTERDAM_TO_ISLAND_ARC,
    },
    // Beat 3: treaty line draws across the island
    {
      id: "treaty-border",
      startFrame: s(25.0),
      endFrame: s(37.2),
      color: "#FFFFFF",
      glowColor: THEME.colors.accentYellow,
      width: 5,
      drawRange: [s(25.0), s(26.8)],
      coordinates: BORDER_LINE,
    },
    // Legend: the two walkers circle the coast from Oyster Pond
    {
      id: "walk-fr",
      startFrame: s(29.4),
      endFrame: s(34.2),
      color: "#93C5FD",
      glowColor: FR,
      width: 7,
      drawRange: [s(29.4), s(32.6)],
      coordinates: FRENCH_WALKER_PATH,
    },
    {
      id: "walk-nl",
      startFrame: s(29.4),
      endFrame: s(34.2),
      color: "#FDBA74",
      glowColor: NL,
      width: 7,
      drawRange: [s(29.4), s(33.4)],
      coordinates: DUTCH_WALKER_PATH,
    },
    // Beat 4: today's ~10 km land border
    {
      id: "land-border-glow",
      startFrame: s(37.0),
      endFrame: s(47.6),
      color: "#FFFFFF",
      glowColor: THEME.colors.accentYellow,
      width: 7,
      coordinates: LAND_BORDER_LINE,
    },
    {
      id: "lagoon-border",
      startFrame: s(47.2),
      endFrame: s(50.4),
      color: THEME.colors.accentYellow,
      width: 7,
      dashed: true,
      coordinates: LAGOON_BORDER_LINE,
    },
    // Beat 5: the line you step over
    {
      id: "eu-border",
      startFrame: s(50.3),
      endFrame: s(62),
      color: "#FFFFFF",
      glowColor: THEME.colors.accentYellow,
      width: 9,
      coordinates: LAND_BORDER_LINE,
    },
  ],

  beacons: [
    { id: "island-beacon", lngLat: PLACES.island, startFrame: s(10.8), endFrame: s(19.6), color: THEME.colors.accentYellow, radius: 12 },
    { id: "paris-beacon", lngLat: PLACES.paris, startFrame: s(11.6), endFrame: s(19.6), color: FR, radius: 10 },
    { id: "amsterdam-beacon", lngLat: PLACES.amsterdam, startFrame: s(12.2), endFrame: s(19.6), color: NL, radius: 10 },
    { id: "oyster-start", lngLat: PLACES.oysterPond, startFrame: s(27.6), endFrame: s(30.6), color: "#FFFFFF", radius: 12 },
    { id: "monument-beacon", lngLat: PLACES.borderMonument, startFrame: s(42.4), endFrame: s(44.6), color: THEME.colors.accentYellow, radius: 12 },
  ],

  callouts: [
    // Beat 1
    { id: "hook-two", kind: "hookBanner", startFrame: s(1.6), endFrame: s(3.6), xPct: 50, yPct: 24, accentWord: "TWO", text: "countries" },
    { id: "hook-arrow", kind: "curvedArrow", startFrame: s(1.7), endFrame: s(3.6), xPct: 56, yPct: 35, color: "#FFFFFF" },
    { id: "lbl-france", kind: "countryLabel", startFrame: s(4.1), endFrame: s(9.7), xPct: 58, yPct: 39, text: "FRANCE", scale: 0.85 },
    { id: "flag-fr", kind: "flag", startFrame: s(4.5), endFrame: s(9.7), xPct: 50, yPct: 24, flagCode: "FR", rotationDeg: -6 },
    { id: "lbl-netherlands", kind: "countryLabel", startFrame: s(5.7), endFrame: s(9.7), xPct: 57, yPct: 61, text: "NETHERLANDS", scale: 0.72 },
    { id: "flag-nl", kind: "flag", startFrame: s(6.0), endFrame: s(9.7), xPct: 50, yPct: 71, flagCode: "NL", rotationDeg: 6 },
    { id: "lbl-saint-martin", kind: "countryLabel", startFrame: s(7.4), endFrame: s(9.7), xPct: 58, yPct: 43, text: "Saint-Martin", scale: 0.5, color: "#DBEAFE" },
    { id: "lbl-sint-maarten", kind: "countryLabel", startFrame: s(7.6), endFrame: s(9.7), xPct: 57, yPct: 64.5, text: "Sint Maarten", scale: 0.5, color: "#FFEDD5" },

    // Beat 2
    { id: "lbl-europe", kind: "countryLabel", startFrame: s(11.4), endFrame: s(19.6), xPct: 80, yPct: 31, text: "EUROPE", scale: 0.62 },
    { id: "flag-fr-paris", kind: "flag", startFrame: s(12.0), endFrame: s(19.6), xPct: 75, yPct: 49, flagCode: "FR", rotationDeg: -5, scale: 0.7 },
    { id: "flag-nl-ams", kind: "flag", startFrame: s(12.6), endFrame: s(19.6), xPct: 89, yPct: 45, flagCode: "NL", rotationDeg: 6, scale: 0.7 },
    { id: "pin-island-atlantic", kind: "pinLabel", startFrame: s(11.0), endFrame: s(16.4), xPct: 19, yPct: 58.7, text: "Saint Martin", scale: 0.8 },
    { id: "dist-atlantic", kind: "distanceBadge", startFrame: s(13.4), endFrame: s(19.6), xPct: 48, yPct: 41, text: "6,700 km", subtext: "(4,200 mi)", color: "#FFFFFF", rotationDeg: -20 },
    { id: "lbl-atlantic", kind: "countryLabel", startFrame: s(14.4), endFrame: s(19.6), xPct: 46, yPct: 57, text: "Atlantic Ocean", scale: 0.55, color: "#BAE6FD" },
    { id: "qmarks-why", kind: "questionMarks", startFrame: s(16.6), endFrame: s(19.6), xPct: 24, yPct: 67 },

    // Beat 3
    { id: "hook-1648", kind: "hookBanner", startFrame: s(20.4), endFrame: s(25.0), xPct: 50, yPct: 22, accentWord: "1648", text: "Treaty of Concordia" },
    { id: "pin-start", kind: "pinLabel", startFrame: s(27.6), endFrame: s(30.4), xPct: 76.5, yPct: 49.4, text: "Start", scale: 0.85 },
    { id: "lbl-wine", kind: "countryLabel", startFrame: s(31.6), endFrame: s(34.0), xPct: 50, yPct: 28, text: "WINE", scale: 0.8, color: "#BFDBFE" },
    { id: "lbl-gin", kind: "countryLabel", startFrame: s(32.2), endFrame: s(34.0), xPct: 50, yPct: 66, text: "GIN", scale: 0.8, color: "#FED7AA" },
    { id: "area-fr", kind: "distanceBadge", startFrame: s(34.2), endFrame: s(37.2), xPct: 59, yPct: 41.5, text: "53 km²", subtext: "(20 sq mi)", color: "#FFFFFF" },
    { id: "area-nl", kind: "distanceBadge", startFrame: s(34.6), endFrame: s(37.2), xPct: 58, yPct: 59, text: "34 km²", subtext: "(13 sq mi)", color: "#FFFFFF" },

    // Beat 4
    { id: "dist-border", kind: "distanceBadge", startFrame: s(37.4), endFrame: s(40.0), xPct: 58, yPct: 46, text: "10.2 km", subtext: "(6.3 mi)", rotationDeg: 8 },
    { id: "hook-no-passport", kind: "hookBanner", startFrame: s(39.8), endFrame: s(42.2), xPct: 50, yPct: 22, accentWord: "NO", text: "passports" },
    { id: "pin-monument", kind: "pinLabel", startFrame: s(42.4), endFrame: s(44.6), xPct: 50, yPct: 47.5, text: "Border Monument" },
    { id: "flag-fr-monument", kind: "flag", startFrame: s(44.6), endFrame: s(47.4), xPct: 50, yPct: 30, flagCode: "FR", rotationDeg: -6 },
    { id: "flag-nl-monument", kind: "flag", startFrame: s(44.8), endFrame: s(47.4), xPct: 50, yPct: 68, flagCode: "NL", rotationDeg: 6 },
    { id: "pin-lagoon", kind: "pinLabel", startFrame: s(47.8), endFrame: s(50.3), xPct: 52, yPct: 45, text: "Simpson Bay Lagoon", scale: 0.85 },

    // Beat 5
    { id: "flag-eu", kind: "flag", startFrame: s(52.2), endFrame: s(62), xPct: 50, yPct: 22, flagCode: "EU" },
    { id: "lbl-in-eu", kind: "countryLabel", startFrame: s(52.4), endFrame: s(62), xPct: 50, yPct: 31, text: "IN the EU", scale: 0.85 },
    { id: "lbl-not-eu", kind: "countryLabel", startFrame: s(54.6), endFrame: s(62), xPct: 50, yPct: 66, text: "NOT in the EU", scale: 0.85, color: "#FED7AA" },
    { id: "cur-euro", kind: "populationBadge", startFrame: s(56.8), endFrame: s(59.2), xPct: 50, yPct: 38, text: "€  Euro" },
    { id: "cur-guilder", kind: "populationBadge", startFrame: s(57.2), endFrame: s(59.2), xPct: 50, yPct: 59, text: "ƒ  Guilder" },
    { id: "hook-one-step", kind: "hookBanner", startFrame: s(59.2), endFrame: s(62), xPct: 50, yPct: 45, accentWord: "ONE STEP", text: "" },
  ],

  captions: [
    { startFrame: s(0.0), endFrame: s(1.6), text: "This tiny Caribbean island" },
    { startFrame: s(1.6), endFrame: s(3.5), text: "is split between TWO countries." },
    { startFrame: s(3.5), endFrame: s(5.6), text: "The north belongs to France," },
    { startFrame: s(5.6), endFrame: s(7.4), text: "the south to the Netherlands." },
    { startFrame: s(7.4), endFrame: s(9.5), text: "Saint-Martin and Sint Maarten." },
    { startFrame: s(9.5), endFrame: s(11.8), text: "Both countries are in Europe," },
    { startFrame: s(11.8), endFrame: s(14.4), text: "more than 6,700 km away" },
    { startFrame: s(14.4), endFrame: s(16.6), text: "across the Atlantic Ocean." },
    { startFrame: s(16.6), endFrame: s(19.5), text: "So how did they end up sharing one island?" },
    { startFrame: s(19.5), endFrame: s(22.3), text: "In 1648, the French and the Dutch" },
    { startFrame: s(22.3), endFrame: s(25.0), text: "signed the Treaty of Concordia" },
    { startFrame: s(25.0), endFrame: s(27.4), text: "and drew a line across the island." },
    { startFrame: s(27.4), endFrame: s(29.6), text: "Legend says a Frenchman and a Dutchman" },
    { startFrame: s(29.6), endFrame: s(31.8), text: "walked the coast in opposite directions." },
    { startFrame: s(31.8), endFrame: s(34.0), text: "The Frenchman drank wine, the Dutchman gin…" },
    { startFrame: s(34.0), endFrame: s(37.0), text: "and France ended up with the bigger half!" },
    { startFrame: s(37.0), endFrame: s(39.7), text: "Today the border is about 10 km long," },
    { startFrame: s(39.7), endFrame: s(42.2), text: "and there's no passport control at all." },
    { startFrame: s(42.2), endFrame: s(44.6), text: "Just a small monument by the road," },
    { startFrame: s(44.6), endFrame: s(47.4), text: "and you're already in another country." },
    { startFrame: s(47.4), endFrame: s(50.3), text: "The line even cuts through a lagoon." },
    { startFrame: s(50.3), endFrame: s(52.2), text: "But here's the strangest part:" },
    { startFrame: s(52.2), endFrame: s(54.6), text: "the French side is in the European Union…" },
    { startFrame: s(54.6), endFrame: s(56.8), text: "the Dutch side is not." },
    { startFrame: s(56.8), endFrame: s(59.2), text: "Euros on one side, guilders on the other." },
    { startFrame: s(59.2), endFrame: s(62.0), text: "One step, and you leave the EU." },
  ],

  audio: {
    narration: { src: "audio/narration.mp3", startFrame: 0, volume: 1 },
    bgm: { src: "audio/bgm.mp3", startFrame: 0, volume: 0.18 },
    sfx: [
      { src: "audio/sfx/whoosh.mp3", startFrame: s(1.0), volume: 0.5 },
      { src: "audio/sfx/pop.mp3", startFrame: s(4.1), volume: 0.55 },
      { src: "audio/sfx/whoosh.mp3", startFrame: s(9.8), volume: 0.5 },
      { src: "audio/sfx/whoosh.mp3", startFrame: s(19.8), volume: 0.5 },
      { src: "audio/sfx/pop.mp3", startFrame: s(34.2), volume: 0.55 },
      { src: "audio/sfx/whoosh.mp3", startFrame: s(40.0), volume: 0.5 },
      { src: "audio/sfx/pop.mp3", startFrame: s(59.2), volume: 0.55 },
    ],
  },
};
