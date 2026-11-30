import json, math, sys
from pathlib import Path
R = 6371.0
P = (-73.9855, 40.758)  # Times Square, NYC
def dist(a, b):
    l1, p1, l2, p2 = map(math.radians, (a[0], a[1], b[0], b[1]))
    h = math.sin((p2-p1)/2)**2 + math.cos(p1)*math.cos(p2)*math.sin((l2-l1)/2)**2
    return 2*R*math.asin(math.sqrt(h))
def dest(c, brg, d):
    l, p = math.radians(c[0]), math.radians(c[1]); b = math.radians(brg); k = d/R
    p2 = math.asin(math.sin(p)*math.cos(k) + math.cos(p)*math.sin(k)*math.cos(b))
    l2 = l + math.atan2(math.sin(b)*math.sin(k)*math.cos(p), math.cos(k)-math.sin(p)*math.sin(p2))
    return (math.degrees(l2), math.degrees(p2))
def ring(c, r, n=180):
    pts = [list(map(lambda v: round(v, 4), dest(c, 360*i/n, r))) for i in range(n)]
    return pts + [pts[0]]
def annulus(c, r, w=14):
    outer = ring(c, r + w/2); inner = ring(c, r - w/2)[::-1]
    return [outer, inner]
A, B, C = (-81.6, 44.9), (-67.6, 46.1), (-77.3, 35.0)
rA, rB, rC = dist(A, P), dist(B, P), dist(C, P)
# second intersection of A & B
best = []
for i in range(3600):
    q = dest(A, i/10, rA); e = abs(dist(q, B) - rB)
    best.append((e, q))
best.sort()
X2 = next(q for e, q in best if dist(q, P) > 200)
print("radii", round(rA), round(rB), round(rC), "X2", X2, file=sys.stderr)

ne = json.load(open(Path.home()/".cache/map-explainer-pro/natural_earth/ne_10m_admin_0_countries.geojson"))
codes = sorted({f["properties"]["ADM0_A3"] for f in ne["features"] if f["properties"]["ADM0_A3"] not in ("ATA",)})

ACC, YEL, PINK = "#35D0FF", "#FFD23F", "#FF5DA2"
r4 = lambda q: [round(q[0], 4), round(q[1], 4)]
feats = [
  {"id": "range_a", "source": "inline", "type": "Polygon", "coordinates": annulus(A, rA), "label": r4(dest(A, 0, rA))},
  {"id": "range_b", "source": "inline", "type": "Polygon", "coordinates": annulus(B, rB), "label": r4(dest(B, 180, rB))},
  {"id": "range_c", "source": "inline", "type": "Polygon", "coordinates": annulus(C, rC), "label": r4(dest(C, 90, rC))},
]
NYC = list(P)
sats_world = [(-150, 38), (-118, -22), (-95, 52), (-40, 30), (-20, -35), (15, 48), (-60, -5), (-170, -10)]
near4 = [(-92, 47), (-58, 52), (-86, 26), (-55, 30)]

scenes = []
scenes.append({
  "id": "hook", "mode": "satellite", "transition_sfx": None, "tail_s": 0.25,
  "narration": "Your phone knows where you are to within five meters, and it never sends a single signal to space. So how does GPS actually work?",
  "camera": [
    {"t": 0, "center": [-73.9855, 40.7575], "zoom": 15.6, "pitch": 30, "bearing": -29},
    {"at_word": "never", "center": [-73.99, 40.75], "zoom": 12.2, "pitch": 18, "bearing": -12, "easing": "easeInOutCubic"},
    {"at_word": "GPS", "center": [-74.0, 40.7], "zoom": 9.4, "pitch": 6, "bearing": 0, "easing": "easeInOutCubic"},
    {"t": 9.0, "center": [-74.0, 40.7], "zoom": 9.1, "pitch": 4, "bearing": 0, "easing": "linear"}],
  "layers": [],
  "elements": [
    {"type": "HookTitle", "t": 0.05, "accent": "How GPS", "text": "Actually Works", "y_pct": 13, "size": 84, "until_word": "never"},
    {"type": "HotspotPin", "at": NYC, "label": "You", "size": 0.9, "label_size": 48, "at_word": "phone"},
    {"type": "StatBadge", "value": 5, "prefix": "±", "suffix": " m", "label": "phone accuracy", "at_pct": [50, 28], "size": 70, "color": ACC, "at_word": "five", "until_word": "never"},
    {"type": "AlertBanner", "tag": "UPLINK", "text": "0 signals sent to space", "color": "#E5383B", "y_pct": 12, "at_word": "never", "until_word": "GPS"},
    {"type": "QuestionMarks", "at": NYC, "count": 3, "radius": 150, "size": 110, "at_word": "GPS", "sfx": "pop_marimba"},
    {"type": "HookTitle", "accent": "How Does", "text": "GPS Work?", "y_pct": 13, "size": 84, "at_word": "GPS", "sfx": None}]})

