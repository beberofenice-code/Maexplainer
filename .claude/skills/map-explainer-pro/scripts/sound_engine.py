#!/usr/bin/env python3
"""Stage 4 of /map-explainer-pro: voiceover, word timestamps, SFX, music bed and final mix.

Outputs (in <project>/assets/audio/):
  vo.wav             documentary voiceover, all scenes placed on the final timeline
  timestamps.json    scene timing + word-level timestamps (+ resolved SFX cues) -> drives the engine
  sfx/*.wav          stereo micro-SFX (synthesized, no samples needed): whoosh_deep, whip_pan,
                     pop_marimba, paper_slide, sword_clash, bow_release, ui_alert_ping, chat_pop,
                     morale_chime, fire_crackle, tug_stretch, border_flip, chime_reveal
                     + science-blueprint (built on demand, only when a cue uses them): insect_buzz,
                     prop_slap, tech_blip, machine_whirr, tweezer_click, bio_chime, chart_sweep
  bed.wav            story-style music bed (meta.music.bed or the preset's):
                       curious_marimba        112 BPM marimba + plucked pulse   (modern-geography)
                       epic_playful_history   104 BPM pizzicato + timpani + brass stabs (history-comedy)
                       tense_geopolitics       92 BPM synth pulse + drone + ticking hats (geopolitics-modern)
                       tech_documentary       120 BPM plucked synth + marimba pulse + percussive ticks (science-blueprint)
  mix.wav            VO + SFX + side-chain ducked bed (-6 dB under VO by default), two-pass
                     loudness-normalized to meta.lufs (-15 LUFS)

Character dialogue: scene.dialogue = [{"text": "Um, no.", "speaker": "france", "pitch": 4}] marks a
phrase INSIDE the narration as a character line. The matching words of the VO are pitch-shifted in
place (rubberband, duration preserved) and tagged in timestamps.json (style "line", speaker, pitch)
so the engine renders them as italic character subtitles and animates that speaker's puppet mouth.

TTS providers (meta.voice.provider = auto | elevenlabs | edge | silent):
  elevenlabs  if ELEVENLABS_API_KEY is set (with-timestamps endpoint, character alignment -> words)
  edge        free fallback: edge-tts en-US-AndrewNeural with WordBoundary events
  silent      last resort (--allow-silent): estimated word timing, no voice (layout / timing work)
VO for each scene is cached by content hash, so re-running never re-spends TTS credits.

  python3 sound_engine.py projects/<slug> [--provider auto] [--allow-silent] [--no-music]
"""
from __future__ import annotations

import argparse
import asyncio
import base64
import hashlib
import json
import math
import os
import re
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
from scipy.io import wavfile
from scipy.ndimage import maximum_filter1d
from scipy.signal import butter, lfilter, sosfilt

sys.path.insert(0, str(Path(__file__).resolve().parent))
import mxp_common as mx  # noqa: E402

SR = 48000
SFX_NAMES = [
    "whoosh_deep", "whip_pan", "pop_marimba", "paper_slide", "sword_clash", "bow_release", "ui_alert_ping",
    "chat_pop", "morale_chime", "fire_crackle", "tug_stretch", "border_flip", "chime_reveal",
]
RNG = np.random.default_rng(1729)  # deterministic synthesis


def log(*a):
    print("[sound]", *a, flush=True)


# =============================================================================== TTS
def ffmpeg_decode(src: Path, dst: Path, sr=SR, ch=1):
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", str(src), "-ac", str(ch), "-ar", str(sr), "-c:a", "pcm_s16le", str(dst)], check=True)


def read_wav(path: Path) -> np.ndarray:
    sr, x = wavfile.read(path)
    x = x.astype(np.float32) / (32768.0 if x.dtype == np.int16 else 1.0)
    if sr != SR:
        raise ValueError(f"{path} has sr {sr}")
    return x


def write_wav(path: Path, x: np.ndarray):
    path.parent.mkdir(parents=True, exist_ok=True)
    wavfile.write(path, SR, (np.clip(x, -1, 1) * 32767).astype(np.int16))


class ElevenLabs:
    API = "https://api.elevenlabs.io/v1"

    def __init__(self, key, voice_cfg):
        import requests

        self.rq = requests.Session()
        self.rq.headers.update({"xi-api-key": key, "User-Agent": mx.USER_AGENT})
        self.cfg = voice_cfg
        self.voice_id = voice_cfg.get("elevenlabs_voice_id") or self._find_voice(voice_cfg.get("elevenlabs_voice", "Brian"))
        self.model = voice_cfg.get("elevenlabs_model", "eleven_multilingual_v2")

    def _find_voice(self, name):
        r = self.rq.get(f"{self.API}/voices", timeout=30)
        r.raise_for_status()
        voices = r.json()["voices"]
        prefs = [name, "Brian", "Daniel", "George", "Adam"]
        for pref in prefs:
            for v in voices:
                if v["name"].split(" - ")[0].strip().lower() == pref.lower():
                    log(f"ElevenLabs voice: {v['name']} ({v['voice_id']})")
                    return v["voice_id"]
        log(f"ElevenLabs voice: {voices[0]['name']} (fallback)")
        return voices[0]["voice_id"]

    def key(self, text, prev, nxt):
        s = json.dumps([text, prev, nxt, self.voice_id, self.model, {k: self.cfg.get(k) for k in ("stability", "similarity_boost", "style")}])
        return "el_" + hashlib.sha1(s.encode()).hexdigest()[:12]

    def synth(self, text, prev, nxt, mp3_path: Path):
        body = {
            "text": text,
            "model_id": self.model,
            "voice_settings": {
                "stability": self.cfg.get("stability", 0.45),
                "similarity_boost": self.cfg.get("similarity_boost", 0.8),
                "style": self.cfg.get("style", 0.25),
                "use_speaker_boost": True,
            },
        }
        if prev:
            body["previous_text"] = prev
        if nxt:
            body["next_text"] = nxt
        url = f"{self.API}/text-to-speech/{self.voice_id}/with-timestamps"
        r = self.rq.post(url, params={"output_format": "mp3_44100_128"}, json=body, timeout=300)
        if r.status_code == 400 and ("voice_settings" in r.text or "stability" in r.text or "previous_text" in r.text):
            log(f"model {self.model} rejected optional settings -> retrying with defaults")
            body.pop("voice_settings", None)
            body.pop("previous_text", None)
            body.pop("next_text", None)
            r = self.rq.post(url, params={"output_format": "mp3_44100_128"}, json=body, timeout=300)
        if r.status_code >= 400:
            raise RuntimeError(f"ElevenLabs {r.status_code}: {r.text[:300]}")
        d = r.json()
        mp3_path.write_bytes(base64.b64decode(d["audio_base64"]))
        al = d.get("normalized_alignment") or d.get("alignment")
        if d.get("alignment"):
            al = d["alignment"]  # original characters keep accents/punctuation for subtitles
        return chars_to_words(al["characters"], al["character_start_times_seconds"], al["character_end_times_seconds"])


def chars_to_words(chars, starts, ends):
    words, cur, cs, ce = [], "", None, None
    for ch, s, e in zip(chars, starts, ends):
        if ch.isspace():
            if cur:
                words.append({"word": cur, "start": cs, "end": ce})
            cur, cs = "", None
            continue
        if cs is None:
            cs = s
        cur += ch
        ce = e
    if cur:
        words.append({"word": cur, "start": cs, "end": ce})
    return words


class EdgeTTS:
    def __init__(self, voice_cfg):
        import edge_tts  # noqa: F401  (pip install edge-tts)

        self.voice = voice_cfg.get("edge_voice", "en-US-AndrewNeural")
        self.rate = voice_cfg.get("edge_rate", "+0%")

    def key(self, text, prev, nxt):
        return "edge_" + hashlib.sha1(json.dumps([text, self.voice, self.rate]).encode()).hexdigest()[:12]

    def synth(self, text, prev, nxt, mp3_path: Path):
        import edge_tts

        async def run():
            com = edge_tts.Communicate(text, self.voice, rate=self.rate, boundary="WordBoundary")
            audio, words = bytearray(), []
            async for chunk in com.stream():
                if chunk["type"] == "audio":
                    audio += chunk["data"]
                elif chunk["type"] == "WordBoundary":
                    s = chunk["offset"] / 1e7
                    words.append({"word": chunk["text"], "start": s, "end": s + chunk["duration"] / 1e7})
            return bytes(audio), words

        audio, words = asyncio.run(run())
        if not audio:
            raise RuntimeError("edge-tts returned no audio")
        mp3_path.write_bytes(audio)
        return reattach_punctuation(text, words)


def reattach_punctuation(text, words):
    """edge-tts word boundaries drop punctuation; restore it from the script for subtitle chunking."""
    toks = text.split()
    out, j = [], 0
    for w in words:
        nw = mx.norm_word(w["word"])
        while j < len(toks) and not mx.norm_word(toks[j]).startswith(nw[:3] or nw):
            j += 1
        if j < len(toks):
            out.append({**w, "word": toks[j]})
            j += 1
        else:
            out.append(w)
    return out


