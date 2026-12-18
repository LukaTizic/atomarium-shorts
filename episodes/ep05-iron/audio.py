#!/usr/bin/env python3
"""Episode 5 (iron): original soundtrack + synced sound effects (all synthesized, copyright-free)."""
import sys, math
import numpy as np
from scipy.signal import fftconvolve, butter, sosfilt
from scipy.io import wavfile


SR = 48000
import json, os
from scipy.signal import resample_poly
_HERE = os.path.dirname(os.path.abspath(__file__))
NJ = json.load(open(os.path.join(_HERE, 'narration.json')))
_OLD, _NEW = NJ['old'], NJ['new']


def W(t):
    return float(np.interp(t, _OLD, _NEW))


def Winv(T):
    return float(np.interp(T, _NEW, _OLD))


DUR = NJ['total']
N = int(DUR * SR) + 1
TAU = 2 * math.pi
rng = np.random.default_rng(123)

MUS = np.zeros((2, N))
ARP = np.zeros((2, N))
SFX = np.zeros((2, N))


def mf(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def tt(n):
    return np.arange(n) / SR


def add(bus, t0, sig, pan=0.0, gain=1.0):
    addn(bus, W(t0), sig, pan=pan, gain=gain)


def addn(bus, t0, sig, pan=0.0, gain=1.0):
    i0 = int(round(t0 * SR))
    if sig.ndim == 1:
        a = (pan + 1) * math.pi / 4
        st = np.vstack([sig * math.cos(a), sig * math.sin(a)])
    else:
        st = sig
    n = st.shape[1]
    s = max(0, -i0); e = min(n, N - i0)
    if e > s:
        bus[:, i0 + s:i0 + e] += gain * st[:, s:e]


def sos(kind, f, order=2):
    return butter(order, f, btype=kind, fs=SR, output='sos')


def lp(x, f, o=2): return sosfilt(sos('low', f, o), x)
def hp(x, f, o=2): return sosfilt(sos('high', f, o), x)
def bp(x, lo, hi, o=2): return sosfilt(sos('band', [lo, hi], o), x)
def noise(n): return rng.standard_normal(n)


# ------------------------------------------------------------------ music
DM9 = [50, 57, 60, 64, 65]
BBM7 = [46, 53, 57, 62, 65]
FM9 = [53, 57, 60, 64, 67]
GM9 = [55, 58, 62, 65, 69]
AM7 = [57, 60, 64, 67]
ASUS = [57, 62, 64, 69]
AMAJ = [57, 61, 64, 69]
C69 = [48, 55, 60, 62, 64, 69]
DM = [50, 57, 62, 65]


def prog(t, a, b):
    return min(1.0, max(0.0, (t - a) / (b - a)))


def eio(u):
    return 4 * u * u * u if u < 0.5 else 1 - (-2 * u + 2) ** 3 / 2


CHORDS = [(0.0, DM, 38), (2.4, BBM7, 34), (5.6, DM9, 38), (9.4, BBM7, 34), (13.0, FM9, 41), (15.4, GM9, 43),
          (17.6, ASUS, 45), (19.2, AM7, 45), (21.0, DM, 38), (23.0, BBM7, 34), (24.6, GM9, 43), (26.6, ASUS, 45),
          (28.5, DM9, 38), (31.6, BBM7, 34), (33.4, FM9, 41), (36.2, C69, 36), (38.2, FM9, 41), (39.8, GM9, 43),
          (41.6, DM, 38), (42.8, BBM7, 34), (45.4, FM9, 41), (48.1, GM9, 43), (50.4, ASUS, 45), (52.3, DM9, 38),
          (55.3, BBM7, 34), (57.0, FM9, 41), (59.2, DM, 38), (63.0, BBM7, 34), (64.8, ASUS, 45), (66.2, DM9, 38),
          (69.0, BBM7, 34), (70.4, DM9, 38)]


def chord_at(t):
    cur = CHORDS[0]
    for c in CHORDS:
        if c[0] <= t:
            cur = c
    return cur


def pad(t0, t1, notes, root):
    att = 1.6 if t0 == 0 else 0.9
    rel = 1.8
    seg = t1 - t0
    n = int((seg + rel) * SR)
    t = tt(n)
    env = np.minimum(1.0, t / att)
    rmask = t > seg
    env[rmask] *= 0.5 * (1 + np.cos(np.pi * np.clip((t[rmask] - seg) / rel, 0, 1)))
    env *= 1 + 0.08 * np.sin(TAU * 0.18 * t + t0)
    out = np.zeros((2, n))
    for m in notes:
        f = mf(m)
        for ch, dets in ((0, (-6, 3)), (1, (5, -2))):
            for d in dets:
                ff = f * 2 ** (d / 1200)
                ph = rng.uniform(0, TAU, 7)
                s = np.zeros(n)
                for h in range(1, 6):
                    if ff * h < 9000:
                        s += np.sin(TAU * ff * h * t + ph[h]) / h ** 1.7
                out[ch] += s
    out /= (len(notes) * 2)
    out[0] = lp(out[0], 2600); out[1] = lp(out[1], 2600)
    out *= env
    fb = mf(root)
    bass = (np.sin(TAU * fb * t) + 0.25 * np.sin(TAU * 2 * fb * t)) * env
    out += 0.55 * bass
    return out


for i, (t0, notes, root) in enumerate(CHORDS):
    t1 = CHORDS[i + 1][0] if i + 1 < len(CHORDS) else DUR
    addn(MUS, W(t0), pad(W(t0), W(t1), notes, root), gain=1.0)


def pluck(f, dec=0.35, dur=1.4):
    n = int(dur * SR); t = tt(n)
    a = np.minimum(1, t / 0.004)
    return a * (np.sin(TAU * f * t) * np.exp(-t / dec)
                + 0.35 * np.sin(TAU * 2 * f * t) * np.exp(-t / (dec * 0.4))
                + 0.1 * np.sin(TAU * 3 * f * t) * np.exp(-t / (dec * 0.25)))


# arpeggio
PAT = [0, 1, 2, 3, 2, 1, 0, 2]
for (a0, a1) in [(5.8, 21.0), (31.8, 40.0), (52.4, 66.0)]:
    k = 0
    t = W(a0)
    while t < W(a1):
        _, notes, _ = chord_at(Winv(t))
        tones = sorted(set([(m - 50) % 12 + 74 for m in notes]))
        m = tones[PAT[k % len(PAT)] % len(tones)]
        vel = 0.7 + 0.3 * (k % 4 == 0)
        addn(ARP, t, pluck(mf(m), dec=0.32), pan=0.45 if k % 2 else -0.45, gain=vel)
        k += 1
        t += 0.3

ticks = []

def pingpong(x, delay=0.45, fb=0.38, taps=5):
    out = x.copy()
    d = int(delay * SR)
    for k in range(1, taps + 1):
        g = fb ** k
        src = x[1] if k % 2 else x[0]
        dst = 0 if k % 2 else 1
        out[dst, k * d:] += g * lp(src[:N - k * d], 3500)
    return out


ARP = pingpong(ARP)


# ------------------------------------------------------------------ sfx generators
def thump(f0=90, f1=40, dec=0.18, dur=0.8, sweep=0.08):
    n = int(dur * SR); t = tt(n)
    f = f1 + (f0 - f1) * np.exp(-t / sweep)
    ph = TAU * np.cumsum(f) / SR
    return np.sin(ph) * np.exp(-t / dec) * np.minimum(1, t / 0.002)


def bell(f, dur=3.0, dec=2.2):
    n = int(dur * SR); t = tt(n)
    s = np.zeros(n)
    for r, a, d in [(1, 1, 1.0), (2.0, .45, .7), (2.76, .35, .45), (4.07, .2, .3), (5.4, .12, .2)]:
        s += a * np.sin(TAU * f * r * t) * np.exp(-t / (dec * d))
    return s * np.minimum(1, t / 0.003) * 0.5


def firework(dur=2.6):
    n = int(dur * SR); t = tt(n)
    sig = 0.9 * thump(95, 42, 0.22, dur)
    sig += 0.55 * bp(noise(n), 700, 7000) * np.exp(-t / 0.10)
    sig += 0.10 * bp(noise(n), 2500, 9500) * np.exp(-t / 0.9)
    cl = np.zeros(n)
    for ct in rng.uniform(0.25, 2.3, 80):
        i = int(ct * SR); k = 90
        if i + k < n:
            cl[i:i + k] += noise(k) * np.exp(-np.arange(k) / 18) * (1 - ct / 2.5) * rng.uniform(0.3, 1.0)
    sig += 0.45 * hp(cl, 1800)
    return sig


def rocket(dur=0.75):
    n = int(dur * SR); t = tt(n)
    f = 900 + 800 * (t / dur) ** 1.4
    ph = TAU * np.cumsum(f) / SR
    env = (t / dur) ** 1.2
    return 0.06 * np.sin(ph) * env + 0.14 * bp(noise(n), 1500, 6500) * env


def whoosh(dur=0.8, lo=400, hi=5000, peak=0.5):
    n = int(dur * SR); t = tt(n)
    u = t / dur
    env = np.where(u < peak, (u / peak) ** 2, ((1 - u) / (1 - peak)) ** 1.5)
    return np.vstack([bp(noise(n), lo, hi) * env, bp(noise(n), lo, hi) * env]) * 0.5


def riser(dur):
    n = int(dur * SR); t = tt(n); u = t / dur
    bands = [(300, 800), (800, 2000), (2000, 4500), (4500, 9500)]
    s = np.zeros(n)
    for k, (lo, hi) in enumerate(bands):
        c = (k + 0.5) / len(bands)
        w = np.exp(-((u - c) / 0.28) ** 2)
        s += bp(noise(n), lo, hi) * w
    f = 180 + 600 * u ** 2
    s = s * 0.35 * u ** 1.5 + 0.05 * np.sin(TAU * np.cumsum(f) / SR) * u
    return s


def thock():
    n = int(0.6 * SR); t = tt(n)
    s = thump(240, 120, 0.07, 0.6, 0.03)
    s += 0.5 * hp(noise(n), 3000) * np.exp(-t / 0.003)
    s += 0.2 * np.sin(TAU * 1318.5 * t) * np.exp(-t / 0.35)
    return s


def zap():
    n = int(0.7 * SR); t = tt(n)
    f = 250 + 2400 * np.exp(-t / 0.06)
    s = np.sin(TAU * np.cumsum(f) / SR) * np.exp(-t / 0.16) * 0.6
    s += 0.35 * bp(noise(n), 2000, 9000) * np.exp(-t / 0.025)
    return s


def pop(f):
    n = int(0.4 * SR); t = tt(n)
    ff = f * (1 + 0.3 * np.exp(-t / 0.015))
    return np.sin(TAU * np.cumsum(ff) / SR) * np.exp(-t / 0.10) * np.minimum(1, t / 0.002)


def geiger():
    k = 120
    c = noise(k) * np.exp(-np.arange(k) / 20)
    return hp(c, 2000) * 0.8


def denied():
    n = int(0.6 * SR); t = tt(n)
    s = 0.8 * thump(120, 55, 0.2, 0.6, 0.05)
    s += 0.18 * lp(np.sign(np.sin(TAU * 58 * t)), 900) * np.exp(-t / 0.14)
    return s


def boom():
    n = int(3.0 * SR); t = tt(n)
    s = thump(70, 26, 0.7, 3.0, 0.4)
    s += 0.6 * lp(noise(n), 500) * np.exp(-t / 0.6) * np.minimum(1, t / 0.01)
    s += 0.15 * bp(noise(n), 1500, 8000) * np.exp(-t / 0.25)
    return s


def swell(dur=1.2):
    n = int(dur * SR); t = tt(n); u = t / dur
    return np.vstack([bp(noise(n), 400, 4000), bp(noise(n), 400, 4000)]) * (u ** 3) * 0.35


# ------------------------------------------------------------------ sfx timeline
def chirp_sweep(dur, f0, f1, curve=5.0, ring=0.18):
    n = int((dur + ring) * SR); t = tt(n); u = np.clip(t / dur, 0, 1)
    f = f0 + (f1 - f0) * u ** curve
    ph = TAU * np.cumsum(f) / SR
    env = (0.08 + 0.92 * u ** 2.2)
    after = t > dur
    env[after] *= np.exp(-(t[after] - dur) / 0.04)
    return (np.sin(ph) + 0.35 * np.sin(2 * ph)) * env * 0.5


def drawn_chirp(t_start, t0, t1):
    T0, T1 = W(t0), W(t1)
    dur = T1 - T0 + 0.4
    n = int(dur * SR)
    lt = np.array([Winv(T) for T in (T0 + tt(n))[::48]]) - t_start
    x = np.array([eio(prog(v, 0.6, 4.6)) for v in lt])
    x = np.repeat(x, 48)[:n]
    fd = np.where(x < 0.86, 2.0 + 60 * (x / 0.86) ** 5, 62.0)
    amp = np.where(x < 0.86, 0.12 + 0.88 * (x / 0.86) ** 3, np.exp(-(x - 0.86) * 45))
    f = 45 + 6 * fd
    ph = TAU * np.cumsum(f) / SR
    return (np.sin(ph) + 0.3 * np.sin(2 * ph)) * amp * 0.45


def rumble(dur):
    n = int(dur * SR); t = tt(n); u = t / dur
    return lp(noise(n), 160, 4) * np.sin(np.pi * u) ** 0.7 * 1.6


def heartbeat(gain=1.0):
    n = int(0.6 * SR); t = tt(n)
    lub = thump(62, 34, 0.11, 0.6, 0.03)
    dub = np.zeros(n); i = int(0.2 * SR)
    dub[i:] = 0.7 * thump(70, 38, 0.09, 0.6, 0.03)[:n - i]
    return lp(lub + dub, 400) * gain


def sweep_down(dur, f0, f1):
    n = int(dur * SR); t = tt(n); u = t / dur
    f = f0 * (f1 / f0) ** u
    return np.sin(TAU * np.cumsum(f) / SR) * (1 - u) ** 0.7 * np.minimum(1, t / 0.05) * 0.6


def hiss(dur):
    n = int(dur * SR); t = tt(n)
    env = np.minimum(1, t / 0.3) * np.minimum(1, (dur - t) / 0.4)
    return np.vstack([bp(noise(n), 1500, 7000) * env, bp(noise(n), 1500, 7000) * env]) * 0.25


# A: blood, heartbeat
for k in range(4):
    add(SFX, 0.05 + k * 0.86, heartbeat(), gain=0.5)
add(SFX, 0.0, bell(mf(74), 3.5, 2.2), gain=0.3)
add(SFX, 1.6, bell(mf(81), 2.5, 1.6), gain=0.3)
# B: stars exploding across space
for k, tb in enumerate([0.25, 1.05, 1.85]):
    add(SFX, 2.4 + tb, boom(), pan=[-0.5, 0.5, 0.0][k], gain=0.45)
    add(SFX, 2.4 + tb, firework(2.0), pan=[-0.5, 0.5, 0.0][k], gain=0.3)
    add(SFX, 2.4 + tb + 0.02, bell(mf([81, 84, 88][k]), 2.0, 1.2), gain=0.25)
# C: the giant star
add(SFX, 5.6, swell(0.6), gain=0.5)
add(SFX, 5.7, rumble(W(9.8) - W(5.7)), gain=0.55)
add(SFX, 5.9, bell(mf(69), 3.5, 2.5), gain=0.35)
add(SFX, 6.9, pop(mf(86)), pan=-0.6, gain=0.25)
add(SFX, 6.9, pop(mf(81)), pan=0.1, gain=0.25)
# D: onion opens, layers named, burn times, iron core
add(SFX, 9.4, rumble(W(21.4) - W(9.4)), gain=0.4)
add(SFX, 9.9, whoosh(2.0, 300, 5000, 0.5), gain=0.55)
for k, t0 in enumerate([3.65, 4.1, 4.55, 5.0, 5.45]):
    add(SFX, 9.4 + t0, pop(mf([69, 72, 76, 79, 83][k])), pan=0.5, gain=0.4)
for k, t0 in enumerate([6.0, 6.3, 6.6, 6.9, 7.2]):
    add(SFX, 9.4 + t0, thock(), pan=0.5, gain=0.22 + 0.04 * k)
add(SFX, 9.4 + 9.4, thump(70, 36, 0.4, 1.4, 0.1), gain=0.7)
add(SFX, 9.4 + 9.45, bell(mf(62), 4.0, 2.5), gain=0.4)
add(SFX, 9.4 + 9.5, bell(mf(69), 4.0, 2.5), gain=0.3)
# E: binding-energy curve
add(SFX, 21.2, chirp_sweep(W(22.6) - W(21.2), 180, 520, 0.6), gain=0.3)
add(SFX, 22.6, bell(mf(86), 3.0, 1.8), gain=0.4)
add(SFX, 23.1, denied(), gain=0.4)
# F: collapse and explosion
add(SFX, 25.3, sweep_down(W(26.6) - W(25.3), 320, 40), gain=0.9)
add(SFX, 25.4, thump(55, 25, 0.6, 2.0, 0.2), gain=0.8)
add(SFX, 25.4, rumble(W(28.5) - W(25.4)), gain=0.9)
add(SFX, 27.6, riser(W(28.5) - W(27.6)), gain=1.0)
add(SFX, 28.5, boom(), gain=1.0)
add(SFX, 28.5, firework(2.8), gain=0.65)
add(SFX, 28.52, whoosh(2.8, 200, 7000, 0.12), gain=0.9)
for k, m in enumerate([74, 81, 86]):
    add(SFX, 28.9 + 0.05 * k, bell(mf(m), 4.0, 2.5), gain=0.3)
# G: nickel-56 assembles
add(SFX, 31.8, whoosh(1.6, 500, 6000, 0.8), gain=0.5)
r2 = np.random.default_rng(56)
for k in range(28):
    add(SFX, 32.4 + r2.uniform(0, 1.0), pop(mf(r2.choice([74, 77, 81, 84, 86, 89]))), pan=r2.uniform(-0.6, 0.6), gain=0.12)
add(SFX, 33.45, bell(mf(74), 3.5, 2.2), gain=0.4)
add(SFX, 33.47, bell(mf(81), 3.5, 2.2), gain=0.32)
add(SFX, 34.2, pop(mf(74)), pan=-0.5, gain=0.35)
add(SFX, 34.7, pop(mf(79)), pan=0.5, gain=0.35)
# H: nickel -> cobalt -> iron
for k, tf in enumerate([36.9, 38.15]):
    add(SFX, tf, zap(), pan=0.3, gain=0.5)
    add(SFX, tf + 0.02, bell(mf([84, 79][k]), 3.0, 1.8), gain=0.38)
    add(SFX, tf + 0.05, pop(mf([77, 72][k])), gain=0.3)
add(SFX, 38.2, thump(70, 40, 0.3, 1.0, 0.1), gain=0.5)
# I: white dwarf
add(SFX, 39.9, hiss(W(41.5) - W(39.9)), gain=0.6)
add(SFX, 41.0, riser(W(41.55) - W(41.0)), gain=0.7)
add(SFX, 41.55, boom(), gain=0.7)
add(SFX, 41.55, firework(2.2), gain=0.45)
add(SFX, 41.6, bell(mf(88), 3.0, 1.8), gain=0.3)
# J: how do we know, SN 1987A
add(SFX, 42.9, bell(mf(81), 2.5, 1.5), gain=0.3)
add(SFX, 43.2, bell(mf(76), 2.5, 1.5), gain=0.25)
add(SFX, 45.4, thump(80, 40, 0.3, 1.2, 0.08), gain=0.5)
add(SFX, 45.4, bell(mf(93), 3.0, 1.8), gain=0.35)
add(SFX, 45.42, swell(0.3), gain=0.3)
# K: the light curve dots
for k in range(42):
    tk = 48.1 + 0.3 + (2.3 * (10 + k * 17 - 10)) / 720
    add(SFX, tk, pluck(mf(86 - (k // 6)), dec=0.06, dur=0.3), pan=-0.4 + 0.02 * k, gain=0.16)
add(SFX, 50.4, whoosh(0.8, 600, 5000, 0.5), gain=0.3)
add(SFX, 51.0, bell(mf(81), 3.0, 1.8), gain=0.35)
# L: new worlds
for tk, m in [(52.6, 93), (53.1, 86), (53.5, 89), (53.9, 93), (54.6, 98)]:
    add(SFX, tk, bell(mf(m), 2.0, 1.0), pan=rng.uniform(-0.5, 0.5), gain=0.22)
# M: Earth cut open
add(SFX, 55.7, whoosh(1.4, 300, 4000, 0.5), gain=0.5)
add(SFX, 56.9, thump(65, 32, 0.35, 1.2, 0.1), gain=0.55)
add(SFX, 56.95, bell(mf(74), 3.5, 2.2), gain=0.35)
# N: four grams in you, every heartbeat
add(SFX, 59.8, pop(mf(77)), gain=0.35)
add(SFX, 59.85, bell(mf(84), 2.5, 1.5), gain=0.3)
for k in range(9):
    add(SFX, 59.2 + 3.6 + k * 0.86, heartbeat(), gain=0.75)
add(SFX, 64.2, swell(1.4), gain=0.35)
# O: next episode
for k, m in enumerate([72, 76, 79, 84]):
    add(SFX, 66.4 + 0.04 * k, bell(mf(m), 3.0, 2.0), gain=0.35)
add(SFX, 66.9, pop(mf(86)), gain=0.25)

# ------------------------------------------------------------------ reverb + mix
def make_ir(sec=2.6, tau=0.42):
    n = int(sec * SR); t = tt(n)
    out = []
    for _ in range(2):
        a = lp(noise(n), 7000) * np.exp(-t / (tau * 0.55))
        b = lp(noise(n), 2200) * np.exp(-t / tau)
        ir = 0.6 * a + b
        ir[:int(0.02 * SR)] = 0
        ir /= np.sqrt(np.sum(ir ** 2))
        out.append(ir)
    return out


IR = make_ir()


def verb(x, wet):
    return np.vstack([x[c] + wet * fftconvolve(x[c], IR[c])[:N] for c in range(2)])


def rms(x):
    return np.sqrt(np.mean(x ** 2) + 1e-12)


music = verb(MUS, 0.45)
_v, _vsr = __import__('soundfile').read(os.path.join(_HERE, 'narration.wav'), dtype='float32')
VOICE = resample_poly(_v, SR, _vsr)[:N]
VOICE = np.pad(VOICE, (0, max(0, N - len(VOICE))))
VOICE = hp(VOICE, 80)
arp = verb(ARP, 0.5)
sfx = verb(SFX, 0.22)
# levels: music bed sits under effects
music *= 0.22 / max(rms(music), 1e-9) * 0.35
arp *= 0.22 / max(rms(arp), 1e-9) * 0.16
sfx *= 0.22 / max(rms(sfx), 1e-9) * 0.55
_env = np.convolve(np.abs(VOICE), np.ones(int(0.03 * SR)) / int(0.03 * SR), mode='same')
_e = _env[::480]
_s = np.zeros_like(_e)
for i in range(1, len(_e)):
    a = 0.35 if _e[i] > _s[i - 1] else 0.04
    _s[i] = _s[i - 1] + a * (_e[i] - _s[i - 1])
_s = np.repeat(_s, 480)[:N]
_s = np.pad(_s, (0, max(0, N - len(_s))))
act = np.clip(_s / (np.percentile(_s[_s > 1e-4], 60) + 1e-9), 0, 1)
duck_m = 1 - 0.6 * act
duck_s = 1 - 0.35 * act
vact = VOICE[np.abs(VOICE) > 0.01]
VOICE *= 0.30 / max(rms(vact), 1e-9)
BED_GAIN = 0.92  # music + effects 8% quieter under narration (channel owner's preference, Dec 2026)
mix = BED_GAIN * ((music + arp) * duck_m + sfx * duck_s) + np.vstack([VOICE, VOICE])
t = tt(N)
mix *= np.clip((DUR - t) / 1.2, 0, 1)
mix *= np.minimum(1, t / 0.02)
mix /= np.max(np.abs(mix)) / 0.95
mix = np.tanh(mix * 1.3) / np.tanh(1.3)
mix /= np.max(np.abs(mix)) / 0.9
wavfile.write('soundtrack_raw.wav', SR, mix.T.astype(np.float32))
for a, b in [(0, 6.0), (6.0, 21.0), (21.0, 32.0), (32.0, 43.0), (43.0, 55.0), (55.0, 66.2), (66.2, 71.8)]:
    seg = mix[:, int(W(a) * SR):int(W(b) * SR)]
    print(f"{a:5.1f}-{b:5.1f}s  rms {20*math.log10(rms(seg)):6.1f} dB  peak {20*math.log10(np.max(np.abs(seg))):6.1f} dB")
