#!/usr/bin/env python3
"""Automatic flag-color resolver for /map-explainer-pro.

Gives every country / empire / kingdom in a storyboard its real flag color from
references/flag-colors-world.json ([primary, secondary, accent, stroke]) and writes the
project palette (assets/country-colors.json, the format the engine + QA read).

Rules
  1. Every country gets its PRIMARY flag color, made "map-safe" (CIE L* clamped so pure white
     flags become a light grey and pure black a charcoal: both stay readable as fills).
  2. Two countries that appear in the SAME scene (layers, conquest pairs, flag fights, puppets,
     health bars...) must not collide: CIEDE2000 ΔE < `de_min` (default 18) or hue within
     `hue_min`° (default 15) at similar lightness. The later / lower-priority one falls back to
     its SECONDARY flag color, then ACCENT, then a hue-shifted primary.
     One color per country for the whole video (stable across scenes).
  3. Enclaves / exclaves / territories (feature.parent, NE dependencies such as Gibraltar)
     inherit their parent's resolved color.
  4. Conquest swaps (TerritoryConquestWipe from/to, ShiftingBorderSpline colors) are treated as
     neighbours, so "England red -> France blue" always reads as two different colors.
  5. `meta.colors.overrides` ({key: "#hex" | "secondary" | "accent"}) and `meta.colors.priority`
     ([keys]) let a storyboard steer the result. Storyboards WITHOUT `meta.story_style`
     (schema v1, e.g. the Spain template) keep the legacy locked palette for the keys it defines.

  python3 color_resolver.py projects/<slug>            # write assets/country-colors.json + report
  python3 color_resolver.py --pair spain france portugal   # quick check of a group
"""
from __future__ import annotations

import argparse
import colorsys
import json
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import mxp_common as mx  # noqa: E402

DB_PATH = mx.SKILL_DIR / "references" / "flag-colors-world.json"
DE_MIN = 18.0
HUE_MIN = 15.0
MAP_L = (24.0, 86.0)  # usable CIE L* range for map fills
SLOTS = ("primary", "secondary", "accent")

# element type -> fields that name countries
ELEMENT_COUNTRY_FIELDS = {
    "FlagFight": ("left", "right"),
    "FlagFighter": ("country",),
    "CharacterPuppet": ("country",),
    "RpgStatCard": ("country",),
    "MoralePulse": ("country",),
    "NationHealthBar": ("country",),
    "TerritoryConquestWipe": ("from", "to"),
    "StrategyHud": ("player",),
}


# ============================================================================ color math
def hex_rgb(h: str):
    h = h.lstrip("#")
    if len(h) == 3:
        h = "".join(c * 2 for c in h)
    return tuple(int(h[i : i + 2], 16) for i in (0, 2, 4))


def rgb_hex(rgb):
    return "#" + "".join(f"{max(0, min(255, round(c))):02X}" for c in rgb)


def _lin(c):
    c /= 255.0
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def _gam(c):
    c = 12.92 * c if c <= 0.0031308 else 1.055 * c ** (1 / 2.4) - 0.055
    return c * 255.0


_WHITE = (0.95047, 1.0, 1.08883)


def rgb_to_lab(rgb):
    r, g, b = (_lin(c) for c in rgb)
    x = (0.4124564 * r + 0.3575761 * g + 0.1804375 * b) / _WHITE[0]
    y = (0.2126729 * r + 0.7151522 * g + 0.0721750 * b) / _WHITE[1]
    z = (0.0193339 * r + 0.1191920 * g + 0.9503041 * b) / _WHITE[2]
    f = lambda t: t ** (1 / 3) if t > 216 / 24389 else (24389 / 27 * t + 16) / 116  # noqa: E731
    fx, fy, fz = f(x), f(y), f(z)
    return 116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)


def lab_to_rgb(lab):
    L, a, b = lab
    fy = (L + 16) / 116
    fx, fz = fy + a / 500, fy - b / 200
    inv = lambda t: t ** 3 if t ** 3 > 216 / 24389 else (116 * t - 16) / (24389 / 27)  # noqa: E731
    x, y, z = inv(fx) * _WHITE[0], inv(fy) * _WHITE[1], inv(fz) * _WHITE[2]
    r = 3.2404542 * x - 1.5371385 * y - 0.4985314 * z
    g = -0.9692660 * x + 1.8760108 * y + 0.0415560 * z
    bb = 0.0556434 * x - 0.2040259 * y + 1.0572252 * z
    return tuple(_gam(max(0.0, min(1.0, c))) for c in (r, g, bb))


