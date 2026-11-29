#!/usr/bin/env python3
"""Static storyboard validator for /map-explainer-pro (no network, no render).

  python3 validate_storyboard.py <storyboard.json | project dir> [...]   # exit 1 on any error

Checks: story_style exists in references/style-presets.json; scene ids unique; modes / transitions
known to the engine; every element type is registered in engine/src/MapExplainer.tsx (incl. the
science-blueprint registries in engine/src/components/science/index.ts); referenced features exist in
geo.features; every at_word / until_word (also on nested items such as badges / nodes / targets / pins)
occurs in that scene's narration; dialogue lines occur verbatim; sfx / music bed names exist.
"""
from __future__ import annotations

import ast
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import mxp_common as mx  # noqa: E402

MODES = {"satellite", "dark_cutaway", "parchment", "strategy_hud", "dark_tactical", "cutaway", "blueprint"}
TRANSITIONS = {"dip", "whip_pan", "cut", "fire_burn", "blueprint_zoom"}
NESTED_KEYS = ("badges", "nodes", "items", "targets", "pins", "points", "steps", "messages", "bars", "a", "b", "result", "target")
FEATURE_KEYS = ("feature", "target_feature", "at_feature", "to_feature", "from_feature")


def engine_dir():
    for d in [Path(p) for p in filter(None, [__import__("os").environ.get("MXP_ENGINE")])] + [p / "engine" for p in Path(__file__).resolve().parents]:
        if (d / "src" / "MapExplainer.tsx").exists():
            return d
    return None


def registered_types(eng: Path):
    """Element type names from the engine registries (object literal keys, incl. spread science maps)."""
    names = set()
    files = [eng / "src" / "MapExplainer.tsx", eng / "src" / "components" / "science" / "index.ts"]
    for f in files:
        if not f.exists():
            continue
        src = f.read_text(encoding="utf-8")
        for m in re.finditer(r"export const (\w+_ELEMENTS)\s*:[^=]*=\s*\{(.*?)\};", src, re.S):
            body = re.sub(r"//.*", "", m.group(2))
            for tok in re.split(r",", body):
                tok = tok.strip()
                if not tok or tok.startswith("..."):
                    continue
                names.add(tok.split(":")[0].strip())
    return names


def sound_names():
    src = (Path(__file__).resolve().parent / "sound_engine.py").read_text(encoding="utf-8")
    tree = ast.parse(src)
    sfx, beds = set(), set()
    for node in ast.walk(tree):
        if isinstance(node, ast.Assign) and isinstance(node.value, ast.Dict):
            tgt = node.targets[0]
            if isinstance(tgt, ast.Name) and tgt.id in ("SFX_BUILDERS", "SCIENCE_SFX_BUILDERS"):
                sfx |= {k.value for k in node.value.keys if isinstance(k, ast.Constant)}
            if isinstance(tgt, ast.Name) and tgt.id == "MUSIC_BEDS":
                beds |= {k.value for k in node.value.keys if isinstance(k, ast.Constant)}
    return sfx, beds


def word_in(narr_words, word):
    """Mirror of engine SceneClock.wordTime matching (exact, or prefix for > 3 chars)."""
    t = mx.norm_word(word)
    return any(w == t or (len(t) > 3 and w.startswith(t)) for w in narr_words)


