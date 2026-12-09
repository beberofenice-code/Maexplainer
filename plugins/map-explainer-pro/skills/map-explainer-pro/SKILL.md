---
name: map-explainer-pro
description: Produce a finished vertical (1080x1920, 30 fps) map explainer video end-to-end in one of several story styles — modern geography (satellite + hatched cutaway), history comedy (parchment maps, chibi character puppets, flag-fighters, 2.5D cutaways, strategy-game HUD, RPG stat cards), modern geopolitics (dark tactical map, trade/military arcs, alert banners) or science & tech explainers (satellite-globe flights cut against a blue blueprint "lab" set, line-art icon swarms, magnifier lenses, linked badges, hero-prop puns, danger heat-spots, line-chart proof). Storyboard JSON, Natural Earth + OSM geometry, automatic real flag colors for every country/empire with collision avoidance, offline Esri tiles, ElevenLabs (or free edge-tts) voiceover with word timestamps and pitched character lines, synthesized SFX + genre music bed at -15 LUFS, CPU-fast WebGL-free Remotion render in resumable chunks, automated QA and git push. Use for "map explainer", "strangest borders", enclave/exclave, true-size, history / war / empire explainers, geopolitics shorts, science / tech / company-project explainers, remaking the rhythm of a reference video from a breakdown report, or when the user types /map-explainer-pro.
---

# /map-explainer-pro — map-explainer video studio

Six-stage pipeline. Every stage is a script in `scripts/`; every video is **data**
(`projects/<slug>/storyboard.json`). Only touch `engine/` when a genuinely new visual is needed.

Paths below are relative to the repo root (the folder containing `engine/` and `.claude/`).
`SK=.claude/skills/map-explainer-pro`. If `engine/` is missing (skill imported into another repo),
clone `https://github.com/beberofenice-code/Maexplainer` and point `MXP_ENGINE=<clone>/engine`.

| # | Stage | Command | Output |
|---|-------|---------|--------|
| 1 | Style + workspace | pick `story_style`, then `python3 $SK/scripts/init_project.py <slug> [--template <name>] [--style <preset>]` | `projects/<slug>/`, palette, `style.json` |
| 2 | Storyboard JSON | write `projects/<slug>/storyboard.json` (schema: `references/storyboard-schema.md`) | — |
| 3 | Geo + tiles + colors | `python3 $SK/scripts/fetch_geo_and_tiles.py projects/<slug>` | `assets/geo/features.geojson`, `assets/tiles/**`, fonts, `country-colors.json`, `style.json` |
| 4 | Audio | `python3 $SK/scripts/sound_engine.py projects/<slug>` | `assets/audio/{vo,mix}.wav`, `timestamps.json`, `sfx/*.wav` |
| 5 | Render | `node $SK/scripts/render_chunks.mjs projects/<slug> --out out/<slug>.mp4` | `projects/<slug>/out/<slug>.mp4` |
| 6 | QA + push | `python3 $SK/scripts/qa_check.py projects/<slug> out/<slug>.mp4` then commit/push | `out/<slug>.qa.json` |

Preview stills any time after stage 3: `node $SK/scripts/preview_stills.mjs projects/<slug> [--per-scene 2 | --frames 30,200]`
(→ `projects/<slug>/out/stills/`). **Look at them** before a full render.

## Stage 1 — analyse the topic, choose a story style, set up the workspace
Read the user's topic and pick the preset from `references/style-presets.json` (`best_for` keywords help).
Never force every video into the Spain look.