els = [
  {"type": "StatBadge", "value": 20200, "suffix": " km", "label": "orbit altitude", "at_pct": [50, 15], "size": 74, "color": ACC, "at_word": "Twenty", "until_word": "thirty"},
  {"type": "Counter", "label": "GPS satellites", "y_pct": 14, "size": 120, "steps": [{"at_word": "thirty", "value": 31}], "at_word": "thirty", "until_word": "four"},
  {"type": "TravelArc", "variant": "trade", "from": [-175, -30], "to": [5, 40], "height": 0.22, "draw_s": 1.0, "color": ACC, "at_word": "circle", "side": 1},
  {"type": "TravelArc", "variant": "trade", "from": [-170, 45], "to": [10, -30], "height": 0.22, "draw_s": 1.0, "color": YEL, "at_word": "Earth", "side": -1, "sfx": None},
  {"type": "Label", "at_pct": [50, 66], "text": "2 orbits a day", "size": 54, "at_word": "twice", "until_word": "four"},
  {"type": "StatBadge", "text": "4+", "label": "always above you", "at_pct": [50, 15], "size": 96, "color": YEL, "at_word": "four"},
]
for i, s in enumerate(sats_world):
    els.append({"type": "HotspotPin", "at": list(s), "label": "", "size": 0.55, "color": ACC, "at_word": "thirty", "offset": 0.06*i, "until_word": "four", "sfx": None if i else "pop_marimba"})
els.append({"type": "HotspotPin", "at": NYC, "label": "You", "size": 0.8, "label_size": 40, "t": 0.1})
for i, s in enumerate(near4):
    els.append({"type": "HotspotPin", "at": list(s), "label": f"SAT {i+1}", "label_size": 34, "size": 0.62, "color": YEL, "at_word": "four", "offset": 0.08*i, "sfx": None if i else "pop_marimba"})
    els.append({"type": "TravelArc", "variant": "trade", "from": list(s), "to": NYC, "height": 0.12, "draw_s": 0.6, "color": YEL, "at_word": "above", "offset": 0.07*i, "sfx": None if i else "whoosh_deep"})
scenes.append({
  "id": "constellation", "mode": "dark_tactical",
  "narration": "Twenty thousand kilometers up, thirty one GPS satellites circle the Earth twice a day, so at least four are always above you.",
  "camera": [{"t": 0, "center": [-62, 18], "zoom": 2.0, "pitch": 0, "bearing": 0},
             {"at_word": "four", "center": [-73, 38], "zoom": 2.75, "pitch": 8, "bearing": 0, "easing": "easeInOutCubic"}],
  "layers": [], "elements": els})

scenes.append({
  "id": "broadcast", "mode": "dark_tactical",
  "narration": "Each satellite carries atomic clocks and endlessly shouts one message: this is where I am, and this is exactly what time it is.",
  "camera": [{"t": 0, "center": [-75, 41], "zoom": 4.2, "pitch": 0, "bearing": 0},
             {"t": 8.5, "center": [-75, 41.5], "zoom": 4.6, "pitch": 12, "bearing": 0, "easing": "linear"}],
  "layers": [],
  "elements": [
    {"type": "HotspotPin", "at": [-79.5, 50.5], "label": "SAT 1", "label_size": 40, "size": 0.75, "color": YEL, "t": 0.05},
    {"type": "AlertBanner", "tag": "ATOMIC CLOCK", "text": "accurate to a billionth of a second", "color": ACC, "y_pct": 10, "at_word": "atomic", "until_word": "shouts"},
    {"type": "TravelArc", "variant": "trade", "from": [-79.5, 50.5], "to": NYC, "height": 0.15, "draw_s": 0.7, "color": YEL, "at_word": "shouts"},
    {"type": "NotificationToast", "title": "SAT 1 · BROADCAST", "text": "“I am HERE: 20,200 km up”", "y_pct": 12, "width": 820, "at_word": "where", "until_word": "exactly", "sfx": "chat_pop"},
    {"type": "NotificationToast", "title": "SAT 1 · BROADCAST", "text": "“Time: 14:02:07.000000000”", "y_pct": 12, "width": 820, "at_word": "exactly", "sfx": "chat_pop"},
    {"type": "HotspotPin", "at": NYC, "label": "You", "label_size": 40, "size": 0.75, "t": 0.1, "sfx": None}]})

