# Maexplainer — map-explainer video studio

A reusable studio for vertical (**1080×1920, 30 fps**) map explainer shorts, packaged as the
Claude Code skill **`/map-explainer-pro`**. Claude analyses the topic, picks a **story style**, writes a
storyboard; scripts fetch real geometry and satellite tiles, color every country with its **real flag
colors**, voice it, score it, render it CPU-only, and QA the result.

## Story styles

| preset | for | look | sound |
|---|---|---|---|
| `modern-geography` | borders, enclaves, true size, "strangest…" | Esri satellite + dark hatched cutaway, Montserrat ExtraBold, rulers / enclaves / size comparisons / counters | `curious_marimba` 112 BPM (off by default) |
| `history-comedy` | wars, empires, kings, revolutions | satellite hook → **parchment** vintage maps → **strategy HUD** (resource bar, health bars, toasts, mini-map, multiplayer chat gag) → **2.5D cutaways** (battlefield, village, court, parliament, fleet) with whip-pans; Cinzel era labels `ORLÉANS (1429)`; chibi **CharacterPuppets** and helmeted **FlagFighters**; RPG stat cards, morale pulses, conquest wipes, fire-burn transitions; italic pitched character lines | `epic_playful_history` 104 BPM |
| `geopolitics-modern` | trade, sanctions, straits, alliances | satellite + **dark tactical** map (navy, cyan grid), Rajdhani type, trade / military arcs, alert banners | `tense_geopolitics` 92 BPM |
| `science-explainer` | science, tech, health, company projects told across real places | **satellite-globe flights** with **zoom** transitions cut against a flat **blueprint** lab set; line-art **icon swarms**, magnifier **lenses** with count badges, **linked badges** (org charts, A vs B), **hero-prop** visual puns, danger **heat-spots** on the map, a translucent **line chart** for the proof | `bright_lab_pulse` 100 BPM + pop / ding / click hits |

Set `meta.story_style` (or `init_project.py --style …`); blend hybrids with `meta.style_overrides`.
Presets live in `.claude/skills/map-explainer-pro/references/style-presets.json`.

## Clean on-screen UI

The shared overlays use a clean, high-contrast look (tokens in `engine/src/lib/ui.ts`):
**karaoke subtitles** (the word being spoken sits on an accent-colored chip; spoken words white, upcoming
words dimmed), **frosted-glass stat cards** with an accent rail and a tracked caption, **hook titles** with
the accent phrase in a solid highlight chip, map labels with soft shadows and a growing accent underline,
pins with glass label chips, and calmer motion (rise + blur-in, a small 4 % overshoot instead of a big pop).
The accent comes from `style.accent` (default `#FFE600`). Storyboard fields are unchanged.

## Automatic flag colors

`references/flag-colors-world.json` holds `[primary, secondary, accent, stroke]` flag colors for all 193 UN
members + observers, partially recognised states and territories, and ~55 historical powers (England,
Kingdom of France, Burgundy, Roman / Byzantine / Ottoman / Spanish / British / Mongol empires, HRE, USSR…).
`scripts/color_resolver.py` gives every country in a storyboard its primary color and, whenever two
countries share a scene and collide (CIEDE2000 ΔE < 18 or hue within 15°), falls back to the secondary,
then accent, then a hue-shifted primary — one stable color per country per video. Enclaves and
dependencies inherit their parent; conquest swaps (England red → France blue) are always distinct.

```bash
python3 .claude/skills/map-explainer-pro/scripts/color_resolver.py --pair philippines china japan
python3 -m unittest discover -s .claude/skills/map-explainer-pro/scripts/tests -v   # 24 tests
```
Storyboards without `story_style` (the original Spain/Caspian/Mosi videos) keep the legacy locked palette.

