import { CalloutItem, PolygonOverlayConfig, StoryboardConfig } from "../types/scene";
import { THEME } from "../styles/theme";
import {
  BAARLE_BELGIAN_OTHER_PARCELS,
  BAARLE_BELGIAN_PARCELS,
  BAARLE_BORDER_LINES,
  BAARLE_DUTCH_COUNTER_ENCLAVES,
  BELGIUM_MAINLAND_NEAR_BAARLE,
  BELGIUM_POLYGON,
  HOUSE_FREDERIK_BE_PART as HOUSE_BE_PART,
  HOUSE_FREDERIK_FOOTPRINT as HOUSE_FOOTPRINT,
  HOUSE_FREDERIK_NL_PART as HOUSE_NL_PART,
  HOUSE_FREDERIK_WALK as HOUSE_WALK,
  NETHERLANDS_POLYGON,
  NL_BE_BORDER_LINE,
} from "./baarleHouseGeo";

const FPS = 30;
const s = (seconds: number) => Math.round(seconds * FPS);

const NL = THEME.colors.nlBlue;
const BE = THEME.colors.beYellow;
const END = 55.0;

/** Center of the featured house (Frederikstraat, Baarle) */
const HOUSE_CENTER: [number, number] = [4.92751, 51.44845];
/** Map bearing that makes the border through the house run straight up the screen */
const HB = -41.4;

// ---------------------------------------------------------------------------
// Repeated overlays (built from the OSM parcel lists)
// ---------------------------------------------------------------------------

/** 22 Belgian enclaves pop in one after another while the counter runs. */
const POP_START = 13.65;
const POP_STEP = 0.075;
const belgianEnclavePops: PolygonOverlayConfig[] = BAARLE_BELGIAN_PARCELS.map((coordinates, i) => ({
  id: `be-enclave-${i}`,
  startFrame: s(POP_START + i * POP_STEP),
  endFrame: s(24.6),
  fillColor: BE,
  fillOpacity: 0.62,
  strokeColor: "#FFFFFF",
  strokeWidth: 2,
  glowColor: BE,
  coordinates,
}));

const belgianOtherParcels: PolygonOverlayConfig[] = BAARLE_BELGIAN_OTHER_PARCELS.map((coordinates, i) => ({
  id: `be-other-${i}`,
  startFrame: s(13.4),
  endFrame: s(24.6),
  fillColor: BE,
  fillOpacity: 0.5,
  strokeColor: "#FFFFFF",
  strokeWidth: 2,
  coordinates,
}));

/** 7 Dutch counter-enclaves inside the Belgian ones. */
const dutchCounterPops: PolygonOverlayConfig[] = BAARLE_DUTCH_COUNTER_ENCLAVES.map((coordinates, i) => ({
  id: `nl-counter-${i}`,
  startFrame: s(20.4 + i * 0.12),
  endFrame: s(24.6),
  fillColor: NL,
  fillOpacity: 0.78,
  strokeColor: "#FFFFFF",
  strokeWidth: 3,
  glowColor: THEME.colors.accentRed,
  coordinates,
}));

/** Dark-map "history" cut: hatched versions of the same patchwork. */
const hatchedPatchwork: PolygonOverlayConfig[] = [
  ...BAARLE_BELGIAN_PARCELS.map((coordinates, i) => ({
    id: `be-hatch-${i}`,
    startFrame: s(24.6),
    endFrame: s(36.7),
    fillColor: BE,
    fillOpacity: 0.9,
    strokeColor: THEME.colors.beYellowStroke,
    strokeWidth: 2,
    hatched: true,
    coordinates,
  })),
  ...BAARLE_BELGIAN_OTHER_PARCELS.map((coordinates, i) => ({
    id: `be-other-hatch-${i}`,
    startFrame: s(24.6),
    endFrame: s(36.7),
    fillColor: BE,
    fillOpacity: 0.9,
    strokeColor: THEME.colors.beYellowStroke,
    strokeWidth: 2,
    hatched: true,
    coordinates,
  })),
  ...BAARLE_DUTCH_COUNTER_ENCLAVES.map((coordinates, i) => ({
    id: `nl-counter-hatch-${i}`,
    startFrame: s(24.6),
    endFrame: s(36.7),
    fillColor: NL,
    fillOpacity: 0.92,
    strokeColor: THEME.colors.nlBlueStroke,
    strokeWidth: 2,
    hatched: true,
    coordinates,
  })),
];

