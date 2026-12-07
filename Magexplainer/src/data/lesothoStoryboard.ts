import { StoryboardConfig } from "../types/scene";
import { THEME } from "../styles/theme";
import {
  LESOTHO_BORDER_LINE,
  LESOTHO_POLYGON,
  MASERU_LNGLAT,
  SOUTH_AFRICA_POLYGON,
} from "./lesothoGeo";

const FPS = 30;
/**
 * Storyboard times are authored on a 54 s script timeline; ANCHORS maps them
 * (script sec -> narration sec) onto the real ElevenLabs narration word timestamps.
 */
const ANCHORS: [number, number][] = [
  [0, 0], [2, 1.8], [4, 3.8], [6, 5.5], [8, 8], [10, 10.5], [12.5, 12.8],
  [16, 14.0], [19, 16.9], [22, 19.6], [26, 22.2], [29, 25.2], [32, 27.1],
  [35, 29.5], [38, 32.6], [41.5, 35.4], [47, 37.8], [51, 39.6], [54, 44],
];
const warp = (sec: number) => {
  for (let i = 1; i < ANCHORS.length; i++) {
    const [a0, b0] = ANCHORS[i - 1];
    const [a1, b1] = ANCHORS[i];
    if (sec <= a1) return b0 + ((sec - a0) / (a1 - a0)) * (b1 - b0);
  }
  return ANCHORS[ANCHORS.length - 1][1];
};
const s = (seconds: number) => Math.round(warp(seconds) * FPS);

