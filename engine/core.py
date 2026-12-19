#!/usr/bin/env python3
"""Atomarium engine: shared drawing helpers and renderer for 9:16 science shorts (1080x1920, 30 fps).

An episode module sets core.TOTAL, core.TAG and core.SCENES, then calls core.main()."""
import sys, math, os, subprocess
import numpy as np, cv2, cairocffi as cairo

W, H, FPS = 1080, 1920, 30
TOTAL = 63.5
SCENES = []
TIMEMAP = None   # f(video_time) -> animation_time, set when narration retimes an episode
OUT_TOTAL = None  # video length when TIMEMAP is set


def to_anim(T):
    return TIMEMAP(T) if TIMEMAP else T


def out_total():
    return OUT_TOTAL if OUT_TOTAL else TOTAL
TAU = 2 * math.pi
XF = 0.4  # crossfade

FONT_XB = "Inter Display ExtraBold"
FONT_B = "Inter Display Bold"
FONT_SB = "Inter Display SemiBold"
FONT_M = "Inter Display Medium"


def hexc(h):
    h = h.lstrip('#')
    return (int(h[0:2], 16) / 255, int(h[2:4], 16) / 255, int(h[4:6], 16) / 255)


WHITE = (1, 1, 1)
AMBER = hexc('ffbf47')
GREEN = hexc('4dff88')
GOLD = hexc('ffd34d')
PROTON = hexc('ff505c')
NEUTRON = hexc('bcc6da')
ELECTRON = hexc('4fd8ff')
RED = hexc('ff4436')
HL = {None: WHITE, '*': AMBER, '~': GREEN, '^': GOLD}
SOFT = hexc('aab8d4')

HANDLE = "@atomariumhq"
SITE = "atomariumhq.com"


def clamp(x, a=0.0, b=1.0):
    return a if x < a else b if x > b else x


def prog(t, a, b):
    if b <= a:
        return 1.0 if t >= b else 0.0
    return clamp((t - a) / (b - a))


def eo(x):
    x = clamp(x); return 1 - (1 - x) ** 3


def eio(x):
    x = clamp(x); return 4 * x * x * x if x < .5 else 1 - (-2 * x + 2) ** 3 / 2


def ei(x):
    x = clamp(x); return x * x * x


def eback(x):
    c1 = 1.70158; c3 = c1 + 1; x = clamp(x)
    return 1 + c3 * (x - 1) ** 3 + c1 * (x - 1) ** 2


def lerp(a, b, x):
    return a + (b - a) * x


def lerpc(c1, c2, x):
    return tuple(lerp(a, b, x) for a, b in zip(c1, c2))


# ---------------------------------------------------------------- elements
ELEM = {1: ('H', 'Hydrogen'), 7: ('N', 'Nitrogen'), 11: ('Na', 'Sodium'), 10: ('Ne', 'Neon'), 78: ('Pt', 'Platinum'), 43: ('Tc', 'Technetium'), 92: ('U', 'Uranium'), 82: ('Pb', 'Lead'), 2: ('He', 'Helium'), 3: ('Li', 'Lithium'), 4: ('Be', 'Beryllium'), 20: ('Ca', 'Calcium'), 15: ('P', 'Phosphorus'), 6: ('C', 'Carbon'), 8: ('O', 'Oxygen'),
        10: ('Ne', 'Neon'), 12: ('Mg', 'Magnesium'), 14: ('Si', 'Silicon'), 26: ('Fe', 'Iron'),
        27: ('Co', 'Cobalt'), 28: ('Ni', 'Nickel'), 29: ('Cu', 'Copper'), 30: ('Zn', 'Zinc'),
        31: ('Ga', 'Gallium'), 32: ('Ge', 'Germanium'), 33: ('As', 'Arsenic'), 34: ('Se', 'Selenium'),
        35: ('Br', 'Bromine'), 36: ('Kr', 'Krypton'), 37: ('Rb', 'Rubidium'), 38: ('Sr', 'Strontium'),
        39: ('Y', 'Yttrium'), 40: ('Zr', 'Zirconium'), 41: ('Nb', 'Niobium'), 42: ('Mo', 'Molybdenum'),
        43: ('Tc', 'Technetium'), 44: ('Ru', 'Ruthenium'), 45: ('Rh', 'Rhodium'), 46: ('Pd', 'Palladium'),
        47: ('Ag', 'Silver'), 48: ('Cd', 'Cadmium'), 49: ('In', 'Indium'), 50: ('Sn', 'Tin'),
        51: ('Sb', 'Antimony'), 52: ('Te', 'Tellurium'), 53: ('I', 'Iodine'), 54: ('Xe', 'Xenon'),
        55: ('Cs', 'Cesium'), 56: ('Ba', 'Barium'), 79: ('Au', 'Gold')}