| `story_style` | pick when the topic is… | maps / stage | type | toolkit | music bed |
|---|---|---|---|---|---|
| `modern-geography` | borders, enclaves, true size, "strangest", rivers, islands, distances | `satellite` + `dark_cutaway` (hatched) | Montserrat ExtraBold | rulers, enclaves, `TrueScaleCityCompare`, `Counter`, `FlagWithTugArms` | `curious_marimba` 112 BPM (off by default) |
| `history-comedy` | wars, empires, kings, revolutions, dynasties, treaties ("Joan of Arc / Hundred Years' War") | `satellite` hook → `parchment` flashbacks → `strategy_hud` → `cutaway` scenes | Montserrat + **Cinzel** era labels `ORLÉANS (1429)` | `FlagFight`, `CharacterPuppet`, `HookBigStat`, `RpgStatCard`, `MoralePulse`, `NationHealthBar`, `StrategyChat`, `TerritoryConquestWipe`, `FireBurnTransition`, whip-pans | `epic_playful_history` 104 BPM |
| `geopolitics-modern` | sanctions, trade routes, straits, alliances, military tension today | `satellite` + `dark_tactical` | Rajdhani tech type | `TravelArc variant: trade/military`, `AlertBanner`, `StatBadge`, `NotificationToast` | `tense_geopolitics` 92 BPM |
| `science-explainer` | a science / tech / health / company-project story told across real places ("why release millions of mosquitoes", "how a vaccine is made", "the chip factory that…") | `satellite` globe flights + `blueprint` lab set, `zoom` transitions | Montserrat, italic species/term labels | `IconSwarm`, `LensCallout`, `IconRow`, `LinkedBadges`, `HeroIcon`, `HeatSpots`, `LineChartPanel` | `bright_lab_pulse` 100 BPM; pops/dings/clicks |

- Hybrids: keep the closest preset and override pieces with `meta.style_overrides` (deep-merged: fonts, accent, music, transition, auto_sfx…), e.g. a geography short with one parchment flashback, or a history short using `dark_tactical` for a modern epilogue. Any mode/element works in any style.
- Templates: `templates/spain-borders` (modern-geography), `templates/hundred-years-war` (history-comedy) and `templates/sterile-mosquitoes` (science-explainer). Start from the nearest one: `init_project.py <slug> --template hundred-years-war` (`--style` sets `meta.story_style`).
- **Reference video?** If the user supplies a breakdown report (shot list, transitions, SFX hits…), read `references/reference-breakdowns.md` and copy its *jobs, rhythm and sound density*, never its pictures, logos or characters.
- `init_project.py` creates `assets/{geo,tiles,audio,fonts}`, `out/`, writes the resolved palette + `style.json` and runs `npm ci` in `engine/` if needed.
- Requirements: Node ≥ 18, Python 3.10+ with `numpy scipy requests shapely` (`edge-tts` optional), `ffmpeg`/`ffprobe` (with `rubberband` for character pitch), Chromium.

## Stage 2 — storyboard (the creative work)
Read the template of your style first and copy its pacing. Rules for every style:
- **5–8 scenes, 4–11 s each, 45–75 s total.** One fact per scene; hook in the first 2 s.
- Narration is written per scene; **time everything with `at_word`** so visuals land on the spoken word. Spell numbers as words in narration where they should be read naturally ("a hundred and sixteen") and show digits on screen.
- Something new every 1–3 s: a layer, label, pin, character, counter step, arc, pan or camera move.
- Screen-space elements use `at` (lng,lat — follows the map), `at_pct` ([x%, y%] of frame) or `at_feature`. Keep text between y 10–70 %; subtitles live at `meta.subtitles.y_pct` (76–80 %).
- Camera zoom guide (512-px world): 3–4 continent, 4.5–5.5 country, 7–9 region, 11–13 town, 15–17.5 street. Pitch ≤ 32°.

**Colors are automatic — never write ad-hoc hex for countries.** `scripts/color_resolver.py` gives every
country / empire its real flag color from `references/flag-colors-world.json` (all 193 UN members +
observers, territories, and ~55 historical states: `england`, `kingdom_of_france`, `burgundy`,
`roman_empire`, `byzantine_empire`, `ottoman_empire`, `spanish_empire`, `ussr`, `holy_roman_empire`, …).
Each entry is `[primary, secondary, accent, stroke]`. When two countries share a scene and their
primaries collide (CIEDE2000 ΔE < 18 or hue within 15°), the later one falls back to its secondary,
then accent, then a hue-shifted primary — one stable color per country for the whole video.
Enclaves (`"parent"`) and NE dependencies inherit their sovereign; conquest pairs are guaranteed distinct.
Steer with `meta.colors.priority` (who keeps their primary) and `meta.colors.overrides`
(`{"japan": "secondary"}` or a hex). Historical regions on modern geometry: inline rough polygon +
`"country": "england"` + `"clip_to": ["FRA"]` (clipped to real coastlines). Storyboards without
`story_style` keep the legacy locked palette (`references/country-colors.json`) unchanged.
Check any group quickly: `python3 $SK/scripts/color_resolver.py --pair spain france portugal`.