scenes.append({
  "id": "trilateration", "mode": "dark_tactical",
  "narration": "Your phone hears it a split second later. Light is fast, so that delay reveals your distance. One satellite puts you on a circle. Two leave just two points. Three, and only one spot fits.",
  "camera": [{"t": 0, "center": [-75.2, 41.2], "zoom": 4.55, "pitch": 0, "bearing": 0},
             {"at_word": "One", "center": [-75.0, 41.0], "zoom": 4.75, "pitch": 0, "bearing": 0, "easing": "easeInOutCubic"},
             {"at_word": "only", "center": [-74.3, 40.9], "zoom": 5.0, "pitch": 6, "bearing": 0, "easing": "easeInOutCubic"}],
  "layers": [
    {"feature": "range_a", "style": "flat", "color": ACC, "opacity": 0.9, "at_word": "One"},
    {"feature": "range_b", "style": "flat", "color": YEL, "opacity": 0.9, "at_word": "Two"},
    {"feature": "range_c", "style": "flat", "color": PINK, "opacity": 0.9, "at_word": "Three"}],
  "elements": [
    {"type": "TravelArc", "variant": "trade", "from": list(A), "to": NYC, "height": 0.1, "draw_s": 0.6, "color": ACC, "t": 0.1, "until_word": "One"},
    {"type": "StatBadge", "value": 0.07, "decimals": 2, "suffix": " s", "label": "signal delay", "at_pct": [50, 13], "size": 74, "color": ACC, "at_word": "split", "until_word": "One"},
    {"type": "Label", "at_pct": [50, 66], "text": "delay × speed of light = distance", "size": 40, "at_word": "delay", "until_word": "One"},
    {"type": "HotspotPin", "at": list(A), "label": "SAT 1", "label_size": 36, "size": 0.6, "color": ACC, "at_word": "One", "sfx": None},
    {"type": "HotspotPin", "at": list(B), "label": "SAT 2", "label_size": 36, "size": 0.6, "color": YEL, "at_word": "Two", "sfx": None},
    {"type": "HotspotPin", "at": list(C), "label": "SAT 3", "label_size": 36, "size": 0.6, "color": PINK, "at_word": "Three", "sfx": None},
    {"type": "QuestionMarks", "at": r4(X2), "count": 2, "radius": 70, "size": 70, "at_word": "points", "until_word": "Three", "sfx": "pop_marimba"},
    {"type": "QuestionMarks", "at": NYC, "count": 2, "radius": 70, "size": 70, "at_word": "points", "until_word": "Three", "sfx": None},
    {"type": "HotspotPin", "at": NYC, "label": "You are here", "label_size": 44, "size": 0.85, "at_word": "only", "sfx": "chime_reveal"},
    {"type": "AlertBanner", "tag": "TRILATERATION", "text": "3 distances = 1 point", "color": PINK, "y_pct": 10, "at_word": "Three"}]})