const counterTo = (from: number, to: number, startSec: number, endSec: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => ({
    frame: s(startSec + ((endSec - startSec) * i) / Math.max(1, to - from)),
    value: from + i,
  }));

const streetBorderLines = BAARLE_BORDER_LINES.map((coordinates, i) => ({
  id: `street-border-${i}`,
  startFrame: s(37.2),
  endFrame: s(END),
  color: "#FFFFFF",
  glowColor: THEME.colors.accentYellow,
  width: 6,
  drawRange: [s(37.3), s(38.6)] as [number, number],
  coordinates,
}));

const hookBorderLines = BAARLE_BORDER_LINES.map((coordinates, i) => ({
  id: `hook-border-${i}`,
  startFrame: s(0),
  endFrame: s(6.2),
  color: "#FFFFFF",
  glowColor: THEME.colors.accentRed,
  width: 5,
  coordinates,
}));

const calloutsPop: CalloutItem[] = [];

export const BAARLE_HOUSE_STORYBOARD: StoryboardConfig = {
  id: "OneHouseTwoCountries",
  title: "The Border That Divides One House Between Two Countries",
  fps: FPS,
  width: 1080,
  height: 1920,
  durationInFrames: s(END),

  cameraKeyframes: [
    // Hook: a single house, sliced by the border (0:00 - 0:06)
    { frame: s(0), center: HOUSE_CENTER, zoom: 19.6, pitch: 24, bearing: HB + 14, basemap: "satellite" },
    { frame: s(2.6), center: HOUSE_CENTER, zoom: 20.2, pitch: 28, bearing: HB, basemap: "satellite" },
    { frame: s(5.9), center: HOUSE_CENTER, zoom: 20.35, pitch: 30, bearing: HB - 6, basemap: "satellite", easing: "linear" },

    // Netherlands vs Belgium overview (0:06 - 0:11.5)
    { frame: s(7.0), center: [4.9, 51.45], zoom: 6.05, pitch: 0, bearing: 0, basemap: "dark", easing: "easeOutQuart" },
    { frame: s(11.5), center: [4.95, 51.42], zoom: 6.2, pitch: 0, bearing: 0, basemap: "dark" },

    // Zoom into Baarle: 22 Belgian pieces (0:11.5 - 0:17.3)
    { frame: s(13.3), center: [4.915, 51.432], zoom: 12.35, pitch: 20, bearing: 0, basemap: "satellite", easing: "easeInOutQuart" },
    { frame: s(17.3), center: [4.917, 51.432], zoom: 12.55, pitch: 24, bearing: -3, basemap: "satellite" },

    // Enclaves inside enclaves (0:17.3 - 0:24.5)
    { frame: s(19.2), center: [4.9335, 51.4425], zoom: 14.6, pitch: 30, bearing: -6, basemap: "satellite" },
    { frame: s(24.4), center: [4.9335, 51.4428], zoom: 14.85, pitch: 32, bearing: -10, basemap: "satellite" },

    // History: dark stylised patchwork (0:24.5 - 0:36.6)
    { frame: s(25.3), center: [4.912, 51.427], zoom: 12.35, pitch: 0, bearing: 0, basemap: "dark", easing: "easeOutQuart" },
    { frame: s(36.4), center: [4.915, 51.428], zoom: 12.6, pitch: 0, bearing: 0, basemap: "dark", easing: "linear" },

    // Street level: the border runs through the streets (0:36.6 - 0:42.6)
    { frame: s(38.0), center: [4.9282, 51.4437], zoom: 17.3, pitch: 40, bearing: -18, basemap: "satellite", easing: "easeInOutQuart" },
    { frame: s(42.6), center: [4.928, 51.4441], zoom: 17.6, pitch: 44, bearing: -26, basemap: "satellite", easing: "linear" },

    // The house & the front-door rule (0:42.6 - 0:55)
    { frame: s(44.2), center: HOUSE_CENTER, zoom: 19.9, pitch: 36, bearing: HB + 4, basemap: "satellite" },
    { frame: s(48.0), center: HOUSE_CENTER, zoom: 20.0, pitch: 38, bearing: HB, basemap: "satellite", easing: "linear" },
    { frame: s(END), center: HOUSE_CENTER, zoom: 20.35, pitch: 40, bearing: HB + 6, basemap: "satellite", easing: "linear" },
  ],

  polygons: [
    // Hook: the house, split in two
    {
      id: "hook-house-nl",
      startFrame: s(0.4),
      endFrame: s(6.3),
      fillColor: NL,
      fillOpacity: 0.55,
      strokeColor: "#FFFFFF",
      strokeWidth: 3,
      coordinates: HOUSE_NL_PART,
    },
    {
      id: "hook-house-be",
      startFrame: s(0.9),
      endFrame: s(6.3),
      fillColor: BE,
      fillOpacity: 0.55,
      strokeColor: "#FFFFFF",
      strokeWidth: 3,
      coordinates: HOUSE_BE_PART,
    },

    // Country overview (dark, hatched)
    {
      id: "nl-hatch",
      startFrame: s(6.5),
      endFrame: s(12.4),
      fillColor: NL,
      fillOpacity: 0.88,
      strokeColor: THEME.colors.nlBlueStroke,
      strokeWidth: 3,
      hatched: true,
      coordinates: NETHERLANDS_POLYGON,
    },
    {
      id: "be-hatch",
      startFrame: s(7.9),
      endFrame: s(12.4),
      fillColor: BE,
      fillOpacity: 0.85,
      strokeColor: THEME.colors.beYellowStroke,
      strokeWidth: 3,
      hatched: true,
      coordinates: BELGIUM_POLYGON,
    },

    // Baarle: mainland Belgium for context, Belgian pieces, then Dutch pieces inside them
    {
      id: "be-mainland-sat",
      startFrame: s(12.8),
      endFrame: s(24.6),
      fillColor: BE,
      fillOpacity: 0.3,
      strokeColor: "#FFFFFF",
      strokeWidth: 3,
      coordinates: BELGIUM_MAINLAND_NEAR_BAARLE,
    },
    {
      id: "be-mainland-dark",
      startFrame: s(24.6),
      endFrame: s(36.7),
      fillColor: BE,
      fillOpacity: 0.32,
      strokeColor: THEME.colors.beYellowStroke,
      strokeWidth: 3,
      coordinates: BELGIUM_MAINLAND_NEAR_BAARLE,
    },
    ...belgianOtherParcels,
    ...belgianEnclavePops,
    ...dutchCounterPops,

    // History cut
    ...hatchedPatchwork,

    // The house again (final beat)
    {
      id: "house-nl-final",
      startFrame: s(43.4),
      endFrame: s(END),
      fillColor: NL,
      fillOpacity: 0.55,
      strokeColor: "#FFFFFF",
      strokeWidth: 3,
      coordinates: HOUSE_NL_PART,
    },
    {
      id: "house-be-final",
      startFrame: s(43.6),
      endFrame: s(50.4),
      fillColor: BE,
      fillOpacity: 0.55,
      strokeColor: "#FFFFFF",
      strokeWidth: 3,
      coordinates: HOUSE_BE_PART,
    },
    {
      id: "house-whole-nl",
      startFrame: s(50.4),
      endFrame: s(END),
      fillColor: NL,
      fillOpacity: 0.6,
      strokeColor: "#FFFFFF",
      strokeWidth: 4,
      glowColor: THEME.colors.accentYellow,
      coordinates: HOUSE_FOOTPRINT,
    },
  ],

  lines: [
    ...hookBorderLines,
    {
      id: "hook-walk",
      startFrame: s(2.9),
      endFrame: s(6.2),
      color: THEME.colors.accentYellow,
      width: 7,
      dashed: true,
      drawRange: [s(2.9), s(4.8)],
      coordinates: HOUSE_WALK,
    },
    {
      id: "nl-be-border-glow",
      startFrame: s(9.5),
      endFrame: s(12.4),
      color: "#FFFFFF",
      glowColor: THEME.colors.accentRed,
      width: 5,
      drawRange: [s(9.5), s(10.7)],
      coordinates: NL_BE_BORDER_LINE,
    },
    ...streetBorderLines,
  ],

  beacons: [
    { id: "baarle-beacon", lngLat: [4.93, 51.442], startFrame: s(11.4), endFrame: s(13.4), color: THEME.colors.accentRed, radius: 11 },
  ],

  callouts: [
    // Hook
    { id: "hook-banner", kind: "hookBanner", startFrame: s(0.2), endFrame: s(2.6), xPct: 50, yPct: 20, accentWord: "ONE", text: "house", subtext: "TWO countries" },
    { id: "hook-arrow", kind: "curvedArrow", startFrame: s(0.5), endFrame: s(2.6), xPct: 60, yPct: 33, color: "#FFFFFF" },
    { id: "hook-flag-nl", kind: "flag", startFrame: s(1.1), endFrame: s(6.1), xPct: 24, yPct: 30, flagCode: "NL", rotationDeg: -8 },
    { id: "hook-flag-be", kind: "flag", startFrame: s(1.5), endFrame: s(6.1), xPct: 76, yPct: 30, flagCode: "BE", rotationDeg: 8 },
    { id: "hook-crossed", kind: "countryLabel", startFrame: s(4.6), endFrame: s(6.1), xPct: 50, yPct: 66, text: "NL → BE", scale: 0.85, color: THEME.colors.accentYellow },

    // Country overview
    { id: "lbl-nl", kind: "countryLabel", startFrame: s(6.9), endFrame: s(11.4), xPct: 54, yPct: 36, text: "NETHERLANDS", scale: 0.8 },
    { id: "lbl-be", kind: "countryLabel", startFrame: s(8.7), endFrame: s(11.4), xPct: 42, yPct: 61, text: "BELGIUM", scale: 0.85 },
    { id: "flag-nl-overview", kind: "flag", startFrame: s(7.0), endFrame: s(11.4), xPct: 78, yPct: 22, flagCode: "NL", rotationDeg: 6 },
    { id: "flag-be-overview", kind: "flag", startFrame: s(8.8), endFrame: s(11.4), xPct: 80, yPct: 60, flagCode: "BE", rotationDeg: -6 },

    // Baarle
    { id: "pin-baarle", kind: "pinLabel", startFrame: s(12.6), endFrame: s(14.3), xPct: 58, yPct: 41, text: "Baarle" },
    {
      id: "be-counter",
      kind: "counter",
      startFrame: s(13.65),
      endFrame: s(17.2),
      xPct: 50,
      yPct: 19,
      color: BE,
      counterSteps: counterTo(1, 22, 13.65, 13.65 + 21 * POP_STEP),
    },
    { id: "be-counter-lbl", kind: "countryLabel", startFrame: s(14.4), endFrame: s(17.2), xPct: 50, yPct: 26, text: "pieces of BELGIUM", scale: 0.62, color: BE },
    { id: "lbl-dutch-farmland", kind: "countryLabel", startFrame: s(16.0), endFrame: s(17.2), xPct: 50, yPct: 67, text: "NETHERLANDS", scale: 0.72 },

    // Enclaves inside enclaves
    {
      id: "nl-counter",
      kind: "counter",
      startFrame: s(20.4),
      endFrame: s(24.4),
      xPct: 50,
      yPct: 19,
      color: NL,
      counterSteps: counterTo(1, 7, 20.4, 21.2),
    },
    { id: "nl-counter-lbl", kind: "countryLabel", startFrame: s(20.9), endFrame: s(24.4), xPct: 50, yPct: 26, text: "pieces of the NETHERLANDS", scale: 0.52, color: "#93C5FD" },
    { id: "lbl-enclaves-1", kind: "hookBanner", startFrame: s(22.2), endFrame: s(24.4), xPct: 50, yPct: 70, accentWord: "ENCLAVES", text: "", subtext: "inside enclaves" },

    // History
    { id: "lbl-nl-history", kind: "countryLabel", startFrame: s(24.7), endFrame: s(26.2), xPct: 50, yPct: 36, text: "NETHERLANDS", scale: 0.75 },
    { id: "lbl-be-history", kind: "countryLabel", startFrame: s(24.9), endFrame: s(26.2), xPct: 50, yPct: 68, text: "BELGIUM", scale: 0.75, color: BE },
    { id: "why-qmarks", kind: "questionMarks", startFrame: s(24.5), endFrame: s(25.9), xPct: 50, yPct: 22 },
    { id: "badge-800", kind: "populationBadge", startFrame: s(26.3), endFrame: s(28.0), xPct: 50, yPct: 22, text: "800+ years of land deals" },
    { id: "flag-nl-split", kind: "flag", startFrame: s(28.0), endFrame: s(31.7), xPct: 30, yPct: 22, flagCode: "NL", rotationDeg: -10 },
    { id: "flag-be-split", kind: "flag", startFrame: s(28.3), endFrame: s(31.7), xPct: 70, yPct: 22, flagCode: "BE", rotationDeg: 10 },
    { id: "badge-1830", kind: "populationBadge", startFrame: s(28.6), endFrame: s(31.7), xPct: 50, yPct: 30, text: "1830: Belgium splits off" },
    { id: "history-qmarks", kind: "questionMarks", startFrame: s(30.2), endFrame: s(31.7), xPct: 50, yPct: 68 },
    { id: "badge-1959", kind: "counter", startFrame: s(31.9), endFrame: s(36.4), xPct: 50, yPct: 19, color: THEME.colors.white, counterSteps: [{ frame: s(31.9), value: 1959 }] },
    { id: "lbl-world-court", kind: "countryLabel", startFrame: s(33.4), endFrame: s(36.4), xPct: 50, yPct: 27, text: "WORLD COURT", scale: 0.8, color: THEME.colors.accentYellow },
    { id: "badge-2-plots", kind: "distanceBadge", startFrame: s(35.2), endFrame: s(36.4), xPct: 50, yPct: 68, text: "2 tiny plots", subtext: "of farmland", color: "#FFFFFF" },

    // Street level
    { id: "lbl-streets", kind: "countryLabel", startFrame: s(38.3), endFrame: s(39.1), xPct: 50, yPct: 30, text: "streets", scale: 0.75 },
    { id: "lbl-shops", kind: "countryLabel", startFrame: s(39.1), endFrame: s(39.6), xPct: 50, yPct: 30, text: "shops", scale: 0.75 },
    { id: "lbl-cafes", kind: "countryLabel", startFrame: s(39.6), endFrame: s(40.3), xPct: 50, yPct: 30, text: "cafés", scale: 0.75 },
    { id: "lbl-crosses", kind: "countryLabel", startFrame: s(41.3), endFrame: s(42.7), xPct: 50, yPct: 30, text: "NL  +  B", scale: 0.95 },

    // The house & front door rule
    { id: "flag-nl-house", kind: "flag", startFrame: s(44.0), endFrame: s(END), xPct: 24, yPct: 28, flagCode: "NL", rotationDeg: -8 },
    { id: "flag-be-house", kind: "flag", startFrame: s(44.3), endFrame: s(50.6), xPct: 76, yPct: 28, flagCode: "BE", rotationDeg: 8 },
    { id: "rule-banner", kind: "hookBanner", startFrame: s(45.7), endFrame: s(47.9), xPct: 50, yPct: 19, accentWord: "FRONT DOOR", text: "", subtext: "= your country" },
    { id: "pin-door-be", kind: "pinLabel", startFrame: s(46.9), endFrame: s(49.3), xPct: 60, yPct: 45, text: "Front door" },
    { id: "door-move-arrow", kind: "curvedArrow", startFrame: s(49.1), endFrame: s(50.5), xPct: 50, yPct: 40, color: THEME.colors.accentYellow },
    { id: "pin-door-nl", kind: "pinLabel", startFrame: s(49.8), endFrame: s(END), xPct: 40, yPct: 45, text: "Front door" },
    { id: "end-banner", kind: "hookBanner", startFrame: s(50.4), endFrame: s(END), xPct: 50, yPct: 19, accentWord: "NEW", text: "country", subtext: "same house" },
    ...calloutsPop,
  ],

  captions: [
    { startFrame: s(0.0), endFrame: s(1.1), text: "This house is in" },
    { startFrame: s(1.1), endFrame: s(2.6), text: "two countries at the same time." },
    { startFrame: s(2.6), endFrame: s(4.4), text: "Walk from the kitchen to the living room," },
    { startFrame: s(4.4), endFrame: s(6.4), text: "and you've crossed an international border." },
    { startFrame: s(6.4), endFrame: s(7.8), text: "Up here is the Netherlands." },
    { startFrame: s(7.8), endFrame: s(9.4), text: "Down here, Belgium." },
    { startFrame: s(9.4), endFrame: s(11.5), text: "The border between them looks simple enough." },
    { startFrame: s(11.5), endFrame: s(13.1), text: "But zoom in on the village of Baarle," },
    { startFrame: s(13.1), endFrame: s(15.5), text: "and you'll find more than twenty pieces of Belgium," },
    { startFrame: s(15.5), endFrame: s(17.3), text: "scattered through Dutch farmland." },
    { startFrame: s(17.3), endFrame: s(18.4), text: "It gets weirder." },
    { startFrame: s(18.4), endFrame: s(20.1), text: "Inside some of those Belgian pieces" },
    { startFrame: s(20.1), endFrame: s(22.1), text: "sit seven pieces of the Netherlands." },
    { startFrame: s(22.1), endFrame: s(24.4), text: "Enclaves, inside enclaves." },
    { startFrame: s(24.4), endFrame: s(25.1), text: "Why?" },
    { startFrame: s(25.1), endFrame: s(27.9), text: "Medieval land deals, more than 800 years old." },
    { startFrame: s(27.9), endFrame: s(29.7), text: "When Belgium split from the Netherlands," },
    { startFrame: s(29.7), endFrame: s(31.6), text: "nobody could untangle the fields." },
    { startFrame: s(31.6), endFrame: s(33.9), text: "In 1959, the World Court" },
    { startFrame: s(33.9), endFrame: s(36.5), text: "even had to decide who owned two tiny plots." },
    { startFrame: s(36.5), endFrame: s(38.3), text: "So today, the border runs" },
    { startFrame: s(38.3), endFrame: s(40.3), text: "right through streets, shops and cafés," },
    { startFrame: s(40.3), endFrame: s(42.6), text: "marked on the pavement with little white crosses." },
    { startFrame: s(42.6), endFrame: s(44.3), text: "And when the line cuts through a home?" },
    { startFrame: s(44.3), endFrame: s(45.6), text: "The rule is simple." },
    { startFrame: s(45.6), endFrame: s(47.9), text: "Your country is wherever your front door is." },
    { startFrame: s(47.9), endFrame: s(50.3), text: "So some families just moved their front door," },
    { startFrame: s(50.3), endFrame: s(52.7), text: "and changed countries without ever leaving home." },
    { startFrame: s(52.7), endFrame: s(END), text: "One house. Two countries." },
  ],

  audio: {
    narration: { src: "audio/baarle/narration.mp3", startFrame: 0, volume: 1 },
    bgm: { src: "audio/baarle/bgm.mp3", startFrame: 0, volume: 0.3 },
    sfx: [
      { src: "audio/baarle/whoosh.mp3", startFrame: s(6.0), volume: 0.5 },
      { src: "audio/baarle/pop.mp3", startFrame: s(6.9), volume: 0.5 },
      { src: "audio/baarle/pop.mp3", startFrame: s(8.7), volume: 0.5 },
      { src: "audio/baarle/whoosh.mp3", startFrame: s(11.6), volume: 0.5 },
      { src: "audio/baarle/pop.mp3", startFrame: s(13.65), volume: 0.45 },
      { src: "audio/baarle/pop.mp3", startFrame: s(20.4), volume: 0.45 },
      { src: "audio/baarle/whoosh.mp3", startFrame: s(24.5), volume: 0.45 },
      { src: "audio/baarle/pop.mp3", startFrame: s(31.9), volume: 0.5 },
      { src: "audio/baarle/whoosh.mp3", startFrame: s(36.6), volume: 0.5 },
      { src: "audio/baarle/whoosh.mp3", startFrame: s(42.7), volume: 0.45 },
      { src: "audio/baarle/pop.mp3", startFrame: s(46.9), volume: 0.5 },
      { src: "audio/baarle/pop.mp3", startFrame: s(49.8), volume: 0.55 },
    ],
  },
};
