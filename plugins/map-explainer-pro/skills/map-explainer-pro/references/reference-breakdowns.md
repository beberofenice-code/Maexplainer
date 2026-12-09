# Learning from reference videos (breakdown reports)

Users may hand over a **video breakdown report** (e.g. a REA-VIDEO `report.html`: shot list, narrative
line, transitions, text timeline, SFX hits, measured colours). Use it to copy the **method and rhythm**,
never the pictures: same jobs in the same order, refilled with the user's own topic, facts and art.
Do not reproduce a reference's logos, brand marks, characters or exact frames.

## Report field → storyboard decision

| report section | what to take | where it goes |
|---|---|---|
| *Narrative line* (time · job · what it says) | the sequence of **jobs** (grab attention → set scene → add info → show evidence → conclude) | one scene (or a `mode_at` cut) per job; write new narration for each |
| *Shot list* (avg shot length, camera) | pacing: avg shot length, how often the picture changes | scene lengths; a new layer/element/camera beat every 1–3 s |
| *Scenes* (S1 satellite globe, S2 blueprint grid…) | which **map modes / stages** exist and how often they alternate | `scene.mode`, `mode_at`, `meta.story_style` |
| *Transitions* (zoom ×5, slide ×5, whip ×1, dissolve, wipe) | the dominant entrance | preset `transition` or per-scene `transition` (`zoom`, `whip_pan`, `cut`, `dip`, `fire_burn`) |
| *Text timeline* (big numbers, object-following labels, keyword colour) | which words become on-screen text and how big | `HookBigStat`, `Label` (`at` follows the map), `LensCallout` label, `StatBadge` |
| *Packaging* (subtitle position, keyword highlight) | subtitle y and highlight behaviour | `meta.subtitles.y_pct`; karaoke chip is built in |
| *Sound* (SFX hits, types, times; voice coverage; loudness) | SFX palette and density (hits/min), voice share | preset `auto_sfx`, `transition_sfx`, scene `sfx`; `meta.music` |
| *Picture scenes* (ground / drawn colours, motion %/s) | palette and camera speed | `meta.style_overrides.mode_palettes`, camera keyframe zoom deltas |
| *Props* (fly swatter, syringe, chart panel) | the visual vocabulary: one concrete icon per abstract idea | `HeroIcon`, `IconSwarm`, `LensCallout`, `LineChartPanel` … |

Workflow: read the report → pick the nearest `story_style` → list the reference's jobs in a table next to
your own beats → write the storyboard → render stills at the same beat times as the reference shots and
compare rhythm, not looks.

## Benchmark: 68 s science/tech explainer (basis of `science-explainer`)

Measured from a breakdown of a vertical 1080×1920 explainer about a sterile-mosquito release programme
(code-rendered motion graphics, TTS voice-over, no on-screen presenter):

- **Structure (9 jobs):** counter-intuitive hook stated in the first sentence (0–3 s) → what it is for →
  the project's name as a visual pun → bridge into a lab set → the subject in numbers (3,500 species → the
  one that matters, in a lens) → stakes on a real map (deadliest animal, danger zones) → who / how in the
  lab set (rear → sort → infect → "good bugs") → proof with a number **and** a chart (release rate, −80 %)
  → bring it home to places the viewer knows.
- **Two sets only:** photoreal satellite globe with tilted camera flights (13 of 16 shots) + a flat blue
  blueprint grid (`#034587` ground, thin grid lines) for the mechanism.
- **Rhythm:** 16 shots, 4.3 s average; a new visual beat every 1–3 s timed to the narration;
  13 transitions in 68 s, mostly **zoom transitions** and slides, one whip-pan into the lab set.
- **Visual vocabulary:** white line-art icons on blue; flat orange/green/red vector props; translucent
  white / colour masks on map regions; red heat zones spreading; green dots for the "good" agent;
  a semi-transparent dark line chart that appears over the map and shrinks away.
- **Text:** few on-screen words, big: a yellow count callout, an orange count badge, italic species name,
  yellow title with arrow, labels that follow places on the map; keywords change colour as spoken.
- **Sound:** TTS voice on 68 % of the runtime; 33 SFX hits (≈ 29/min): pops ≈ 60 %, dings ≈ 35 %,
  clicks ≈ 5 %, dings on cuts; mix around −17.6 dBFS, one continuous bed under everything.

`science-explainer` encodes this as defaults: `satellite` + `blueprint` modes, `zoom` transition with a
`ding`, `pop_soft` / `ding` / `click_ui` auto SFX, the `bright_lab_pulse` bed, and the template
`templates/sterile-mosquitoes` (8 scenes, ≈ 53 s) laid out on the same 9 jobs.