scenes.append({
  "id": "einstein", "mode": "dark_tactical",
  "narration": "A fourth satellite fixes your phone's cheap clock. And Einstein matters too: up there, time runs thirty eight microseconds a day faster. Ignore it, and your blue dot drifts ten kilometers every single day.",
  "camera": [{"t": 0, "center": [-74.3, 40.9], "zoom": 5.0, "pitch": 6, "bearing": 0},
             {"at_word": "Ignore", "center": [-74.25, 40.85], "zoom": 5.25, "pitch": 8, "bearing": 0, "easing": "linear"},
             {"at_word": "drifts", "center": [-73.95, 40.72], "zoom": 9.4, "pitch": 14, "bearing": 0, "easing": "easeInOutCubic"}],
  "layers": [],
  "elements": [
    {"type": "HotspotPin", "at": [-63.5, 47.5], "label": "SAT 4", "label_size": 36, "size": 0.62, "color": "#7CFF6B", "t": 0.1, "until_word": "Ignore"},
    {"type": "TravelArc", "variant": "trade", "from": [-63.5, 47.5], "to": NYC, "height": 0.1, "draw_s": 0.6, "color": "#7CFF6B", "at_word": "fourth", "until_word": "Ignore", "sfx": None},
    {"type": "NotificationToast", "title": "CLOCK SYNCED", "text": "phone clock error → 0", "y_pct": 12, "width": 760, "at_word": "fixes", "until_word": "Einstein"},
    {"type": "AlertBanner", "tag": "RELATIVITY", "text": "orbit clocks run fast", "color": ACC, "y_pct": 10, "at_word": "Einstein", "until_word": "Ignore"},
    {"type": "StatBadge", "value": 38, "prefix": "+", "suffix": " μs", "label": "per day in orbit", "at_pct": [50, 22], "size": 90, "color": YEL, "at_word": "thirty", "until_word": "Ignore"},
    {"type": "HotspotPin", "at": NYC, "label": "Real", "label_size": 40, "size": 0.8, "t": 0.1, "sfx": None},
    {"type": "DistanceRuler", "from": NYC, "to": [-73.87, 40.678], "label": "10 km / day", "label_offset": 110, "at_word": "drifts"},
    {"type": "HotspotPin", "at": [-73.87, 40.678], "label": "Wrong!", "label_size": 44, "size": 0.8, "color": "#E5383B", "at_word": "drifts", "offset": 0.5},
    {"type": "AlertBanner", "tag": "⚠ ERROR", "text": "+10 km every day", "color": "#E5383B", "y_pct": 10, "at_word": "ten"}]})

scenes.append({
  "id": "finale", "mode": "satellite", "transition": "dip", "tail_s": 0.6,
  "narration": "So every blue dot is a speed of light race with space. And it is free for everyone on Earth, run by the U.S. Space Force.",
  "camera": [{"t": 0, "center": [-73.9855, 40.7575], "zoom": 13.6, "pitch": 26, "bearing": -20},
             {"at_word": "free", "center": [-74.0, 40.75], "zoom": 10.5, "pitch": 14, "bearing": -6, "easing": "easeInOutCubic"},
             {"at_word": "Earth", "center": [-60, 30], "zoom": 3.4, "pitch": 0, "bearing": 0, "easing": "easeInOutCubic"}],
  "layers": [],
  "elements": [
    {"type": "HotspotPin", "at": NYC, "label": "", "size": 0.9, "t": 0.05, "sfx": None},
    {"type": "HookBigStat", "big": "4", "text": "satellites · 1 blue dot", "y_pct": 13, "size": 210, "at_word": "blue", "until_word": "free"},
    {"type": "StatBadge", "text": "$0", "label": "free worldwide", "at_pct": [50, 15], "size": 110, "color": "#7CFF6B", "at_word": "free"},
    {"type": "Label", "at_pct": [50, 64], "text": "U.S. Space Force", "size": 58, "at_word": "Force"}]})

sb = {
  "schema_version": 2,
  "meta": {
    "slug": "how-gps-works", "title": "How GPS Actually Works \U0001F631 \U0001F4CD Phone Location & Navigation \U0001F4E1",
    "story_style": "geopolitics-modern", "fps": 30, "width": 1080, "height": 1920, "lufs": -15, "max_tile_zoom": 16,
    "voice": {"provider": "auto", "continuous": True, "elevenlabs_voice": "Brian", "elevenlabs_model": "eleven_v4",
              "stability": 0.45, "similarity_boost": 0.8, "style": 0.4, "edge_voice": "en-US-AndrewNeural", "edge_rate": "+6%"},
    "music": {"enabled": True, "bed": "tense_geopolitics", "bpm": 96, "bed_db": -25, "duck_db": -6},
    "subtitles": {"max_words": 3, "y_pct": 78}},
  "geo": {"context": codes, "context_simplify_deg": 0.03, "features": feats},
  "scenes": scenes}
json.dump(sb, open(sys.argv[1], "w"), indent=1, ensure_ascii=False)