def validate(sb_path: Path, types, sfx, beds):
    errs, warns = [], []
    sb = mx.load_json(sb_path)
    try:
        style = mx.resolve_style(sb)
    except ValueError as e:
        errs.append(str(e))
        style = {}
    feats = {f["id"] for f in sb.get("geo", {}).get("features", [])}
    ctx_codes = set(sb.get("geo", {}).get("context", []))
    music = mx.deep_merge(style.get("music", {}), sb["meta"].get("music", {}))
    if music.get("enabled", True) and music.get("bed") and music["bed"] not in beds:
        errs.append(f"meta.music.bed '{music['bed']}' unknown (have {sorted(beds)})")
    ids = [s["id"] for s in sb["scenes"]]
    if len(ids) != len(set(ids)):
        errs.append("duplicate scene ids")
    for sc in sb["scenes"]:
        sid = sc["id"]
        words = [mx.norm_word(w) for w in sc.get("narration", "").split() if mx.norm_word(w)]

        def chk_words(obj, where):
            for k in ("at_word", "until_word", "zoom_at_word"):
                if isinstance(obj, dict) and obj.get(k) and not word_in(words, obj[k]):
                    errs.append(f"[{sid}] {where}.{k} '{obj[k]}' not in narration")

        if sc.get("mode") not in MODES:
            errs.append(f"[{sid}] unknown mode '{sc.get('mode')}'")
        for m in sc.get("mode_at", []) or []:
            if m.get("mode") not in MODES:
                errs.append(f"[{sid}] mode_at unknown mode '{m.get('mode')}'")
            chk_words(m, "mode_at")
        if sc.get("transition") and sc["transition"] not in TRANSITIONS:
            errs.append(f"[{sid}] unknown transition '{sc['transition']}'")
        if not sc.get("camera"):
            errs.append(f"[{sid}] no camera keyframes")
        for c in sc.get("camera", []):
            chk_words(c, "camera")
        for line in sc.get("dialogue", []) or []:
            tgt = [mx.norm_word(w) for w in line["text"].split() if mx.norm_word(w)]
            if not any(words[i : i + len(tgt)] == tgt for i in range(len(words))):
                errs.append(f"[{sid}] dialogue '{line['text']}' not verbatim in narration")
        for p in (sc.get("cutaway") or {}).get("pans", []) or []:
            chk_words(p, "cutaway.pans")
        for l in sc.get("layers", []) or []:
            chk_words(l, f"layer {l.get('feature')}")
            if l.get("feature") not in feats:
                errs.append(f"[{sid}] layer feature '{l.get('feature')}' not in geo.features")
        for c in sc.get("sfx", []) or []:
            if c.get("name") not in sfx:
                errs.append(f"[{sid}] scene sfx '{c.get('name')}' unknown")
            chk_words(c, "sfx")
        for i, el in enumerate(sc.get("elements", []) or []):
            ty = el.get("type")
            where = f"elements[{i}] {ty}"
            if ty not in types:
                errs.append(f"[{sid}] {where}: type not registered in the engine")
            if el.get("sfx") and el["sfx"] not in sfx:
                errs.append(f"[{sid}] {where}: sfx '{el['sfx']}' unknown")
            chk_words(el, where)
            for k in FEATURE_KEYS:
                v = el.get(k)
                if isinstance(v, str) and v not in feats and v not in ctx_codes:
                    errs.append(f"[{sid}] {where}: {k} '{v}' not in geo.features")
            for k in ("wash",):
                for v in el.get(k, []) or []:
                    if v not in feats and v not in ctx_codes:
                        errs.append(f"[{sid}] {where}: wash '{v}' not in geo.features/context")
            for k in NESTED_KEYS:
                v = el.get(k)
                for j, it in enumerate(v if isinstance(v, list) else [v] if isinstance(v, dict) else []):
                    chk_words(it, f"{where}.{k}[{j}]")
                    if isinstance(it, dict) and isinstance(it.get("feature"), str) and it["feature"] not in feats:
                        errs.append(f"[{sid}] {where}.{k}[{j}]: feature '{it['feature']}' not in geo.features")
    return errs, warns


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    eng = engine_dir()
    if not eng:
        sys.exit("engine/ not found (set MXP_ENGINE)")
    types = registered_types(eng)
    sfx, beds = sound_names()
    bad = 0
    for arg in sys.argv[1:]:
        p = Path(arg)
        p = p / "storyboard.json" if p.is_dir() else p
        errs, warns = validate(p, types, sfx, beds)
        sb = mx.load_json(p)
        style = sb["meta"].get("story_style", "(legacy)")
        print(f"[validate] {'OK  ' if not errs else 'FAIL'} {p}  style={style}  scenes={len(sb['scenes'])}")
        for e in errs:
            print(f"    error: {e}")
        for w in warns:
            print(f"    warn:  {w}")
        bad += bool(errs)
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
