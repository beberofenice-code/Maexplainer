# storyboard.json schema (v1)

```jsonc
{
  "schema_version": 1,
  "meta": {
    "slug": "spain-borders", "title": "Spain's Strangest Borders",
    "fps": 30, "width": 1080, "height": 1920,
    "lufs": -15,                      // final mix target
    "max_tile_zoom": 18,              // Esri tile zoom cap
    "voice": { "provider": "auto",    // auto | elevenlabs | edge | silent
               "continuous": true,    // one unbroken read split into scenes (no gaps); false = per-scene clips
               "elevenlabs_voice": "Brian", "elevenlabs_voice_id": "<optional>",
               "elevenlabs_model": "eleven_v4",
               "stability": 0.5, "similarity_boost": 0.8, "style": 0.3,
               "edge_voice": "en-US-AndrewNeural", "edge_rate": "+6%" },
    "music": { "enabled": false, "bpm": 112, "bed_db": -25, "duck_db": -9 },   // enabled:false = VO + SFX only
    "subtitles": { "max_words": 3, "y_pct": 76 }
  },
  "geo": {
    "context": ["ESP", "FRA", "..."],  // NE adm0 codes drawn as backdrop land/borders
    "context_simplify_deg": 0.004,
    "features": [
      { "id": "spain", "source": "natural_earth", "adm0_a3": "ESP" },
      { "id": "pyrenees_border", "source": "ne_boundary", "between": ["ESP", "FRA"], "color": "highlight" },
      { "id": "llivia", "source": "osm", "osm": "R356747", "nominatim": "Llívia, Girona, Spain", "parent": "spain" },
      { "id": "nyc", "source": "nominatim", "nominatim": "New York City", "color": "nyc_size_overlay" },
      { "id": "x", "source": "inline", "type": "Polygon", "coordinates": [[[lng, lat], "..."]] }
      // any osm/nominatim feature may add "fallback_coordinates"; "label": [lng,lat] sets the QA probe point
    ]
  },
  "scenes": [ {
    "id": "llivia",
    "mode": "satellite",               // satellite | dark_cutaway
    "mode_at": [{ "at_word": "Peñón", "mode": "satellite" }],   // optional hard cuts
    "narration": "High in the Pyrenees sits Llívia, ...",
    "min_duration_s": 6.5, "tail_s": 0.5, "vo_lead_s": 0.18,
    "show_context_borders": true,
    "transition_sfx": "whoosh_deep",   // default for scenes after the first; null to mute
    "camera": [ { "t": 0, "center": [0.9, 42.7], "zoom": 7, "pitch": 12, "bearing": 0 },
                { "at_word": "Spanish", "center": [1.975, 42.463], "zoom": 12.4, "pitch": 28, "easing": "easeInOutCubic" } ],
    "layers":   [ { "feature": "llivia", "style": "highlight", "at_word": "Llivia", "until_word": "France" } ],
    "elements": [ { "type": "HotspotPin", "at_word": "Llivia", "at": [1.981, 42.466], "label": "Llívia" } ],
    "sfx":      [ { "name": "chime_reveal", "at_word": "surrounded", "gain_db": -4 } ]
  } ]
}
```

## Timing (all layers, elements, keyframes, cues)
Start: `t` (seconds from scene start) **or** `at_word` (+ `occurrence`, `offset`). Words match case/accent-insensitively; prefixes of 4+ letters match ("Llivia" ⇢ "Llívia,").
End: `duration` | `until_word` (+ `until_occurrence`, `until_offset`) | `until_t` | default = scene end.
Easing on a keyframe applies to the segment *into* it: `linear`, `easeInOutCubic` (default), `easeOutQuart`, `easeInOutQuart`, `easeOutBack`.

## Layer styles
| style | mode | look |
|---|---|---|
| `tint` | satellite | locked 0.55 RGBA tint, glow + white border |
| `highlight` | satellite | tint + yellow `#FFE600` glow border |
| `outline` | any | border + glow only |
| `hatch` | dark_cutaway | lifted (`lift` px) locked fill + diagonal white hatch + drop shadow |
| `flat` | any | solid locked fill + white border |
| `silhouette` | dark_cutaway | dark mystery shape with dashed white outline |
| `line` | any | line features (borders, routes) with glow |
Optional: `color` (palette key or hex), `width`, `opacity`, `lift`.