# ---------------------------------------------------------------- drawing helpers
def rrect(c, x, y, w, h, r):
    c.new_sub_path()
    c.arc(x + w - r, y + r, r, -math.pi / 2, 0)
    c.arc(x + w - r, y + h - r, r, 0, math.pi / 2)
    c.arc(x + r, y + h - r, r, math.pi / 2, math.pi)
    c.arc(x + r, y + r, r, math.pi, 1.5 * math.pi)
    c.close_path()


def txt(c, s, x, y, size, font=FONT_SB, col=WHITE, alpha=1.0, align='c', shadow=True):
    if alpha <= 0.002:
        return
    c.select_font_face(font)
    c.set_font_size(size)
    e = c.text_extents(s)
    if align == 'c':
        x0 = x - e[4] / 2
    elif align == 'r':
        x0 = x - e[4]
    else:
        x0 = x
    if shadow:
        c.move_to(x0, y + 3); c.set_source_rgba(0, 0, 0, 0.45 * alpha); c.show_text(s)
    c.move_to(x0, y); c.set_source_rgba(*col, alpha); c.show_text(s)
    return e[4]


def gtxt(g, s, x, y, size, font, col, alpha, align='c'):
    g.select_font_face(font); g.set_font_size(size)
    e = g.text_extents(s)
    x0 = x - e[4] / 2 if align == 'c' else x
    g.move_to(x0, y); g.set_source_rgba(*col, alpha); g.show_text(s)


def follow_block(c, g, lt, t0):
    """The same ending on every episode, under the "Next:" tile: follow line, handle and
    website, fading in from scene time t0. Sits between y 1140 and 1340, clear of the
    app buttons at the bottom right."""
    txt(c, "Follow so you don't miss it.", 540, 1185, 46, FONT_SB, WHITE, prog(lt, t0, t0 + 0.4))
    a = prog(lt, t0 + 0.3, t0 + 0.7)
    txt(c, HANDLE, 540, 1262, 52, FONT_XB, GREEN, a)
    gtxt(g, HANDLE, 540, 1262, 52, FONT_XB, GREEN, 0.4 * a)
    txt(c, SITE, 540, 1330, 38, FONT_M, SOFT, prog(lt, t0 + 0.6, t0 + 1.0))


def parse(text):
    words, state = [], None
    for raw in text.split(' '):
        w = raw
        if w and w[0] in '*~^':
            state = w[0]; w = w[1:]
        cur = state
        closing = any(m in w for m in '*~^')
        w = w.replace('*', '').replace('~', '').replace('^', '')
        words.append((w, cur))
        if closing:
            state = None
    return words


def caption(c, g, text, lt, t0, t1, y=400, size=78, font=FONT_XB, maxw=900, lh=1.16,
            stagger=0.06, fin=0.38, fout=0.3, alpha=1.0, base=WHITE):
    if lt < t0 or lt > t1:
        return
    words = parse(text)
    c.save()
    c.select_font_face(font); c.set_font_size(size)
    sp = c.text_extents(' ')[4]
    widths = [c.text_extents(w)[4] for w, _ in words]
    lines, cur, cw = [], [], 0
    for i, (w, _) in enumerate(words):
        add = widths[i] + (sp if cur else 0)
        if cur and cw + add > maxw:
            lines.append((cur, cw)); cur = [i]; cw = widths[i]
        else:
            cur.append(i); cw += add
    if cur:
        lines.append((cur, cw))
    ao = 1 - eio(prog(lt, t1 - fout, t1))
    for li, (idxs, lw) in enumerate(lines):
        x = W / 2 - lw / 2
        yy = y + li * size * lh
        for i in idxs:
            w, m = words[i]
            ta = t0 + i * stagger
            a = eo(prog(lt, ta, ta + fin))
            al = a * ao * alpha
            if al > 0.002:
                dy = (1 - a) * 26
                col = HL[m] if m else base
                c.move_to(x, yy + dy + 4); c.set_source_rgba(0, 0, 0, 0.5 * al); c.show_text(w)
                c.move_to(x, yy + dy); c.set_source_rgba(*col, al); c.show_text(w)
                if m:
                    g.select_font_face(font); g.set_font_size(size)
                    g.move_to(x, yy + dy); g.set_source_rgba(*col, 0.5 * al); g.show_text(w)
            x += widths[i] + sp
    c.restore()


