#!/usr/bin/env python3
"""Original soundtrack + synced sound effects for the barium Reel (all synthesized, copyright-free)."""
import sys, math
import numpy as np
from scipy.signal import fftconvolve, butter, sosfilt
from scipy.io import wavfile

sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
import render as V

SR = 48000
DUR = V.TOTAL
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

CHORDS = [(0.0, DM9, 38), (6.4, BBM7, 34), (10.3, FM9, 41), (14.2, GM9, 43), (16.6, ASUS, 45),
          (18.5, DM, 38), (22.5, BBM7, 34), (26.5, GM9, 43), (29.0, AMAJ, 45),
          (31.0, DM9, 38), (33.5, BBM7, 34), (35.0, C69, 36), (36.4, FM9, 41),
          (40.4, C69, 36), (43.6, AM7, 45), (47.5, DM9, 38), (51.4, BBM7, 34), (54.4, FM9, 41),
          (57.2, DM9, 38), (60.5, BBM7, 34), (62.0, FM9, 41)]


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
    add(MUS, t0, pad(t0, t1, notes, root), gain=1.0)


def pluck(f, dec=0.35, dur=1.4):
    n = int(dur * SR); t = tt(n)
    a = np.minimum(1, t / 0.004)
    return a * (np.sin(TAU * f * t) * np.exp(-t / dec)
                + 0.35 * np.sin(TAU * 2 * f * t) * np.exp(-t / (dec * 0.4))
                + 0.1 * np.sin(TAU * 3 * f * t) * np.exp(-t / (dec * 0.25)))


# arpeggio
PAT = [0, 1, 2, 3, 2, 1, 0, 2]
for (a0, a1) in [(6.8, 30.6), (36.6, 62.4)]:
    k = 0
    t = a0
    while t < a1:
        _, notes, _ = chord_at(t)
        tones = sorted(set([(m - 50) % 12 + 74 if (m - 50) % 12 + 74 <= 86 else (m - 50) % 12 + 62 for m in notes]))
        m = tones[PAT[k % len(PAT)] % len(tones)]
        vel = 0.7 + 0.3 * (k % 4 == 0)
        add(ARP, t, pluck(mf(m), dec=0.32), pan=0.45 if k % 2 else -0.45, gain=vel)
        k += 1
        t += 0.3

# climb ticks (S5): element changes
S5 = 31.0
ticks = []
prev = None
for i in range(int(6.0 * 1000)):
    lt = i / 1000
    v = 27 + 29 * V.eio(V.prog(lt, 0.4, 5.4))
    z = min(56, int(v + 1e-6))
    if prev is not None and z != prev:
        ticks.append((S5 + lt, z))
    prev = z