def make_tts(provider, voice_cfg):
    key = os.environ.get("ELEVENLABS_API_KEY", "").strip()
    order = {"auto": ["elevenlabs", "edge"], "elevenlabs": ["elevenlabs"], "edge": ["edge"], "silent": []}[provider]
    for p in order:
        try:
            if p == "elevenlabs":
                if not key:
                    log("ELEVENLABS_API_KEY not set -> trying free edge-tts")
                    continue
                return ElevenLabs(key, voice_cfg)
            if p == "edge":
                return EdgeTTS(voice_cfg)
        except Exception as e:  # noqa: BLE001
            log(f"{p} unavailable: {type(e).__name__}: {e}")
    return None


# =============================================================================== DSP helpers
def env_exp(n, tau, attack=0.002):
    t = np.arange(n) / SR
    a = np.clip(t / max(attack, 1e-4), 0, 1)
    return a * np.exp(-t / tau)


def svf_bandpass(x, f_curve, q=0.8):
    """Chamberlin state-variable band-pass with per-sample cutoff (sweeps)."""
    low = band = 0.0
    out = np.empty_like(x)
    damp = 1.0 / q
    fc = 2 * np.sin(np.pi * np.clip(f_curve, 20, SR / 6) / SR)
    for i in range(len(x)):
        high = x[i] - low - damp * band
        band += fc[i] * high
        low += fc[i] * band
        out[i] = band
    return out


def pan(x, p):
    """p in [-1,1] (scalar or array) -> stereo (equal power)."""
    ang = (np.asarray(p) + 1) * np.pi / 4
    return np.stack([x * np.cos(ang), x * np.sin(ang)], axis=1)


def norm_peak(x, db=-1.0):
    m = np.max(np.abs(x)) or 1.0
    return x / m * 10 ** (db / 20)


def fade(x, fin=0.003, fout=0.01):
    n = len(x)
    a, b = int(fin * SR), int(fout * SR)
    e = np.ones(n)
    if a:
        e[:a] = np.linspace(0, 1, a)
    if b:
        e[-b:] = np.minimum(e[-b:], np.linspace(1, 0, b))
    return x * (e[:, None] if x.ndim == 2 else e)