## Elements
| type | key fields |
|---|---|
| `HookTitle` | `accent`, `text`, `y_pct`, `size` |
| `Label` | `at`/`at_pct`, `text`, `size`, `text_color`, `uppercase` |
| `CalloutArrow` | `from`/`from_pct`, `to`/`to_pct`, `curve`, `label`, `gap` |
| `QuestionMarks` | `at`, `count`, `radius`, `size` |
| `DistanceRuler` | `from`, `to`, `label` (default auto "x km (y mi)"), `label_offset`, `badge_color` |
| `TravelArc` | `from`, `to`, `height`, `side`, `draw_s`, `label` (`"auto"` = distance) |
| `FlagWithTugArms` | `at`/`at_pct`, `left`, `right` (ES FR PT AD GB MA US MC), `spread`, `scale` |
| `ShiftingBorderSpline` | `feature`, `colors: [a, b]`, `flips`, `period_s`, `sweep_s` |
| `TrueScaleCityCompare` | `feature`, `target` or `target_feature`, `color`, `slide_s` |
| `StatBadge` | `at_pct`, `value` (+`prefix`,`suffix`,`decimals`, count-up) or `text`, `label`, `size` |
| `HotspotPin` | `at`, `label`, `size`, `label_size`, `label_dx/dy` |
| `GlowingBorderBar` | `feature` (line) or `coordinates`, `width`, `draw_s` |
| `Counter` | `steps: [{at_word, value}]`, `label`, `y_pct`, `size` |
Every element accepts `color` (palette key), `sfx` (name or `null`), `sfx_gain_db`.

---

# v2 additions (story styles)

```jsonc
{
  "schema_version": 2,
  "meta": {
    "story_style": "history-comedy",          // modern-geography | history-comedy | geopolitics-modern (style-presets.json)
    "style_overrides": { "music": { "bpm": 98 }, "transition": "dip" },   // optional hybrid, deep-merged
    "colors": { "priority": ["england"], "overrides": { "japan": "secondary" }, "de_min": 18, "hue_min": 15 },
    "music": { "enabled": true, "bed": "epic_playful_history", "bpm": 104, "bed_db": -24, "duck_db": -6 }
  },
  "geo": { "features": [
    { "id": "english_france_1429", "source": "inline", "country": "england", "clip_to": ["FRA"],
      "type": "Polygon", "coordinates": [[[-2.2, 48.55], "..."]], "label": [0.6, 49.0] }
  ] },
  "scenes": [{
    "mode": "parchment",                       // + satellite | dark_cutaway | strategy_hud | dark_tactical | cutaway
    "mode_at": [{ "at_word": "So", "mode": "cutaway" }],
    "transition": "whip_pan",                  // dip | whip_pan | cut | fire_burn (default: preset)
    "cutaway": { "backdrop": "court", "panels": 2, "start_panel": 0, "time_of_day": "dusk", "drift": 12,
                 "pans": [{ "at_word": "French", "panel": 1, "duration_s": 0.35 }] },
    "dialogue": [{ "text": "Heh, boy, that throne is mine.", "speaker": "edward", "country": "england", "pitch": -2 }]
  }]
}
```

## Story elements
| type | key fields |
|---|---|
| `CharacterPuppet` | `country`, `at`/`at_pct`, `panel`, `scale`, `facing`, `headwear`, `hair`, `hair_color`, `beard`, `expression`, `pose`, `prop`, `mount`, `emblem`, `skin`, `speaker` (talks on matching dialogue words), `bubble`, `enter` (pop/slide/drop), `release_s` (bow SFX) |
| `FlagFight` | `left`, `right` (palette keys), `at`/`at_pct`, `scale`, `gap`, `clashes` (4), `clash_period_s` (0.36), `brawl` |
| `FlagFighter` | `country`, `at`/`at_pct`, `facing`, `helmet` (knight/crown/none) |
| `HookBigStat` | `value` (+`prefix`,`suffix`,`from`,`count`,`count_s`) or `big`, `text`, `y_pct`, `size`, `text_color` |
| `RpgStatCard` | `title`, `subtitle`, `country`, `stats: [{icon: sword|crown|faith|shield|coin|heart|star|book|horse|people, label, value, suffix}]`, `stat_step_s`, `width` |
| `MoralePulse` | `at`/`at_pct`, `country` or `color`, `text` (+100), `rings`, `popups` |
| `EraLabel` | `at`/`at_pct`, `text`, `date`, `tone` (ink/gold/white), `pin`, `size` |
| `DateStamp` | `text`, `y_pct`, `size` |
| `TerritoryConquestWipe` | `feature`, `from`, `to`, `duration_s`, `delay_s`, `direction_deg` (0 = W→E, 90 = N→S), `opacity` |
| `FireBurnTransition` | `duration_s` (1.3), `switch_to` (mode from the midpoint on) |
| `StrategyHud` | `player`, `date: [y,m,d]`, `days_per_s`, `resources: {gold, men, prestige}`, `minimap: {center, zoom}` |
| `NationHealthBar` | `bars: [{country, label, value, to, at_word/t, duration_s}]`, `y_pct`, `width` |
| `NotificationToast` | `country`, `title`, `text`, `tone` (bad), `y_pct`, `width` |
| `StrategyChat` | `messages: [{from, country, text, at_word}]`, `zoom_at_word` / `zoom_t`, `zoom_offset` |
| `AlertBanner` | `tag`, `text`, `color`, `y_pct` |
| `TravelArc` | + `variant`: `travel` / `trade` (marching dashes) / `military` (arrowhead) |