def tile(c, g, cx, cy, w, h, z, col, alpha=1.0, scale=1.0, glow=0.6, name=True, numsize=None, sym=None):
    if alpha <= 0.002 or scale <= 0.01:
        return
    s, nm = ELEM[z]
    if sym:
        s = sym
    c.save(); c.translate(cx, cy); c.scale(scale, scale)
    r = w * 0.11
    rrect(c, -w / 2, -h / 2, w, h, r)
    c.set_source_rgba(*hexc('0b0f1f'), 0.86 * alpha); c.fill_preserve()
    lg = cairo.LinearGradient(0, -h / 2, 0, h / 2)
    lg.add_color_stop_rgba(0, *col, 0.22 * alpha); lg.add_color_stop_rgba(1, *col, 0.03 * alpha)
    c.set_source(lg); c.fill_preserve()
    c.set_line_width(max(3, w * 0.014)); c.set_source_rgba(*col, alpha); c.stroke()
    c.select_font_face(FONT_SB); c.set_font_size(numsize or h * 0.11)
    c.move_to(-w / 2 + w * 0.09, -h / 2 + (numsize or h * 0.11) + h * 0.06)
    c.set_source_rgba(*col, alpha); c.show_text(str(z))
    c.select_font_face(FONT_XB); fs = h * 0.40 if name else h * 0.42
    c.set_font_size(fs); e = c.text_extents(s)
    c.move_to(-(e[0] + e[2] / 2), h * 0.12 if name else h * 0.2)
    c.set_source_rgba(1, 1, 1, alpha); c.show_text(s)
    if name:
        c.select_font_face(FONT_M); c.set_font_size(h * 0.085); e = c.text_extents(nm)
        c.move_to(-e[4] / 2, h * 0.36); c.set_source_rgba(1, 1, 1, 0.78 * alpha); c.show_text(nm)
    c.restore()
    if glow > 0:
        g.save(); g.translate(cx, cy); g.scale(scale, scale)
        rrect(g, -w / 2, -h / 2, w, h, r)
        g.set_line_width(max(8, w * 0.05)); g.set_source_rgba(*col, glow * alpha); g.stroke()
        g.restore()


def ball(c, x, y, r, col, alpha=1.0):
    light = lerpc(col, (1, 1, 1), 0.6)
    dark = tuple(v * 0.36 for v in col)
    p = cairo.RadialGradient(x - 0.35 * r, y - 0.42 * r, r * 0.05, x, y, r)
    p.add_color_stop_rgba(0, *light, alpha)
    p.add_color_stop_rgba(0.5, *col, alpha)
    p.add_color_stop_rgba(1, *dark, alpha)
    c.set_source(p); c.arc(x, y, r, 0, TAU); c.fill()


def glowdot(g, x, y, r, col, a):
    p = cairo.RadialGradient(x, y, 0, x, y, r)
    p.add_color_stop_rgba(0, *col, a); p.add_color_stop_rgba(1, *col, 0)
    g.set_source(p); g.arc(x, y, r, 0, TAU); g.fill()