/** ~54 s explainer: Lesotho, the country completely surrounded by South Africa. */
export const LESOTHO_STORYBOARD: StoryboardConfig = {
  id: "LesothoSurrounded",
  title: "The Country Completely Surrounded by Another Country",
  fps: FPS,
  width: 1080,
  height: 1920,
  durationInFrames: s(54),

  cameraKeyframes: [
    // Beat 1: hook, southern Africa
    { frame: s(0), center: [24.0, -22.0], zoom: 2.9, pitch: 10, bearing: 0, basemap: "satellite" },
    { frame: s(3), center: [25.5, -29.0], zoom: 4.6, pitch: 16, bearing: -3, basemap: "satellite", easing: "easeOutQuart" },
    { frame: s(4.5), center: [25.0, -29.0], zoom: 4.4, pitch: 0, bearing: 0, basemap: "satellite" },
    { frame: s(12), center: [25.0, -29.5], zoom: 4.6, pitch: 0, bearing: 0, basemap: "satellite" },

    // Beat 2: zoom into Lesotho
    { frame: s(13), center: [28.2, -29.6], zoom: 6.0, pitch: 18, bearing: 0, basemap: "satellite" },
    { frame: s(16), center: [28.23, -29.6], zoom: 7.6, pitch: 24, bearing: 6, basemap: "satellite" },
    { frame: s(25), center: [28.25, -29.6], zoom: 7.9, pitch: 20, bearing: 0, basemap: "satellite" },

    // Beat 3: world enclaves, pull out
    { frame: s(26), center: [20.0, -10.0], zoom: 2.2, pitch: 8, bearing: 0, basemap: "satellite" },
    { frame: s(29), center: [26.0, -26.0], zoom: 3.6, pitch: 10, bearing: 0, basemap: "satellite" },
    { frame: s(31.2), center: [26.0, -26.0], zoom: 3.7, pitch: 0, bearing: 0, basemap: "satellite" },
    { frame: s(32.0), center: [12.5, 42.9], zoom: 6.5, pitch: 0, bearing: 0, basemap: "satellite", easing: "easeInOutQuart" },
    { frame: s(35.2), center: [12.5, 42.9], zoom: 6.6, pitch: 0, bearing: 0, basemap: "satellite" },
    { frame: s(37), center: [27.0, -28.5], zoom: 4.4, pitch: 0, bearing: 0, basemap: "satellite", easing: "easeInOutQuart" },

    // Beat 4: Maseru on the border + highest lowest point
    { frame: s(38), center: [27.48, -29.31], zoom: 8.5, pitch: 20, bearing: 0, basemap: "satellite" },
    { frame: s(41), center: [27.48, -29.31], zoom: 12.8, pitch: 28, bearing: -8, basemap: "satellite" },
    { frame: s(46), center: [27.47, -29.31], zoom: 12.4, pitch: 24, bearing: -4, basemap: "satellite" },
    { frame: s(47.5), center: [28.3, -29.55], zoom: 7.4, pitch: 24, bearing: 0, basemap: "satellite" },
    { frame: s(54), center: [28.28, -29.55], zoom: 7.7, pitch: 30, bearing: 10, basemap: "satellite" },
  ],

  polygons: [
    {
      id: "za-hatch", startFrame: s(1.0), endFrame: s(12.5),
      fillColor: THEME.colors.southAfrica, fillOpacity: 0.85, strokeColor: "#FFFFFF",
      strokeWidth: 4, hatched: true, coordinates: SOUTH_AFRICA_POLYGON,
    },
    {
      id: "ls-hatch", startFrame: s(6.0), endFrame: s(12.5),
      fillColor: THEME.colors.lesotho, fillOpacity: 0.95, strokeColor: THEME.colors.accentYellow,
      strokeWidth: 4, glowColor: THEME.colors.accentYellow, coordinates: LESOTHO_POLYGON,
    },
    {
      id: "za-tint", startFrame: s(12.5), endFrame: s(26),
      fillColor: THEME.colors.southAfrica, fillOpacity: 0.35, strokeColor: "#FFFFFF",
      strokeWidth: 3, coordinates: SOUTH_AFRICA_POLYGON,
    },
    {
      id: "ls-sat", startFrame: s(12.5), endFrame: s(26),
      fillColor: THEME.colors.lesotho, fillOpacity: 0.5, strokeColor: "#FFFFFF",
      strokeWidth: 4, glowColor: THEME.colors.accentYellow, coordinates: LESOTHO_POLYGON,
    },
    {
      id: "za-dark", startFrame: s(27.5), endFrame: s(37.5),
      fillColor: THEME.colors.southAfrica, fillOpacity: 0.7, strokeColor: "#FFFFFF",
      strokeWidth: 3, hatched: true, coordinates: SOUTH_AFRICA_POLYGON,
    },
    {
      id: "ls-dark", startFrame: s(27.5), endFrame: s(37.5),
      fillColor: THEME.colors.lesotho, fillOpacity: 0.9, strokeColor: THEME.colors.accentYellow,
      strokeWidth: 3, glowColor: THEME.colors.accentYellow, coordinates: LESOTHO_POLYGON,
    },
    {
      id: "ls-final", startFrame: s(37.5), endFrame: s(54),
      fillColor: THEME.colors.lesotho, fillOpacity: 0.45, strokeColor: "#FFFFFF",
      strokeWidth: 4, glowColor: THEME.colors.accentYellow, coordinates: LESOTHO_POLYGON,
    },
  ],

  lines: [
    {
      id: "border-draw", startFrame: s(14), endFrame: s(25),
      color: "#FFFFFF", glowColor: THEME.colors.accentYellow, width: 6,
      drawRange: [s(14), s(17)], coordinates: LESOTHO_BORDER_LINE,
    },
    {
      id: "border-final", startFrame: s(47.5), endFrame: s(54),
      color: "#FEF08A", glowColor: THEME.colors.accentYellow, width: 8,
      drawRange: [s(47.5), s(50)], coordinates: LESOTHO_BORDER_LINE,
    },
  ],

  beacons: [
    { id: "sm-beacon", lngLat: [12.46, 43.94], startFrame: s(32.4), endFrame: s(35.2), color: "#F97316", radius: 10 },
    { id: "va-beacon", lngLat: [12.453, 41.903], startFrame: s(33.4), endFrame: s(35.2), color: "#F97316", radius: 10 },
    { id: "maseru-beacon", lngLat: MASERU_LNGLAT, startFrame: s(38), endFrame: s(47), color: "#F97316", radius: 12 },
  ],

  callouts: [
    // Beat 1
    { id: "lbl-za", kind: "countryLabel", startFrame: s(1.2), endFrame: s(12.5), xPct: 40, yPct: 44, text: "SOUTH AFRICA", scale: 0.8 },
    { id: "hook-banner", kind: "hookBanner", startFrame: s(1.8), endFrame: s(4.0), xPct: 60, yPct: 24, accentWord: "INSIDE", text: "another country" },
    { id: "hook-arrow", kind: "curvedArrow", startFrame: s(2.0), endFrame: s(4.0), xPct: 56, yPct: 34, color: "#FFFFFF" },
    { id: "qmarks", kind: "questionMarks", startFrame: s(4.6), endFrame: s(6.0), xPct: 56, yPct: 52 },
    { id: "lbl-ls", kind: "countryLabel", startFrame: s(6.2), endFrame: s(12.5), xPct: 58, yPct: 52, text: "LESOTHO", scale: 0.62 },
    { id: "counter-neighbors", kind: "counter", startFrame: s(8.0), endFrame: s(12.5), xPct: 50, yPct: 19,
      counterSteps: [{ frame: s(8.0), value: 0 }, { frame: s(9.5), value: 1 }] },
    { id: "flag-za-1", kind: "flag", startFrame: s(10.0), endFrame: s(12.5), xPct: 22, yPct: 67, flagCode: "ZA", rotationDeg: -8 },

    // Beat 2
    { id: "pin-lesotho", kind: "pinLabel", startFrame: s(13.5), endFrame: s(17), xPct: 50, yPct: 46, text: "Lesotho" },
    { id: "flag-ls", kind: "flag", startFrame: s(17), endFrame: s(25), xPct: 28, yPct: 22, flagCode: "LS", rotationDeg: -6 },
    { id: "flag-za-2", kind: "flag", startFrame: s(18), endFrame: s(25), xPct: 76, yPct: 70, flagCode: "ZA", rotationDeg: 8 },
    { id: "pop-ls", kind: "populationBadge", startFrame: s(20), endFrame: s(25), xPct: 50, yPct: 62, text: "2.3 million" },

    // Beat 3
    { id: "lbl-enclave", kind: "countryLabel", startFrame: s(26.3), endFrame: s(29), xPct: 50, yPct: 38, text: "Enclave", scale: 0.95 },
    { id: "counter-enclaves", kind: "counter", startFrame: s(29.5), endFrame: s(37.5), xPct: 50, yPct: 19,
      counterSteps: [{ frame: s(29.5), value: 1 }, { frame: s(32.6), value: 2 }, { frame: s(33.6), value: 3 }] },
    { id: "pin-sm", kind: "pinLabel", startFrame: s(32.6), endFrame: s(35.2), xPct: 50, yPct: 38.2, text: "San Marino", scale: 0.8 },
    { id: "pin-va", kind: "pinLabel", startFrame: s(33.6), endFrame: s(35.2), xPct: 50, yPct: 57.5, text: "Vatican City", scale: 0.8 },
    { id: "lbl-italy", kind: "countryLabel", startFrame: s(32.4), endFrame: s(35.2), xPct: 22, yPct: 46, text: "ITALY", scale: 0.7 },
    { id: "lbl-ls-dark", kind: "countryLabel", startFrame: s(35.5), endFrame: s(37.5), xPct: 62, yPct: 52, text: "LESOTHO", scale: 0.55 },
    { id: "dist-area", kind: "distanceBadge", startFrame: s(34.5), endFrame: s(37.5), xPct: 50, yPct: 66, text: "30,355 km²", subtext: "(11,720 sq mi)", color: "#FFFFFF" },

    // Beat 4
    { id: "pin-maseru", kind: "pinLabel", startFrame: s(38.5), endFrame: s(41.5), xPct: 50, yPct: 46, text: "Maseru (capital)", scale: 0.85 },
    { id: "dist-border", kind: "distanceBadge", startFrame: s(42), endFrame: s(46.5), xPct: 50, yPct: 58, text: "< 1 km", subtext: "(0.6 mi) to the border", color: "#FFFFFF" },
    { id: "alt-badge", kind: "distanceBadge", startFrame: s(49), endFrame: s(54), xPct: 50, yPct: 72, text: "1,400 m", subtext: "(4,593 ft) – lowest point", color: THEME.colors.accentYellow },
    { id: "lbl-sky", kind: "countryLabel", startFrame: s(51), endFrame: s(54), xPct: 50, yPct: 32, text: "Kingdom in the Sky", scale: 0.62 },
  ],

  captions: [
    { startFrame: s(0), endFrame: s(2), text: "Can a country sit entirely" },
    { startFrame: s(2), endFrame: s(4), text: "inside another country?" },
    { startFrame: s(4), endFrame: s(6), text: "Look at South Africa on the map," },
    { startFrame: s(6), endFrame: s(8), text: "and you'll spot a country hiding inside." },
    { startFrame: s(8), endFrame: s(10), text: "Lesotho has exactly one neighbor," },
    { startFrame: s(10), endFrame: s(12.5), text: "and it touches it on every side." },
    { startFrame: s(12.5), endFrame: s(16), text: "Zoom in, and the border" },
    { startFrame: s(16), endFrame: s(19), text: "forms a complete ring around Lesotho." },
    { startFrame: s(19), endFrame: s(22), text: "A kingdom of 2.3 million people" },
    { startFrame: s(22), endFrame: s(26), text: "with no coast, and no other neighbors." },
    { startFrame: s(26), endFrame: s(29), text: "A country like this is called an enclave." },
    { startFrame: s(29), endFrame: s(32), text: "Only three exist in the world:" },
    { startFrame: s(32), endFrame: s(35), text: "San Marino and Vatican City in Italy," },
    { startFrame: s(35), endFrame: s(38), text: "and Lesotho in Africa — by far the biggest." },
    { startFrame: s(38), endFrame: s(41.5), text: "Its capital, Maseru, sits right on the border," },
    { startFrame: s(41.5), endFrame: s(47), text: "just a river away from South Africa." },
    { startFrame: s(47), endFrame: s(51), text: "And here's the wildest part:" },
    { startFrame: s(51), endFrame: s(54), text: "even Lesotho's lowest point is 1,400 meters high." },
  ],

  audio: {
    narration: { src: "audio/lesotho/narration.mp3", startFrame: 0, volume: 1 },
  },
};
