#!/usr/bin/env python3
"""Dissolve Natural Earth 10m countries into simplified continental plates -> assets/geo/plates.geojson.

Run once from the repo root:  python3 projects/why-did-pangea-break-apart/tools/build_plates.py
"""
import json, sys
from pathlib import Path
from shapely.geometry import shape, mapping, MultiPolygon, Polygon
from shapely.ops import unary_union

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / ".claude/skills/map-explainer-pro/scripts"))
import fetch_geo_and_tiles as fg  # noqa: E402

PROJ = Path(__file__).resolve().parents[1]
INDIA = {"IND", "PAK", "BGD", "NPL", "BTN", "LKA"}
ARABIA = {"SAU", "YEM", "OMN", "ARE", "QAT", "KWT", "BHR", "JOR", "ISR", "PSX", "PSE", "LBN", "SYR", "IRQ"}
DROP = {"ISL", "NZL", "FJI", "ATF", "HMD", "SGS", "FLK", "SHN", "CPV", "STP", "MUS", "SYC", "COM", "MDV", "BVT", "CLP", "IOT"}

def plate_of(p):
    a3, cont = p["ADM0_A3"], p["CONTINENT"]
    if a3 in DROP:
        return None
    if a3 in INDIA:
        return "india"
    if a3 == "MDG":
        return "madagascar"
    if a3 in ARABIA or cont == "Africa":
        return "africa"
    if a3 == "GRL" or cont == "North America":
        return "north_america"
    if cont == "South America":
        return "south_america"
    if cont in ("Europe", "Asia"):
        return "eurasia"
    if a3 in ("AUS", "PNG") or p.get("SUBREGION") == "Australia and New Zealand":
        return "australia"
    if cont == "Antarctica":
        return "antarctica"
    return None

MIN_AREA = {"default": 1.2, "madagascar": 0.2, "india": 0.4}
groups = {}
for f in fg.natural_earth(fg.NE_COUNTRIES)["features"]:
    k = plate_of(f["properties"])
    if k:
        groups.setdefault(k, []).append(shape(f["geometry"]).buffer(0))

feats = []
for k, geoms in groups.items():
    u = unary_union([g.buffer(0.08) for g in geoms]).buffer(-0.08)
    u = u.simplify(0.18 if k != "madagascar" else 0.08, preserve_topology=True)
    parts = [u] if isinstance(u, Polygon) else list(u.geoms)
    parts = [Polygon(p.exterior) for p in parts if p.area >= MIN_AREA.get(k, MIN_AREA["default"])]
    if k == "antarctica":  # keep it off the +-90 seam for the globe: clip the pole cap away from the ring itself
        pass
    g = MultiPolygon(parts) if len(parts) > 1 else parts[0]
    n = sum(len(p.exterior.coords) for p in parts)
    print(f"{k:<14} parts={len(parts):>3} pts={n}")
    feats.append({"type": "Feature", "properties": {"id": k}, "geometry": json.loads(json.dumps(mapping(g)))})

out = PROJ / "assets/geo/plates.geojson"
out.parent.mkdir(parents=True, exist_ok=True)
def rnd(c):
    return [round(c[0], 3), round(c[1], 3)] if isinstance(c[0], (int, float)) else [rnd(x) for x in c]
for f in feats:
    f["geometry"]["coordinates"] = rnd(f["geometry"]["coordinates"])
out.write_text(json.dumps({"type": "FeatureCollection", "features": feats}))
print("wrote", out, out.stat().st_size // 1024, "KB")