# ---------------------------------------------------------------- background
def make_bg():
    arr = np.zeros((H, W, 4), np.uint8)
    s = cairo.ImageSurface.create_for_data(arr, cairo.FORMAT_ARGB32, W, H, W * 4)
    c = cairo.Context(s)
    lg = cairo.LinearGradient(0, 0, 0, H)
    lg.add_color_stop_rgb(0, *hexc('0a0d24')); lg.add_color_stop_rgb(.55, *hexc('05071a'))
    lg.add_color_stop_rgb(1, *hexc('020309'))
    c.set_source(lg); c.paint()
    for (x, y, r, col, a) in [(160, 560, 820, '3b1d6e', .24), (960, 1450, 900, '0f3a6b', .24),
                              (760, 180, 620, '1a2a6e', .16), (300, 1750, 600, '2a1450', .16)]:
        rg = cairo.RadialGradient(x, y, 0, x, y, r)
        rg.add_color_stop_rgba(0, *hexc(col), a); rg.add_color_stop_rgba(1, *hexc(col), 0)
        c.set_source(rg); c.paint()
    rng = np.random.default_rng(7)
    for _ in range(950):
        x, y = rng.uniform(0, W), rng.uniform(0, H)
        r = rng.choice([0.6, 0.8, 1.0, 1.3, 1.8], p=[.35, .3, .2, .1, .05])
        c.arc(x, y, r, 0, TAU); c.set_source_rgba(1, 1, 1, rng.uniform(.2, .75)); c.fill()
    s.flush()
    return arr.copy()


_r = np.random.default_rng(21)
TW = [(_r.uniform(0, W), _r.uniform(0, H), _r.uniform(1.2, 2.3), _r.uniform(0, TAU), _r.uniform(1.4, 3.2)) for _ in range(45)]


def twinkles(c, g, t):
    for x, y, r, ph, f in TW:
        a = 0.3 + 0.7 * (0.5 + 0.5 * math.sin(t * f + ph)) ** 3
        c.arc(x, y, r, 0, TAU); c.set_source_rgba(1, 1, 1, a * 0.9); c.fill()
        g.arc(x, y, r * 3, 0, TAU); g.set_source_rgba(.8, .85, 1, a * 0.3); g.fill()


TAG = "HOW EVERY ELEMENT WAS BORN  ·  EP. 01"


def series_tag(c, t):
    s = TAG
    c.save(); c.select_font_face(FONT_SB); c.set_font_size(27)
    track = 4.2
    widths = [c.text_extents(ch)[4] for ch in s]
    total = sum(widths) + track * (len(s) - 1)
    x = W / 2 - total / 2
    a = 0.62 * (1 - prog(t, TOTAL - 0.4, TOTAL))
    for ch, w in zip(s, widths):
        c.move_to(x, 214); c.set_source_rgba(1, 1, 1, a); c.show_text(ch)
        x += w + track
    c.restore()


# ---------------------------------------------------------------- fireworks
class Burst:
    def __init__(s, t0, x, y, seed, n=150, V=760, col=GREEN):
        rng = np.random.default_rng(seed)
        v = rng.normal(size=(n, 3)); v /= np.linalg.norm(v, axis=1, keepdims=True)
        s.dx, s.dy = v[:, 0], v[:, 1]
        s.sp = rng.uniform(0.84, 1.0, n) * V
        s.life = rng.uniform(1.5, 2.3, n)
        s.ph = rng.uniform(0, TAU, n)
        s.mix = rng.uniform(0, 0.45, n)
        s.t0, s.x, s.y, s.col, s.n = t0, x, y, col, n
        s.sx = rng.uniform(-50, 50)

    def pos(s, a):
        k = 2.4
        f = (1 - np.exp(-k * a)) / k
        return s.x + s.dx * s.sp * f, s.y + s.dy * s.sp * f + 0.5 * 150 * a * a