def marimba_note(freq, dur=0.6, tau=0.16, bright=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    x = np.sin(2 * np.pi * freq * t) * env_exp(n, tau)
    x += 0.30 * bright * np.sin(2 * np.pi * freq * 3.93 * t) * env_exp(n, tau * 0.25)
    x += 0.10 * bright * np.sin(2 * np.pi * freq * 9.2 * t) * env_exp(n, tau * 0.08)
    click = RNG.standard_normal(n) * env_exp(n, 0.0025, 0.0003) * 0.25 * bright
    sos = butter(2, 2500, "highpass", fs=SR, output="sos")
    return x + sosfilt(sos, click)


def pluck(freq, dur=0.7, decay=0.996, bright=0.5):
    """Vectorized Karplus-Strong plucked string."""
    n = int(dur * SR)
    N = max(2, int(SR / freq))
    y = np.zeros(n + N + 1)
    burst = RNG.uniform(-1, 1, N)
    burst = lfilter([bright, 1 - bright], [1], burst)
    y[:N] = burst
    i = N
    while i < n + N:
        j = min(i + N, n + N)
        seg = np.arange(i, j)
        y[seg] = decay * 0.5 * (y[seg - N] + y[seg - N + 1])
        i = j
    return y[N : n + N] * env_exp(n, dur * 0.6, 0.001)


# =============================================================================== SFX synthesis
def sfx_whoosh_deep():
    n = int(1.15 * SR)
    t = np.arange(n) / SR
    shape = np.sin(np.pi * np.clip(t / 1.15, 0, 1)) ** 1.6
    peak = 0.62
    f = 320 + 2300 * np.exp(-((t - peak) ** 2) / 0.05)
    noise = RNG.standard_normal(n)
    air = svf_bandpass(noise, f, q=0.9) * shape
    sub_f = 75 - 38 * np.clip((t - 0.45) / 0.6, 0, 1)
    sub = np.sin(2 * np.pi * np.cumsum(sub_f) / SR) * np.clip((t - 0.35) / 0.25, 0, 1) * np.exp(-np.clip(t - 0.6, 0, None) / 0.25)
    st = pan(norm_peak(air, -3), np.linspace(-0.7, 0.7, n)) + pan(norm_peak(sub, -5), 0)
    return fade(norm_peak(st, -1), 0.01, 0.08)


def sfx_pop_marimba():
    x = marimba_note(1046.5, 0.55, 0.12) + 0.5 * marimba_note(1568.0, 0.55, 0.09, 0.6)
    st = np.stack([x, np.concatenate([np.zeros(24), x[:-24]])], axis=1)  # 0.5 ms Haas width
    return fade(norm_peak(st, -1))


def sfx_paper_slide():
    n = int(0.55 * SR)
    t = np.arange(n) / SR
    noise = RNG.standard_normal(n)
    sos = butter(2, [1400, 7000], "bandpass", fs=SR, output="sos")
    x = sosfilt(sos, noise)
    grain = 0.6 + 0.4 * np.abs(np.sin(2 * np.pi * (28 + 20 * t) * t + RNG.uniform(0, 6)))
    envl = np.clip(t / 0.05, 0, 1) * np.clip((0.55 - t) / 0.18, 0, 1) * (0.6 + 0.4 * t / 0.55)
    return fade(norm_peak(pan(x * grain * envl, np.linspace(0.35, -0.35, n)), -1), 0.005, 0.03)


def sfx_tug_stretch():
    n = int(0.85 * SR)
    t = np.arange(n) / SR
    f = 170 + 260 * (t / 0.85) ** 1.3 + 9 * np.sin(2 * np.pi * 13 * t)
    ph = 2 * np.pi * np.cumsum(f) / SR
    saw = 2 * ((ph / (2 * np.pi)) % 1) - 1
    b, a = butter(2, 1800, fs=SR)
    tone = lfilter(b, a, saw) * np.clip(t / 0.04, 0, 1) * np.clip((0.85 - t) / 0.12, 0, 1)
    creak = np.zeros(n)
    pos = 0
    while pos < n:
        creak[pos] = RNG.uniform(0.5, 1.0)
        pos += int(SR / RNG.uniform(38, 70))
    creak = lfilter(*butter(2, [400, 3000], "bandpass", fs=SR), creak) * 0.9
    x = norm_peak(tone, -4) + norm_peak(creak, -10)
    return fade(norm_peak(pan(x, np.sin(2 * np.pi * 2.5 * t) * 0.4), -1))


def sfx_border_flip():
    n = int(0.42 * SR)
    t = np.arange(n) / SR
    sw = svf_bandpass(RNG.standard_normal(n), 900 + 5000 * np.clip(t / 0.14, 0, 1), q=1.2) * np.exp(-t / 0.06) * np.clip(t / 0.01, 0, 1)
    tick1 = marimba_note(659.3, 0.42, 0.07)
    tick2 = np.concatenate([np.zeros(int(0.075 * SR)), marimba_note(987.8, 0.42, 0.08)])[:n]
    st = pan(norm_peak(sw, -6), np.linspace(-0.5, 0.5, n)) + pan(norm_peak(tick1, -4), -0.3) + pan(norm_peak(tick2, -4), 0.3)
    return fade(norm_peak(st, -1))


def sfx_chime_reveal():
    n = int(1.9 * SR)
    t = np.arange(n) / SR
    out = np.zeros((n, 2))
    for k, (f0, p) in enumerate([(1318.5, -0.5), (1975.5, 0.0), (2637.0, 0.5)]):
        d = int(k * 0.065 * SR)
        tt = t[: n - d]
        bell = sum(a * np.sin(2 * np.pi * f0 * r * tt) * np.exp(-tt / (0.9 / r ** 0.7)) for r, a in [(1, 1.0), (2.756, 0.35), (5.404, 0.18), (8.933, 0.08)])
        bell *= np.clip(tt / 0.002, 0, 1)
        out[d:] += pan(bell, p)
    shimmer = svf_bandpass(RNG.standard_normal(n), np.full(n, 9000.0), q=2) * np.exp(-t / 0.35) * 0.15
    out += pan(shimmer, 0)
    return fade(norm_peak(out, -1), 0.002, 0.2)


def sfx_whip_pan():
    """Fast airy swish for cutaway whip-pans / scene whips (shorter + brighter than whoosh_deep)."""
    n = int(0.42 * SR)
    t = np.arange(n) / SR
    shape = np.exp(-((t - 0.16) ** 2) / 0.004)
    f = 900 + 6500 * np.exp(-((t - 0.15) ** 2) / 0.003)
    air = svf_bandpass(RNG.standard_normal(n), f, q=1.1) * shape
    thump = np.sin(2 * np.pi * np.cumsum(120 - 60 * t / 0.42) / SR) * np.exp(-np.clip(t - 0.16, 0, None) / 0.05) * np.clip((t - 0.12) / 0.03, 0, 1)
    st = pan(norm_peak(air, -2), np.linspace(-0.95, 0.95, n)) + pan(norm_peak(thump, -9), 0)
    return fade(norm_peak(st, -1), 0.004, 0.06)


def sfx_sword_clash():
    """Metallic clang: inharmonic ringing partials + bright noise transient + short scrape."""
    n = int(0.9 * SR)
    t = np.arange(n) / SR
    ring = sum(a * np.sin(2 * np.pi * f * t + RNG.uniform(0, 6)) * np.exp(-t / d) for f, a, d in [(1870, 1.0, 0.22), (2920, 0.7, 0.16), (4110, 0.55, 0.12), (5530, 0.4, 0.08), (7340, 0.3, 0.05), (1240, 0.35, 0.3)])
    hit = sosfilt(butter(2, 3000, "highpass", fs=SR, output="sos"), RNG.standard_normal(n)) * env_exp(n, 0.012, 0.0004)
    scrape = svf_bandpass(RNG.standard_normal(n), 5200 - 2400 * np.clip(t / 0.25, 0, 1), q=3) * np.exp(-t / 0.08) * 0.5
    x = norm_peak(ring, -3) + norm_peak(hit, -2) + norm_peak(scrape, -10)
    st = np.stack([x, np.concatenate([np.zeros(31), x[:-31]])], axis=1)
    return fade(norm_peak(st, -1), 0.0005, 0.1)


def sfx_bow_release():
    """Twang of a bowstring + arrow whizz flying right."""
    n = int(0.8 * SR)
    t = np.arange(n) / SR
    twang = pluck(98.0, 0.5, 0.993, 0.8)
    twang = np.pad(twang, (0, n - len(twang)))
    f = 2200 + 2600 * np.clip((t - 0.05) / 0.5, 0, 1)
    whizz = svf_bandpass(RNG.standard_normal(n), f, q=4) * np.clip((t - 0.04) / 0.05, 0, 1) * np.exp(-np.clip(t - 0.1, 0, None) / 0.25)
    st = pan(norm_peak(twang, -3), -0.3) + pan(norm_peak(whizz, -9), np.linspace(-0.3, 0.95, n))
    return fade(norm_peak(st, -1), 0.001, 0.08)


def sfx_ui_alert_ping():
    """Two-tone game-UI notification ping (strategy HUD toasts / alerts)."""
    n = int(0.6 * SR)
    t = np.arange(n) / SR
    x = np.zeros(n)
    for f0, d in [(1318.5, 0.0), (1975.5, 0.09)]:
        k = int(d * SR)
        tt = t[: n - k]
        x[k:] += (np.sin(2 * np.pi * f0 * tt) + 0.25 * np.sin(2 * np.pi * f0 * 2 * tt)) * np.exp(-tt / 0.14) * np.clip(tt / 0.002, 0, 1)
    st = np.stack([x, np.concatenate([np.zeros(40), x[:-40]])], axis=1)
    return fade(norm_peak(st, -1))


def sfx_chat_pop():
    """Short bubbly chat-message pop (pitch up blip)."""
    n = int(0.16 * SR)
    t = np.arange(n) / SR
    f = 600 + 1400 * (t / 0.16) ** 0.5
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(n, 0.04, 0.001)
    return fade(norm_peak(pan(x, 0.15), -1))


def sfx_morale_chime():
    """Bright rising major arpeggio + shimmer (morale boost / +100)."""
    n = int(1.4 * SR)
    t = np.arange(n) / SR
    out = np.zeros((n, 2))
    for k, (f0, p) in enumerate([(783.99, -0.4), (987.77, -0.1), (1174.66, 0.2), (1567.98, 0.45)]):
        d = int(k * 0.07 * SR)
        tt = t[: n - d]
        tone = (np.sin(2 * np.pi * f0 * tt) + 0.3 * np.sin(2 * np.pi * f0 * 3 * tt)) * np.exp(-tt / 0.5) * np.clip(tt / 0.003, 0, 1)
        out[d:] += pan(tone, p)
    out += pan(svf_bandpass(RNG.standard_normal(n), np.full(n, 8500.0), q=2) * np.exp(-t / 0.5) * 0.12, 0)
    return fade(norm_peak(out, -1), 0.002, 0.2)


def sfx_fire_crackle():
    """Whoomp of ignition + crackling embers (fire-burn transition)."""
    n = int(1.6 * SR)
    t = np.arange(n) / SR
    roar = sosfilt(butter(2, [150, 1400], "bandpass", fs=SR, output="sos"), RNG.standard_normal(n)) * np.clip(t / 0.15, 0, 1) * np.exp(-np.clip(t - 0.3, 0, None) / 0.6)
    whoomp = np.sin(2 * np.pi * np.cumsum(60 + 80 * np.exp(-t / 0.1)) / SR) * env_exp(n, 0.25, 0.03)
    crack = np.zeros(n)
    for _ in range(70):
        i = int(RNG.uniform(0.05, 1.5) * SR)
        m = min(n - i, int(0.006 * SR))
        crack[i : i + m] += RNG.standard_normal(m) * np.exp(-np.arange(m) / (0.0012 * SR)) * RNG.uniform(0.3, 1.0)
    crack = sosfilt(butter(2, 1800, "highpass", fs=SR, output="sos"), crack)
    st = pan(norm_peak(roar, -6), 0) + pan(norm_peak(whoomp, -6), 0) + pan(norm_peak(crack, -4), np.sin(t * 9) * 0.6)
    return fade(norm_peak(st, -1), 0.005, 0.3)


SFX_BUILDERS = {
    "whoosh_deep": sfx_whoosh_deep,
    "whip_pan": sfx_whip_pan,
    "sword_clash": sfx_sword_clash,
    "bow_release": sfx_bow_release,
    "ui_alert_ping": sfx_ui_alert_ping,
    "chat_pop": sfx_chat_pop,
    "morale_chime": sfx_morale_chime,
    "fire_crackle": sfx_fire_crackle,
    "pop_marimba": sfx_pop_marimba,
    "paper_slide": sfx_paper_slide,
    "tug_stretch": sfx_tug_stretch,
    "border_flip": sfx_border_flip,
    "chime_reveal": sfx_chime_reveal,
}


# =============================================================================== science-blueprint SFX
# Each builder owns a seeded generator (never the shared RNG), so adding them cannot change the
# deterministic output of the existing SFX / beds. They are synthesized on demand in main().
def _rng(seed):
    return np.random.default_rng(seed)


def sfx_insect_buzz():
    """Mosquito fly-by: bright detuned saw ~620 Hz with wing-beat FM + doppler, panning L -> R."""
    rng = _rng(4101)
    dur = 1.7
    n = int(dur * SR)
    t = np.arange(n) / SR
    doppler = 1 + 0.06 * np.tanh((t - dur / 2) * -3)
    f = 620 * doppler * (1 + 0.025 * np.sin(2 * np.pi * 7.5 * t) + 0.01 * rng.standard_normal(n).cumsum() / np.sqrt(n))
    ph = np.cumsum(f) / SR
    x = (2 * (ph % 1) - 1) + 0.5 * (2 * ((ph * 2.01) % 1) - 1)
    x = sosfilt(butter(2, [450, 5200], "bandpass", fs=SR, output="sos"), x)
    am = 0.75 + 0.25 * np.sin(2 * np.pi * 31 * t)
    env = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.3
    st = pan(x * am * env, np.linspace(-0.85, 0.85, n))
    return fade(norm_peak(st, -2), 0.02, 0.15)


def sfx_prop_slap():
    """Giant swatter: 0.10 s swoosh then a flat crack + low thump (impact lands 0.10 s into the file)."""
    rng = _rng(4102)
    n = int(0.75 * SR)
    t = np.arange(n) / SR
    hit = 0.10
    swoosh = svf_bandpass(rng.standard_normal(n), 900 + 5200 * np.clip(t / hit, 0, 1), q=1.2) * np.clip(t / hit, 0, 1) ** 2 * (t < hit + 0.01)
    k = np.clip(t - hit, 0, None)
    crack = rng.standard_normal(n) * np.exp(-k / 0.012) * (t >= hit)
    crack = sosfilt(butter(2, 1200, "highpass", fs=SR, output="sos"), crack)
    thump = np.sin(2 * np.pi * np.cumsum(55 + 90 * np.exp(-k / 0.03)) / SR) * np.exp(-k / 0.09) * (t >= hit)
    room = sosfilt(butter(2, [300, 3000], "bandpass", fs=SR, output="sos"), rng.standard_normal(n)) * np.exp(-k / 0.16) * (t >= hit) * 0.25
    st = pan(norm_peak(swoosh, -8), np.linspace(0.7, -0.4, n)) + pan(norm_peak(crack, -2) + norm_peak(thump, -3) + room, 0)
    return fade(norm_peak(st, -1), 0.002, 0.12)


def sfx_tech_blip():
    """Two-step digital UI blip (square-ish, 1.6 -> 2.4 kHz)."""
    n = int(0.22 * SR)
    t = np.arange(n) / SR
    x = np.zeros(n)
    for f0, d in [(1600.0, 0.0), (2400.0, 0.06)]:
        k = int(d * SR)
        tt = t[: n - k]
        x[k:] += np.tanh(3 * np.sin(2 * np.pi * f0 * tt)) * np.exp(-tt / 0.035) * np.clip(tt / 0.001, 0, 1)
    x = sosfilt(butter(2, 7000, "lowpass", fs=SR, output="sos"), x)
    st = np.stack([x, np.concatenate([np.zeros(30), x[:-30]])], axis=1)
    return fade(norm_peak(st, -2), 0.001, 0.03)


def sfx_machine_whirr():
    """Factory motor: spin-up hum (saw harmonics, 6 Hz wobble), gear ticks, spin-down."""
    rng = _rng(4104)
    dur = 2.2
    n = int(dur * SR)
    t = np.arange(n) / SR
    spin = np.clip(t / 0.5, 0, 1) * np.clip((dur - t) / 0.5, 0, 1)
    f = 70 + 60 * spin
    ph = np.cumsum(f) / SR
    hum = sum((1 / h) * np.sin(2 * np.pi * h * ph) for h in range(1, 7)) * (1 + 0.18 * np.sin(2 * np.pi * 6 * t))
    hum = sosfilt(butter(2, 1800, "lowpass", fs=SR, output="sos"), hum) * spin
    ticks = np.zeros(n)
    tt = 0.15
    while tt < dur - 0.2:
        i = int(tt * SR)
        m = min(n - i, int(0.008 * SR))
        ticks[i : i + m] += rng.standard_normal(m) * np.exp(-np.arange(m) / (0.0015 * SR))
        tt += 0.09 / max(0.3, spin[i])
    ticks = sosfilt(butter(2, 2500, "highpass", fs=SR, output="sos"), ticks)
    st = pan(norm_peak(hum, -4), 0) + pan(norm_peak(ticks, -12), np.sin(t * 3) * 0.4)
    return fade(norm_peak(st, -1), 0.02, 0.2)


def sfx_tweezer_click():
    """Tiny metallic tweezer click (resonant 5.2 + 7.6 kHz pings on a noise tick)."""
    rng = _rng(4105)
    n = int(0.12 * SR)
    t = np.arange(n) / SR
    tick = rng.standard_normal(n) * np.exp(-t / 0.002)
    ping = (np.sin(2 * np.pi * 5200 * t) + 0.6 * np.sin(2 * np.pi * 7600 * t)) * np.exp(-t / 0.025)
    x = sosfilt(butter(2, 2000, "highpass", fs=SR, output="sos"), tick) + 0.5 * ping
    return fade(norm_peak(pan(x, 0.2), -3), 0.0005, 0.02)


def sfx_bio_chime():
    """Soft 'transformed' chime: FM bell fifth + rising bubbly blips."""
    rng = _rng(4106)
    n = int(1.2 * SR)
    t = np.arange(n) / SR
    out = np.zeros((n, 2))
    for f0, p, d in [(880.0, -0.3, 0.0), (1318.5, 0.3, 0.05)]:
        k = int(d * SR)
        tt = t[: n - k]
        bell = np.sin(2 * np.pi * f0 * tt + 1.4 * np.exp(-tt / 0.3) * np.sin(2 * np.pi * f0 * 1.41 * tt)) * np.exp(-tt / 0.45)
        out[k:] += pan(bell * np.clip(tt / 0.004, 0, 1), p)
    for j in range(5):
        st = 0.05 + j * 0.07 + rng.uniform(0, 0.02)
        i, m = int(st * SR), int(0.06 * SR)
        tt = np.arange(m) / SR
        blip = np.sin(2 * np.pi * np.cumsum(500 + 1800 * (tt / 0.06) + j * 120) / SR) * np.exp(-tt / 0.02)
        out[i : i + m] += pan(blip * 0.35, rng.uniform(-0.5, 0.5))
    return fade(norm_peak(out, -2), 0.002, 0.2)


def sfx_chart_sweep():
    """Data reveal: rising sine glide 380 -> 1600 Hz + filtered noise riser + grid ticks."""
    rng = _rng(4107)
    dur = 0.95
    n = int(dur * SR)
    t = np.arange(n) / SR
    k = t / dur
    glide = np.sin(2 * np.pi * np.cumsum(380 * (1600 / 380) ** k) / SR) * (k ** 0.5) * np.exp(-np.clip(t - dur * 0.85, 0, None) / 0.05)
    riser = svf_bandpass(rng.standard_normal(n), 600 + 7000 * k ** 2, q=2.5) * k ** 1.5
    ticks = np.zeros(n)
    for j in range(8):
        i = int((0.05 + j * 0.11) * SR)
        m = min(n - i, int(0.01 * SR))
        ticks[i : i + m] += np.sin(2 * np.pi * 3200 * np.arange(m) / SR) * np.exp(-np.arange(m) / (0.002 * SR))
    st = pan(norm_peak(glide, -6), np.linspace(-0.5, 0.5, n)) + pan(norm_peak(riser, -10), 0) + pan(norm_peak(ticks, -10), 0.3)
    return fade(norm_peak(st, -1), 0.005, 0.06)


SCIENCE_SFX_BUILDERS = {
    "insect_buzz": sfx_insect_buzz,
    "prop_slap": sfx_prop_slap,
    "tech_blip": sfx_tech_blip,
    "machine_whirr": sfx_machine_whirr,
    "tweezer_click": sfx_tweezer_click,
    "bio_chime": sfx_bio_chime,
    "chart_sweep": sfx_chart_sweep,
}
SFX_BUILDERS.update(SCIENCE_SFX_BUILDERS)


# =============================================================================== music bed
NOTE = {"C": 0, "C#": 1, "D": 2, "Eb": 3, "E": 4, "F": 5, "F#": 6, "G": 7, "Ab": 8, "A": 9, "Bb": 10, "B": 11}


def midi(name, octave):
    return 440.0 * 2 ** ((NOTE[name] + 12 * (octave + 1) - 69) / 12)


def music_bed(total_s, bpm=112):
    return bed_curious_marimba(total_s, bpm)


def _env_fade(out, fin_s=1.0, fout_s=1.6):
    fin, fout = int(fin_s * SR), int(fout_s * SR)
    e = np.ones(len(out))
    e[:fin] = np.linspace(0, 1, fin) ** 2
    e[-fout:] = np.minimum(e[-fout:], np.linspace(1, 0, fout) ** 1.5)
    return out * e[:, None]


def _placer(out):
    n = len(out)

    def place(x, start, gain, p=0.0):
        i = int(start * SR)
        if i >= n or i < 0:
            return
        seg = x[: n - i]
        out[i : i + len(seg)] += pan(seg * gain, p) if seg.ndim == 1 else seg * gain

    return place


def _saw(freq, n, detune=0.0):
    t = np.arange(n) / SR
    ph = (freq * (1 + detune)) * t
    return 2 * (ph % 1) - 1


def timpani(freq=73.4, dur=1.1):
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = freq * (1 + 0.25 * np.exp(-t / 0.03))
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(n, 0.35, 0.002)
    body += 0.4 * np.sin(2 * np.pi * np.cumsum(f * 1.5) / SR) * env_exp(n, 0.18, 0.002)
    skin = sosfilt(butter(2, [200, 1800], "bandpass", fs=SR, output="sos"), RNG.standard_normal(n)) * env_exp(n, 0.03, 0.001) * 0.6
    return norm_peak(body + skin, -1)


def snare(dur=0.25, ghost=False):
    n = int(dur * SR)
    t = np.arange(n) / SR
    rattle = sosfilt(butter(2, [1800, 9000], "bandpass", fs=SR, output="sos"), RNG.standard_normal(n)) * env_exp(n, 0.06 if not ghost else 0.03, 0.001)
    tone = np.sin(2 * np.pi * 190 * t) * env_exp(n, 0.03, 0.001) * 0.6
    return norm_peak(rattle + tone, -1) * (0.35 if ghost else 1.0)


def brass_stab(freqs, dur=0.55):
    """Sawtooth brass section chord with a filter 'blat' envelope (cheap but reads as orchestral stab)."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    x = sum(_saw(f, n, d) for f in freqs for d in (-0.004, 0.0, 0.005))
    out = np.zeros(n)
    cut = 600 + 3200 * np.exp(-t / 0.09)
    # time-varying one-pole low-pass, block-wise
    blk = 256
    y = 0.0
    for i in range(0, n, blk):
        a = math.exp(-2 * math.pi * cut[i] / SR)
        seg = x[i : i + blk]
        z = lfilter([1 - a], [1, -a], seg, zi=[y * a])[0]
        out[i : i + blk] = z
        y = z[-1] if len(z) else y
    envl = np.clip(t / 0.015, 0, 1) * np.exp(-np.clip(t - 0.05, 0, None) / 0.22)
    return norm_peak(out * envl, -1)


def bed_epic_playful_history(total_s, bpm=104):
    """Epic-playful history bed: sneaky pizzicato ostinato in D minor, march snare, timpani on the
    downbeats, brass stabs every 2 bars, a cheeky woodwind-ish (marimba) countermelody."""
    beat = 60.0 / bpm
    n = int((total_s + 2) * SR)
    out = np.zeros((n, 2))
    place = _placer(out)
    prog = [("D", ["D", "F", "A"]), ("D", ["D", "F", "A"]), ("Bb", ["Bb", "D", "F"]), ("A", ["A", "C#", "E"])]
    pizz_cache, marim_cache = {}, {}

    def pizz(f):
        k = round(f, 2)
        if k not in pizz_cache:
            pizz_cache[k] = pluck(f, 0.35, 0.985, 0.75)
        return pizz_cache[k]

    def mar(f):
        k = round(f, 2)
        if k not in marim_cache:
            marim_cache[k] = marimba_note(f, 0.5, 0.12, 0.9)
        return marim_cache[k]

    timp_hi, timp_lo = timpani(73.42), timpani(55.0)
    sn, gh = snare(), snare(ghost=True)
    bars = int(total_s / (4 * beat)) + 2
    # sneaky staccato bass line (scale degrees per eighth), playful rests
    bass_pat = [0, None, 2, None, 0, 1, 2, None]
    melody = [(0, 2), (1, 1), (1.5, 0), (2.5, 2), (3, 1)]  # (beat, chord tone idx) countermelody
    for b in range(bars):
        root, tones = prog[b % 4]
        t0 = b * 4 * beat
        for k, deg in enumerate(bass_pat):
            if deg is None:
                continue
            place(pizz(midi(tones[deg], 2 if deg == 0 else 3)), t0 + k * beat / 2, 0.55 if k % 4 == 0 else 0.4, -0.25)
        for k in range(8):  # upper pizz chords on off-beats
            if k % 2 == 1:
                for j, nm in enumerate(tones):
                    place(pizz(midi(nm, 4)), t0 + k * beat / 2 + j * 0.004, 0.16, 0.3)
        if b % 2 == 1:
            for bt, ti in melody:
                place(mar(midi(tones[ti], 5)), t0 + bt * beat, 0.18, 0.4)
        place(timp_hi if b % 4 != 3 else timp_lo, t0, 0.6, 0)
        place(timp_lo, t0 + 2 * beat, 0.42, 0)
        for s16 in range(16):  # march snare: backbeat + ghost 16ths
            if s16 in (4, 12):
                place(sn, t0 + s16 * beat / 4, 0.35, 0.1)
            elif s16 % 2 == 1 and (b % 2 == 1 or s16 > 10):
                place(gh, t0 + s16 * beat / 4, 0.22, 0.1)
        if b % 4 == 3:  # snare roll into the next phrase
            for r in range(8):
                place(gh, t0 + 3 * beat + r * beat / 8, 0.25 + r * 0.04, 0.1)
        if b % 2 == 0:
            fr = [midi(x, 3) for x in tones] + [midi(tones[0], 4)]
            place(brass_stab(fr), t0, 0.32, 0)
    return _env_fade(out[: int(total_s * SR)])


def bed_tense_geopolitics(total_s, bpm=92):
    """Tense synth bed: low detuned drone, pumping 8th-note pulse, ticking 16th hats, sub kick,
    slowly opening A-minor arpeggio and a riser every 8 bars."""
    beat = 60.0 / bpm
    n = int((total_s + 2) * SR)
    out = np.zeros((n, 2))
    place = _placer(out)
    t = np.arange(n) / SR
    drone = sum(_saw(55.0, n, d) for d in (-0.006, 0.0, 0.007)) + 0.5 * _saw(82.41, n, 0.003)
    drone = sosfilt(butter(2, 260, "lowpass", fs=SR, output="sos"), drone)
    drone *= 0.75 + 0.25 * np.sin(2 * np.pi * t / (8 * beat))
    out += pan(norm_peak(drone, -1) * 0.35, 0)
    kick_n = int(0.4 * SR)
    kt = np.arange(kick_n) / SR
    kick = np.sin(2 * np.pi * np.cumsum(45 + 90 * np.exp(-kt / 0.04)) / SR) * env_exp(kick_n, 0.18, 0.001)
    hat_n = int(0.05 * SR)
    hat = sosfilt(butter(2, 7000, "highpass", fs=SR, output="sos"), RNG.standard_normal(hat_n)) * env_exp(hat_n, 0.012, 0.0005)
    chords = [["A", "C", "E"], ["F", "A", "C"], ["D", "F", "A"], ["E", "G#", "B"]]
    bars = int(total_s / (4 * beat)) + 2
    pulse_n = int(beat / 2 * SR)
    pt = np.arange(pulse_n) / SR
    for b in range(bars):
        t0 = b * 4 * beat
        tones = chords[(b // 2) % 4]
        bright = 0.3 + 0.7 * ((b % 8) / 7)
        for k in range(8):
            f = midi(tones[0], 2)
            sq = np.sign(np.sin(2 * np.pi * f * pt)) * 0.6 + _saw(f * 2, pulse_n) * 0.4
            sq = lfilter(*butter(1, 300 + 1500 * bright, fs=SR), sq) * env_exp(pulse_n, 0.09, 0.004)
            place(sq, t0 + k * beat / 2, 0.22 if k % 2 == 0 else 0.15, 0)
            place(pluck(midi(tones[(k * 2) % 3], 4), 0.35, 0.99, 0.3 + 0.5 * bright), t0 + k * beat / 2 + beat / 4, 0.12 * bright, [-0.5, 0.5][k % 2])
        for s16 in range(16):
            place(hat, t0 + s16 * beat / 4, 0.12 if s16 % 4 == 2 else 0.06, 0.35)
        place(kick, t0, 0.6, 0)
        place(kick, t0 + 2.5 * beat, 0.45, 0)
        if b % 8 == 7:  # riser into the next 8-bar phrase
            rn = int(4 * beat * SR)
            rt = np.arange(rn) / SR
            riser = svf_bandpass(RNG.standard_normal(rn), 400 + 6000 * (rt / rt[-1]) ** 2, q=2) * (rt / rt[-1]) ** 2
            place(norm_peak(riser, -1), t0, 0.18, 0)
    return _env_fade(out[: int(total_s * SR)])


def bed_curious_marimba(total_s, bpm=112):
    """Curious, light 112 BPM bed: marimba arpeggios, plucked pulse bass, soft shaker."""
    beat = 60.0 / bpm
    n = int((total_s + 2) * SR)
    out = np.zeros((n, 2))
    # D dorian-ish loop: Dm9 | Bbmaj7 | Fadd9 | C6 (one chord per bar)
    chords = [
        ("D", ["D", "F", "A", "E"]),
        ("Bb", ["Bb", "D", "F", "A"]),
        ("F", ["F", "A", "C", "G"]),
        ("C", ["C", "E", "G", "A"]),
    ]
    arp = [0, 2, 1, 3, 2, 1, 3, 2]  # 8 eighth notes per bar, chord-tone indices
    accents = [1.0, 0.55, 0.75, 0.5, 0.9, 0.5, 0.7, 0.55]
    cache = {}

    def note(kind, f, **kw):
        k = (kind, round(f, 2))
        if k not in cache:
            cache[k] = marimba_note(f, 0.9, 0.22, 0.7) if kind == "mar" else pluck(f, 0.9, 0.994, 0.35)
        return cache[k]

    def place(x, start, gain, p):
        i = int(start * SR)
        if i >= n:
            return
        seg = x[: n - i]
        out[i : i + len(seg)] += pan(seg * gain, p)

    bars = int(total_s / (4 * beat)) + 2
    for b in range(bars):
        root, tones = chords[b % 4]
        t0 = b * 4 * beat
        for k in range(8):
            if (b % 2 == 1 and k in (3, 7)) or k == 5:
                continue  # breathing room: syncopated rests
            name = tones[arp[k]]
            octv = 5 if arp[k] < 3 else 6
            place(note("mar", midi(name, octv)), t0 + k * beat / 2, 0.22 * accents[k], [-0.35, 0.35][k % 2])
        for k, (off, g) in enumerate([(0, 0.55), (1.5, 0.28), (2, 0.42), (3.5, 0.25)]):
            place(note("pl", midi(root, 2 if k % 2 == 0 else 3)), t0 + off * beat, g, 0)
        for s in range(16):
            if s % 2 == 1:
                sh = RNG.standard_normal(int(0.05 * SR)) * env_exp(int(0.05 * SR), 0.012, 0.002)
                sh = sosfilt(butter(2, 6000, "highpass", fs=SR, output="sos"), sh)
                place(sh, t0 + s * beat / 4, 0.05 if s % 4 == 3 else 0.03, 0.2)
    return _env_fade(out[: int(total_s * SR)])


def bed_tech_documentary(total_s, bpm=120):
    """Science / tech documentary bed: 120 BPM plucked-synth arpeggio (A minor -> F -> C -> G), a soft
    marimba pulse on the beat, light percussive ticks and a sub on the downbeats. Own seeded generator."""
    rng = np.random.default_rng(5120)
    beat = 60.0 / bpm
    n = int((total_s + 2) * SR)
    out = np.zeros((n, 2))
    place = _placer(out)
    cache = {}

    def synth_pluck(f):
        if ("p", f) not in cache:
            m = int(0.45 * SR)
            tt = np.arange(m) / SR
            ph = f * tt
            raw = 0.6 * (2 * (ph % 1) - 1) + 0.4 * np.sign(np.sin(2 * np.pi * ph))
            cutoff = 700 + 4200 * np.exp(-tt / 0.06)
            y = svf_bandpass(raw, cutoff, q=0.7) * env_exp(m, 0.16, 0.002)
            cache[("p", f)] = y
        return cache[("p", f)]

    def mar(f):
        if ("m", f) not in cache:
            m = int(0.7 * SR)
            tt = np.arange(m) / SR
            y = np.sin(2 * np.pi * f * tt) * env_exp(m, 0.18) + 0.25 * np.sin(2 * np.pi * f * 3.93 * tt) * env_exp(m, 0.04)
            cache[("m", f)] = y
        return cache[("m", f)]

    def tick(bright):
        m = int(0.03 * SR)
        y = rng.standard_normal(m) * env_exp(m, 0.004, 0.0005)
        return sosfilt(butter(2, 7000 if bright else 4000, "highpass", fs=SR, output="sos"), y)

    chords = [("A", ["A", "C", "E", "B"]), ("F", ["F", "A", "C", "G"]), ("C", ["C", "E", "G", "D"]), ("G", ["G", "B", "D", "A"])]
    arp = [0, 1, 2, 3, 2, 1, 2, 3, 0, 2, 1, 3, 2, 1, 3, 2]  # 16ths
    bars = int(total_s / (4 * beat)) + 2
    for b in range(bars):
        root, tones = chords[b % 4]
        t0 = b * 4 * beat
        for k in range(16):
            if k in (6, 14) and b % 2:
                continue
            nm = tones[arp[k]]
            place(synth_pluck(midi(nm, 5 if arp[k] < 3 else 6)), t0 + k * beat / 4, 0.16 * (1.0 if k % 4 == 0 else 0.62), [-0.45, 0.45][k % 2])
        for q in range(4):
            place(mar(midi(root, 4) if q % 2 == 0 else midi(tones[2], 4)), t0 + q * beat, 0.2 if q == 0 else 0.13, 0.0)
        for s8 in range(8):
            place(tick(s8 % 2 == 1), t0 + s8 * beat / 2, 0.05 if s8 % 2 else 0.03, 0.25)
        m = int(0.5 * SR)
        tt = np.arange(m) / SR
        sub = np.sin(2 * np.pi * midi(root, 2) * tt) * env_exp(m, 0.22, 0.004)
        place(sub, t0, 0.28, 0.0)
        place(sub, t0 + 2.5 * beat, 0.14, 0.0)
    return _env_fade(out[: int(total_s * SR)])


MUSIC_BEDS = {
    "curious_marimba": bed_curious_marimba,
    "epic_playful_history": bed_epic_playful_history,
    "tense_geopolitics": bed_tense_geopolitics,
    "tech_documentary": bed_tech_documentary,
}


# =============================================================================== continuous narration
def split_words_by_scene(words, scenes):
    """Assign the words of ONE continuous read back to their scenes (same whitespace tokenization)."""
    counts = [len(sc["narration"].split()) for sc in scenes]
    if len(words) == sum(counts):
        out, i = [], 0
        for c in counts:
            out.append(words[i : i + c])
            i += c
        return out
    # tokenization drift (rare): walk the script tokens and match normalized words greedily
    toks = [(k, mx.norm_word(t)) for k, sc in enumerate(scenes) for t in sc["narration"].split()]
    out = [[] for _ in scenes]
    j = 0
    for w in words:
        nw = mx.norm_word(w["word"])
        while j < len(toks) - 1 and toks[j][1] != nw and not (nw and toks[j][1].startswith(nw[:3])):
            j += 1
        out[toks[min(j, len(toks) - 1)][0]].append(w)
        j += 1
    return out


def build_continuous_timeline(sb, clip_len, words_by_scene, lead=0.3, preroll=0.12):
    """One unbroken voiceover: each scene starts just before its first spoken word, so there is
    never inserted silence between scenes (min_duration_s is ignored in continuous mode)."""
    scenes, words, starts = [], [], []
    for i, (sc, ws) in enumerate(zip(sb["scenes"], words_by_scene)):
        st = 0.0 if i == 0 else lead + ws[0]["start"] - preroll
        starts.append(max(st, starts[-1] + 0.5) if starts else st)
    last = sb["scenes"][-1]
    total = lead + clip_len + last.get("tail_s", 0.8)
    for i, (sc, ws) in enumerate(zip(sb["scenes"], words_by_scene)):
        end = starts[i + 1] if i + 1 < len(starts) else total
        for w in ws:
            words.append({"word": w["word"], "start": round(lead + w["start"], 3), "end": round(lead + w["end"], 3), "scene": sc["id"]})
        scenes.append({"id": sc["id"], "start": round(starts[i], 3), "end": round(end, 3), "vo_start": round(lead + ws[0]["start"], 3), "vo_end": round(lead + ws[-1]["end"], 3)})
    return {"fps": sb["meta"].get("fps", 30), "total_s": round(total, 3), "continuous": True, "scenes": scenes, "words": words}


# =============================================================================== timeline + cues
def build_timeline(sb, vo_clips):
    t, scenes, words = 0.0, [], []
    for i, sc in enumerate(sb["scenes"]):
        clip = vo_clips[sc["id"]]
        lead = sc.get("vo_lead_s", 0.3 if i == 0 else 0.18)
        vo_len = len(clip["audio"]) / SR if clip["audio"] is not None else clip["est_len"]
        dur = max(sc.get("min_duration_s", 0.0), lead + vo_len + sc.get("tail_s", 0.5))
        for w in clip["words"]:
            words.append({"word": w["word"], "start": round(t + lead + w["start"], 3), "end": round(t + lead + w["end"], 3), "scene": sc["id"]})
        scenes.append({"id": sc["id"], "start": round(t, 3), "end": round(t + dur, 3), "vo_start": round(t + lead, 3), "vo_end": round(t + lead + vo_len, 3)})
        t += dur
    return {"fps": sb["meta"].get("fps", 30), "total_s": round(t, 3), "scenes": scenes, "words": words}


FIRE_DEFAULT_S = 1.3  # engine storyfx.FIRE_DEFAULT_S
APPROACH_S = 0.4  # engine FlagFighter.APPROACH_S
# science-blueprint timings (mirror engine/src/components/science/{BlueprintDiagram,ConceptOverlays,MapMaskedChart}.tsx)
SORT_DEFAULTS = {"delay_s": 0.3, "step_s": 0.7, "grab_u": 0.22, "drop_u": 0.72}
INJECT_DEFAULTS = {"delay_s": 0.4, "step_s": 0.55, "hit_u": 0.6}
CHAIN_STEP_S = 0.55
EQ_OFFSETS = [0, 0.35, 0.6, 1.0, 1.3]
COMPARE_DEFAULTS = {"delay_s": 0.4, "step_s": 0.18}
SLAP_S, PROP_SLAP_HIT_IN_FILE = 0.9, 0.10
CHART_EXPAND_S = 0.8


def resolve_cues(sb, ts):
    style = mx.resolve_style(sb)
    auto = mx.auto_sfx(sb)
    default_tr_sfx = style.get("transition_sfx", "whoosh_deep")
    cues = []
    for i, sc in enumerate(sb["scenes"]):
        timing = next(s for s in ts["scenes"] if s["id"] == sc["id"])
        clock = mx.SceneClock(sc, timing, ts["words"])
        base = timing["start"]

        def add(name, local_t, gain=-6.0, src=""):
            if name and name in SFX_BUILDERS and 0 <= local_t <= clock.duration:
                cues.append({"name": name, "t": round(base + local_t, 3), "gain_db": gain, "scene": sc["id"], "source": src})

        entrance = sc.get("transition", style.get("transition", "dip"))
        tr = sc.get("transition_sfx", ("whip_pan" if entrance == "whip_pan" else "fire_crackle" if entrance == "fire_burn" else default_tr_sfx) if i > 0 else None)
        if tr:
            add(tr, 0.0, -4.0, "transition")
        for m in sc.get("mode_at", []) or []:
            add("whip_pan" if m.get("mode") == "cutaway" or sc.get("mode") == "cutaway" else "whoosh_deep", clock.at(m), -5.0, "mode_cut")
        for p in (sc.get("cutaway") or {}).get("pans", []) or []:
            add("whip_pan", clock.at(p), -4.0, "cutaway.pan")
        for c in sc.get("sfx", []) or []:
            add(c["name"], clock.at(c), c.get("gain_db", -4.0), "scene.sfx")
        for el in sc.get("elements", []) or []:
            name = el["sfx"] if "sfx" in el else auto.get(el["type"])
            if not name:
                continue
            g = el.get("sfx_gain_db", -6.0)
            ty = el["type"]
            start = clock.at(el)
            if ty == "Counter":
                for st in el.get("steps", []):
                    add(name, clock.at(st), g, "Counter.step")
            elif ty == "ShiftingBorderSpline":
                period, sweep = el.get("period_s", 1.6), el.get("sweep_s", 0.6)
                for k in range(el.get("flips", 3)):
                    add(name, start + (k + 1) * round(period * 30) / 30 - round(sweep * 30) / 30, g, "ShiftingBorderSpline.flip")
            elif ty == "FlagFight":
                period = el.get("clash_period_s", 0.36)
                add("whoosh_deep", start, -10.0, "FlagFight.charge")
                for k in range(el.get("clashes", 4)):
                    add(name, start + APPROACH_S + k * period, g + (0 if k == 0 else -2), "FlagFight.clash")
                if el.get("brawl"):
                    add("paper_slide", start + APPROACH_S + el.get("clashes", 4) * period, -6.0, "FlagFight.brawl")
            elif ty == "FireBurnTransition":
                d = el.get("duration_s", FIRE_DEFAULT_S)
                add(name, start, g, "FireBurn.ignite")
                add("whoosh_deep", start + d / 2, -6.0, "FireBurn.switch")
            elif ty == "TerritoryConquestWipe":
                add(name, start + el.get("delay_s", 0.25), g, "Conquest.start")
                add("paper_slide", start + el.get("delay_s", 0.25) + el.get("duration_s", 2.0) * 0.5, -10.0, "Conquest.sweep")
            elif ty == "RpgStatCard":
                add(name, start, g, "RpgStatCard")
                for k in range(min(3, len(el.get("stats", [])))):
                    add("pop_marimba", start + 0.35 + k * el.get("stat_step_s", 0.45), -8.0, "RpgStatCard.stat")
            elif ty == "StrategyChat":
                for m in el.get("messages", []):
                    add(name, clock.at(m), g, "StrategyChat.msg")
                if el.get("zoom_at_word") or el.get("zoom_t") is not None:
                    add("whip_pan", clock.at({"at_word": el.get("zoom_at_word"), "t": el.get("zoom_t"), "offset": el.get("zoom_offset", 0)}), -6.0, "StrategyChat.zoom")
            elif ty == "NationHealthBar":
                for b in el.get("bars", []) or []:
                    if b.get("to") is not None:
                        add(name, clock.at(b) if (b.get("at_word") or b.get("t") is not None) else start, g, "HealthBar.change")
            # ---- science-blueprint elements (new types only; existing element cues are unchanged)
            elif ty == "ForegroundPropSlap":
                if el.get("insect", True) is not False:
                    add("insect_buzz", start, -12.0, "PropSlap.insect")
                add(name, start + el.get("slap_s", SLAP_S) - PROP_SLAP_HIT_IN_FILE, g + 2, "PropSlap.hit")
            elif ty == "SpotlightSortZones":
                d, st = el.get("delay_s", SORT_DEFAULTS["delay_s"]), el.get("step_s", SORT_DEFAULTS["step_s"])
                for k in range(len(el.get("tokens", [0, 1, 0, 1, 1, 0]))):
                    add(name, start + d + (k + SORT_DEFAULTS["grab_u"]) * st, g - 2, "SortZones.grab")
                    add(name, start + d + (k + SORT_DEFAULTS["drop_u"]) * st, g, "SortZones.drop")
            elif ty == "InjectionTransform":
                d, st = el.get("delay_s", INJECT_DEFAULTS["delay_s"]), el.get("step_s", INJECT_DEFAULTS["step_s"])
                for k in range(el.get("count", 6)):
                    add(name, start + d + (k + INJECT_DEFAULTS["hit_u"]) * st, g - (0 if k == 0 else 3), "Injection.hit")
            elif ty in ("NodeLinkChain", "ComparisonIconRow", "SpecimenLens"):
                key, step, delay = {"NodeLinkChain": ("nodes", CHAIN_STEP_S, 0.0), "ComparisonIconRow": ("items", COMPARE_DEFAULTS["step_s"], COMPARE_DEFAULTS["delay_s"]),
                                    "SpecimenLens": ("badges", 0.32, 0.45)}[ty]
                add(name, start, g, ty)
                for k, it in enumerate(el.get(key, []) or []):
                    tk = clock.at(it) if (it.get("at_word") or it.get("t") is not None) else start + delay + k * el.get("step_s", step)
                    add("tech_blip", tk, g - 3, f"{ty}.item")
                if ty == "ComparisonIconRow":
                    add("chart_sweep", start + delay + len(el.get(key, [])) * el.get("step_s", step) + 0.27, -10.0, "ComparisonIconRow.arrow")
            elif ty == "VisualEquation":
                for k, part in enumerate(["a", None, "b", None, "result"]):
                    it = el.get(part) if part else None
                    tk = clock.at(it) if it and (it.get("at_word") or it.get("t") is not None) else start + EQ_OFFSETS[k]
                    add(name if part == "result" else "tech_blip", tk, g if part == "result" else g - 3, f"VisualEquation.{part or 'op'}")
            elif ty == "MapMaskedChart":
                add("tech_blip", start, g - 2, "MapMaskedChart.lift")
                add(name, start + el.get("expand_s", CHART_EXPAND_S), g, "MapMaskedChart.draw")
            elif ty == "StateSpotlightLayer":
                for k, it in enumerate(el.get("targets", []) or []):
                    add(name, clock.at(it) if (it.get("at_word") or it.get("t") is not None) else start + 0.3 + k * el.get("step_s", 0.6), g, "Spotlight.target")
                for k, it in enumerate(el.get("pins", []) or []):
                    add("ui_alert_ping", clock.at(it) if (it.get("at_word") or it.get("t") is not None) else start + 0.5 + k * el.get("step_s", 0.6), g - 2, "Spotlight.pin")
            elif ty == "CharacterPuppet" and el.get("prop") == "bow" and el.get("pose", "draw_bow") == "draw_bow":
                add(name, start, g, ty)
                add("bow_release", start + el.get("release_s", 0.8), -5.0, "CharacterPuppet.bow")
            else:
                add(name, start, g, ty)
    cues.sort(key=lambda c: c["t"])
    dedup = []
    for c in cues:
        if dedup and dedup[-1]["name"] == c["name"] and c["t"] - dedup[-1]["t"] < 0.12:
            continue
        dedup.append(c)
    return dedup


# =============================================================================== dialogue lines
def apply_dialogue(sb, ts, vo):
    """Tag the words of each scene.dialogue line and pitch-shift that slice of the VO in place."""
    report = []
    for sc in sb["scenes"]:
        for line in sc.get("dialogue", []) or []:
            target = [mx.norm_word(w) for w in line["text"].split() if mx.norm_word(w)]
            idx = [k for k, w in enumerate(ts["words"]) if w["scene"] == sc["id"]]
            words = [mx.norm_word(ts["words"][k]["word"]) for k in idx]
            hit = next((j for j in range(len(words) - len(target) + 1) if words[j : j + len(target)] == target), None)
            if hit is None:
                log(f"  dialogue '{line['text']}' not found in narration of scene '{sc['id']}' (must appear verbatim)")
                continue
            ks = idx[hit : hit + len(target)]
            for k in ks:
                ts["words"][k].update({"style": "line", **({"speaker": line["speaker"]} if line.get("speaker") else {}),
                                       **({"speaker_country": line["country"]} if line.get("country") else {}), "pitch": line.get("pitch", 0)})
            a, b = ts["words"][ks[0]]["start"] - 0.03, ts["words"][ks[-1]]["end"] + 0.06
            i0, i1 = max(0, int(a * SR)), min(len(vo), int(b * SR))
            semis = float(line.get("pitch", 0))
            if i1 - i0 > 256 and (semis or line.get("gain_db")):
                seg = vo[i0:i1].copy()
                if semis:
                    seg = pitch_shift(seg, semis)[: i1 - i0]
                    seg = np.pad(seg, (0, max(0, (i1 - i0) - len(seg))))
                seg *= 10 ** (line.get("gain_db", 0) / 20)
                xf = min(int(0.008 * SR), (i1 - i0) // 4)
                ramp = np.linspace(0, 1, xf)
                seg[:xf] = seg[:xf] * ramp + vo[i0 : i0 + xf] * (1 - ramp)
                seg[-xf:] = seg[-xf:] * ramp[::-1] + vo[i1 - xf : i1] * (1 - ramp[::-1])
                vo[i0:i1] = seg
            report.append(f"{sc['id']}: \"{line['text']}\" speaker={line.get('speaker')} pitch={semis:+g} st ({a:.2f}-{b:.2f}s)")
    for r in report:
        log("  dialogue " + r)
    return vo


def pitch_shift(x, semis):
    """Duration-preserving pitch shift via ffmpeg rubberband (fallback asetrate+atempo)."""
    ratio = 2 ** (semis / 12)
    with tempfile.TemporaryDirectory() as td:
        src, dst = Path(td) / "a.wav", Path(td) / "b.wav"
        write_wav(src, x)
        for flt in (f"rubberband=pitch={ratio:.5f}:formant=preserved", f"asetrate={int(SR * ratio)},aresample={SR},atempo={1 / ratio:.5f}"):
            r = subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", str(src), "-af", flt, "-ar", str(SR), "-ac", "1", "-c:a", "pcm_s16le", str(dst)], capture_output=True)
            if r.returncode == 0:
                return read_wav(dst)
    return x


# =============================================================================== loudness
def loudnorm(src: Path, dst: Path, lufs=-15.0, tp=-1.5):
    flt = f"loudnorm=I={lufs}:TP={tp}:LRA=11"
    p = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(src), "-af", flt + ":print_format=json", "-f", "null", "-"], capture_output=True, text=True)
    m = json.loads(re.findall(r"\{[^{}]*\}", p.stderr)[-1])
    flt2 = (
        f"{flt}:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}"
        f":measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true"
    )
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", str(src), "-af", flt2, "-ar", str(SR), "-c:a", "pcm_s16le", str(dst)], check=True)


def measure_lufs(path: Path):
    p = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(path), "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True)
    i = re.findall(r"I:\s+(-?[\d.]+) LUFS", p.stderr)
    tpk = re.findall(r"Peak:\s+(-?[\d.]+) dBFS", p.stderr)
    return (float(i[-1]) if i else None), (float(tpk[-1]) if tpk else None)


# =============================================================================== main
def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("project")
    ap.add_argument("--provider", choices=["auto", "elevenlabs", "edge", "silent"])
    ap.add_argument("--allow-silent", action="store_true", help="if no TTS works, continue with estimated timing")
    ap.add_argument("--no-music", action="store_true", help="same as meta.music.enabled = false")
    a = ap.parse_args()

    paths = mx.project_paths(a.project)
    sb = mx.load_json(paths["storyboard"])
    meta = sb["meta"]
    voice_cfg = meta.get("voice", {})
    adir = paths["audio"]
    (adir / "vo").mkdir(parents=True, exist_ok=True)
    (adir / "sfx").mkdir(parents=True, exist_ok=True)

    provider = a.provider or voice_cfg.get("provider", "auto")
    tts = None if provider == "silent" else make_tts(provider, voice_cfg)
    if tts is None and not (a.allow_silent or provider == "silent"):
        sys.exit("[sound] no TTS provider available (set ELEVENLABS_API_KEY or `pip install edge-tts`), or pass --allow-silent")

    continuous = voice_cfg.get("continuous", True) and tts is not None
    vo_clips = {}
    used_provider = "silent"
    if continuous:
        # ---- 1+2. ONE continuous read of the whole script (cached), split back into scenes
        full = " ".join(sc["narration"].strip() for sc in sb["scenes"])
        key = tts.key(full, None, None)
        mp3, wav, wj = adir / "vo" / f"full_{key}.mp3", adir / "vo" / f"full_{key}.wav", adir / "vo" / f"full_{key}.json"
        if not wj.exists():
            log(f"TTS [{type(tts).__name__} {getattr(tts, 'model', '')}] continuous narration: {len(full)} chars, {len(sb['scenes'])} scenes")
            words = tts.synth(full, None, None, mp3)
            ffmpeg_decode(mp3, wav)
            mx.save_json(wj, words, indent=1)
        else:
            log(f"TTS cache hit: {wj.name}")
        used_provider = "elevenlabs" if key.startswith("el_") else "edge"
        audio = read_wav(wav)
        nz = np.nonzero(np.abs(audio) > 0.01)[0]
        if len(nz):
            audio = audio[: min(len(audio), nz[-1] + int(0.08 * SR))]
        by_scene = split_words_by_scene(mx.load_json(wj), sb["scenes"])
        ts = build_continuous_timeline(sb, len(audio) / SR, by_scene)
        vo_full = audio
    # ---- 1. voiceover per scene (cached)
    scenes = sb["scenes"] if not continuous else []
    for i, sc in enumerate(scenes):
        text = sc["narration"].strip()
        prev = scenes[i - 1]["narration"] if i > 0 else None
        nxt = scenes[i + 1]["narration"] if i + 1 < len(scenes) else None
        if tts is None:
            toks = text.split()
            vo_clips[sc["id"]] = {"audio": None, "est_len": len(toks) * 0.36, "words": [{"word": w, "start": k * 0.36, "end": k * 0.36 + 0.32} for k, w in enumerate(toks)]}
            continue
        key = tts.key(text, prev, nxt)
        mp3, wav, wj = adir / "vo" / f"{sc['id']}_{key}.mp3", adir / "vo" / f"{sc['id']}_{key}.wav", adir / "vo" / f"{sc['id']}_{key}.json"
        if not wj.exists():
            log(f"TTS [{type(tts).__name__}] scene '{sc['id']}': {text[:60]}…")
            try:
                words = tts.synth(text, prev, nxt, mp3)
            except Exception as e:  # noqa: BLE001
                if isinstance(tts, ElevenLabs) and provider == "auto":
                    log(f"ElevenLabs failed ({e}); falling back to edge-tts")
                    tts = make_tts("edge", voice_cfg)
                    if tts is None:
                        sys.exit("[sound] no fallback TTS available")
                    key = tts.key(text, prev, nxt)
                    mp3, wav, wj = adir / "vo" / f"{sc['id']}_{key}.mp3", adir / "vo" / f"{sc['id']}_{key}.wav", adir / "vo" / f"{sc['id']}_{key}.json"
                    words = tts.synth(text, prev, nxt, mp3)
                else:
                    raise
            ffmpeg_decode(mp3, wav)
            mx.save_json(wj, words, indent=1)
        else:
            log(f"TTS cache hit: {wj.name}")
        used_provider = "elevenlabs" if key.startswith("el_") else "edge"
        audio = read_wav(wav)
        # trim trailing silence (keeps word timing, which is relative to clip start)
        nz = np.nonzero(np.abs(audio) > 0.01)[0]
        if len(nz):
            audio = audio[: min(len(audio), nz[-1] + int(0.08 * SR))]
        vo_clips[sc["id"]] = {"audio": audio, "words": mx.load_json(wj)}

    # ---- 2. timeline
    if not continuous:
        ts = build_timeline(sb, vo_clips)
    ts["provider"] = used_provider
    ts["model"] = getattr(tts, "model", None)
    total = ts["total_s"]
    n = int(math.ceil(total * SR))
    vo = np.zeros(n)
    if continuous:
        i0 = int(0.3 * SR)
        seg = vo_full[: n - i0]
        vo[i0 : i0 + len(seg)] += seg
    for sc in ts["scenes"] if not continuous else []:
        clip = vo_clips[sc["id"]]["audio"]
        if clip is None:
            continue
        i = int(sc["vo_start"] * SR)
        seg = clip[: n - i]
        vo[i : i + len(seg)] += seg
    if np.any(vo):
        rms = np.sqrt(np.mean(vo[np.abs(vo) > 0.02] ** 2))
        vo *= 10 ** (-18 / 20) / max(rms, 1e-6)
    if any(sc.get("dialogue") for sc in sb["scenes"]):
        vo = apply_dialogue(sb, ts, vo)
    write_wav(adir / "vo.wav", vo)

    # ---- 3. SFX
    sfx = {}
    for name in SFX_NAMES:
        x = SFX_BUILDERS[name]()
        write_wav(adir / "sfx" / f"{name}.wav", x)
        sfx[name] = x
    cues = resolve_cues(sb, ts)
    for name in sorted({c["name"] for c in cues} - set(sfx)):  # science-blueprint SFX: built only when used
        x = SFX_BUILDERS[name]()
        write_wav(adir / "sfx" / f"{name}.wav", x)
        sfx[name] = x
    sfx_track = np.zeros((n, 2))
    for c in cues:
        x = sfx[c["name"]] * 10 ** ((c["gain_db"] - 4) / 20)
        i = int(c["t"] * SR)
        seg = x[: max(0, n - i)]
        sfx_track[i : i + len(seg)] += seg
    ts["sfx"] = cues

    # ---- 4. music bed with side-chain ducking keyed by the VO (preset defaults <- meta.music)
    style = mx.resolve_style(sb)
    music = mx.deep_merge(style.get("music", {}), meta.get("music", {}))
    bed = np.zeros((n, 2))
    if a.no_music or music.get("enabled", True) is False:
        log("music bed disabled -> VO + SFX only")
        (adir / "bed.wav").unlink(missing_ok=True)
    else:
        bed_name = music.get("bed", "curious_marimba")
        log(f"music bed: {bed_name} @ {music.get('bpm')} BPM, {music.get('bed_db', -25)} dB, duck {music.get('duck_db', -6)} dB under VO")
        bed = MUSIC_BEDS.get(bed_name, bed_curious_marimba)(total, music.get("bpm", 112))[:n]
        if len(bed) < n:
            bed = np.pad(bed, ((0, n - len(bed)), (0, 0)))
        rms = np.sqrt(np.mean(bed ** 2)) or 1
        bed *= 10 ** (music.get("bed_db", -25) / 20) / rms
        write_wav(adir / "bed.wav", bed)
        env = maximum_filter1d(np.abs(vo), size=int(0.12 * SR))
        env = lfilter([1 - math.exp(-1 / (0.08 * SR))], [1, -math.exp(-1 / (0.08 * SR))], env)
        key = np.clip(env / (np.max(env) * 0.25 + 1e-9), 0, 1)
        gain = 10 ** (music.get("duck_db", -6) * key / 20)
        gain = lfilter([1 - math.exp(-1 / (0.05 * SR))], [1, -math.exp(-1 / (0.05 * SR))], gain)
        bed *= gain[:, None]

    mix = bed + sfx_track + np.stack([vo, vo], axis=1)
    mix = mix / max(1.0, np.max(np.abs(mix)) / 0.98)
    with tempfile.TemporaryDirectory() as td:
        raw = Path(td) / "raw.wav"
        write_wav(raw, mix)
        loudnorm(raw, adir / "mix.wav", meta.get("lufs", -15))
    lufs, tp = measure_lufs(adir / "mix.wav")
    ts["audio"] = {"mix": "assets/audio/mix.wav", "integrated_lufs": lufs, "true_peak_dbfs": tp, "target_lufs": meta.get("lufs", -15),
                   "story_style": style["story_style"], "music_bed": (music.get("bed") if music.get("enabled", True) and not a.no_music else None)}
    mx.save_json(paths["timestamps"], ts, indent=1)
    log(f"provider={used_provider}  total={total:.2f}s  scenes={len(ts['scenes'])}  words={len(ts['words'])}  sfx cues={len(cues)}")
    for s in ts["scenes"]:
        log(f"  {s['id']:<12} {s['start']:7.2f} -> {s['end']:7.2f}  (vo {s['vo_end'] - s['vo_start']:.2f}s)")
    log(f"mix.wav: {lufs} LUFS integrated, peak {tp} dBFS  -> {adir / 'mix.wav'}")


if __name__ == "__main__":
    main()
