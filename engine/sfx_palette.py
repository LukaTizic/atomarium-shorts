"""Atomarium sound palette (owner, 19 Dec 2026: "a lot of dings for different things, not the same ding for everything").
Every kind of moment gets its own synthesized sound; the classic bell "ding" (chime) is kept for at most two
key reveals per episode. All sounds are made here with numpy (copyright-free), at 48 kHz, mono, and scaled
to the loudness of the old bell/pop so the existing gains in each episode's audio.py still fit.

  chime(f)        the real ding: reserved for the 1-2 biggest reveals
  kalimba(f)      plucked metal tine, short and warm (ordinary on-screen moments)
  vibe(f)         vibraphone with tremolo, mellow (ordinary moments, alternates with kalimba)
  marimba(f)      wooden mallet, used for the loop ending / next-episode card
  arrive(f)       soft swell with no attack: a new scene arriving (replaces the scene-start ding)
  impact_ring(f)  metallic shimmer after a thump, boom or zap
  woodtick(f)     woodblock tick: a label appearing
  blip(f)         soft digital blip with a falling pitch: a number or fact pill
  tap(f)          felt tap: a small label or highlight
  bubble(f)       tiny rising blip, for cascades of many small events
"""
import numpy as np
from scipy.signal import butter, sosfilt

SR = 48000
TAU = 2 * np.pi
_rng = np.random.default_rng(1912)


def _t(n):
    return np.arange(n) / SR


def _bp(x, lo, hi):
    return sosfilt(butter(2, [lo, hi], 'band', fs=SR, output='sos'), x)


def _lp(x, f):
    return sosfilt(butter(2, f, 'low', fs=SR, output='sos'), x)


def _rms(x, win):
    n = min(len(x), int(win * SR))
    return float(np.sqrt(np.mean(x[:n] ** 2)) + 1e-12)


def _old_bell(f, dur=3.0, dec=2.2):
    n = int(dur * SR); t = _t(n); s = np.zeros(n)
    for r, a, d in [(1, 1, 1.0), (2.0, .45, .7), (2.76, .35, .45), (4.07, .2, .3), (5.4, .12, .2)]:
        s += a * np.sin(TAU * f * r * t) * np.exp(-t / (dec * d))
    return s * np.minimum(1, t / 0.003) * 0.5


def _old_pop(f):
    n = int(0.4 * SR); t = _t(n)
    ff = f * (1 + 0.3 * np.exp(-t / 0.015))
    return np.sin(TAU * np.cumsum(ff) / SR) * np.exp(-t / 0.10) * np.minimum(1, t / 0.002)


_BELL_RMS = _rms(_old_bell(880.0), 0.5)
_POP_RMS = _rms(_old_pop(880.0), 0.15)


def _match(x, ref, win, k=1.0):
    return x * (ref * k / _rms(x, win))


# ---------------------------------------------------------------- tonal (replace bells)
def chime(f, dur=3.0, dec=2.2):
    s = _old_bell(f, dur, dec)
    return s * np.minimum(1, _t(len(s)) / 0.006)


def kalimba(f, dur=1.6, *_):
    n = int(dur * SR); t = _t(n)
    s = np.sin(TAU * f * t) * np.exp(-t / 0.42)
    s += 0.28 * np.sin(TAU * f * 5.4 * t) * np.exp(-t / 0.05)
    s += 0.12 * np.sin(TAU * f * 2.0 * t) * np.exp(-t / 0.18)
    s += 0.05 * _bp(_rng.standard_normal(n), 2000, 6000) * np.exp(-t / 0.004)
    s *= np.minimum(1, t / 0.002)
    return _match(s, _BELL_RMS, 0.5, 0.85)


def vibe(f, dur=2.4, *_):
    n = int(dur * SR); t = _t(n)
    trem = 1 - 0.28 * (0.5 + 0.5 * np.sin(TAU * 5.5 * t))
    s = np.sin(TAU * f * t) * np.exp(-t / 1.1)
    s += 0.16 * np.sin(TAU * f * 4.0 * t) * np.exp(-t / 0.25)
    s += 0.05 * np.sin(TAU * f * 10.0 * t) * np.exp(-t / 0.06)
    s *= trem * np.minimum(1, t / 0.004)
    return _match(s, _BELL_RMS, 0.5, 0.8)