def lab_of(h):
    return rgb_to_lab(hex_rgb(h))


def delta_e2000(h1: str, h2: str) -> float:
    """CIEDE2000 color difference between two hex colors."""
    return delta_e2000_lab(lab_of(h1), lab_of(h2))


def delta_e2000_lab(lab1, lab2) -> float:
    """CIEDE2000 (Sharma, Wu & Dalal 2005) between two CIE L*a*b* triples."""
    L1, a1, b1 = lab1
    L2, a2, b2 = lab2
    C1, C2 = math.hypot(a1, b1), math.hypot(a2, b2)
    Cm = (C1 + C2) / 2
    G = 0.5 * (1 - math.sqrt(Cm ** 7 / (Cm ** 7 + 25 ** 7)))
    a1p, a2p = a1 * (1 + G), a2 * (1 + G)
    C1p, C2p = math.hypot(a1p, b1), math.hypot(a2p, b2)
    h1p = math.degrees(math.atan2(b1, a1p)) % 360
    h2p = math.degrees(math.atan2(b2, a2p)) % 360
    dL, dC = L2 - L1, C2p - C1p
    if C1p * C2p == 0:
        dh = 0.0
    else:
        dh = h2p - h1p
        if dh > 180:
            dh -= 360
        elif dh < -180:
            dh += 360
    dH = 2 * math.sqrt(C1p * C2p) * math.sin(math.radians(dh / 2))
    Lm, Cmp = (L1 + L2) / 2, (C1p + C2p) / 2
    if C1p * C2p == 0:
        hm = h1p + h2p
    elif abs(h1p - h2p) <= 180:
        hm = (h1p + h2p) / 2
    else:
        hm = (h1p + h2p + 360) / 2 if h1p + h2p < 360 else (h1p + h2p - 360) / 2
    T = 1 - 0.17 * math.cos(math.radians(hm - 30)) + 0.24 * math.cos(math.radians(2 * hm)) + 0.32 * math.cos(math.radians(3 * hm + 6)) - 0.20 * math.cos(math.radians(4 * hm - 63))
    dTheta = 30 * math.exp(-(((hm - 275) / 25) ** 2))
    Rc = 2 * math.sqrt(Cmp ** 7 / (Cmp ** 7 + 25 ** 7))
    Sl = 1 + 0.015 * (Lm - 50) ** 2 / math.sqrt(20 + (Lm - 50) ** 2)
    Sc, Sh = 1 + 0.045 * Cmp, 1 + 0.015 * Cmp * T
    Rt = -math.sin(math.radians(2 * dTheta)) * Rc
    return math.sqrt((dL / Sl) ** 2 + (dC / Sc) ** 2 + (dH / Sh) ** 2 + Rt * (dC / Sc) * (dH / Sh))


def lch(h):
    L, a, b = lab_of(h)
    return L, math.hypot(a, b), math.degrees(math.atan2(b, a)) % 360


def hue_gap(h1, h2):
    d = abs(lch(h1)[2] - lch(h2)[2]) % 360
    return min(d, 360 - d)


def collides(h1: str, h2: str, de_min=DE_MIN, hue_min=HUE_MIN) -> bool:
    """True when two map fills would read as 'the same color' next to each other."""
    de = delta_e2000(h1, h2)
    if de < de_min:
        return True
    L1, C1, _ = lch(h1)
    L2, C2, _ = lch(h2)
    # two saturated colors of nearly the same hue at similar lightness (red vs crimson, navy vs blue)
    return C1 > 25 and C2 > 25 and hue_gap(h1, h2) < hue_min and abs(L1 - L2) < 28


def map_safe(h: str) -> str:
    """Clamp CIE L* into MAP_L so white / black flag colors stay usable as map fills."""
    L, a, b = lab_of(h)
    if MAP_L[0] <= L <= MAP_L[1]:
        return h.upper()
    return rgb_hex(lab_to_rgb((min(MAP_L[1], max(MAP_L[0], L)), a, b)))


def shift_hue(h: str, deg: float, light=0.0) -> str:
    r, g, b = (c / 255 for c in hex_rgb(h))
    hh, l, s = colorsys.rgb_to_hls(r, g, b)
    r, g, b = colorsys.hls_to_rgb((hh + deg / 360) % 1, min(0.85, max(0.2, l + light)), max(s, 0.45))
    return rgb_hex((r * 255, g * 255, b * 255))


def rgba(h, a):
    r, g, b = hex_rgb(h)
    return f"rgba({r}, {g}, {b}, {a})"