DEG = [0, 2, 3, 5, 7, 8, 10]
for k, (t, z) in enumerate(ticks):
    j = round(k * 14 / max(1, len(ticks) - 1))
    m = 74 + 12 * (j // 7) + DEG[j % 7]
    add(ARP, t, pluck(mf(m), dec=0.14, dur=0.6), pan=0.3 if k % 2 else -0.3, gain=0.85)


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
def burst_events(bursts, offset):
    for b in bursts:
        tb = offset + b.t0
        pan = (b.x - 540) / 540 * 0.6
        add(SFX, tb - 0.75, rocket(), pan=pan, gain=0.8)
        add(SFX, tb, firework(), pan=pan, gain=1.0)


burst_events(V.S1_BURSTS, 0.0)
burst_events(V.S9_BURSTS, 57.2)
# S1 tile reveal
add(SFX, 2.45, bell(mf(81), 3.0, 1.6), gain=0.55)
add(SFX, 2.45, pop(660), gain=0.4)
# S2
add(SFX, 6.55, boom(), gain=1.0)
add(SFX, 6.2, swell(0.35), gain=0.8)
LAD = [74, 77, 79, 81, 84, 86, 89, 91]
for i in range(8):
    add(SFX, 6.4 + 3.9 + 0.22 * i, pop(mf(LAD[i])), pan=-0.6 + i * 0.17, gain=0.35)
add(SFX, 12.4, denied(), gain=0.9)
# S3
add(SFX, 14.35, pop(mf(74)), pan=-0.5, gain=0.4)
add(SFX, 14.65, pop(mf(81)), pan=0.5, gain=0.4)
add(SFX, 14.65, bell(mf(93), 2.0, 1.0), pan=0.5, gain=0.25)
add(SFX, 15.6, pluck(mf(81), 0.12, 0.5), gain=0.5)
add(SFX, 15.72, pluck(mf(86), 0.18, 0.7), gain=0.5)
# S4: zoom into red giant
add(SFX, 19.7, riser(2.9), gain=1.0)
add(SFX, 22.55, thump(80, 35, 0.4, 1.5, 0.15), gain=0.8)
add(SFX, 22.5, whoosh(1.4, 200, 2000, 0.15), gain=0.6)
for k, a in enumerate(V.ARR):
    ta = 18.5 + a
    fx = V.FROM[k][0]
    add(SFX, ta - 0.6, whoosh(0.6, 800, 6000, 0.85), gain=0.45)
    add(SFX, ta, thock(), pan=0.0, gain=0.9)
add(SFX, 18.5 + V.TD, zap(), pan=0.4, gain=0.85)
add(SFX, 18.5 + V.TD + 0.15, bell(mf(88), 2.0, 0.9), pan=0.2, gain=0.3)
# S5 landing on barium
add(SFX, 36.4, bell(mf(77), 4.0, 2.5), gain=0.55)
add(SFX, 36.42, bell(mf(81), 4.0, 2.5), gain=0.45)
add(SFX, 36.44, bell(mf(84), 4.0, 2.5), gain=0.4)
add(SFX, 36.4, thump(70, 40, 0.35, 1.2, 0.1), gain=0.6)
add(SFX, 35.4, swell(1.0), gain=0.7)
# S6: shell filling + lock
PENT = [74, 77, 79, 81, 84]
for k in range(24):
    tk = 38.6 + 1.8 * V.eio(k / 23)
    m = PENT[k % 5] + 12 * (k // 10)
    add(ARP, tk, pluck(mf(m), 0.08, 0.4), pan=math.sin(k) * 0.5, gain=0.35)
add(SFX, 40.4, bell(mf(84), 3.5, 2.0), gain=0.5)
add(SFX, 40.4, bell(mf(91), 3.5, 2.0), gain=0.3)
add(SFX, 40.4, thump(90, 45, 0.25, 1.0, 0.06), gain=0.5)
# S7
add(SFX, 43.8, whoosh(1.0, 600, 7000, 0.4), gain=0.5)
add(SFX, 45.8, bell(mf(93), 2.5, 1.2), pan=-0.5, gain=0.35)
add(SFX, 46.2, pop(mf(79)), gain=0.4)
gt = sorted([43.6 + st for st, _ in V.SPARKS] + list(rng.uniform(48.7, 51.5, 26)))
for g_ in gt:
    add(SFX, g_, geiger(), pan=rng.uniform(-0.5, 0.5), gain=rng.uniform(0.35, 0.7))
# S8
add(SFX, 51.5, whoosh(3.2, 250, 3500, 0.12), gain=0.9)
add(SFX, 51.45, thump(60, 30, 0.6, 2.0, 0.3), gain=0.5)
add(SFX, 54.3, swell(0.7), gain=0.6)
add(SFX, 55.0, bell(mf(77), 3.5, 2.2), gain=0.45)
add(SFX, 55.03, bell(mf(84), 3.5, 2.2), gain=0.35)
add(SFX, 56.0, bell(mf(98), 1.6, 0.6), pan=0.3, gain=0.25)
# S9 gold reveal
for k, m in enumerate([77, 81, 84, 89]):
    add(SFX, 60.7 + 0.04 * k, bell(mf(m), 3.0, 2.0), gain=0.4)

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
arp = verb(ARP, 0.5)
sfx = verb(SFX, 0.22)
# levels: music bed sits under effects
music *= 0.22 / max(rms(music), 1e-9) * 0.35
arp *= 0.22 / max(rms(arp), 1e-9) * 0.16
sfx *= 0.22 / max(rms(sfx), 1e-9) * 0.55
mix = music + arp + sfx
t = tt(N)
mix *= np.clip((DUR - t) / 1.2, 0, 1)
mix *= np.minimum(1, t / 0.02)
mix /= np.max(np.abs(mix)) / 0.95
mix = np.tanh(mix * 1.3) / np.tanh(1.3)
mix /= np.max(np.abs(mix)) / 0.9
wavfile.write('soundtrack_raw.wav', SR, mix.T.astype(np.float32))
for a, b in [(0, 6.4), (6.4, 14.2), (14.2, 18.5), (18.5, 31), (31, 38), (38, 44), (44, 51.4), (51.4, 57.2), (57.2, 63.5)]:
    seg = mix[:, int(a * SR):int(b * SR)]
    print(f"{a:5.1f}-{b:5.1f}s  rms {20*math.log10(rms(seg)):6.1f} dB  peak {20*math.log10(np.max(np.abs(seg))):6.1f} dB")
print("ticks:", len(ticks))