### history-comedy recipe (see `templates/hundred-years-war`)
1. **Hook** (satellite): flag tints + `FlagFight` (two helmeted flag-fighters clash, sparks, then `brawl: true` dust cloud; end it with `until_word` so the map breathes) + `HookBigStat` ("116 / years of war").
2. **Flashback** (`parchment`): `DateStamp` "1337", `EraLabel` `PARIS (1337)` with `pin`, historical regions fade in; `mode_at` → `cutaway` for the punchline.
3. **Cutaways** (`mode: "cutaway"`, `cutaway: {backdrop: battlefield|village|court|parliament|fleet, panels, pans}`): `CharacterPuppet`s per `panel`; `pans` whip-pan between opposing groups on the words that name them.
4. **Character lines**: put the line in the narration and declare it in `scene.dialogue` (`{"text": "Um, no.", "speaker": "france_player", "country": "kingdom_of_france", "pitch": 4}`); the VO slice is pitch-shifted, subtitles go italic + quoted in the speaker's color, and a puppet with matching `speaker` talks.
5. **Strategy HUD gag** (`strategy_hud`): `StrategyHud` (player flag, resources, ticking date, mini-map), `NotificationToast`, `NationHealthBar` (100 → 18), `StrategyChat` messages + `zoom_at_word`.
6. **RPG card**: `RpgStatCard` with 3 icon counters (`0 / 0 / 100`) + `MoralePulse` "+100".
7. **Campaign**: `TerritoryConquestWipe` (`from` → `to`, `direction_deg`) on a region, era labels for battles.
8. **Turn**: `FireBurnTransition` with `switch_to` (mode changes at its midpoint), then a finale `HookBigStat`.
Scene entrances default to the preset's `transition` (`whip_pan` here; `dip`, `cut`, `fire_burn`, `zoom` per scene).

### science-explainer recipe (see `templates/sterile-mosquitoes`, benchmark in `references/reference-breakdowns.md`)
Write the narration on these **9 jobs** (merge neighbours into one scene when short):
1. **Hook** (satellite, 0–3 s): the counter-intuitive claim in the first sentence; fast pull-out street → region; `HookBigStat` ("MILLIONS") + `IconSwarm` around the place.
2. **What it is for** + 3. **its name as a visual pun**: `HeroIcon` (swatter, shield, syringe, chip…) swings in with a `chip` label, whips out at `until_word`.
4. **Bridge** into the lab: `transition: "whip_pan"` into `mode: "blueprint"` (`blueprint: {drift, zoom_per_s}` keeps the set breathing).
5. **The subject in numbers**: `IconSwarm` (line icons fly in) + counting `HookBigStat` → `LensCallout` on the one that matters (italic label) → `IconRow` of what it causes, each item on its word.
6. **Stakes on the map**: world view, `HeatSpots` (danger zones bloom) + `IconRow` comparison with `highlight` on the winner/loser.
7. **Mechanism** (blueprint): one icon beat per clause, e.g. `HeroIcon icon: machine` → `IconSwarm` stream → `LinkedBadges` (sort A vs B, org chart "team → parent company") → `LensCallout icon: syringe` → `IconSwarm variant: badge` ("good" agents).
8. **Proof with a number *and* a chart**: fly to where it works; `IconSwarm variant: badge` on the map, `StatBadge`, then `LineChartPanel` (`headline` "-77%"), which shrinks away at its end.
9. **Bring it home**: pull out to places the viewer knows, `Label`s that follow the map, `HeatSpots` for the coming problem.
Pacing benchmark: ~4.3 s per shot, a beat every 1–3 s, ~11 transitions/min (mostly `zoom`), ~30 SFX hits/min (pops ≈ 60 %, dings ≈ 35 %, clicks). Icons: `mosquito bug virus bacteria cell dna flask syringe microscope machine swatter shield skull person drop egg leaf factory chip satellite globe ship plane shark snake house bolt check cross nobite dot`. Colour words for these elements: `good danger orange male female yellow line accent`, any hex, or any country key.