def glow_of(h):
    r, g, b = hex_rgb(h)
    return rgba(rgb_hex((r + (255 - r) * 0.45, g + (255 - g) * 0.45, b + (255 - b) * 0.45)), 0.9)


# ============================================================================ database
class FlagDB:
    def __init__(self, path=DB_PATH):
        self.db = mx.load_json(path)
        self.entries = {}
        self.alias = {}
        for group in ("countries", "historical"):
            for k, v in self.db[group].items():
                self.entries[k] = {**v, "group": group}
                self.alias[k] = k
                for a in v.get("aliases", []):
                    self.alias.setdefault(a, k)
        self.iso3 = self.db["iso3"]
        self.territories = self.db.get("territories", {})
        self.sovereign = self.db.get("sovereign_codes", {})

    def canonical(self, key):
        """Country key / alias / ISO3 / NE ADM0_A3 / dependency code -> canonical DB key (or None)."""
        if not key or not isinstance(key, str) or key.startswith("#"):
            return None
        k = key.strip()
        low = k.lower().replace(" ", "_").replace("-", "_")
        if low in self.alias:
            return self.alias[low]
        up = k.upper()
        if up in self.iso3:
            return self.iso3[up]
        if up in self.territories:
            return self.territories[up]
        if up in self.sovereign:
            return self.sovereign[up]
        return None

    def colors(self, key):
        return self.entries[key]["colors"]


# ============================================================================ storyboard analysis
def feature_country(spec, db: FlagDB, legacy_keys=None):
    """(country_key, parent_feature_id) for a geo feature spec."""
    legacy_keys = legacy_keys or {}
    for fld in ("country", "color"):
        if spec.get(fld) in legacy_keys:
            return legacy_keys[spec[fld]], None
        c = db.canonical(spec.get(fld))
        if c:
            return c, None
    if spec.get("parent"):
        return None, spec["parent"]
    if spec.get("id") in legacy_keys:
        return legacy_keys[spec["id"]], None
    c = db.canonical(spec.get("id")) or (db.canonical(spec.get("adm0_a3")) if spec.get("source", "natural_earth") == "natural_earth" else None)
    if c:
        return c, None
    return None, None


def custom_keys(sb, db: FlagDB):
    """Sub-national / non-country palette keys (emirates, states, provinces): keys of
    meta.colors.overrides with a hex value that are not in the flag DB."""
    ov = (sb.get("meta", {}).get("colors", {}) or {}).get("overrides", {}) or {}
    return {k for k, v in ov.items() if isinstance(v, str) and v.startswith("#") and not db.canonical(k)}


def analyse(sb, db: FlagDB, legacy_keys=None):
    """-> (feature_country map, scene groups [ordered list of keys], conquests list, appearance order).
    legacy_keys: {legacy palette key -> locked root country} (v1 storyboards only)."""
    legacy_keys = legacy_keys or {}
    extra = custom_keys(sb, db)
    fmap, parents = {}, {}
    for f in sb.get("geo", {}).get("features", []):
        own = next((f.get(fld) for fld in ("color", "country", "id") if f.get(fld) in extra), None)
        if own:
            fmap[f["id"]] = own
            continue
        c, parent = feature_country(f, db, legacy_keys)
        if c:
            fmap[f["id"]] = c
        elif parent:
            parents[f["id"]] = parent
    for _ in range(6):  # resolve parent chains (enclave of enclave)
        for fid, p in list(parents.items()):
            if p in fmap:
                fmap[fid] = fmap[p]
                parents.pop(fid)
            elif db.canonical(p):
                fmap[fid] = db.canonical(p)
                parents.pop(fid)

    def key_of(name):
        if name in extra:
            return name
        if name in fmap:
            return fmap[name]
        return legacy_keys[name] if name in legacy_keys else db.canonical(name)

    groups, conquests, order = [], [], []
    for sc in sb.get("scenes", []):
        g = []

        def add(k):
            if k and k not in g:
                g.append(k)
            if k and k not in order:
                order.append(k)

        for layer in sc.get("layers", []) or []:
            add(key_of(layer.get("color")) or key_of(layer["feature"]))
        for el in sc.get("elements", []) or []:
            for fld in ELEMENT_COUNTRY_FIELDS.get(el.get("type"), ()):
                add(key_of(el.get(fld)))
            for bar in el.get("bars", []) or []:
                add(key_of(bar.get("country")))
            if el.get("type") == "ShiftingBorderSpline":
                for c in el.get("colors", []) or []:
                    add(key_of(c))
            if el.get("type") == "TerritoryConquestWipe":
                conquests.append({"scene": sc["id"], "feature": el.get("feature"), "from": key_of(el.get("from")), "to": key_of(el.get("to"))})
        for ch in (sc.get("cutaway") or {}).get("characters", []) or []:
            add(key_of(ch.get("country")))
        groups.append({"scene": sc["id"], "keys": g})
    return fmap, groups, conquests, order