def marimba(f, dur=1.2, *_):
    f = f / 2  # an octave down: warmer, woodier
    n = int(dur * SR); t = _t(n)
    s = np.sin(TAU * f * t) * np.exp(-t / 0.38)
    s += 0.45 * np.sin(TAU * f * 4.0 * t) * np.exp(-t / 0.06)
    s += 0.12 * np.sin(TAU * f * 9.9 * t) * np.exp(-t / 0.015)
    s *= np.minimum(1, t / 0.0015)
    return _match(s, _BELL_RMS, 0.5, 0.9)


def arrive(f, dur=2.4, *_):
    n = int(dur * SR); t = _t(n)
    att = 0.45
    env = np.where(t < att, 0.5 - 0.5 * np.cos(np.pi * t / att), np.exp(-(t - att) / 0.9))
    s = (np.sin(TAU * f * t) + 0.5 * np.sin(TAU * f * 1.5 * t + 0.7) + 0.3 * np.sin(TAU * f * 2.0 * t + 1.9)) * env
    air = _bp(_rng.standard_normal(n), 1500, 7000) * env
    s = s + 0.25 * air / (np.abs(air).max() + 1e-9) * np.abs(s).max()
    fade = np.minimum(1, (dur - t) / 0.3)
    return _match(s * fade, _BELL_RMS, 1.0, 0.75)


def impact_ring(f, dur=2.2, *_):
    n = int(dur * SR); t = _t(n); s = np.zeros(n)
    for r, a, d in [(1.0, 1.0, 1.1), (2.32, 0.6, 0.6), (3.93, 0.4, 0.4), (5.61, 0.25, 0.25), (7.3, 0.15, 0.15)]:
        s += a * np.sin(TAU * f * r * t + _rng.uniform(0, TAU)) * np.exp(-t / d)
    s *= np.minimum(1, t / 0.015)
    sp = _bp(_rng.standard_normal(n), 5000, 12000) * np.exp(-t / 0.35)
    s = s + 0.35 * sp / (np.abs(sp).max() + 1e-9) * np.abs(s).max()
    return _match(s, _BELL_RMS, 0.5, 0.8)


# ---------------------------------------------------------------- short (replace pops)
def woodtick(f, *_):
    n = int(0.15 * SR); t = _t(n)
    fr = float(np.clip(f * 1.4, 900, 2400))
    s = np.sin(TAU * fr * t) * np.exp(-t / 0.022) + 0.6 * np.sin(TAU * fr * 2.7 * t) * np.exp(-t / 0.008)
    s += 0.4 * _bp(_rng.standard_normal(n), 1500, 5000) * np.exp(-t / 0.002)
    s *= np.minimum(1, t / 0.0005)
    return _match(s, _POP_RMS, 0.05, 0.9)


def blip(f, *_):
    n = int(0.22 * SR); t = _t(n)
    ff = f * (1.25 - 0.4 * np.minimum(1, t / 0.07))
    s = np.sin(TAU * np.cumsum(ff) / SR) * np.exp(-t / 0.07) * np.minimum(1, t / 0.004)
    s += 0.2 * np.sin(TAU * np.cumsum(2 * ff) / SR) * np.exp(-t / 0.03)
    return _match(s, _POP_RMS, 0.15, 0.85)


def tap(f, *_):
    n = int(0.2 * SR); t = _t(n)
    s = 0.8 * np.sin(TAU * (f / 2) * t) * np.exp(-t / 0.06)
    s += _lp(_rng.standard_normal(n), 1800) * np.exp(-t / 0.008)
    s *= np.minimum(1, t / 0.001)
    return _match(s, _POP_RMS, 0.12, 0.8)


def bubble(f, *_):
    n = int(0.16 * SR); t = _t(n)
    ff = f * (0.7 + 0.6 * np.minimum(1, t / 0.04))
    s = np.sin(TAU * np.cumsum(ff) / SR) * np.exp(-t / 0.05) * np.minimum(1, t / 0.003)
    return _match(s, _POP_RMS, 0.1, 0.8)
