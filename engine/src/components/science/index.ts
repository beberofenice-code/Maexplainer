import type React from "react";
import type { ElementProps } from "../ctx";
import { BlueprintInset } from "./BlueprintCanvas";
import { BigStatCluster, InjectionTransform, MachineConveyor, SpotlightSortZones } from "./BlueprintDiagram";
import { BuzzingInsect, ComparisonIconRow, ForegroundPropSlap, NodeLinkChain, NumberCallout, SciLabel, VisualEquation } from "./ConceptOverlays";
import { HeatmapOverlay } from "./HeatmapOverlay";
import { MapMaskedChart } from "./MapMaskedChart";
import { SpecimenLens } from "./SpecimenLens";
import { StateSpotlightLayer } from "./StateSpotlightLayer";

/*
 * science-blueprint toolkit. Registered into MapExplainer's SCREEN_ELEMENTS / PLANE_ELEMENTS / TOP_ELEMENTS
 * by spreading these maps — new element type names only, so existing storyboards are unaffected.
 */
export const SCIENCE_SCREEN_ELEMENTS: Record<string, React.FC<ElementProps>> = {
  BlueprintCanvas: BlueprintInset,
  SpecimenLens,
  BigStatCluster,
  SpotlightSortZones,
  InjectionTransform,
  MachineConveyor,
  NodeLinkChain,
  VisualEquation,
  ComparisonIconRow,
  MapMaskedChart,
  SciLabel,
  NumberCallout,
  BuzzingInsect,
};

/** Drawn above everything else in the scene (the prop sweeps over labels and pins). */
export const SCIENCE_TOP_ELEMENTS: Record<string, React.FC<ElementProps>> = { ForegroundPropSlap };

/** Ground-plane overlays (inside the pitched map SVG). */
export const SCIENCE_PLANE_ELEMENTS: Record<string, React.FC<ElementProps>> = { HeatmapOverlay, StateSpotlightLayer };

export { BlueprintCanvas, BlueprintGridFlash, blueprintState, finalMode, BLUEPRINT_IRIS_S } from "./BlueprintCanvas";
export { blueprintPalette, SCI } from "./theme";