# ============================================================================ assignment
def candidates(key, db: FlagDB, legacy=None):
    if legacy and key in legacy:
        return [("locked", legacy[key]["fill"])]
    if key not in db.entries:
        return []
    p, s, a, _ = db.colors(key)
    return [("primary", map_safe(p)), ("secondary", map_safe(s)), ("accent", map_safe(a))]


def assign(groups, db: FlagDB, priority=(), overrides=None, legacy=None, de_min=DE_MIN, hue_min=HUE_MIN):
    """groups: iterable of key lists that share a scene. Returns {key: {"fill", "slot", "conflicts"}}."""
    overrides = overrides or {}
    neighbors, order = {}, []
    for g in groups:
        keys = g["keys"] if isinstance(g, dict) else g
        for k in keys:
            if k not in order:
                order.append(k)
            neighbors.setdefault(k, set()).update(x for x in keys if x != k)
    ranked = [k for k in priority if k in neighbors] + [k for k in order if k not in priority]
    out = {}
    for k in ranked:
        taken = {n: out[n]["fill"] for n in neighbors[k] if n in out}
        ov = overrides.get(k)
        if ov:
            if ov.startswith("#"):
                out[k] = {"fill": ov.upper(), "slot": "override"}
                continue
            idx = SLOTS.index(ov) if ov in SLOTS else 0
            out[k] = {"fill": map_safe(db.colors(k)[idx]), "slot": f"override:{ov}"}
            continue
        cands = candidates(k, db, legacy)
        if cands and cands[0][0] == "locked":  # legacy locked palette is authoritative
            out[k] = {"fill": cands[0][1], "slot": "locked"}
            continue
        if not cands:  # unknown key: deterministic hue from the name
            h = sum(ord(c) * 31 ** i for i, c in enumerate(k)) % 360
            r, g_, b = colorsys.hls_to_rgb(h / 360, 0.5, 0.55)
            cands = [("generated", rgb_hex((r * 255, g_ * 255, b * 255)))]
        pick = None
        for slot, c in cands:
            clash = [n for n, f in taken.items() if collides(c, f, de_min, hue_min)]
            if not clash:
                pick = (slot, c)
                break
        if pick is None:  # every flag color collides -> hue-shift the primary until it is clear
            base = cands[0][1]
            for step in range(1, 25):
                deg = (1 if step % 2 else -1) * 24 * ((step + 1) // 2)
                c = shift_hue(base, deg, 0.08 * ((step // 6) % 2))
                if not any(collides(c, f, de_min, hue_min) for f in taken.values()):
                    pick = (f"shifted{deg:+d}", c)
                    break
            pick = pick or ("forced", base)
        out[k] = {"fill": pick[1], "slot": pick[0], "avoided": sorted(n for n, f in taken.items() if collides(cands[0][1], f, de_min, hue_min))}
    return out


# ============================================================================ palette
def build_palette(sb, db: FlagDB | None = None):
    db = db or FlagDB()
    meta = sb.get("meta", {})
    copts = meta.get("colors", {}) or {}
    legacy_pal = mx.load_json(mx.COLORS_PATH)
    use_legacy = copts.get("legacy_locked", not meta.get("story_style"))
    legacy = legacy_pal["countries"] if use_legacy else None
    legacy_map = {}
    if legacy:
        legacy_map = {k: k for k in legacy}
        for k, v in legacy_pal["territories"].items():  # enclave / territory -> its locked root country
            root, guard = v.get("parent"), 0
            while root in legacy_pal["territories"] and guard < 6:
                root, guard = legacy_pal["territories"][root].get("parent"), guard + 1
            if root in legacy:
                legacy_map[k] = root
    fmap, groups, conquests, order = analyse(sb, db, legacy_map)
    res = assign(groups, db, copts.get("priority", []), copts.get("overrides", {}), legacy, copts.get("de_min", DE_MIN), copts.get("hue_min", HUE_MIN))

    pal = {
        "version": 2,
        "_doc": "GENERATED by scripts/color_resolver.py from references/flag-colors-world.json (+ legacy locked palette for v1 storyboards). Do not edit: change the storyboard's meta.colors instead.",
        "defaults": {**legacy_pal["defaults"], **mx.load_json(mx.SKILL_DIR / "references" / "style-presets.json", {}).get("mode_palettes", {})},
        "countries": {},
        "territories": dict(legacy_pal["territories"]) if use_legacy else {},
        "overlays": dict(legacy_pal["overlays"]),
        "sovereign_codes": {},
        "adm0_overrides": {},
    }
    if use_legacy:
        pal["countries"].update(legacy_pal["countries"])
        pal["sovereign_codes"].update(legacy_pal.get("sovereign_codes", {}))
        pal["adm0_overrides"].update(legacy_pal.get("adm0_overrides", {}))
    for k, e in db.entries.items():
        if k in pal["countries"]:
            pal["countries"][k].setdefault("flag", e["colors"])
            continue
        fill = res[k]["fill"] if k in res else map_safe(e["colors"][0])
        pal["countries"][k] = {
            "name": e["name"], **({"adm0_a3": e["iso3"]} if e.get("iso3") else {}),
            "fill": fill, "tint": rgba(fill, legacy_pal["defaults"]["tint_opacity"]), "border": "#FFFFFF",
            "glow": glow_of(fill), "stroke": e["colors"][3], "flag": e["colors"],
            **({"slot": res[k]["slot"]} if k in res else {}),
        }
    names = {f["id"]: f.get("name") for f in sb.get("geo", {}).get("features", [])}
    for k in custom_keys(sb, db):  # sub-national keys from meta.colors.overrides
        if k in res and k not in pal["countries"]:
            fill = res[k]["fill"]
            pal["countries"][k] = {"name": names.get(k) or k.replace("_", " ").title(), "fill": fill,
                                   "tint": rgba(fill, legacy_pal["defaults"]["tint_opacity"]), "border": "#FFFFFF",
                                   "glow": glow_of(fill), "stroke": fill, "flag": [fill, "#FFFFFF", fill, fill],
                                   "slot": res[k]["slot"], "custom": True}
    for k, e in db.entries.items():  # aliases resolve through the territory parent chain
        for a in e.get("aliases", []):
            if a not in pal["countries"] and a not in pal["territories"]:
                pal["territories"][a] = {"name": e["name"], "parent": k, "type": "alias"}
    for code, k in db.territories.items():
        pal["adm0_overrides"].setdefault(code, k)
    for code, k in {**db.sovereign, **db.iso3}.items():
        pal["sovereign_codes"].setdefault(code, k)
    for fid, k in fmap.items():  # storyboard features (enclaves, historical regions) inherit their country
        if fid not in pal["countries"] and fid not in pal["overlays"] and fid != k:
            pal["territories"].setdefault(fid, {"name": fid, "parent": k, "type": "feature"})
    pal["resolution"] = {
        "story_style": meta.get("story_style", "legacy"),
        "legacy_locked": bool(use_legacy),
        "assigned": res,
        "scenes": groups,
        "conquests": conquests,
        "order": order,
    }
    return pal


def write_project_palette(project_dir, quiet=False):
    paths = mx.project_paths(project_dir)
    sb = mx.load_json(paths["storyboard"])
    pal = build_palette(sb)
    mx.save_json(paths["colors"], pal, indent=1)
    if not quiet:
        print_report(pal)
        print(f"[colors] wrote {paths['colors']}")
    return pal


def print_report(pal):
    r = pal["resolution"]
    print(f"[colors] story_style={r['story_style']} legacy_locked={r['legacy_locked']}")
    for k, v in r["assigned"].items():
        av = f"  (avoided collision with {', '.join(v['avoided'])})" if v.get("avoided") else ""
        print(f"[colors]   {k:<22} {v['fill']}  {v['slot']}{av}")
    for c in r["conquests"]:
        print(f"[colors]   conquest {c['scene']}/{c['feature']}: {c['from']} {r['assigned'].get(c['from'], {}).get('fill')} -> {c['to']} {r['assigned'].get(c['to'], {}).get('fill')}")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("project", nargs="?")
    ap.add_argument("--pair", nargs="+", help="resolve one group of countries (keys, aliases or ISO3) and print it")
    a = ap.parse_args()
    if a.pair:
        db = FlagDB()
        keys = [db.canonical(k) or k for k in a.pair]
        for k, v in assign([keys], db).items():
            print(f"{k:<22} {v['fill']}  {v['slot']}")
        return
    if not a.project:
        ap.error("project dir or --pair required")
    write_project_palette(a.project)


if __name__ == "__main__":
    main()