## science-blueprint (`meta.story_style: "science-blueprint"`, see `templates/project-debug`)
Mode `blueprint`: engineering grid canvas (#0F52A8). Scene options `"blueprint": { "map": false, "origin_pct": [50, 46], "iris_s": 0.7, "label": "FIG. 01 — SPECIMEN", "grid_zoom": 1, "underlay": "satellite" }`.
Transition `blueprint_zoom` (preset default): into a blueprint scene the grid irises open from `origin_pct` while the previous look keeps zooming underneath (tiles for the blueprint scene's own camera are cached automatically); out of a blueprint scene an iris punches through the grid into the map. `mode_at` cuts to/from `blueprint` get the same iris.

| type | key fields |
|---|---|
| `SpecimenLens` | `specimen` (ink icon), `at`/`at_pct`, `radius` (300), `rotate`, `label` (italic gold), `handle`, `tint`, `badges: [{icon, color, label, at_word/t}]`, `orbit_r`, `badge_r`, `orbit_start_deg`, `orbit_spread_deg`, `orbit_deg_s` |
| `BigStatCluster` | `value` (+`prefix`,`suffix`,`from`,`count`,`count_s`) or `big`, `text`, `icon`, `icons` (12), `icon_size`, `ring_r`, `size`, `bar_color`, `at_pct` |
| `SpotlightSortZones` | `zones: [{label, color}] x2`, `tokens: [0,1,…]` (0 = left/cyan, 1 = right/magenta), `token_icon`, `step_s` (0.7), `delay_s` (0.3), `zone_r`, `zone_dx`, `at_pct` — a `tweezer_click` on every grab + drop |
| `InjectionTransform` | `count` (6), `columns` (3), `token_icon`, `agent` (bacterium), `agent_label`, `color` (#19C356), `step_s` (0.55), `delay_s` (0.4), `token_r`, `gap_x`, `gap_y`, `at_pct` — `bio_chime` on every hit |
| `MachineConveyor` | `stations: [{label, color}]`, `item_icon`, `speed` (px/s), `spacing`, `width`, `at_pct` |
| `NodeLinkChain` | `nodes: [{icon, label, color, at_word/t}]`, `y_pct`, `r`, `zigzag`, `step_s`, `blur` (px or `false`) |
| `VisualEquation` | `a`, `b`, `result`: `{icon, label, color, at_word/t, cross, check}`, `op` (`+` / `heart`), `y_pct`, `r`, `blur` |
| `ComparisonIconRow` | `target: {icon, label, color}`, `items: [{icon, label, value, at_word/t}] x5`, `target_y_pct`, `row_y_pct`, `target_r`, `item_r`, `delay_s`, `step_s`, `blur` |
| `MapMaskedChart` | `feature` (silhouette), `box_pct: [x, y, w, h]`, `mask` (`silhouette` / `box`), `mask_color` (#181D20), `title`, `x_labels`, `y_label`, `y_min`, `y_max`, `y_ticks`, `y_suffix`, `series: [{label, values, color \| gradient: [c0, c1], suffix, decimals}]`, `expand_s` (0.8), `draw_s` (1.8) |
| `ForegroundPropSlap` | `prop` (`swatter` / `stamp`), `at`/`at_pct` (impact point), `slap_s` (0.9 after start), `swing_s`, `hold_s`, `swing_deg`, `pivot_pct`, `insect` (true), `insect_icon`, `insect_size`, `text` ("SPLAT!"), `text_dy`, `stamp_text` |
| `BuzzingInsect` | `at`/`at_pct`, `radius`, `size`, `icon`, `trail` |
| `SciLabel` | `text` (italic gold), `sub`, `at`/`at_pct`, `to`/`to_pct` (leader line), `size`, `text_color` |
| `NumberCallout` | `text`, `caption`, `at`/`at_pct`, `size`, `rotate`, `bar_color` (#F97316) |
| `BlueprintCanvas` | framed blueprint inset over any mode: `at_pct`, `size_pct`, `label` |
| `HeatmapOverlay` (plane) | `points: [{at, r_deg, w, at_word/t}]`, `band: {lat_min, lat_max, w}`, `clip` (`"context"` or feature ids), `colors` ([#FF2A1A, #FF6B00]), `opacity`, `spread_s`, `pulse` |
| `StateSpotlightLayer` (plane) | `wash: [feature ids]` (icy blue), `targets: [{feature, label, label_at, at_word/t}]` (#F0F4F8 spotlight), `pins: [{at, label, color, at_word/t}]`, `tint`, `spot`, `step_s`, `label_size` |

Ink icons (`icon`, `specimen`, `token_icon`, …): `mosquito`, `virus`, `bacterium`, `human`, `snake`, `dog`, `crocodile`, `shark`, `egg`, `heart`, `dna`, `thermometer`, `factory`, `cross`, `check`.
