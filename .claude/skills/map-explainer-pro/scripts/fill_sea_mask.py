"""Optional stage-3 fix: Esri World Imagery replaces open sea with a flat dark mask
(RGB ~9,39,50) from z12 up, with blocky stepped edges where high-res coastal imagery ends.
This fills the mask (and its dark fade) with upsampled z11 imagery, feathered.

usage: python3 fill_sea_mask.py projects/<slug>/assets/tiles <backup_dir>
Originals are copied to <backup_dir> once; re-runs always start from the originals.
Re-run after any fetch_geo_and_tiles.py that downloads new tiles."""
import sys, os, shutil, io
from pathlib import Path
import numpy as np, requests
from PIL import Image, ImageFilter
root = Path(sys.argv[1]); bak = Path(sys.argv[2])
MASK = np.array([9, 39, 50]); BASEZ = 11
ESRI = "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
cache = {}
def base(x, y):
    k = (x, y)
    if k not in cache:
        p = root / f"{BASEZ}/{x}/{y}.jpg"
        if p.exists(): im = Image.open(p).convert("RGB")
        else:
            r = requests.get(ESRI.format(z=BASEZ, x=x, y=y), timeout=30); r.raise_for_status()
            im = Image.open(io.BytesIO(r.content)).convert("RGB")
        cache[k] = im
    return cache[k]
n = 0
for z in range(12, 19):
    zd = root / str(z)
    if not zd.exists(): continue
    for p in zd.glob("*/*.jpg"):
        x, y = int(p.parent.name), int(p.stem)
        src = bak / p.relative_to(root)
        a = np.array(Image.open(src if src.exists() else p).convert("RGB")).astype(np.float32)
        d = np.abs(a - MASK).max(axis=2)
        m = (d <= 7).astype(np.uint8) * 255
        if m.mean() < 2: continue
        # only treat as mask large uniform regions: open then feather
        mi = Image.fromarray(m).filter(ImageFilter.MinFilter(5)).filter(ImageFilter.MaxFilter(5))
        near = np.array(mi.filter(ImageFilter.MaxFilter(33))) > 0
        dark = np.clip((80 - a[..., 1]) / 30.0, 0, 1) * (a[..., 0] < 60)
        w = np.maximum(np.array(mi) / 255.0, dark * near)
        mf = np.array(Image.fromarray((w * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2))).astype(np.float32)[..., None] / 255.0
        if mf.mean() < 0.01: continue
        s = 2 ** (z - BASEZ); bx, by = x // s, y // s; ox, oy = x % s, y % s
        tile = 256 / s
        crop = base(bx, by).crop((ox * tile, oy * tile, (ox + 1) * tile, (oy + 1) * tile)).resize((256, 256), Image.BICUBIC)
        b = np.array(crop).astype(np.float32)
        out = a * (1 - mf) + b * mf
        dst = bak / p.relative_to(root)
        if not dst.exists():
            dst.parent.mkdir(parents=True, exist_ok=True); shutil.copy2(p, dst)
        Image.fromarray(out.clip(0, 255).astype(np.uint8)).save(p, quality=90)
        n += 1
print("patched", n, "tiles")