def draw_burst(c, g, b, t, dim=1.0):
    a = t - b.t0
    if a < -0.75 or a > 2.4:
        return
    if a < 0:
        u = eo(prog(a, -0.75, 0))
        x = b.x + b.sx * (1 - u); y = lerp(H + 40, b.y, u)
        for j in range(7):
            c.arc(x + math.sin(j * 2.1 + a * 30) * 3, y + 10 + j * 13, 3.2 - j * 0.35, 0, TAU)
            c.set_source_rgba(1, .85, .55, (1 - j / 7) * 0.8 * dim); c.fill()
        c.arc(x, y, 4.5, 0, TAU); c.set_source_rgba(1, 1, .9, dim); c.fill()
        glowdot(g, x, y, 30, (1, .8, .5), 0.9 * dim)
        return
    if a < 0.3:
        fa = (1 - a / 0.3) ** 2
        glowdot(g, b.x, b.y, 140 + 400 * a, lerpc(b.col, WHITE, .6), 0.9 * fa * dim)
        glowdot(c, b.x, b.y, 50 + 160 * a, WHITE, 0.6 * fa * dim)
    x1, y1 = b.pos(a)
    x0, y0 = b.pos(max(0.0, a - 0.13))
    al = np.clip(1 - a / b.life, 0, 1) ** 1.3
    late = a > 0.55 * b.life
    al = np.where(late, al * (0.5 + 0.5 * np.sin(42 * a + b.ph)), al) * dim
    whiten = 1 - prog(a, 0, 0.35)
    c.set_line_cap(cairo.LINE_CAP_ROUND); g.set_line_cap(cairo.LINE_CAP_ROUND)
    c.set_line_width(4.2); g.set_line_width(12)
    for i in range(b.n):
        if al[i] < 0.01:
            continue
        col = lerpc(b.col, WHITE, min(1.0, b.mix[i] + whiten * 0.7))
        c.move_to(x0[i], y0[i]); c.line_to(x1[i], y1[i]); c.set_source_rgba(*col, al[i]); c.stroke()
        g.move_to(x0[i], y0[i]); g.line_to(x1[i], y1[i]); g.set_source_rgba(*b.col, al[i] * 0.75); g.stroke()


# ---------------------------------------------------------------- stars / plasma
def make_blobs(seed, n):
    rng = np.random.default_rng(seed)
    out = []
    for _ in range(n):
        rr = math.sqrt(rng.uniform(0, 1)) * 0.95; a = rng.uniform(0, TAU)
        out.append((rr * math.cos(a), rr * math.sin(a), rng.uniform(0.08, 0.22), rng.random() < 0.5,
                    rng.uniform(0, TAU), rng.uniform(0.3, 0.9)))
    return out


BLOBS = {1: make_blobs(1, 26), 2: make_blobs(2, 60), 3: make_blobs(3, 20)}
FUSION = ('ffffff', 'fff1b8', 'ffb43a', 'e0601a')
GIANT = ('ffd4a0', 'ff8f42', 'e0461e', '7a150a')
WDWARF = ('ffffff', 'f0f7ff', 'bcd9ff', '86aef5')
SUNC = ('ffffff', 'fff3c4', 'ffc94a', 'ff8a1a')


def star(c, g, cx, cy, r, t, cols, seed=1, alpha=1.0, glow=0.9):
    if alpha <= 0.002 or r <= 0.5:
        return
    cl = [hexc(h) if isinstance(h, str) else h for h in cols]
    p = cairo.RadialGradient(cx, cy, r * 0.7, cx, cy, r * 1.9)
    p.add_color_stop_rgba(0, *cl[2], glow * alpha); p.add_color_stop_rgba(1, *cl[2], 0)
    g.set_source(p); g.arc(cx, cy, r * 1.9, 0, TAU); g.fill()
    p = cairo.RadialGradient(cx, cy, r * 0.98, cx, cy, r * 1.35)
    p.add_color_stop_rgba(0, *cl[2], 0.35 * alpha); p.add_color_stop_rgba(1, *cl[2], 0)
    c.set_source(p); c.arc(cx, cy, r * 1.35, 0, TAU); c.fill()
    p = cairo.RadialGradient(cx - r * 0.15, cy - r * 0.15, 0, cx, cy, r)
    p.add_color_stop_rgba(0, *cl[0], alpha); p.add_color_stop_rgba(0.45, *cl[1], alpha)
    p.add_color_stop_rgba(0.82, *cl[2], alpha); p.add_color_stop_rgba(1, *cl[3], alpha)
    c.set_source(p); c.arc(cx, cy, r, 0, TAU); c.fill()
    if r > 40:
        c.save(); c.arc(cx, cy, r, 0, TAU); c.clip()
        for bx, by, br, light, ph, w in BLOBS[seed]:
            x = cx + (bx + 0.03 * math.sin(t * w + ph)) * r
            y = cy + (by + 0.03 * math.cos(t * w * 0.8 + ph)) * r
            rad = br * r * (1 + 0.15 * math.sin(t * w * 1.3 + ph))
            col = cl[0] if light else cl[3]
            p = cairo.RadialGradient(x, y, 0, x, y, rad)
            p.add_color_stop_rgba(0, *col, 0.2 * alpha); p.add_color_stop_rgba(1, *col, 0)
            c.set_source(p); c.arc(x, y, rad, 0, TAU); c.fill()
        p = cairo.RadialGradient(cx, cy, r * 0.55, cx, cy, r)
        p.add_color_stop_rgba(0, 0, 0, 0, 0); p.add_color_stop_rgba(1, *cl[3], 0.55 * alpha)
        c.set_source(p); c.paint()
        c.restore()