![pipeline](https://img.shields.io/badge/pipeline-storyboard→geo/tiles→audio→render→QA-2A9BB0)

## Repo layout

```
.claude/skills/map-explainer-pro/     the skill (auto-loaded by Claude Code in this repo)
├── SKILL.md                          6-stage pipeline + story-style selection
├── references/style-presets.json     modern-geography · history-comedy · geopolitics-modern · science-explainer
├── references/reference-breakdowns.md  turning a reference-video breakdown report into storyboard decisions
├── references/flag-colors-world.json flag colors for every country + historical empires/kingdoms
├── references/country-colors.json    legacy LOCKED palette (v1 storyboards)
├── references/storyboard-schema.md   storyboard.json reference (v1 + v2 story elements)
├── templates/spain-borders/          7-scene "Spain's Strangest Borders" (modern-geography)
├── templates/hundred-years-war/      8-scene "Hundred Years' War" (history-comedy)
├── templates/sterile-mosquitoes/     8-scene "Why Scientists Release Millions of Mosquitoes" (science-explainer)
└── scripts/
    ├── init_project.py               1  workspace setup (--template, --style)
    ├── fetch_geo_and_tiles.py        3  Natural Earth 10m + OSM geometry (+ clip_to), Esri tiles, preset fonts, palette
    ├── color_resolver.py                flag colors + collision avoidance + enclave inheritance (tests/ has unit tests)
    ├── sound_engine.py               4  VO + word timestamps, pitched character lines, 13 SFX, 3 genre beds, −6 dB ducking, −15 LUFS
    ├── render_chunks.mjs             5  resumable 150-frame chunk render + FFmpeg concat + audio mux
    ├── preview_stills.mjs               fast visual previews
    ├── qa_check.py                   6  container / loudness / locked-color pixel QA
    └── mxp_common.py                    shared camera + projection + timing math (mirrors the engine)
engine/                               Remotion 4: tiles + d3-geo SVG map modes, 2.5D cutaways, vector puppets, HUD — no WebGL
projects/<slug>/                      one folder per video (storyboard.json, assets/, out/)
Magexplainer/                         earlier MapLibre-based engine + its videos (legacy, untouched)
```

## Setup

```bash
cd engine && npm ci && cd ..
pip install -r .claude/skills/map-explainer-pro/scripts/requirements.txt   # numpy scipy requests shapely edge-tts
# needs ffmpeg + ffprobe on PATH (ffmpeg with rubberband for pitched character lines; falls back to asetrate)
```

### Environment variables

| variable | required | purpose |
|---|---|---|
| `ELEVENLABS_API_KEY` | optional | ElevenLabs voiceover with character-level timestamps. If unset, the free **edge-tts** voice `en-US-AndrewNeural` (word boundaries) is used automatically. |
| `MXP_NO_OVERPASS` | optional | `1` skips Overpass and uses Nominatim directly (useful behind restrictive proxies). |
| `MXP_ENGINE` | optional | path to `engine/` when the skill is used from another repo. |
| `MXP_CACHE` | optional | cache dir for Natural Earth downloads and render bundles (default `~/.cache/map-explainer-pro`). |

## Using it from Claude Code

The skill loads automatically in this repo. Example prompts:

- `/map-explainer-pro Make "Italy's Strangest Borders": San Marino, Vatican, Campione d'Italia, Livigno. ~60 s.`
- `/map-explainer-pro True-size short: how many Luxembourgs fit inside Texas? dark cutaway counter, then satellite.`
- `/map-explainer-pro Re-render the spain-borders-sample project with a slower Pheasant Island scene and push it.`
- `/map-explainer-pro Baarle-Nassau vs Baarle-Hertog enclaves, 45 s, edge-tts voice, render scenes 1-2 as a test first.`
- `/map-explainer-pro History comedy: the War of the Spanish Succession in 60 s, strategy HUD gag + a tribunal cutaway.`
- `/map-explainer-pro Geopolitics short on the Strait of Hormuz: dark tactical map, oil trade arcs, alert banner.`

To use the skill in **another** Claude Code setup, copy `.claude/skills/map-explainer-pro/` into that
project's (or your user) `.claude/skills/`, and either keep this repo's `engine/` next to it or set `MXP_ENGINE`.

## Manual pipeline

```bash
SK=.claude/skills/map-explainer-pro
python3 $SK/scripts/init_project.py my-video --template spain-borders     # 1 workspace (or --template hundred-years-war)
$EDITOR projects/my-video/storyboard.json                                 # 2 storyboard
python3 $SK/scripts/fetch_geo_and_tiles.py projects/my-video              # 3 geo + tiles
python3 $SK/scripts/sound_engine.py projects/my-video                     # 4 audio
node $SK/scripts/render_chunks.mjs projects/my-video --out out/my-video.mp4   # 5 render (re-run to resume)
python3 $SK/scripts/qa_check.py projects/my-video out/my-video.mp4        # 6 QA
git add -f projects/my-video/out/my-video.mp4                             # deliverable only
```

Preview in Remotion Studio: `cd engine && npx remotion studio src/index.ts --public-dir=../projects/my-video`.

## Reference templates & samples

| template | style | sample render |
|---|---|---|
| `templates/spain-borders` | modern-geography | `projects/spain-borders-sample/out/test-spain-borders.mp4` — scenes 1–2 (0–12.6 s): satellite hook with locked Spain/France/Portugal tints, dark-cutaway neighbour counter |
| `templates/hundred-years-war` | history-comedy | `projects/hundred-years-war-sample/out/test-history-style.mp4` — 0–12 s: satellite hook with England red / royal-France blue tints, flag-fighter sword clash → dust-cloud brawl, `116 YEARS OF WAR`, parchment 1337 flashback (date stamp, Cinzel `PARIS (1337)`, English Gascony), whip-pan into the court cutaway where Edward III says a pitch-shifted *“Heh, boy…”*; epic-playful bed at −15 LUFS |

The Hundred Years' War template's 8 scenes: hook flag-fight + 116 years → parchment 1337 claim →
battlefield cutaway with whip-pans (longbowmen vs mounted knights, Crécy / Agincourt) → strategy HUD
(Burgundy alliance toast, France health 100 → 18 %, *gg ez / lol / “Um, no.”* chat gag) → Joan of Arc RPG
stat card `0 / 0 / 100` + morale pulse → Loire campaign conquest wipe (`ORLÉANS (1429)`) → tribunal
cutaway + fire-burn transition → 1453 finale with Calais. QA reports sit next to each MP4 (`.qa.json`).

## Credits

Imagery © Esri, Maxar, Earthstar Geographics and the GIS User Community (World Imagery tiles, cached
locally for rendering). Boundaries © Natural Earth (public domain) and © OpenStreetMap contributors (ODbL).
Montserrat, Cinzel and Rajdhani fonts (SIL OFL). Characters, flags-as-fighters, HUD and cutaway art are
original vector designs inspired by the general genre of comedic history map explainers.

## Install as a Claude Code plugin

The `map-explainer-pro` skill ships as a plugin, so `/map-explainer-pro` works in any project:

```
/plugin marketplace add beberofenice-code/Maexplainer
/plugin install map-explainer-pro@maexplainer
```

The plugin lives in `plugins/map-explainer-pro/`; `.claude/skills/map-explainer-pro` is a symlink to it,
so sessions opened on this repo keep loading the skill directly.
