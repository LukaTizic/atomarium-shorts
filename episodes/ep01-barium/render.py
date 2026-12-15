#!/usr/bin/env python3
"""How Barium Was Born - 9:16 science Reel (1080x1920, 30 fps)."""
import sys, math, os, subprocess
import numpy as np, cv2, cairocffi as cairo

W, H, FPS = 1080, 1920, 30
TOTAL = 63.5
NFRAMES = int(round(TOTAL * FPS))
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
ELEM = {1: ('H', 'Hydrogen'), 2: ('He', 'Helium'), 6: ('C', 'Carbon'), 8: ('O', 'Oxygen'),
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


def series_tag(c, t):
    s = "HOW EVERY ELEMENT WAS BORN  ·  EP. 01"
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


# ================================================================= SCENES
# ---- S1: hook fireworks
S1_BURSTS = [Burst(-0.35, 540, 1020, 1), Burst(0.9, 270, 1260, 2), Burst(1.7, 820, 880, 3),
             Burst(2.9, 290, 860, 4), Burst(3.6, 800, 1320, 5), Burst(4.6, 540, 1150, 6),
             Burst(5.4, 290, 1000, 7), Burst(6.1, 810, 1120, 8)]


def s1(c, g, lt):
    for b in S1_BURSTS:
        dim = 0.55 if 2.4 < lt < 4.6 else 1.0
        draw_burst(c, g, b, lt, dim)
    tp = eback(prog(lt, 2.45, 2.9)); ta = prog(lt, 2.45, 2.7) * (1 - prog(lt, 4.25, 4.6))
    pulse = 0.65 + 0.25 * math.sin(lt * 5)
    tile(c, g, 540, 1090, 330, 380, 56, GREEN, alpha=ta, scale=tp, glow=pulse)
    caption(c, g, "See that ~green~?", lt, -0.6, 2.3, y=430, size=104)
    caption(c, g, "That's ~barium.~", lt, 2.3, 4.5, y=430, size=104)
    caption(c, g, "Most of it was forged inside dying stars. Here's how.", lt, 4.5, 6.8, y=410, size=80)


# ---- S2: big bang + fusion ladder
_r = np.random.default_rng(44)
BB = [(_r.uniform(0, TAU), _r.uniform(0.25, 1.0), _r.random() < 0.28, _r.uniform(0, TAU), i % 4 == 0) for i in range(30)]
LADDER = [1, 2, 6, 8, 10, 12, 14, 26]


def s2(c, g, lt):
    if lt < 1.4:
        u = prog(lt, 0.15, 1.3)
        if 0.15 < lt:
            rad = 60 + 1100 * eo(u); a = (1 - u) ** 2
            glowdot(c, 540, 1080, rad, (1, .97, .9), 0.9 * a)
            glowdot(g, 540, 1080, rad * 0.8, (1, .9, .7), 1.0 * a)
    na = prog(lt, 0.35, 0.8) * (1 - prog(lt, 3.1, 3.6))
    if na > 0:
        spread = eo(prog(lt, 0.3, 2.8))
        for ang, f, he, ph, lab in BB:
            x = 540 + math.cos(ang) * (60 + 420 * f * spread) + 10 * math.sin(lt * 0.9 + ph)
            y = 1080 + math.sin(ang) * (60 + 420 * f * spread) * 1.05 + 10 * math.cos(lt * 0.8 + ph)
            if he:
                rot = lt * 0.8 + ph
                for k, tp in enumerate('pnpn'):
                    a2 = rot + k * math.pi / 2
                    ball(c, x + 9 * math.cos(a2), y + 9 * math.sin(a2), 11, tcol(tp), na)
                glowdot(g, x, y, 40, (1, .5, .4), 0.35 * na)
                if lab:
                    txt(c, "He", x, y - 30, 28, FONT_SB, WHITE, 0.75 * na)
            else:
                ball(c, x, y, 13, PROTON, na)
                glowdot(g, x, y, 34, (1, .45, .4), 0.35 * na)
                if lab:
                    txt(c, "H", x, y - 24, 28, FONT_SB, WHITE, 0.75 * na)
    sa = prog(lt, 3.2, 3.9)
    if sa > 0:
        star(c, g, 540, 1210, 220 * (0.7 + 0.3 * eo(sa)), lt, FUSION, seed=1, alpha=sa)
    n = len(LADDER); w, h, gap = 98, 116, 12
    x0 = 540 - (n * w + (n - 1) * gap) / 2 + w / 2
    for i, z in enumerate(LADDER):
        ta = 3.9 + 0.22 * i
        a = prog(lt, ta, ta + 0.2)
        sc = eback(prog(lt, ta, ta + 0.4))
        col = AMBER
        if z == 26:
            col = lerpc(AMBER, RED, prog(lt, 5.9, 6.2))
        tile(c, g, x0 + i * (w + gap), 790, w, h, z, col, alpha=a, scale=sc, glow=0.5, name=False, numsize=19)
    wa = prog(lt, 6.0, 6.3)
    if wa > 0:
        xw = x0 + (n - 1) * (w + gap) + w / 2 + 16
        hh = 140 * eo(wa)
        c.rectangle(xw - 3, 790 - hh / 2, 6, hh); c.set_source_rgba(*RED, wa); c.fill()
        g.rectangle(xw - 8, 790 - hh / 2, 16, hh); g.set_source_rgba(*RED, 0.9 * wa); g.fill()
    caption(c, g, "The Big Bang made almost nothing but *hydrogen* and *helium.*", lt, 0.3, 3.5, y=410, size=76)
    caption(c, g, "Stars fuse them into heavier atoms…", lt, 3.5, 5.8, y=410, size=80)
    caption(c, g, "…but fusion stops at *iron.*", lt, 5.8, 8.2, y=430, size=88)
    caption(c, g, "Past iron, fusion costs more energy than it releases.", lt, 6.1, 8.2, y=1545, size=36,
            font=FONT_M, maxw=980, stagger=0.03, base=(0.85, 0.87, 0.95))


# ---- S3: the gap
def s3(c, g, lt):
    tile(c, g, 250, 1090, 250, 300, 26, AMBER, alpha=prog(lt, 0.15, 0.4), scale=eback(prog(lt, 0.15, 0.6)), glow=0.45)
    pulse = 0.6 + 0.3 * math.sin(lt * 4)
    tile(c, g, 830, 1090, 250, 300, 56, GREEN, alpha=prog(lt, 0.45, 0.7), scale=eback(prog(lt, 0.45, 0.9)), glow=pulse)
    la = eo(prog(lt, 0.8, 1.4))
    if la > 0:
        c.save(); c.set_dash([18, 14], -lt * 60); c.set_line_width(5); c.set_line_cap(cairo.LINE_CAP_ROUND)
        c.move_to(395, 1090); c.line_to(395 + 290 * la, 1090); c.set_source_rgba(1, 1, 1, 0.55); c.stroke()
        c.restore()
    qa = prog(lt, 1.4, 1.6)
    if qa > 0:
        qs = eback(prog(lt, 1.4, 1.9))
        c.save(); c.translate(540, 1050); c.scale(qs, qs)
        txt(c, "?", 0, 0, 120, FONT_XB, AMBER, qa)
        gtxt(g, "?", 540, 1050, 120 * qs, FONT_XB, AMBER, 0.6 * qa)
        c.restore()
    txt(c, "+30 protons", 540, 1160, 36, FONT_M, (0.85, 0.87, 0.95), prog(lt, 1.6, 1.9))
    caption(c, g, "~Barium~ has 56 protons. *Iron* has 26.", lt, 0.2, 2.4, y=410, size=80)
    caption(c, g, "So how does a star get past iron?", lt, 2.4, 4.7, y=410, size=84)


# ---- S4: red giant, neutron capture, beta decay
FE = Nucleus(26, 30, 22, seed=5, extra=3)
ARR = [5.0, 6.0, 7.0]
FROM = [(1200, 720), (-120, 1380), (1200, 1520)]
TD = 9.0
_cands = [i for i in range(40, 56) if FE.types[i] == 'n']
DSLOT = max(_cands, key=lambda i: FE.slots[i][0] - 0.3 * FE.slots[i][1])
NCX, NCY = 540, 1060


def label_pop(c, g, s1_, s2_, lt, tchg, col=WHITE, y=1345):
    k = math.exp(-9 * max(0.0, lt - tchg)) if lt >= tchg else 0
    sc = 1 + 0.14 * k
    c.save(); c.translate(540, y); c.scale(sc, sc)
    txt(c, s1_, 0, 0, 64, FONT_XB, lerpc(col, AMBER, k), 1.0)
    c.restore()
    if k > 0.05:
        gtxt(g, s1_, 540, y, 64 * sc, FONT_XB, AMBER, 0.6 * k)
    if s2_:
        txt(c, s2_, 540, y + 58, 38, FONT_M, (0.85, 0.87, 0.95), 0.9)


def s4(c, g, lt):
    # Part A: red giant zoom
    if lt < 4.3:
        zs = 1 + 4.2 * ei(prog(lt, 1.2, 4.0))
        px, py = 600, 1110
        c.save(); c.translate(px, py); c.scale(zs, zs); c.translate(-px, -py)
        g.save(); g.translate(px, py); g.scale(zs, zs); g.translate(-px, -py)
        star(c, g, 540, 1150, 430, lt, GIANT, seed=2, alpha=1.0, glow=0.8)
        c.restore(); g.restore()
        scrim(c, 1 - prog(lt, 3.4, 4.0))
    interior(c, lt, prog(lt, 3.2, 4.0))
    neutron_streaks(c, g, lt, prog(lt, 2.3, 3.3) * (0.75 - 0.3 * prog(lt, 4.0, 5.0)))
    # Part B/C: nucleus
    na = prog(lt, 3.9, 4.4)
    if na > 0:
        cap = sum(1 for a in ARR if lt >= a)
        types = FE.types + ['n'] * cap
        cols = [tcol(tp) for tp in types]
        dk = prog(lt, TD, TD + 0.35)
        cols[DSLOT] = lerpc(NEUTRON, PROTON, dk)
        bump = sum(0.035 * math.exp(-9 * (lt - a)) for a in ARR if lt >= a)
        if lt >= TD:
            bump += 0.05 * math.exp(-8 * (lt - TD))
        sc = lerp(0.6, 1.0, eback(prog(lt, 3.9, 4.5))) * (1 + bump)
        draw_nucleus(c, g, FE, NCX, NCY, lt, cols, scale=sc, alpha=na)
        for a in ARR:
            if lt >= a and lt < a + 0.5:
                i = 56 + ARR.index(a)
                sx, sy = FE.slots[i]
                u = (lt - a) / 0.5
                glowdot(g, NCX + sx * sc, NCY + sy * sc, 50 + 90 * u, (.85, .9, 1), 0.9 * (1 - u))
        # flying neutrons
        for k, a in enumerate(ARR):
            u = prog(lt, a - 0.75, a)
            if 0 < u < 1:
                e = u ** 1.6
                tx, ty = NCX + FE.slots[56 + k][0], NCY + FE.slots[56 + k][1]
                fx, fy = FROM[k]
                mx, my = (fx + tx) / 2 + (ty - fy) * 0.25, (fy + ty) / 2 - (tx - fx) * 0.25
                for j in range(8, -1, -1):
                    ee = max(0.0, e - j * 0.025)
                    x = (1 - ee) ** 2 * fx + 2 * (1 - ee) * ee * mx + ee ** 2 * tx
                    y = (1 - ee) ** 2 * fy + 2 * (1 - ee) * ee * my + ee ** 2 * ty
                    if j == 0:
                        ball(c, x, y, 22, NEUTRON, 1.0)
                        glowdot(g, x, y, 60, (.85, .9, 1), 0.8)
                    else:
                        c.arc(x, y, 22 * (1 - j / 10), 0, TAU); c.set_source_rgba(*NEUTRON, 0.25 * (1 - j / 9)); c.fill()
        # decay flash + electron
        if TD - 0.1 < lt < TD + 0.5:
            sx, sy = FE.slots[DSLOT]
            u = prog(lt, TD - 0.1, TD + 0.5)
            glowdot(g, NCX + sx * sc, NCY + sy * sc, 70, (1, 1, 1), 1.0 * math.sin(u * math.pi))
        tau = lt - TD - 0.05
        if 0 < tau < 1.3:
            sx, sy = FE.slots[DSLOT]
            ln = math.hypot(sx, sy); dx, dy = sx / ln, sy / ln
            ca, sa_ = math.cos(-0.45), math.sin(-0.45)
            dx, dy = dx * ca - dy * sa_, dx * sa_ + dy * ca
            ox, oy = NCX + sx * sc, NCY + sy * sc
            ea = 1 - prog(tau, 0.9, 1.3)
            for j in range(12, -1, -1):
                tt = max(0.0, tau - j * 0.02)
                d = 950 * tt - 220 * tt * tt
                x, y = ox + dx * d, oy + dy * d
                if j == 0:
                    ball(c, x, y, 10, ELECTRON, ea)
                    glowdot(g, x, y, 40, ELECTRON, 0.9 * ea)
                    txt(c, "e⁻", x + 26, y - 18, 34, FONT_B, ELECTRON, ea)
                else:
                    c.arc(x, y, 9 * (1 - j / 14), 0, TAU); c.set_source_rgba(*ELECTRON, 0.35 * (1 - j / 13) * ea); c.fill()
        # labels
        la = na
        if lt < TD + 0.15:
            mass = 56 + cap
            tchg = max([a for a in ARR if lt >= a], default=-10)
            if la > 0:
                c.save(); c.push_group()
                label_pop(c, g, f"Iron-{mass}", f"26 protons · {30 + cap} neutrons", lt, tchg)
                c.pop_group_to_source(); c.paint_with_alpha(la); c.restore()
        else:
            label_pop(c, g, "Cobalt-59", "27 protons · 32 neutrons", lt, TD + 0.15, col=WHITE)
    caption(c, g, "Deep inside old *red giant* stars, reactions set *neutrons* free.", lt, 0.2, 3.9, y=410, size=76)
    caption(c, g, "An *iron* nucleus catches them. One at a time.", lt, 3.9, 8.1, y=410, size=78)
    caption(c, g, "Too many neutrons? One turns into a *proton.*", lt, 8.1, 10.6, y=410, size=80)
    caption(c, g, "Now it's a new element: *cobalt.*", lt, 10.6, 12.9, y=410, size=82)


# ---- S5: the climb
def s5(c, g, lt):
    interior(c, lt + 13, 1.0)
    neutron_streaks(c, g, lt + 13, 0.4)
    e = eio(prog(lt, 0.4, 5.4))
    v = 27 + 29 * e
    z = min(56, int(v + 1e-6))
    if lt >= 5.4:
        pop = 0.12 * math.exp(-6 * (lt - 5.4))
    else:
        frac = v - math.floor(v)
        pop = 0.05 * (1 - frac) ** 6 if lt > 0.4 else 0
    gk = prog(lt, 5.4, 5.6)
    col = lerpc(AMBER, GREEN, gk)
    tile(c, g, 540, 1060, 380, 440, z, col, alpha=1.0, scale=1 + pop, glow=0.5 + 0.3 * gk)
    if lt >= 5.4:
        u = prog(lt, 5.4, 6.4)
        glowdot(g, 540, 1060, 300 + 500 * u, GREEN, 0.6 * (1 - u))
    # progress bar
    bx0, bx1, by = 150, 930, 1395
    rrect(c, bx0, by - 6, bx1 - bx0, 12, 6); c.set_source_rgba(1, 1, 1, 0.15); c.fill()
    f = (z - 26) / 30 if lt < 5.4 else 1.0
    f = max(f, (v - 26) / 30) if lt < 5.4 else 1.0
    if f > 0:
        lg = cairo.LinearGradient(bx0, 0, bx1, 0)
        lg.add_color_stop_rgb(0, *AMBER); lg.add_color_stop_rgb(1, *GREEN)
        rrect(c, bx0, by - 6, (bx1 - bx0) * f, 12, 6); c.set_source(lg); c.fill()
        g.rectangle(bx0, by - 8, (bx1 - bx0) * f, 16); g.set_source_rgba(*col, 0.5); g.fill()
        c.arc(bx0 + (bx1 - bx0) * f, by, 13, 0, TAU); c.set_source_rgb(1, 1, 1); c.fill()
    txt(c, "26 Fe", bx0, by + 58, 34, FONT_SB, AMBER, 0.9, align='l')
    txt(c, "56 Ba", bx1, by + 58, 34, FONT_SB, GREEN, 0.9, align='r')
    caption(c, g, "Catch. Decay. Repeat.", lt, 0.1, 3.2, y=430, size=92, stagger=0.35)
    caption(c, g, "Scientists call it the *s-process.* S for slow.", lt, 3.2, 7.4, y=410, size=80)


# ---- S6: magic number
BA = Nucleus(56, 82, 15, seed=11)
BA_COLS = [tcol(tp) for tp in BA.types]


def s6(c, g, lt):
    interior(c, lt + 20, 1.0)
    na = prog(lt, 0.0, 0.4)
    sc = lerp(0.7, 1.0, eback(prog(lt, 0.0, 0.6)))
    cx, cy = 540, 1030
    pulse = math.exp(-3 * (lt - 2.4)) if lt >= 2.4 else 0
    draw_nucleus(c, g, BA, cx, cy, lt, BA_COLS, scale=sc * (1 + 0.04 * pulse), alpha=na, glow=0.3 + 0.2 * pulse)
    R = 240
    k = int(82 * eio(prog(lt, 0.6, 2.4)))
    locked = lt >= 2.4
    if locked:
        c.arc(cx, cy, R, 0, TAU); c.set_line_width(3); c.set_source_rgba(*GREEN, 0.7 * na); c.stroke()
        g.arc(cx, cy, R, 0, TAU); g.set_line_width(16); g.set_source_rgba(*GREEN, 0.35 + 0.65 * pulse); g.stroke()
    for i in range(82):
        a = -math.pi / 2 + i * TAU / 82
        x, y = cx + R * math.cos(a), cy + R * math.sin(a)
        if i < k:
            col = GREEN if locked else AMBER
            c.arc(x, y, 6.5, 0, TAU); c.set_source_rgba(*col, na); c.fill()
            g.arc(x, y, 12, 0, TAU); g.set_source_rgba(*col, 0.45 * na); g.fill()
        else:
            c.arc(x, y, 5.5, 0, TAU); c.set_line_width(1.6); c.set_source_rgba(1, 1, 1, 0.3 * na); c.stroke()
    c.save(); c.push_group()
    txt(c, "Barium-138", 540, 1365, 64, FONT_XB, GREEN, 1.0)
    gtxt(g, "Barium-138", 540, 1365, 64, FONT_XB, GREEN, 0.35 * na)
    if not locked:
        txt(c, f"neutrons: {k}", 540, 1425, 38, FONT_M, AMBER, 0.95)
    else:
        txt(c, "56 protons · 82 neutrons", 540, 1425, 38, FONT_M, (0.85, 0.87, 0.95), 0.95)
    c.pop_group_to_source(); c.paint_with_alpha(na); c.restore()
    caption(c, g, "82 neutrons is a *magic number:* a full shell.", lt, 0.1, 2.9, y=410, size=80)
    caption(c, g, "It rarely catches another neutron, so ~barium~ piles up.", lt, 2.9, 6.0, y=410, size=78)


# ---- S7: how we know (technetium)
_r = np.random.default_rng(55)
LINES = []
while len(LINES) < 52:
    f = _r.uniform(0.02, 0.98)
    if 0.11 < f < 0.18:
        continue
    LINES.append((f, _r.uniform(1.2, 5.0), _r.uniform(0.45, 0.9)))
TCF = [(423.8 - 380) / 320, (426.2 - 380) / 320, (429.7 - 380) / 320]
SPARKS = [(5.3 + 0.42 * k, _r.uniform(0, TAU)) for k in range(7)]
SPEC = [(0, '6a3bff'), (.18, '2f6bff'), (.32, '26d4ff'), (.48, '3dff7a'), (.64, 'ffe94a'), (.8, 'ff9a2e'), (1, 'ff3b3b')]


def s7(c, g, lt):
    x0, x1, y0, y1 = 90, 990, 900, 1010
    wa = eio(prog(lt, 0.2, 1.2))
    if wa > 0:
        txt(c, "Light from a red giant, split into colors", 540, 860, 32, FONT_M, (0.85, 0.87, 0.95), 0.8 * prog(lt, 0.6, 1.1))
        c.save(); c.rectangle(x0, y0 - 20, (x1 - x0) * wa, (y1 - y0) + 40); c.clip()
        lg = cairo.LinearGradient(x0, 0, x1, 0)
        for s, h in SPEC:
            lg.add_color_stop_rgba(s, *hexc(h), 0.95)
        rrect(c, x0, y0, x1 - x0, y1 - y0, 10); c.set_source(lg); c.fill()
        for f, wd, a in LINES:
            x = x0 + f * (x1 - x0)
            c.rectangle(x - wd / 2, y0, wd, y1 - y0); c.set_source_rgba(0, 0, 0, a); c.fill()
        for f in TCF:
            x = x0 + f * (x1 - x0)
            c.rectangle(x - 2, y0, 4, y1 - y0); c.set_source_rgba(0, 0, 0, 0.95); c.fill()
        c.restore()
        gl = cairo.LinearGradient(x0, 0, x1, 0)
        for s, h in SPEC:
            gl.add_color_stop_rgba(s, *hexc(h), 0.35 * wa)
        g.save(); g.rectangle(x0, y0, (x1 - x0) * wa, y1 - y0); g.set_source(gl); g.fill(); g.restore()
    ha = prog(lt, 2.2, 2.5)
    if ha > 0:
        bx0 = x0 + 0.122 * (x1 - x0); bx1 = x0 + 0.168 * (x1 - x0)
        rrect(c, bx0, y0 - 14, bx1 - bx0, (y1 - y0) + 28, 8)
        c.set_line_width(4); c.set_source_rgba(*AMBER, ha); c.stroke()
        rrect(g, bx0, y0 - 14, bx1 - bx0, (y1 - y0) + 28, 8)
        g.set_line_width(12); g.set_source_rgba(*AMBER, 0.8 * ha); g.stroke()
        txt(c, "Tc", (bx0 + bx1) / 2, y1 + 62, 40, FONT_B, AMBER, ha)
        la = eo(prog(lt, 2.4, 2.9))
        if la > 0:
            sx, sy = (bx0 + bx1) / 2, y1 + 80
            ex, ey = 420, 1180
            c.save(); c.set_line_width(3); c.set_dash([10, 8]); c.set_source_rgba(*AMBER, 0.7 * ha)
            c.move_to(sx, sy)
            c.curve_to(sx, sy + 60 * la, lerp(sx, ex, la) - 40, lerp(sy, ey, la), lerp(sx, ex, la), lerp(sy, ey, la))
            c.stroke(); c.restore()
    flick = 1.0
    if lt > 5.2:
        flick = 0.88 + 0.12 * math.sin(lt * 23) * math.sin(lt * 7.3)
    tile(c, g, 540, 1290, 240, 280, 43, AMBER, alpha=prog(lt, 2.6, 2.9) * flick, scale=eback(prog(lt, 2.6, 3.1)), glow=0.55)
    pa = prog(lt, 3.0, 3.3)
    if pa > 0:
        rrect(c, 540 - 120, 1458, 240, 48, 24); c.set_source_rgba(*AMBER, 0.16 * pa); c.fill_preserve()
        c.set_line_width(2); c.set_source_rgba(*AMBER, 0.8 * pa); c.stroke()
        txt(c, "RADIOACTIVE", 540, 1491, 26, FONT_B, AMBER, pa, shadow=False)
    for st, ang in SPARKS:
        tau = lt - st
        if 0 < tau < 0.9:
            d = 150 + 420 * eo(tau / 0.9)
            x, y = 540 + math.cos(ang) * d, 1290 + math.sin(ang) * d * 0.9
            a = 1 - tau / 0.9
            c.arc(x, y, 5, 0, TAU); c.set_source_rgba(*AMBER, a); c.fill()
            glowdot(g, x, y, 26, AMBER, 0.8 * a)
    caption(c, g, "How do we know?", lt, 0.1, 1.9, y=430, size=100)
    caption(c, g, "In 1952, astronomer Paul Merrill found *technetium* in red giants.", lt, 1.9, 5.1, y=400, size=74)
    caption(c, g, "It falls apart within a few million years. The stars had to be *making it.*", lt, 5.1, 8.2, y=395, size=72)


# ---- S8: planetary nebula -> new solar system
_r = np.random.default_rng(66)
NEB_N = 650
NEB = []
_pal = [('ff6a3d', .40), ('3fe0d0', .30), ('ff4f9a', .14), ('4dff88', .16)]
for i in range(NEB_N):
    th = _r.uniform(0, TAU)
    r0 = 300 * _r.uniform(0.85, 1.0)
    D = (330 + 170 * (0.5 + 0.5 * math.sin(5 * th + 1.3)) + 60 * math.sin(11 * th)) * _r.uniform(0.8, 1.2)
    pick = _r.choice(len(_pal), p=[p for _, p in _pal])
    rho = 120 + 330 * _r.uniform(0, 1) ** 0.7
    NEB.append((th, r0, D, hexc(_pal[pick][0]), _r.uniform(2.4, 5.2), rho, _r.uniform(0, TAU), _r.uniform(0, 0.6), pick == 3))
NCX8, NCY8 = 540, 1150


def s8(c, g, lt):
    f = eio(prog(lt, 0.3, 2.6))
    r = lerp(300, 16, f)
    cols = [lerpc(hexc(a), hexc(b), f) for a, b in zip(GIANT, WDWARF)]
    wa = 1 - prog(lt, 3.0, 3.6)
    star(c, g, NCX8, NCY8, r, lt, cols, seed=3, alpha=wa, glow=0.8)
    exp_ = eo(prog(lt, 0.1, 3.2))
    front = []
    for th, r0, D, col, sz, rho, phi0, stg, green in NEB:
        rr = r0 + D * exp_
        nx, ny = NCX8 + rr * math.cos(th), NCY8 + rr * math.sin(th) * 0.7
        m = eio(prog(lt, 3.0 + stg, 4.8 + stg))
        if m > 0:
            om = 1.4 * (200 / rho) ** 1.5
            phi = phi0 + om * (lt - 3.0)
            dx, dy = NCX8 + rho * math.cos(phi), NCY8 + 0.33 * rho * math.sin(phi)
            x, y = lerp(nx, dx, m), lerp(ny, dy, m)
            if m > 0.5 and math.sin(phi) > 0:
                front.append((x, y, col, sz, green)); continue
        else:
            x, y = nx, ny
        a = 0.85 * prog(lt, 0.0, 0.4) * (1 - 0.35 * m)
        c.arc(x, y, sz, 0, TAU); c.set_source_rgba(*col, a); c.fill()
        if green or sz > 4.4:
            g.arc(x, y, sz * 3, 0, TAU); g.set_source_rgba(*col, 0.6 * a); g.fill()
    sa = prog(lt, 3.6, 4.0)
    if sa > 0:
        star(c, g, NCX8, NCY8, 62 * eback(prog(lt, 3.6, 4.5)), lt, SUNC, seed=3, alpha=sa, glow=1.0)
    for x, y, col, sz, green in front:
        c.arc(x, y, sz, 0, TAU); c.set_source_rgba(*col, 0.55); c.fill()
        if green or sz > 4.4:
            g.arc(x, y, sz * 3, 0, TAU); g.set_source_rgba(*col, 0.35); g.fill()
    ea = prog(lt, 4.6, 5.0)
    if ea > 0:
        ph = 0.5 + 0.45 * (lt - 4.6)
        ex, ey = NCX8 + 290 * math.cos(ph), NCY8 + 0.33 * 290 * math.sin(ph)
        ball(c, ex, ey, 11, hexc('4da3ff'), ea)
        glowdot(g, ex, ey, 36, hexc('4da3ff'), 0.9 * ea)
        la = prog(lt, 4.9, 5.3)
        txt(c, "Earth", ex, ey - 32, 36, FONT_B, WHITE, la)
        txt(c, "Sun", NCX8, NCY8 - 125, 36, FONT_B, WHITE, la)
    scrim(c, 0.9, 700)
    caption(c, g, "Then the dying star blows its outer layers into space.", lt, 0.1, 3.0, y=410, size=78)
    caption(c, g, "That dust joined the cloud that made the *Sun* and *Earth.*", lt, 3.0, 6.2, y=410, size=78)


# ---- S9: outro
S9_BURSTS = [Burst(0.0, 540, 1150, 11), Burst(0.7, 280, 920, 12), Burst(1.4, 800, 1050, 13),
             Burst(2.2, 540, 880, 14), Burst(3.1, 260, 1460, 15), Burst(3.9, 820, 1450, 16), Burst(4.8, 540, 1530, 17)]


def s9(c, g, lt):
    for b in S9_BURSTS:
        draw_burst(c, g, b, lt, 0.45 if lt > 3.3 else 1.0)
    caption(c, g, "That ~green~ glow comes from atoms forged in ancient stars.", lt, 0.1, 3.3, y=410, size=80)
    caption(c, g, "Next: ^gold^", lt, 3.3, 7.0, y=430, size=104, fout=0.01)
    ta = prog(lt, 3.5, 3.8)
    tile(c, g, 540, 900, 300, 350, 79, GOLD, alpha=ta, scale=eback(prog(lt, 3.5, 4.0)), glow=0.6 + 0.2 * math.sin(lt * 4))
    txt(c, "Follow so you don't miss it.", 540, 1185, 46, FONT_SB, WHITE, prog(lt, 4.0, 4.4))
    txt(c, "@atomariumhq", 540, 1262, 52, FONT_XB, GREEN, prog(lt, 4.3, 4.7))
    gtxt(g, "@atomariumhq", 540, 1262, 52, FONT_XB, GREEN, 0.4 * prog(lt, 4.3, 4.7))


SCENES = [(0.0, 6.8, s1), (6.4, 14.6, s2), (14.2, 18.9, s3), (18.5, 31.4, s4), (31.0, 38.4, s5),
          (38.0, 44.0, s6), (43.6, 51.8, s7), (51.4, 57.6, s8), (57.2, TOTAL, s9)]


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
            img = R.frame(t)
            cv2.imwrite(os.path.join(outdir, f"t{t:05.2f}.jpg"), img[:, :, :3], [cv2.IMWRITE_JPEG_QUALITY, 90])
    elif mode == 'chunk':
        f0, f1, out = int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
        tmp = out[:-4] + ".part.mp4"
        cmd = ['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgra', '-s', f'{W}x{H}',
               '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18',
               '-pix_fmt', 'yuv420p', '-r', str(FPS), tmp]
        p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
        for f in range(f0, f1):
            p.stdin.write(R.frame(f / FPS).tobytes())
        p.stdin.close()
        if p.wait() == 0:
            os.replace(tmp, out)
        else:
            sys.exit(1)


if __name__ == '__main__':
    main()