## Stage 3 — geometry, tiles, colors, fonts
- Countries: Natural Earth 10m (`source: natural_earth`, `adm0_a3`). Shared borders: `ne_boundary` with `between`.
- Micro-geography: `source: osm` + `osm: "R123"` → Overpass → Nominatim → `fallback_coordinates`; or `inline`. Any polygon may add `clip_to` (needs shapely).
- Coarse Natural Earth parts/holes for an enclave are replaced by the precise child geometry automatically (historical `country`/`clip_to` regions are overlays and are skipped).
- Writes `assets/country-colors.json` (resolver report printed) and `assets/style.json`, and caches the preset's Google fonts (Montserrat / Cinzel / Rajdhani).
- Tiles only for `satellite` scenes, planned from the camera path. `--scenes 1-2` limits tiles; `--dry-run` prints the plan. `MXP_NO_OVERPASS=1` skips Overpass.

## Stage 4 — audio
- `ELEVENLABS_API_KEY` set → ElevenLabs `with-timestamps` (default voice "Brian", model `eleven_v4`); otherwise free `edge-tts`. `--allow-silent` for layout work.
- **Continuous narration (default)**: the whole script in ONE call, split back into scenes at each scene's first word; scene length = narrator time. VO cached by content hash → re-runs cost no credits.
- Character dialogue: `scene.dialogue` lines are pitch-shifted in place (`rubberband`, duration preserved, `pitch` in semitones, optional `gain_db`) and tagged in `timestamps.json` (`style: "line"`, `speaker`, `speaker_country`, `pitch`).
- SFX are cued automatically per element (preset `auto_sfx` overrides; `"sfx": "<name>"` / `null` per element): `whoosh_deep`, `whip_pan`, `pop_marimba`, `paper_slide`, `sword_clash` (every FlagFight impact), `bow_release`, `ui_alert_ping`, `chat_pop` (each chat message), `morale_chime`, `fire_crackle`, `tug_stretch`, `border_flip`, `chime_reveal`, `ding`, `pop_soft`, `click_ui`. Cutaway pans and `mode_at` cuts get whips automatically. Science toolkit: a pop per `IconRow` item / `LinkedBadges` node, a ding on `IconRow.highlight` and when a `LineChartPanel` finishes drawing, whips on `HeroIcon` in/out.
- Music bed from the preset (`meta.music` overrides): `curious_marimba` · `epic_playful_history` · `tense_geopolitics` · `bright_lab_pulse`; side-chain ducked **−6 dB** under VO; final two-pass loudnorm to `meta.lufs` (−15 LUFS, −1.5 dBTP). modern-geography keeps the bed off by default (user preference), the other presets enable it.
- Audio-only edits don't invalidate rendered chunks: re-run `sound_engine.py` then `render_chunks.mjs` (re-mux only).

## Stage 5 — render
- `render_chunks.mjs` bundles once (cached), renders 150-frame chunks with all CPU cores and joins them losslessly; **re-run the same command to resume**. `--scenes 1-2` or `--seconds 0-12` for tests, `--fresh` to force.
- Pure DOM/SVG + `<img>` tiles: no WebGL. Cutaways, puppets and HUD are vector SVG (≈ 12 s of video in ~45 s on 4 cores).

