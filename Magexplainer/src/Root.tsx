import React from "react";
import { Composition } from "remotion";
import { GeoExplainerVideo } from "./engine/GeoExplainerVideo";
import { SPAIN_BORDERS_STORYBOARD } from "./data/spainBordersStoryboard";
import { ITALY_BORDERS_STORYBOARD } from "./data/italyBordersStoryboard";
import { FRANCE_BORDERS_STORYBOARD } from "./data/franceBordersStoryboard";
import { GERMANY_BORDERS_STORYBOARD } from "./data/germanyBordersStoryboard";
import { SWITZERLAND_BORDERS_STORYBOARD } from "./data/switzerlandBordersStoryboard";
import { BAARLE_HOUSE_STORYBOARD } from "./data/baarleHouseStoryboard";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="SpainsStrangestBorders"
        component={GeoExplainerVideo}
        durationInFrames={SPAIN_BORDERS_STORYBOARD.durationInFrames}
        fps={SPAIN_BORDERS_STORYBOARD.fps}
        width={SPAIN_BORDERS_STORYBOARD.width}
        height={SPAIN_BORDERS_STORYBOARD.height}
        defaultProps={{
          storyboard: SPAIN_BORDERS_STORYBOARD,
        }}
      />
      <Composition
        id="ItalysStrangestBorders"
        component={GeoExplainerVideo}
        durationInFrames={ITALY_BORDERS_STORYBOARD.durationInFrames}
        fps={ITALY_BORDERS_STORYBOARD.fps}
        width={ITALY_BORDERS_STORYBOARD.width}
        height={ITALY_BORDERS_STORYBOARD.height}
        defaultProps={{
          storyboard: ITALY_BORDERS_STORYBOARD,
        }}
      />
      <Composition
        id="FrancesStrangestBorders"
        component={GeoExplainerVideo}
        durationInFrames={FRANCE_BORDERS_STORYBOARD.durationInFrames}
        fps={FRANCE_BORDERS_STORYBOARD.fps}
        width={FRANCE_BORDERS_STORYBOARD.width}
        height={FRANCE_BORDERS_STORYBOARD.height}
        defaultProps={{
          storyboard: FRANCE_BORDERS_STORYBOARD,
        }}
      />
      <Composition
        id="GermanysStrangestBorders"
        component={GeoExplainerVideo}
        durationInFrames={GERMANY_BORDERS_STORYBOARD.durationInFrames}
        fps={GERMANY_BORDERS_STORYBOARD.fps}
        width={GERMANY_BORDERS_STORYBOARD.width}
        height={GERMANY_BORDERS_STORYBOARD.height}
        defaultProps={{
          storyboard: GERMANY_BORDERS_STORYBOARD,
        }}
      />
      <Composition
        id="SwitzerlandsStrangestBorders"
        component={GeoExplainerVideo}
        durationInFrames={SWITZERLAND_BORDERS_STORYBOARD.durationInFrames}
        fps={SWITZERLAND_BORDERS_STORYBOARD.fps}
        width={SWITZERLAND_BORDERS_STORYBOARD.width}
        height={SWITZERLAND_BORDERS_STORYBOARD.height}
        defaultProps={{
          storyboard: SWITZERLAND_BORDERS_STORYBOARD,
        }}
      />
      <Composition
        id="OneHouseTwoCountries"
        component={GeoExplainerVideo}
        durationInFrames={BAARLE_HOUSE_STORYBOARD.durationInFrames}
        fps={BAARLE_HOUSE_STORYBOARD.fps}
        width={BAARLE_HOUSE_STORYBOARD.width}
        height={BAARLE_HOUSE_STORYBOARD.height}
        defaultProps={{
          storyboard: BAARLE_HOUSE_STORYBOARD,
          enableAudio: true,
        }}
      />
    </>
  );
};
