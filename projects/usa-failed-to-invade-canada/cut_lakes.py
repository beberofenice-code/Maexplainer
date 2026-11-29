"""Post-process for stage 3: subtract the Great Lakes (+ big Canadian lakes) from land polygons.
Natural Earth admin-0 polygons cover lake surfaces; without this the 1812 theatre has no lakes.
Usage: python3 cut_lakes.py <ne_10m_lakes.geojson>   (run after fetch_geo_and_tiles.py)"""
import json, sys
from shapely.geometry import shape, mapping
from shapely.ops import unary_union
lakes = json.load(open(sys.argv[1]))
keep = [shape(f["geometry"]).buffer(0) for f in lakes["features"]
        if f["properties"].get("scalerank", 9) <= 3
        and -95 < shape(f["geometry"]).centroid.x < -60 and 40 < shape(f["geometry"]).centroid.y < 52]
water = unary_union(keep)
p = "assets/geo/features.geojson"
d = json.load(open(p))
for f in d["features"]:
    if (f["properties"].get("adm0_a3") in ("USA", "CAN") or f["properties"].get("region")) and f["geometry"]["type"] in ("Polygon", "MultiPolygon"):
        f["geometry"] = mapping(shape(f["geometry"]).buffer(0).difference(water))
json.dump(d, open(p, "w"))
print("cut", len(keep), "lakes")
