import { StoryboardConfig } from "../types/scene";
import { THEME } from "../styles/theme";
import {
  AMBER_MINE_CENTER,
  AMBER_MINE_POLYGON,
  BALTIYSK,
  BELARUS_POLYGON,
  EAST_PRUSSIA_POLYGON,
  ESTONIA_POLYGON,
  GERMANY_1930_POLYGON,
  KALININGRAD_CITY,
  KALININGRAD_LAND_BORDER_LINE,
  KALININGRAD_POLYGON,
  KALININGRAD_TO_MOSCOW_ARC,
  LATVIA_POLYGON,
  LITHUANIA_POLYGON,
  MOSCOW,
  POLAND_POLYGON,
  POLISH_CORRIDOR_POLYGON,
  RUSSIA_MAINLAND_POLYGON,
  SOUTH_EAST_PRUSSIA_POLYGON,
  SUWALKI_GAP_LINE,
  UKRAINE_POLYGON,
  USSR_POLYGON,
} from "./kaliningradGeo";

const FPS = 30;
const s = (seconds: number) => Math.round(seconds * FPS);
const C = THEME.colors;

/**
 * "Why Does Russia Have Territory Inside Europe? – Kaliningrad"
 * 84.5 s (2535 frames @ 30 fps), vertical 1080x1920.
 *
 * Beats:
 *  1. Hook: a piece of Russia that doesn't touch Russia (0 – 9.5 s)
 *  2. Size, population and distance to Moscow (9.5 – 20 s)
 *  3. History: Königsberg → East Prussia → Polish Corridor → 1945 split (20 – 44.5 s)
 *  4. USSR and the 1991 collapse that stranded it (44.5 – 58 s)
 *  5. Why Russia keeps it: Baltic Fleet, NATO/EU, Suwałki Gap (58 – 75 s)
 *  6. Finale: the Yantarny mine and ~90% of the world's amber (75 – 84.5 s)
 */