def scrim(c, alpha, y1=780):
    if alpha <= 0.002:
        return
    lg = cairo.LinearGradient(0, 120, 0, y1)
    lg.add_color_stop_rgba(0, 0.04, 0.02, 0.03, 0.8 * alpha)
    lg.add_color_stop_rgba(0.6, 0.04, 0.02, 0.03, 0.55 * alpha)
    lg.add_color_stop_rgba(1, 0.04, 0.02, 0.03, 0)
    c.set_source(lg); c.paint()


def interior(c, t, alpha):
    if alpha <= 0.002:
        return
    c.save()
    c.set_source_rgba(*hexc('130507'), alpha); c.paint()
    p = cairo.RadialGradient(540, 1060, 0, 540, 1060, 1300)
    p.add_color_stop_rgba(0, *hexc('6e200e'), 0.8 * alpha)
    p.add_color_stop_rgba(0.5, *hexc('35100a'), 0.5 * alpha)
    p.add_color_stop_rgba(1, *hexc('130507'), 0)
    c.set_source(p); c.paint()
    for i in range(6):
        x = 540 + 420 * math.sin(t * 0.21 + i * 1.9)
        y = 1000 + 700 * math.cos(t * 0.17 + i * 2.7)
        rad = 380 + 80 * math.sin(i)
        p = cairo.RadialGradient(x, y, 0, x, y, rad)
        p.add_color_stop_rgba(0, *hexc('ff6a2a'), 0.08 * alpha); p.add_color_stop_rgba(1, *hexc('ff6a2a'), 0)
        c.set_source(p); c.arc(x, y, rad, 0, TAU); c.fill()
    c.restore()


_r = np.random.default_rng(33)
STREAKS = [(_r.uniform(0, TAU), _r.uniform(380, 650), _r.uniform(3.0, 5.5), _r.uniform(0, 6), _r.uniform(-700, 700))
           for _ in range(16)]


def neutron_streaks(c, g, t, alpha):
    if alpha <= 0.002:
        return
    for ang, v, per, ph, off in STREAKS:
        u = ((t + ph) % per) / per
        dx, dy = math.cos(ang), math.sin(ang)
        d = lerp(-1250, 1250, u)
        x = 540 + dx * d - dy * off
        y = 1000 + dy * d + dx * off
        lg = cairo.LinearGradient(x - dx * 120, y - dy * 120, x, y)
        lg.add_color_stop_rgba(0, *NEUTRON, 0); lg.add_color_stop_rgba(1, *NEUTRON, 0.5 * alpha)
        c.set_source(lg); c.set_line_width(8); c.set_line_cap(cairo.LINE_CAP_ROUND)
        c.move_to(x - dx * 120, y - dy * 120); c.line_to(x, y); c.stroke()
        ball(c, x, y, 11, NEUTRON, alpha * 0.85)
        glowdot(g, x, y, 28, NEUTRON, 0.35 * alpha)


# ---------------------------------------------------------------- nuclei
GA = math.pi * (3 - math.sqrt(5))


def sunflower(n, rb):
    return [(0.98 * rb * math.sqrt(i + 0.5) * math.cos(i * GA), 0.98 * rb * math.sqrt(i + 0.5) * math.sin(i * GA))
            for i in range(n)]


class Nucleus:
    def __init__(s, np_, nn, rb, seed, extra=0):
        rng = np.random.default_rng(seed)
        types = ['p'] * np_ + ['n'] * nn
        rng.shuffle(types)
        s.types = list(types)
        s.slots = sunflower(np_ + nn + extra, rb)
        s.rb = rb
        s.ph = rng.uniform(0, TAU, len(s.slots))