## Stage 6 — QA & delivery
- `qa_check.py` must print `ALL CHECKS PASSED`: H.264/yuv420p 1080×1920@30, AAC, loudness ±1.5 LU, true peak, and pixel probes comparing each visible country layer with its resolved color (hatch / game fills ΔRGB ≤ 40; satellite tint, parchment and tactical fills hue Δ ≤ 30°). Cutaway / blueprint frames and conquest-covered layers are skipped. If a probe fails because a story element genuinely covers the country, fix the storyboard (end the element earlier), not the check.
- Eyeball 3–4 frames; unit tests: `python3 -m unittest discover -s $SK/scripts/tests`.
- Commit sources (storyboard, geo, timestamps, VO mp3 cache); tiles/chunks/out are git-ignored — force-add only final MP4s: `git add -f projects/<slug>/out/<slug>.mp4`. Push to the working branch.

## Engine reference (`engine/`)
Modes (`scene.mode`, `mode_at`): `satellite` · `dark_cutaway` · `parchment` (sepia land `#C9B99B`, muted ocean `#7D93A1`, ink borders, paper grade) · `strategy_hud` (game map) · `dark_tactical` (navy, cyan grid, scanlines) · `cutaway` (2.5D parallax stage, no map) · `blueprint` (flat blue grid lab set `#034587`, no map; `scene.blueprint: {drift: [px/s, px/s], zoom_per_s, grid}`).
Scene entrances (`scene.transition` / preset): `dip` · `whip_pan` · `cut` · `fire_burn` · `zoom` (punch-in from 1.5× with blur + brightness flash).
Layer styles (default per mode): `tint`/`highlight` (satellite) · `hatch`/`silhouette` (dark_cutaway) · `parchment` · `game` · `tactical` · `flat` · `outline` · `line`.
Elements — geography: `HookTitle`, `Label`, `CalloutArrow`, `QuestionMarks`, `DistanceRuler`, `TravelArc` (`variant: travel|trade|military`), `FlagWithTugArms`, `ShiftingBorderSpline`, `TrueScaleCityCompare`, `StatBadge`, `HotspotPin`, `GlowingBorderBar`, `Counter`.
Story toolkit: `CharacterPuppet` (`headwear` crown|knight_helmet|peasant_scarf|hood|modern_suit, `hair`, `beard`, `expression` neutral|happy|angry|smug|worried|shocked|determined, `pose` idle|wave|point|raise|hold|swing|shrug|cross|draw_bow, `prop` sword|bow|banner|scroll, `mount: war_horse`, `emblem`, `speaker`, `bubble`, `panel`, `enter`), `FlagFighter`, `FlagFight`, `HookBigStat`, `RpgStatCard`, `MoralePulse`, `EraLabel`, `DateStamp`, `TerritoryConquestWipe` (plane), `FireBurnTransition`, `StrategyHud`, `NationHealthBar`, `NotificationToast`, `StrategyChat`, `AlertBanner`.
Science toolkit (`engine/src/components/sciencefx.tsx`, shared `GLYPHS` line-art icon set): `IconSwarm` (`icon`, `count`, `area_pct` or `at` + `radius_km|radius_px`, `from` left|right|top|bottom|center, `variant` line|badge|dot), `LensCallout` (`icon`, `label`, `badge_value`/`badge`), `IconRow` (`items[{icon,label,color,at_word}]`, `highlight`), `LinkedBadges` (`nodes[{id,text|icon,sub,color,at_pct|at,at_word}]`, `links`), `HeroIcon` (`icon`, `chip`, `enter` swing|pop|drop, `exit` whip|fade), `HeatSpots` (plane; `points[[lng,lat,km]]`), `LineChartPanel` (`series[{label,color,values}]`, `x_labels`, `headline`). Flags for any palette key via `NationFlagArt` (heraldry for England, Scotland, royal France, Burgundy…, else a flag-color triband).
New element = component in `engine/src/components/`, registered in `SCREEN_ELEMENTS` / `PLANE_ELEMENTS` (`engine/src/MapExplainer.tsx`), plus an `AUTO_SFX` entry in `scripts/mxp_common.py` (and the country fields in `color_resolver.ELEMENT_COUNTRY_FIELDS` if it names countries). Camera/projection math is mirrored in `engine/src/lib/{camera,mercator,timing}.ts` ↔ `scripts/mxp_common.py` — change both together.