export const KALININGRAD_STORYBOARD: StoryboardConfig = {
  id: "WhyRussiaHasKaliningrad",
  title: "Why Does Russia Have Territory Inside Europe? – Kaliningrad",
  fps: FPS,
  width: 1080,
  height: 1920,
  durationInFrames: s(84.5),

  cameraKeyframes: [
    // Beat 1: Hook — Europe wide, then dive onto Kaliningrad
    { frame: s(0), center: [26.0, 54.6], zoom: 3.3, pitch: 0, bearing: 0, basemap: "satellite" },
    { frame: s(3.3), center: [25.2, 54.7], zoom: 3.6, pitch: 0, bearing: 0, basemap: "satellite", easing: "linear" },
    { frame: s(5.2), center: [21.6, 54.75], zoom: 7.2, pitch: 0, bearing: 0, basemap: "satellite", easing: "easeOutQuart" },
    { frame: s(9.5), center: [21.55, 54.74], zoom: 7.05, pitch: 0, bearing: 0, basemap: "satellite", easing: "linear" },

    // Beat 2: Size, population, distance to Moscow
    { frame: s(13.2), center: [21.5, 54.73], zoom: 6.9, pitch: 0, bearing: 0, basemap: "satellite", easing: "linear" },
    { frame: s(15.0), center: [29.0, 55.6], zoom: 4.2, pitch: 0, bearing: 0, basemap: "satellite" },
    { frame: s(19.8), center: [28.8, 55.6], zoom: 4.1, pitch: 0, bearing: 0, basemap: "satellite", easing: "linear" },

    // Beat 3: History on the dark map — Königsberg / East Prussia
    { frame: s(21.2), center: [20.8, 54.1], zoom: 6.5, pitch: 0, bearing: 0, basemap: "dark" },
    { frame: s(28.6), center: [20.75, 54.08], zoom: 6.35, pitch: 0, bearing: 0, basemap: "dark", easing: "linear" },
    // Polish Corridor wide shot
    { frame: s(30.0), center: [17.0, 53.9], zoom: 5.0, pitch: 0, bearing: 0, basemap: "dark" },
    { frame: s(33.6), center: [17.2, 53.9], zoom: 4.95, pitch: 0, bearing: 0, basemap: "dark", easing: "linear" },
    // 1945 split
    { frame: s(35.0), center: [20.8, 54.1], zoom: 6.5, pitch: 0, bearing: 0, basemap: "dark" },
    { frame: s(44.0), center: [20.85, 54.12], zoom: 6.35, pitch: 0, bearing: 0, basemap: "dark", easing: "linear" },

    // Beat 4: USSR overview, then the Baltic breakup
    { frame: s(45.6), center: [34.0, 56.0], zoom: 3.0, pitch: 0, bearing: 0, basemap: "dark" },
    { frame: s(51.4), center: [33.0, 56.0], zoom: 3.1, pitch: 0, bearing: 0, basemap: "dark", easing: "linear" },
    { frame: s(53.2), center: [25.0, 55.6], zoom: 4.6, pitch: 0, bearing: 0, basemap: "dark" },
    { frame: s(57.8), center: [24.6, 55.5], zoom: 4.75, pitch: 0, bearing: 0, basemap: "dark", easing: "linear" },

    // Beat 5: Baltiysk naval base, then NATO/EU and the Suwałki Gap
    { frame: s(61.0), center: [19.9, 54.64], zoom: 11.3, pitch: 0, bearing: 0, basemap: "satellite" },
    { frame: s(65.2), center: [19.9, 54.645], zoom: 11.0, pitch: 0, bearing: 0, basemap: "satellite", easing: "linear" },
    { frame: s(67.2), center: [22.4, 54.35], zoom: 6.6, pitch: 0, bearing: 0, basemap: "satellite" },
    { frame: s(75.0), center: [22.45, 54.33], zoom: 6.5, pitch: 0, bearing: 0, basemap: "satellite", easing: "linear" },

    // Finale: the amber mine at Yantarny
    { frame: s(78.0), center: AMBER_MINE_CENTER, zoom: 14.2, pitch: 0, bearing: 0, basemap: "satellite", easing: "easeInOutQuart" },
    { frame: s(84.5), center: [19.975, 54.869], zoom: 14.5, pitch: 0, bearing: 6, basemap: "satellite", easing: "linear" },
  ],

  polygons: [
    // ---- Beat 1–2: Russia + Kaliningrad on satellite ----
    {
      id: "russia-tint-intro",
      startFrame: s(0),
      endFrame: s(4.4),
      fillColor: C.russia,
      fillOpacity: 0.5,
      strokeColor: "#FFFFFF",
      strokeWidth: 2.5,
      coordinates: RUSSIA_MAINLAND_POLYGON,
    },
    {
      id: "poland-tint-intro",
      startFrame: s(5.3),
      endFrame: s(13.8),
      fillColor: C.polandWhite,
      fillOpacity: 0.35,
      strokeColor: "#FFFFFF",
      strokeWidth: 2.5,
      coordinates: POLAND_POLYGON,
    },
    {
      id: "lithuania-tint-intro",
      startFrame: s(5.9),
      endFrame: s(13.8),
      fillColor: C.lithuania,
      fillOpacity: 0.42,
      strokeColor: "#FFFFFF",
      strokeWidth: 2.5,
      coordinates: LITHUANIA_POLYGON,
    },
    {
      id: "russia-tint-distance",
      startFrame: s(14.0),
      endFrame: s(20.4),
      fillColor: C.russia,
      fillOpacity: 0.5,
      strokeColor: "#FFFFFF",
      strokeWidth: 2.5,
      coordinates: RUSSIA_MAINLAND_POLYGON,
    },
    {
      id: "kaliningrad-tint-intro",
      startFrame: s(0.4),
      endFrame: s(20.4),
      fillColor: C.russia,
      fillOpacity: 0.62,
      strokeColor: "#FFFFFF",
      strokeWidth: 3.5,
      glowColor: C.accentYellow,
      coordinates: KALININGRAD_POLYGON,
    },

    // ---- Beat 3: History (dark, hatched) ----
    {
      id: "east-prussia-hatch",
      startFrame: s(20.8),
      endFrame: s(37.4),
      fillColor: C.germany,
      fillOpacity: 0.85,
      strokeColor: "#FFFFFF",
      strokeWidth: 3,
      hatched: true,
      coordinates: EAST_PRUSSIA_POLYGON,
    },
    {
      id: "germany-1930-hatch",
      startFrame: s(29.6),
      endFrame: s(34.6),
      fillColor: C.germany,
      fillOpacity: 0.85,
      strokeColor: "#FFFFFF",
      strokeWidth: 3,
      hatched: true,
      coordinates: GERMANY_1930_POLYGON,
    },
    {
      id: "polish-corridor-hatch",
      startFrame: s(31.0),
      endFrame: s(34.6),
      fillColor: C.polandWhite,
      fillOpacity: 0.85,
      strokeColor: C.accentRed,
      strokeWidth: 3,
      glowColor: C.accentRed,
      hatched: true,
      coordinates: POLISH_CORRIDOR_POLYGON,
    },
    {
      id: "south-ep-poland-hatch",
      startFrame: s(37.4),
      endFrame: s(44.6),
      fillColor: C.polandWhite,
      fillOpacity: 0.85,
      strokeColor: "#FFFFFF",
      strokeWidth: 3,
      hatched: true,
      coordinates: SOUTH_EAST_PRUSSIA_POLYGON,
    },
    {
      id: "north-ep-ussr-hatch",
      startFrame: s(37.4),
      endFrame: s(44.6),
      fillColor: C.russia,
      fillOpacity: 0.88,
      strokeColor: "#FFFFFF",
      strokeWidth: 3,
      glowColor: C.accentYellow,
      hatched: true,
      coordinates: KALININGRAD_POLYGON,
    },

    // ---- Beat 4: USSR → 1991 breakup ----
    {
      id: "ussr-hatch",
      startFrame: s(44.8),
      endFrame: s(51.5),
      fillColor: C.russia,
      fillOpacity: 0.85,
      strokeColor: C.accentYellow,
      strokeWidth: 3,
      hatched: true,
      coordinates: USSR_POLYGON,
    },
    {
      id: "russia-after-1991",
      startFrame: s(51.5),
      endFrame: s(58.6),
      fillColor: C.russia,
      fillOpacity: 0.85,
      strokeColor: "#FFFFFF",
      strokeWidth: 3,
      hatched: true,
      coordinates: RUSSIA_MAINLAND_POLYGON,
    },
    {
      id: "lithuania-1991",
      startFrame: s(53.6),
      endFrame: s(58.6),
      fillColor: C.lithuania,
      fillOpacity: 0.88,
      strokeColor: "#FFFFFF",
      strokeWidth: 3,
      hatched: true,
      coordinates: LITHUANIA_POLYGON,
    },
    {
      id: "latvia-1991",
      startFrame: s(54.2),
      endFrame: s(58.6),
      fillColor: C.latvia,
      fillOpacity: 0.88,
      strokeColor: "#FFFFFF",
      strokeWidth: 3,
      hatched: true,
      coordinates: LATVIA_POLYGON,
    },
    {
      id: "estonia-1991",
      startFrame: s(54.5),
      endFrame: s(58.6),
      fillColor: C.estonia,
      fillOpacity: 0.88,
      strokeColor: "#FFFFFF",
      strokeWidth: 3,
      hatched: true,
      coordinates: ESTONIA_POLYGON,
    },
    {
      id: "belarus-1991",
      startFrame: s(54.8),
      endFrame: s(58.6),
      fillColor: C.belarus,
      fillOpacity: 0.88,
      strokeColor: "#FFFFFF",
      strokeWidth: 3,
      hatched: true,
      coordinates: BELARUS_POLYGON,
    },
    {
      id: "ukraine-1991",
      startFrame: s(55.1),
      endFrame: s(58.6),
      fillColor: C.ukraine,
      fillOpacity: 0.88,
      strokeColor: "#FFFFFF",
      strokeWidth: 3,
      hatched: true,
      coordinates: UKRAINE_POLYGON,
    },
    {
      id: "kaliningrad-1991",
      startFrame: s(44.8),
      endFrame: s(58.6),
      fillColor: C.russia,
      fillOpacity: 0.9,
      strokeColor: "#FFFFFF",
      strokeWidth: 3.5,
      glowColor: C.accentYellow,
      hatched: true,
      coordinates: KALININGRAD_POLYGON,
    },

    // ---- Beat 5: Baltiysk / NATO & EU / Suwałki Gap (satellite) ----
    {
      id: "kaliningrad-tint-nato",
      startFrame: s(65.4),
      endFrame: s(76.5),
      fillColor: C.russia,
      fillOpacity: 0.6,
      strokeColor: "#FFFFFF",
      strokeWidth: 3.5,
      glowColor: C.accentYellow,
      coordinates: KALININGRAD_POLYGON,
    },
    {
      id: "poland-nato",
      startFrame: s(65.8),
      endFrame: s(76.5),
      fillColor: C.natoBlue,
      fillOpacity: 0.5,
      strokeColor: "#FFFFFF",
      strokeWidth: 3,
      glowColor: "#60A5FA",
      coordinates: POLAND_POLYGON,
    },
    {
      id: "lithuania-nato",
      startFrame: s(66.2),
      endFrame: s(76.5),
      fillColor: C.natoBlue,
      fillOpacity: 0.5,
      strokeColor: "#FFFFFF",
      strokeWidth: 3,
      glowColor: "#60A5FA",
      coordinates: LITHUANIA_POLYGON,
    },
    {
      id: "belarus-ally",
      startFrame: s(72.4),
      endFrame: s(76.5),
      fillColor: C.belarus,
      fillOpacity: 0.55,
      strokeColor: "#FFFFFF",
      strokeWidth: 3,
      coordinates: BELARUS_POLYGON,
    },

    // ---- Finale: amber mine ----
    {
      id: "amber-mine",
      startFrame: s(78.2),
      endFrame: s(84.5),
      fillColor: C.amber,
      fillOpacity: 0.45,
      strokeColor: "#FFF7ED",
      strokeWidth: 5,
      glowColor: C.amber,
      coordinates: AMBER_MINE_POLYGON,
    },
  ],

  lines: [
    {
      id: "kal-land-border-glow",
      startFrame: s(5.8),
      endFrame: s(9.4),
      color: "#FFFFFF",
      glowColor: C.accentYellow,
      width: 5,
      drawRange: [s(5.8), s(7.2)],
      coordinates: KALININGRAD_LAND_BORDER_LINE,
    },
    {
      id: "kal-moscow-arc",
      startFrame: s(15.0),
      endFrame: s(19.8),
      color: "#FFFFFF",
      glowColor: C.accentRed,
      width: 6,
      drawRange: [s(15.0), s(16.6)],
      coordinates: KALININGRAD_TO_MOSCOW_ARC,
    },
    {
      id: "suwalki-gap",
      startFrame: s(70.6),
      endFrame: s(75.2),
      color: C.accentYellow,
      glowColor: C.accentYellow,
      width: 7,
      dashed: true,
      coordinates: SUWALKI_GAP_LINE,
    },
  ],

  beacons: [
    { id: "kal-city-beacon", lngLat: KALININGRAD_CITY, startFrame: s(15.0), endFrame: s(19.8), color: C.accentRed, radius: 9 },
    { id: "moscow-beacon", lngLat: MOSCOW, startFrame: s(15.4), endFrame: s(19.8), color: C.accentRed, radius: 10 },
    { id: "koenigsberg-beacon", lngLat: KALININGRAD_CITY, startFrame: s(22.4), endFrame: s(28.8), color: C.accentYellow, radius: 10 },
    { id: "kaliningrad-renamed-beacon", lngLat: KALININGRAD_CITY, startFrame: s(40.4), endFrame: s(44.4), color: C.accentRed, radius: 10 },
    { id: "baltiysk-beacon", lngLat: BALTIYSK, startFrame: s(61.0), endFrame: s(65.2), color: "#38BDF8", radius: 12 },
  ],

  callouts: [
    // ---- Beat 1: Hook ----
    { id: "lbl-russia-hook", kind: "countryLabel", startFrame: s(0.2), endFrame: s(3.6), xPct: 71, yPct: 43, text: "RUSSIA", scale: 0.9 },
    { id: "hook-banner", kind: "hookBanner", startFrame: s(1.5), endFrame: s(3.6), xPct: 50, yPct: 33, accentWord: "NOT", text: "touching Russia" },
    { id: "hook-arrow", kind: "curvedArrow", startFrame: s(1.6), endFrame: s(3.6), xPct: 47.5, yPct: 45, color: "#FFFFFF" },
    { id: "flag-ru-hook", kind: "flag", startFrame: s(0.6), endFrame: s(3.6), xPct: 71, yPct: 53, flagCode: "RU", rotationDeg: 6, scale: 0.8 },

    { id: "lbl-kaliningrad", kind: "countryLabel", startFrame: s(3.6), endFrame: s(9.4), xPct: 46, yPct: 49.5, text: "KALININGRAD", scale: 0.85 },
    { id: "lbl-poland", kind: "countryLabel", startFrame: s(5.4), endFrame: s(9.4), xPct: 40, yPct: 66, text: "POLAND", scale: 0.75 },
    { id: "flag-pl", kind: "flag", startFrame: s(5.6), endFrame: s(9.4), xPct: 70, yPct: 68, flagCode: "PL", rotationDeg: -6, scale: 0.8 },
    { id: "lbl-lithuania", kind: "countryLabel", startFrame: s(6.0), endFrame: s(9.4), xPct: 72, yPct: 32, text: "LITHUANIA", scale: 0.7 },
    { id: "flag-lt", kind: "flag", startFrame: s(6.2), endFrame: s(9.4), xPct: 80, yPct: 23, flagCode: "LT", rotationDeg: 6, scale: 0.8 },
    { id: "lbl-baltic", kind: "countryLabel", startFrame: s(7.4), endFrame: s(9.4), xPct: 22, yPct: 32, text: "Baltic Sea", scale: 0.6, color: "#BAE6FD" },

    // ---- Beat 2: Size, people, distance ----
    { id: "area-badge", kind: "distanceBadge", startFrame: s(9.6), endFrame: s(13.4), xPct: 46, yPct: 48.5, text: "15,100 km²", subtext: "(5,800 sq mi)" },
    { id: "pop-badge", kind: "populationBadge", startFrame: s(11.5), endFrame: s(13.6), xPct: 46, yPct: 60, text: "≈ 1 million people" },
    { id: "pin-moscow", kind: "pinLabel", startFrame: s(15.6), endFrame: s(19.6), xPct: 71, yPct: 46.6, text: "Moscow" },
    { id: "lbl-kal-small", kind: "countryLabel", startFrame: s(15.2), endFrame: s(19.6), xPct: 27, yPct: 57, text: "Kaliningrad", scale: 0.55 },
    { id: "dist-moscow", kind: "distanceBadge", startFrame: s(16.2), endFrame: s(19.6), xPct: 50, yPct: 38, text: "1,090 km", subtext: "(677 mi)", color: "#FFFFFF" },
    { id: "qmarks-why", kind: "questionMarks", startFrame: s(17.6), endFrame: s(19.8), xPct: 50, yPct: 62 },

    // ---- Beat 3: History ----
    {
      id: "year-counter",
      kind: "counter",
      startFrame: s(21.4),
      endFrame: s(44.4),
      xPct: 50,
      yPct: 19,
      counterSteps: [
        { frame: s(21.4), value: 1255 },
        { frame: s(25.0), value: 1701 },
        { frame: s(31.8), value: 1919 },
        { frame: s(34.0), value: 1945 },
        { frame: s(40.5), value: 1946 },
      ],
    },
    { id: "pin-koenigsberg", kind: "pinLabel", startFrame: s(22.6), endFrame: s(28.6), xPct: 47, yPct: 40.4, text: "Königsberg" },
    { id: "lbl-prussia", kind: "countryLabel", startFrame: s(25.2), endFrame: s(28.6), xPct: 51, yPct: 55, text: "PRUSSIA", scale: 0.8 },
    { id: "lbl-germany-1919", kind: "countryLabel", startFrame: s(29.8), endFrame: s(34.4), xPct: 30, yPct: 55, text: "GERMANY", scale: 0.75 },
    { id: "flag-de-1919", kind: "flag", startFrame: s(30.2), endFrame: s(34.4), xPct: 26, yPct: 64, flagCode: "DE", scale: 0.75, rotationDeg: -6 },
    { id: "lbl-east-prussia", kind: "countryLabel", startFrame: s(27.8), endFrame: s(34.4), xPct: 72, yPct: 56, text: "EAST PRUSSIA", scale: 0.5 },
    { id: "lbl-corridor", kind: "countryLabel", startFrame: s(31.2), endFrame: s(34.4), xPct: 54, yPct: 42, text: "Polish Corridor", scale: 0.5, color: "#FECACA" },
    { id: "flag-pl-corridor", kind: "flag", startFrame: s(31.4), endFrame: s(34.4), xPct: 54, yPct: 57.5, flagCode: "PL", scale: 0.6 },

    { id: "flag-su-1945", kind: "flag", startFrame: s(36.0), endFrame: s(44.4), xPct: 70, yPct: 33, flagCode: "SU", rotationDeg: 6, scale: 0.85 },
    { id: "lbl-ussr-north", kind: "countryLabel", startFrame: s(38.0), endFrame: s(40.4), xPct: 54, yPct: 44, text: "USSR", scale: 0.8 },
    { id: "lbl-poland-south", kind: "countryLabel", startFrame: s(38.0), endFrame: s(44.4), xPct: 51, yPct: 57, text: "POLAND", scale: 0.75 },
    { id: "flag-pl-1945", kind: "flag", startFrame: s(38.2), endFrame: s(44.4), xPct: 30, yPct: 66, flagCode: "PL", rotationDeg: -6, scale: 0.75 },
    { id: "lbl-renamed", kind: "countryLabel", startFrame: s(40.5), endFrame: s(44.4), xPct: 50, yPct: 35.5, text: "KALININGRAD", scale: 0.8, color: C.accentYellow },

    // ---- Beat 4: USSR & 1991 ----
    { id: "lbl-ussr", kind: "countryLabel", startFrame: s(45.6), endFrame: s(51.3), xPct: 66, yPct: 46, text: "USSR", scale: 1.1 },
    { id: "flag-su-ussr", kind: "flag", startFrame: s(46.0), endFrame: s(51.3), xPct: 66, yPct: 56, flagCode: "SU", scale: 0.85 },
    { id: "pin-kal-ussr", kind: "pinLabel", startFrame: s(47.0), endFrame: s(51.3), xPct: 36.3, yPct: 48.6, text: "Kaliningrad", scale: 0.75 },
    {
      id: "year-1991",
      kind: "counter",
      startFrame: s(51.5),
      endFrame: s(56.0),
      xPct: 50,
      yPct: 19,
      counterSteps: [{ frame: s(51.5), value: 1991 }],
    },
    { id: "flag-lt-1991", kind: "flag", startFrame: s(53.6), endFrame: s(57.8), xPct: 47, yPct: 50.5, flagCode: "LT", scale: 0.5 },
    { id: "flag-lv-1991", kind: "flag", startFrame: s(54.2), endFrame: s(57.8), xPct: 45, yPct: 44.5, flagCode: "LV", scale: 0.5 },
    { id: "flag-by-1991", kind: "flag", startFrame: s(54.8), endFrame: s(57.8), xPct: 60, yPct: 57, flagCode: "BY", scale: 0.55 },
    { id: "lbl-cut-off", kind: "hookBanner", startFrame: s(56.0), endFrame: s(58.4), xPct: 28, yPct: 60, accentWord: "CUT", text: "OFF" },

    // ---- Beat 5: Baltiysk, NATO/EU, Suwałki Gap ----
    { id: "pin-baltiysk", kind: "pinLabel", startFrame: s(60.4), endFrame: s(65.0), xPct: 50, yPct: 46.6, text: "Baltiysk" },
    { id: "lbl-fleet", kind: "populationBadge", startFrame: s(61.2), endFrame: s(65.0), xPct: 50, yPct: 30, text: "Russia's Baltic Fleet" },
    { id: "flag-ru-fleet", kind: "flag", startFrame: s(61.4), endFrame: s(65.0), xPct: 50, yPct: 22, flagCode: "RU", scale: 0.8 },
    { id: "lbl-ice-free", kind: "countryLabel", startFrame: s(62.8), endFrame: s(65.0), xPct: 50, yPct: 62, text: "ICE-FREE ALL YEAR", scale: 0.62, color: "#BAE6FD" },

    { id: "flag-nato", kind: "flag", startFrame: s(66.0), endFrame: s(70.4), xPct: 36, yPct: 22, flagCode: "NATO", scale: 0.85, rotationDeg: -5 },
    { id: "flag-eu", kind: "flag", startFrame: s(66.4), endFrame: s(70.4), xPct: 64, yPct: 22, flagCode: "EU", scale: 0.85, rotationDeg: 5 },
    { id: "lbl-since-2004", kind: "countryLabel", startFrame: s(66.0), endFrame: s(70.4), xPct: 50, yPct: 30, text: "since 2004", scale: 0.6, color: C.accentYellow },
    { id: "lbl-kal-nato", kind: "countryLabel", startFrame: s(66.0), endFrame: s(75.0), xPct: 32, yPct: 44, text: "RUSSIA", scale: 0.6 },
    { id: "lbl-pl-nato", kind: "countryLabel", startFrame: s(66.0), endFrame: s(75.0), xPct: 38, yPct: 62, text: "POLAND", scale: 0.6 },
    { id: "lbl-lt-nato", kind: "countryLabel", startFrame: s(66.4), endFrame: s(75.0), xPct: 66, yPct: 36, text: "LITHUANIA", scale: 0.6 },
    { id: "lbl-by", kind: "countryLabel", startFrame: s(72.4), endFrame: s(75.0), xPct: 80, yPct: 63, text: "BELARUS", scale: 0.55 },
    { id: "lbl-suwalki", kind: "countryLabel", startFrame: s(70.6), endFrame: s(75.0), xPct: 72, yPct: 47.5, text: "Suwałki Gap", scale: 0.55, color: C.accentYellow },
    { id: "dist-suwalki", kind: "distanceBadge", startFrame: s(71.0), endFrame: s(75.0), xPct: 52, yPct: 55.5, text: "65 km", subtext: "(40 mi)", rotationDeg: 44 },

    // ---- Finale: amber ----
    { id: "pin-yantarny", kind: "pinLabel", startFrame: s(77.4), endFrame: s(79.4), xPct: 50, yPct: 37, text: "Yantarny amber mine", scale: 0.8 },
    { id: "lbl-90", kind: "countryLabel", startFrame: s(79.6), endFrame: s(84.5), xPct: 50, yPct: 28, text: "~90%", scale: 1.7, color: C.amber },
    { id: "lbl-90-sub", kind: "populationBadge", startFrame: s(80.0), endFrame: s(84.5), xPct: 50, yPct: 36, text: "of the world's amber" },
  ],

  captions: [
    // Beat 1
    { startFrame: s(0.0), endFrame: s(1.6), text: "This piece of land is Russia..." },
    { startFrame: s(1.6), endFrame: s(3.4), text: "but it doesn't touch Russia." },
    { startFrame: s(3.4), endFrame: s(5.3), text: "It's called Kaliningrad," },
    { startFrame: s(5.3), endFrame: s(7.4), text: "squeezed between Poland and Lithuania" },
    { startFrame: s(7.4), endFrame: s(9.5), text: "on the Baltic Sea." },
    // Beat 2
    { startFrame: s(9.5), endFrame: s(11.5), text: "It covers about 15,100 km²" },
    { startFrame: s(11.5), endFrame: s(13.6), text: "and is home to around a million people," },
    { startFrame: s(13.6), endFrame: s(17.0), text: "about 1,090 km (677 mi) from Moscow." },
    { startFrame: s(17.0), endFrame: s(20.0), text: "So how did Russia end up here?" },
    // Beat 3
    { startFrame: s(20.0), endFrame: s(22.5), text: "For nearly 700 years, this land was German." },
    { startFrame: s(22.5), endFrame: s(25.0), text: "Teutonic Knights founded Königsberg in 1255," },
    { startFrame: s(25.0), endFrame: s(27.6), text: "and it grew into the heart of Prussia." },
    { startFrame: s(27.6), endFrame: s(29.6), text: "As East Prussia, it was part of Germany," },
    { startFrame: s(29.6), endFrame: s(31.8), text: "until World War I cut it off" },
    { startFrame: s(31.8), endFrame: s(34.0), text: "with a strip of land called the Polish Corridor." },
    { startFrame: s(34.0), endFrame: s(36.0), text: "Then came 1945." },
    { startFrame: s(36.0), endFrame: s(38.0), text: "The Soviet Red Army captured Königsberg," },
    { startFrame: s(38.0), endFrame: s(40.5), text: "the south went to Poland, the north to the USSR." },
    { startFrame: s(40.5), endFrame: s(42.6), text: "The city was renamed Kaliningrad," },
    { startFrame: s(42.6), endFrame: s(44.6), text: "and its German population was expelled." },
    // Beat 4
    { startFrame: s(44.6), endFrame: s(47.2), text: "Moscow made it part of Soviet Russia," },
    { startFrame: s(47.2), endFrame: s(49.4), text: "which didn't matter at the time:" },
    { startFrame: s(49.4), endFrame: s(51.5), text: "everything around it was Soviet too." },
    { startFrame: s(51.5), endFrame: s(53.6), text: "But in 1991, the USSR collapsed." },
    { startFrame: s(53.6), endFrame: s(56.0), text: "Lithuania, Latvia and Belarus became independent," },
    { startFrame: s(56.0), endFrame: s(58.4), text: "and Kaliningrad was cut off." },
    // Beat 5
    { startFrame: s(58.4), endFrame: s(60.6), text: "So why does Russia hold on to it?" },
    { startFrame: s(60.6), endFrame: s(62.8), text: "Baltiysk is home to Russia's Baltic Fleet," },
    { startFrame: s(62.8), endFrame: s(65.4), text: "and its harbours stay ice-free all year." },
    { startFrame: s(65.4), endFrame: s(68.0), text: "But since 2004, it's completely surrounded" },
    { startFrame: s(68.0), endFrame: s(70.6), text: "by NATO and the European Union." },
    { startFrame: s(70.6), endFrame: s(72.6), text: "Only the 65 km Suwałki Gap" },
    { startFrame: s(72.6), endFrame: s(75.0), text: "separates it from Russia's ally, Belarus." },
    // Finale
    { startFrame: s(75.0), endFrame: s(77.4), text: "And here's the strangest part:" },
    { startFrame: s(77.4), endFrame: s(79.6), text: "this one mine in Yantarny holds" },
    { startFrame: s(79.6), endFrame: s(82.2), text: "about 90% of the world's amber." },
    { startFrame: s(82.2), endFrame: s(84.5), text: "Russia's tiny exclave sits on a treasure." },
  ],
};