def draw_nucleus(c, g, nuc, cx, cy, t, cols, scale=1.0, alpha=1.0, glow=0.35):
    if alpha <= 0.002:
        return
    n = len(cols)
    rout = 0.98 * nuc.rb * math.sqrt(n) * scale
    glowdot(g, cx, cy, rout * 1.6, (1, .42, .36), glow * alpha)
    for i in range(n - 1, -1, -1):
        sx, sy = nuc.slots[i]
        x = cx + (sx + 1.3 * math.sin(t * 2.2 + nuc.ph[i])) * scale
        y = cy + (sy + 1.3 * math.cos(t * 1.9 + nuc.ph[i])) * scale
        ball(c, x, y, nuc.rb * scale, cols[i], alpha)


def tcol(tp):
    return PROTON if tp == 'p' else NEUTRON


# ================================================================= renderer
class Renderer:
    def __init__(self):
        self.arr = np.zeros((H, W, 4), np.uint8)
        self.surf = cairo.ImageSurface.create_for_data(self.arr, cairo.FORMAT_ARGB32, W, H, W * 4)
        self.ctx = cairo.Context(self.surf)
        self.garr = np.zeros((H // 4, W // 4, 4), np.uint8)
        self.gsurf = cairo.ImageSurface.create_for_data(self.garr, cairo.FORMAT_ARGB32, W // 4, H // 4, (W // 4) * 4)
        self.g = cairo.Context(self.gsurf); self.g.scale(0.25, 0.25)
        fo = cairo.FontOptions()
        fo.set_hint_metrics(cairo.HINT_METRICS_OFF); fo.set_hint_style(cairo.HINT_STYLE_NONE)
        fo.set_antialias(cairo.ANTIALIAS_GRAY)
        self.ctx.set_font_options(fo); self.g.set_font_options(fo)
        self.bg = make_bg()

    def frame(self, t):
        np.copyto(self.arr, self.bg); self.surf.mark_dirty()
        self.garr.fill(0); self.gsurf.mark_dirty()
        c, g = self.ctx, self.g
        twinkles(c, g, t)
        for st, en, fn in SCENES:
            if st <= t <= en:
                a = 1.0
                if st > 0:
                    a = min(a, eio(prog(t, st, st + XF)))
                if en < TOTAL:
                    a = min(a, 1 - eio(prog(t, en - XF, en)))
                if a <= 0.001:
                    continue
                if a >= 0.999:
                    c.save(); g.save(); fn(c, g, t - st); c.restore(); g.restore()
                else:
                    c.push_group(); g.push_group()
                    fn(c, g, t - st)
                    g.pop_group_to_source(); g.paint_with_alpha(a)
                    c.pop_group_to_source(); c.paint_with_alpha(a)
        series_tag(c, t)
        self.surf.flush(); self.gsurf.flush()
        g1 = cv2.GaussianBlur(self.garr, (0, 0), 3.0)
        g2 = cv2.GaussianBlur(self.garr, (0, 0), 11.0)
        gl = cv2.addWeighted(g1, 0.85, g2, 1.15, 0)
        up = cv2.resize(gl, (W, H), interpolation=cv2.INTER_LINEAR)
        out = cv2.add(self.arr, up)
        fa = 1 - prog(t, TOTAL - 0.35, TOTAL)
        if fa < 0.999:
            out = cv2.convertScaleAbs(out, alpha=fa)
        return out


def main():
    mode = sys.argv[1]
    R = Renderer()
    if mode == 'still':
        outdir = sys.argv[2]; os.makedirs(outdir, exist_ok=True)
        for ts in sys.argv[3:]:
            t = float(ts)
            img = R.frame(to_anim(t))
            cv2.imwrite(os.path.join(outdir, f"t{t:05.2f}.jpg"), img[:, :, :3], [cv2.IMWRITE_JPEG_QUALITY, 90])
    elif mode == 'chunk':
        f0, f1, out = int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
        tmp = out[:-4] + ".part.mp4"
        cmd = ['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgra', '-s', f'{W}x{H}',
               '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18',
               '-pix_fmt', 'yuv420p', '-r', str(FPS), tmp]
        p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
        f1 = min(f1, int(round(out_total() * FPS)))
        for f in range(f0, f1):
            p.stdin.write(R.frame(to_anim(f / FPS)).tobytes())
        p.stdin.close()
        if p.wait() == 0:
            os.replace(tmp, out)
        else:
            sys.exit(1)


