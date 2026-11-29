#!/usr/bin/env python3
"""Fit an approximate Pangea (~200 Ma) reconstruction, Africa fixed, from coastline landmark pairs.

Each plate gets a finite rotation (Euler pole + angle) mapping present-day coordinates to
its Pangea position (Kabsch fit on unit vectors). Writes tools/pangea_rotations.json and a
quick-look PNG (tools/pangea_fit.png). The DriftGlobe element interpolates these rotations.
"""
import json
from pathlib import Path
import numpy as np

HERE = Path(__file__).resolve().parent
PROJ = HERE.parent

def vec(ll):
    lo, la = np.radians(ll[0]), np.radians(ll[1])
    return np.array([np.cos(la) * np.cos(lo), np.cos(la) * np.sin(lo), np.sin(la)])

def ll(v):
    v = v / np.linalg.norm(v)
    return [float(np.degrees(np.arctan2(v[1], v[0]))), float(np.degrees(np.arcsin(np.clip(v[2], -1, 1))))]

def kabsch(src, dst):
    A = np.array([vec(p) for p in src]); B = np.array([vec(p) for p in dst])
    H = A.T @ B
    U, S, Vt = np.linalg.svd(H)
    d = np.sign(np.linalg.det(Vt.T @ U.T))
    return Vt.T @ np.diag([1, 1, d]) @ U.T

def to_pole(R):
    ang = np.degrees(np.arccos(np.clip((np.trace(R) - 1) / 2, -1, 1)))
    ax = np.array([R[2, 1] - R[1, 2], R[0, 2] - R[2, 0], R[1, 0] - R[0, 1]])
    if np.linalg.norm(ax) < 1e-9:
        return [0.0, 90.0], 0.0
    return ll(ax), float(ang)

def apply(R, p):
    return ll(R @ vec(p))

R = {"africa": np.eye(3)}
R["north_america"] = kabsch([(-65.5, 43.5), (-75.5, 35.2), (-81.0, 30.5)], [(-11.0, 31.0), (-15.5, 22.5), (-17.5, 16.5)])
R["south_america"] = kabsch([(-38.5, -3.7), (-35.2, -5.5), (-38.5, -13.0), (-52.0, -32.5)], [(2.0, 6.2), (8.6, 4.2), (11.5, -4.5), (16.0, -28.5)])
na = lambda p: apply(R["north_america"], p)
R["eurasia"] = kabsch([(-9.3, 43.0), (5.0, 61.0), (-8.9, 37.0)], [na((-52.7, 47.5)), na((-21.5, 70.5)), (-9.5, 35.2)])
R["madagascar"] = kabsch([(49.3, -12.0), (46.3, -15.7), (44.2, -20.3)], [(45.8, 1.5), (41.6, -4.0), (40.2, -9.5)])
R["antarctica"] = kabsch([(-20.0, -74.0), (-8.0, -71.0), (39.5, -69.5)], [(27.0, -37.5), (34.0, -30.0), (41.5, -16.5)])
mad = lambda p: apply(R["madagascar"], p)
ant = lambda p: apply(R["antarctica"], p)
R["india"] = kabsch([(76.5, 8.5), (73.8, 15.5), (68.9, 22.3), (80.3, 13.0)], [mad((47.6, -25.0)), mad((50.3, -15.0)), mad((49.3, -11.6)), ant((50.0, -66.5))])
R["australia"] = kabsch([(115.1, -34.4), (131.0, -31.6), (146.8, -43.6)], [ant((101.0, -65.5)), ant((125.0, -66.3)), ant((150.0, -68.5))])

out = {}
for k, M in R.items():
    pole, ang = to_pole(M)
    out[k] = {"pole": [round(pole[0], 3), round(pole[1], 3)], "angle": round(ang, 3)}
    print(f"{k:<14} pole=({pole[0]:7.2f},{pole[1]:6.2f}) angle={ang:6.2f}")
(HERE / "pangea_rotations.json").write_text(json.dumps(out, indent=1))

# quick look
import matplotlib; matplotlib.use("Agg")
import matplotlib.pyplot as plt
plates = json.loads((PROJ / "assets/geo/plates.geojson").read_text())["features"]
fig, axs = plt.subplots(1, 2, figsize=(16, 8))
cols = {"africa": "#E0A030", "north_america": "#3A86FF", "south_america": "#2EC27E", "eurasia": "#E05252", "india": "#B15CE0", "australia": "#F28C28", "antarctica": "#DDDDDD", "madagascar": "#C9A227"}
for ax, pangea in zip(axs, [False, True]):
    ax.set_facecolor("#0B2440")
    for f in plates:
        k = f["properties"]["id"]; g = f["geometry"]
        polys = g["coordinates"] if g["type"] == "MultiPolygon" else [g["coordinates"]]
        for poly in polys:
            ring = poly[0]
            pts = [apply(R[k], p) if pangea else p for p in ring]
            xs = np.unwrap(np.radians([p[0] for p in pts])); xs = np.degrees(xs)
            ax.fill(xs, [p[1] for p in pts], color=cols[k], alpha=0.85, lw=0.5, ec="white")
    ax.set_xlim(-180, 180); ax.set_ylim(-90, 90); ax.set_aspect("equal")
plt.tight_layout(); plt.savefig(HERE / "pangea_fit.png", dpi=70)
