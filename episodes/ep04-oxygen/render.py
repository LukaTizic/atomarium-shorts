#!/usr/bin/env python3
"""Episode 4: How Oxygen Was Born (1080x1920, 30 fps)."""
import sys, os, math
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', '..', 'engine'))
import numpy as np
import cairocffi as cairo
import core
from core import *  # noqa: F401,F403

core.TOTAL = 75.6
core.TAG = "HOW EVERY ELEMENT WAS BORN  ·  EP. 04"
TOTAL = core.TOTAL

OXY = hexc('6fb8ff')
OXY_L = hexc('cfe6ff')
CARBON = hexc('d7dde8')
HEL = AMBER
SKIN = hexc('ffcf9e')
IRON = hexc('d9875a')
EARTHC = hexc('3d8bff')
LAND = hexc('5fbf6a')
BLUEST = ('ffffff', 'e6f0ff', '9cc4ff', '4d7fe0')
NC = (540, 1080)


# ------------------------------------------------------------------ shared icons
def person(c, g, cx, cy, h, col, alpha, glow=0.4):
    if alpha <= 0.01:
        return
    y0 = cy - h / 2
    lg = cairo.LinearGradient(0, y0, 0, y0 + h)
    lg.add_color_stop_rgba(0, *lerpc(col, WHITE, 0.45), alpha); lg.add_color_stop_rgba(1, *col, alpha)
    for ctx in (c, g):
        if ctx is g and glow <= 0:
            continue
        ctx.new_path()
        ctx.arc(cx, y0 + h * 0.095, h * 0.088, 0, TAU)
        rrect(ctx, cx - h * 0.165, y0 + h * 0.205, h * 0.33, h * 0.37, h * 0.08)
        for sgn in (-1, 1):
            ax = cx + sgn * h * 0.215
            rrect(ctx, ax - h * 0.037, y0 + h * 0.215, h * 0.074, h * 0.3, h * 0.037)
            lx = cx + sgn * h * 0.083
            rrect(ctx, lx - h * 0.068, y0 + h * 0.52, h * 0.136, h * 0.48, h * 0.06)
        if ctx is c:
            ctx.set_source(lg)
        else:
            ctx.set_source_rgba(*col, glow * alpha)
        ctx.fill()


def donut(c, g, cx, cy, r, frac, col, alpha, w=34):
    if alpha <= 0.01:
        return
    c.new_path(); c.arc(cx, cy, r, 0, TAU); c.set_line_width(w); c.set_source_rgba(1, 1, 1, 0.12 * alpha); c.stroke()
    if frac > 0.002:
        a0 = -math.pi / 2
        c.new_path(); c.arc(cx, cy, r, a0, a0 + TAU * frac)
        c.set_line_cap(cairo.LINE_CAP_ROUND); c.set_line_width(w); c.set_source_rgba(*col, alpha); c.stroke()
        g.new_path(); g.arc(cx, cy, r, a0, a0 + TAU * frac)
        g.set_line_cap(cairo.LINE_CAP_ROUND); g.set_line_width(w * 1.6); g.set_source_rgba(*col, 0.6 * alpha); g.stroke()


def pill(c, x, y, text, size, col, alpha, font=FONT_SB):
    if alpha <= 0.01:
        return
    c.select_font_face(font); c.set_font_size(size)
    tw = c.text_extents(text)[4]
    pw, ph = tw + size * 1.3, size * 1.75
    rrect(c, x - pw / 2, y - ph / 2, pw, ph, ph / 2)
    c.set_source_rgba(*hexc('0b0f1f'), 0.75 * alpha); c.fill_preserve()
    c.set_line_width(2.5); c.set_source_rgba(*col, 0.75 * alpha); c.stroke()
    txt(c, text, x, y + size * 0.36, size, font, col, alpha, shadow=False)


def flash(c, g, x, y, u, R=260, col=WHITE):
    if 0 <= u < 1:
        glowdot(g, x, y, R * (0.6 + 1.2 * u), col, (1 - u) ** 1.5)
        glowdot(c, x, y, R * 0.4 * (0.6 + u), WHITE, 0.42 * (1 - u) ** 2)


def lerp_hex(a, b, u):
    return lerpc(hexc(a), hexc(b), u)


def o2(c, g, x, y, ang, s, a, glow=0.5, col=OXY):
    """An oxygen molecule: two bonded atoms."""
    if a <= 0.01 or s <= 0.01:
        return
    dx, dy = 11 * s * math.cos(ang), 11 * s * math.sin(ang)
    for k in (-1, 1):
        ball(c, x + k * dx, y + k * dy, 12 * s, col, a)
    if glow > 0:
        glowdot(g, x, y, 34 * s, col, glow * a)


def sparkle(c, g, x, y, s, a, col=(1, 1, 0.95)):
    if a <= 0.01 or s <= 0.3:
        return
    for ctx, k in ((c, 1.0), (g, 2.2)):
        ctx.move_to(x, y - s * k); ctx.line_to(x + s * 0.22 * k, y - s * 0.22 * k)
        ctx.line_to(x + s * k, y); ctx.line_to(x + s * 0.22 * k, y + s * 0.22 * k)
        ctx.line_to(x, y + s * k); ctx.line_to(x - s * 0.22 * k, y + s * 0.22 * k)
        ctx.line_to(x - s * k, y); ctx.line_to(x - s * 0.22 * k, y - s * 0.22 * k); ctx.close_path()
        ctx.set_source_rgba(*col, a * (1.0 if ctx is c else 0.5)); ctx.fill()


def padlock(c, x, y, s, col, a):
    if a <= 0.01:
        return
    c.new_path(); c.arc(x, y - 6 * s, 15 * s, math.pi, 0)
    c.set_line_width(6 * s); c.set_source_rgba(*col, a); c.stroke()
    rrect(c, x - 22 * s, y - 8 * s, 44 * s, 34 * s, 6 * s); c.set_source_rgba(*col, a); c.fill()
    c.arc(x, y + 7 * s, 4.5 * s, 0, TAU); c.set_source_rgba(*hexc('0b0f1f'), a); c.fill()


# ------------------------------------------------------------------ nuclei
HE = [Nucleus(2, 2, 30, seed=s) for s in (41, 42, 43, 44)]
C12 = Nucleus(6, 6, 30, seed=52)
O16 = Nucleus(8, 8, 30, seed=55)


def cols_of(n):
    return [tcol(tp) for tp in n.types]


def nuc(c, g, n, x, y, lt, scale=1.0, alpha=1.0, glow=0.35):
    draw_nucleus(c, g, n, x, y, lt, cols_of(n), scale=scale, alpha=alpha, glow=glow)


def label(c, s, x, y, col, a, size=34):
    txt(c, s, x, y, size, FONT_SB, col, a)


def approach(lt, t0, t1, p0, p1):
    e = prog(lt, t0, t1) ** 1.6
    return lerp(p0[0], p1[0], e), lerp(p0[1], p1[1], e)


# ------------------------------------------------------------------ breathing (S1 and S8)
_r = np.random.default_rng(401)
BREATH = []
for k in range(22):
    ang = _r.uniform(-0.35, 0.6) + (math.pi if k % 2 else 0)
    d = _r.uniform(520, 820)
    tx, ty = _r.uniform(-0.12, 0.12), _r.uniform(0.25, 0.52)   # inside the chest, body units
    BREATH.append((ang, d, tx, ty, _r.uniform(0, 0.9), _r.uniform(0, TAU), _r.uniform(0.8, 1.1)))


def breath_in(c, g, lt, px, py, h, t0, col=OXY, stars=0.0):
    """Molecules drift in to the mouth and settle in the chest. (px, py) is the body centre."""
    y0 = py - h / 2
    mx, my = px, y0 + h * 0.13
    for ang, d, tx, ty, st, ph, s in BREATH:
        u = prog(lt, t0 + st, t0 + st + 1.25)
        if u <= 0:
            continue
        fx, fy = mx + d * math.cos(ang), my + d * math.sin(ang) * 0.8
        gx, gy = px + tx * h, y0 + ty * h
        if u < 0.7:
            e = eio(u / 0.7)
            x, y = lerp(fx, mx, e), lerp(fy, my, e)
            x += 30 * math.sin(lt * 2 + ph) * (1 - e)
        else:
            e = eio((u - 0.7) / 0.3)
            x, y = lerp(mx, gx, e), lerp(my, gy, e)
        x += 4 * math.sin(lt * 1.7 + ph); y += 4 * math.cos(lt * 1.3 + ph)
        a = prog(u, 0, 0.15)
        o2(c, g, x, y, ph + lt * 0.8, s * h / 560, a, glow=0.45, col=col)
        if stars > 0:
            tw = max(0.0, math.sin(lt * 3.3 + ph)) ** 3
            sparkle(c, g, x + 18, y - 18, 14 * tw * h / 560, stars * a)


# ------------------------------------------------------------------ S1 hook
def bez(p0, p1, p2, u):
    return ((1 - u) ** 2 * p0[0] + 2 * (1 - u) * u * p1[0] + u * u * p2[0],
            (1 - u) ** 2 * p0[1] + 2 * (1 - u) * u * p1[1] + u * u * p2[1])


def s1(c, g, lt):
    m = eio(prog(lt, 2.0, 2.9))
    px, py, h = lerp(540, 330, m), lerp(1110, 1130, m), lerp(560, 470, m)
    pa = prog(lt, 0.0, 0.4)
    person(c, g, px, py, h, SKIN, 0.9 * pa, glow=0.25)
    # chest rises with the breath
    breath_in(c, g, lt, px, py, h, 0.15)
    # the star it came from
    sa = prog(lt, 2.4, 2.9)
    if sa > 0:
        sx, sy = 800, 990
        r = 120 * eback(prog(lt, 2.4, 3.0))
        star(c, g, sx, sy, r, lt, BLUEST, seed=2, alpha=sa, glow=0.8)
        p0, p1, p2 = (sx - 60, sy + 70), (590, 760), (px + 10, py - h * 0.2)
        da = prog(lt, 3.0, 3.4)
        for k in range(18):
            u = ((lt * 0.32 + k / 18) % 1.0)
            x, y = bez(p0, p1, p2, u)
            a = da * math.sin(math.pi * u)
            ball(c, x, y, 9, OXY, a)
            glowdot(g, x, y, 26, OXY, 0.7 * a)
        txt(c, "a star", sx, sy + 200, 38, FONT_B, OXY_L, prog(lt, 3.3, 3.7))
    caption(c, g, "Take a breath.", lt, -0.6, 1.8, y=430, size=100)
    caption(c, g, "Every *oxygen* atom you just breathed in was made inside a *star.*", lt, 1.8, 6.6, y=400, size=80)


# ------------------------------------------------------------------ S2 Big Bang, then #3
_r = np.random.default_rng(31)
BB_N = 220
BB_ANG = _r.uniform(0, TAU, BB_N)
BB_SP = _r.uniform(250, 900, BB_N)
BB_H = _r.random(BB_N) < 0.75
BB_SZ = _r.uniform(2.0, 4.5, BB_N)


def s2(c, g, lt):
    cool = eio(prog(lt, 2.0, 4.0))
    cx, cy = 540, 1080
    hot = lerpc((1, .62, .3), (0.25, 0.35, 0.8), cool)
    p = cairo.RadialGradient(cx, cy, 0, cx, cy, 900)
    p.add_color_stop_rgba(0, *hot, 0.5 * prog(lt, 0.1, 0.5) * (1 - 0.7 * cool))
    p.add_color_stop_rgba(1, *hot, 0)
    c.set_source(p); c.paint()
    flash(c, g, cx, cy, prog(lt, 0.15, 1.3), R=420, col=(1, .95, .85))
    k = 1.4
    a = max(0.0, lt - 0.15)
    d = BB_SP * (1 - np.exp(-k * a)) / k
    pa = prog(lt, 0.15, 0.4) * (1 - 0.6 * cool)
    if pa > 0:
        xs, ys = cx + np.cos(BB_ANG) * d, cy + np.sin(BB_ANG) * d
        for i in range(BB_N):
            col = ELECTRON if BB_H[i] else HEL
            c.arc(xs[i], ys[i], BB_SZ[i], 0, TAU); c.set_source_rgba(*col, 0.8 * pa); c.fill()
    lit = eio(prog(lt, 3.2, 3.9))
    for z, x, col, t0 in ((1, 290, ELECTRON, 0.9), (2, 540, HEL, 1.2), (8, 790, OXY, 1.8)):
        m = eo(prog(lt, t0, t0 + 0.6))
        al = (0.3 + 0.7 * lit) if z == 8 else 1.0
        gl = (0.55 * lit) if z == 8 else 0.4
        tile(c, g, lerp(cx, x, m), lerp(cy, 1060, m), 210, 250, z, col, alpha=al * prog(lt, t0, t0 + 0.25),
             scale=eback(prog(lt, t0, t0 + 0.5)) * (1 + 0.08 * lit * math.exp(-4 * max(0, lt - 3.6))), glow=gl)
    na = prog(lt, 2.1, 2.5) * (1 - prog(lt, 3.1, 3.5))
    if na > 0:
        c.save(); c.set_dash([12, 10]); rrect(c, 790 - 112, 1060 - 132, 224, 264, 26)
        c.set_line_width(3); c.set_source_rgba(*AMBER, 0.7 * na); c.stroke(); c.restore()
        txt(c, "almost none", 790, 1250, 36, FONT_B, AMBER, na)
    for k, (x, col) in enumerate(((290, WHITE), (540, WHITE), (790, AMBER))):
        ra = prog(lt, 3.6 + 0.25 * k, 3.9 + 0.25 * k)
        txt(c, f"#{k + 1}", x, 1270, 64, FONT_XB, col, ra)
        if k == 2:
            gtxt(g, "#3", x, 1270, 64, FONT_XB, AMBER, 0.5 * ra)
    txt(c, "most common elements in the universe", 540, 1380, 34, FONT_M, SOFT, prog(lt, 4.6, 5.0))
    caption(c, g, "The Big Bang made almost *none* of it.", lt, 0.1, 3.0, y=410, size=84)
    caption(c, g, "Yet today, *oxygen* is the third most common element in the universe.", lt, 3.0, 6.6, y=400, size=78)


# ------------------------------------------------------------------ S3 heavy stars, helium -> carbon
def s3(c, g, lt):
    zoom = eio(prog(lt, 3.6, 4.6))
    # Sun and a heavy star side by side
    sa = prog(lt, 0.2, 0.6) * (1 - zoom)
    if sa > 0:
        star(c, g, 250, 1120, 52 * eback(prog(lt, 0.2, 0.7)), lt, SUNC, seed=3, alpha=sa, glow=0.7)
        txt(c, "Sun", 250, 1250, 38, FONT_B, hexc('ffd27a'), sa * prog(lt, 0.6, 1.0))
    ga = prog(lt, 0.8, 1.2)
    if ga > 0:
        r0 = 235 * eback(prog(lt, 0.8, 1.8))
        r = lerp(r0, 1150, zoom)
        x, y = lerp(680, 540, zoom), lerp(1090, 1080, zoom)
        star(c, g, x, y, r, lt, BLUEST, seed=2, alpha=ga * (1 - prog(lt, 4.2, 4.7)), glow=0.6)
        pill(c, 540, 1470, "more than 8x the Sun's mass", 38, OXY_L, prog(lt, 1.8, 2.2) * (1 - zoom))
    ia = prog(lt, 4.1, 4.6)
    if ia > 0:
        interior(c, lt, ia)
        x0, y0 = NC
        if lt < 6.0:
            for k in range(3):
                ang = math.pi / 2 + k * TAU / 3
                p0 = (x0 + 440 * math.cos(ang), y0 + 400 * math.sin(ang))
                p1 = (x0 + 46 * math.cos(ang), y0 + 46 * math.sin(ang))
                x, y = approach(lt, 4.5, 6.0, p0, p1)
                nuc(c, g, HE[k], x, y, lt, alpha=ia)
                label(c, "helium-4", x, y + 105, HEL, prog(lt, 4.8, 5.1) * (1 - prog(lt, 5.6, 5.9)))
        else:
            nuc(c, g, C12, x0, y0, lt, scale=1 + 0.15 * math.exp(-7 * (lt - 6.0)), glow=0.5)
            flash(c, g, x0, y0, prog(lt, 6.0, 6.7), R=280)
            label(c, "carbon-12", x0, y0 + 175, WHITE, prog(lt, 6.2, 6.6), size=46)
    caption(c, g, "Most of it comes from *heavy stars,* more than eight times the mass of our Sun.",
            lt, 0.1, 3.8, y=390, size=74)
    caption(c, g, "Deep in their cores, *helium* fuses into carbon.", lt, 3.8, 7.4, y=410, size=84)


# ------------------------------------------------------------------ S4 carbon + helium -> oxygen, the rate
def s4(c, g, lt):
    x0, y0 = NC
    ia = 1 - prog(lt, 5.6, 6.2)
    if ia > 0:
        interior(c, lt + 7.4, ia)
        c.push_group(); g.push_group()
        if lt < 1.9:
            nuc(c, g, C12, x0, y0, lt, glow=0.45)
            label(c, "carbon-12", x0, y0 + 175, WHITE, 1 - prog(lt, 0.3, 0.6), size=46)
            x, y = approach(lt, 0.3, 1.9, (x0 - 520, y0 + 560), (x0 - 70, y0 + 70))
            nuc(c, g, HE[3], x, y, lt, alpha=prog(lt, 0.3, 0.6))
            label(c, "helium-4", x, y - 95, HEL, prog(lt, 0.6, 0.9) * (1 - prog(lt, 1.5, 1.8)))
        else:
            nuc(c, g, O16, x0, y0, lt, scale=1 + 0.15 * math.exp(-7 * (lt - 1.9)), glow=0.55)
            flash(c, g, x0, y0, prog(lt, 1.9, 2.6), R=320, col=OXY)
            if lt < 2.5:
                u = prog(lt, 1.9, 2.5)
                gx, gy = x0 + (120 + 700 * u) * 0.8, y0 - (120 + 700 * u) * 0.6
                glowdot(g, gx, gy, 40, ELECTRON, 1 - u)
            label(c, "oxygen-16", x0, y0 + 190, OXY, prog(lt, 2.2, 2.6), size=48)
            pill(c, 320, 1420, "8 protons", 40, PROTON, prog(lt, 2.9, 3.3))
            pill(c, 760, 1420, "8 neutrons", 40, NEUTRON, prog(lt, 3.3, 3.7))
        g.pop_group_to_source(); g.paint_with_alpha(ia)
        c.pop_group_to_source(); c.paint_with_alpha(ia)
    # 5.8-14: the rate decides carbon vs oxygen, and it is still uncertain
    ba = prog(lt, 5.9, 6.4)
    if ba > 0:
        px0, px1, py0, py1 = 120, 960, 740, 1500
        rrect(c, px0, py0, px1 - px0, py1 - py0, 24)
        c.set_source_rgba(*hexc('0b0f1f'), 0.8 * ba); c.fill_preserve()
        c.set_line_width(2); c.set_source_rgba(*OXY, 0.35 * ba); c.stroke()
        unc = eio(prog(lt, 10.0, 10.8))
        txt(c, "WHAT A STAR LEAVES BEHIND", 540, py0 + 56, 28, FONT_SB, SOFT, ba * (1 - unc), shadow=False)
        v = 0.5 + 0.36 * math.sin((lt - 6.4) * 1.5) * prog(lt, 6.6, 7.2)
        v = lerp(v, 0.5 + 0.2 * math.sin(lt * 7.0) * math.sin(lt * 2.3), unc)
        base = 1210
        for bx, col, lab, hgt in ((360, CARBON, "carbon", 120 + 230 * (1 - v)), (720, OXY, "oxygen", 120 + 230 * v)):
            hh = hgt * eio(prog(lt, 6.2, 6.9))
            if hh > 1:
                rrect(c, bx - 85, base - hh, 170, hh, 14)
                lg = cairo.LinearGradient(0, base - hh, 0, base)
                lg.add_color_stop_rgba(0, *lerpc(col, WHITE, 0.3), ba); lg.add_color_stop_rgba(1, *lerpc(col, (0, 0, 0), 0.35), ba)
                c.set_source(lg); c.fill()
                rrect(g, bx - 85, base - hh, 170, hh, 14); g.set_source_rgba(*col, 0.14 * ba); g.fill()
            txt(c, lab, bx, base + 56, 36, FONT_SB, col, ba, shadow=False)
        # the speed slider
        sx0, sx1, sy = 230, 850, 1385
        sla = prog(lt, 6.6, 7.0)
        c.move_to(sx0, sy); c.line_to(sx1, sy); c.set_line_width(8); c.set_line_cap(cairo.LINE_CAP_ROUND)
        c.set_source_rgba(1, 1, 1, 0.25 * sla); c.stroke()
        txt(c, "slow", sx0, sy + 54, 28, FONT_M, SOFT, sla, shadow=False)
        txt(c, "fast", sx1, sy + 54, 28, FONT_M, SOFT, sla, shadow=False)
        txt(c, "reaction speed", 540, sy + 54, 30, FONT_SB, WHITE, sla, shadow=False)
        if unc > 0:
            bx0, bx1 = lerp(sx0, sx1, 0.22), lerp(sx0, sx1, 0.78)
            rrect(c, bx0, sy - 26, bx1 - bx0, 52, 26)
            c.set_source_rgba(*AMBER, 0.22 * unc * ba); c.fill()
            rrect(g, bx0, sy - 26, bx1 - bx0, 52, 26); g.set_source_rgba(*AMBER, 0.25 * unc * ba); g.fill()
            qs = 1 + 0.06 * math.sin(lt * 5)
            txt(c, "?", 540, 1000, 150 * qs, FONT_XB, AMBER, unc * ba * prog(lt, 10.4, 10.8))
            gtxt(g, "?", 540, 1000, 150 * qs, FONT_XB, AMBER, 0.45 * unc * ba * prog(lt, 10.4, 10.8))
        kx = lerp(sx0, sx1, v)
        ball(c, kx, sy, 22, AMBER if unc > 0.5 else WHITE, sla)
        glowdot(g, kx, sy, 50, AMBER, 0.6 * sla)
        txt(c, "still uncertain", 540, 806, 38, FONT_B, AMBER, ba * prog(lt, 10.6, 11.0))
    caption(c, g, "Then carbon catches one more *helium* nucleus.", lt, 0.1, 2.8, y=410, size=84)
    caption(c, g, "Eight protons, eight neutrons. That's *oxygen.*", lt, 2.8, 5.8, y=410, size=84)
    caption(c, g, "How fast this happens decides how much carbon, and how much *oxygen,* the universe gets.",
            lt, 5.8, 9.8, y=390, size=70)
    caption(c, g, "And we still can't pin it down. Physicists call it the ^holy grail.^", lt, 9.8, 14.2, y=400, size=78)


# ------------------------------------------------------------------ S5 white dwarf vs supernova
_r = np.random.default_rng(501)
SN_N = 170
SN_ANG = _r.uniform(0, TAU, SN_N)
SN_SP = _r.uniform(0.55, 1.0, SN_N) * 760
SN_O = _r.random(SN_N) < 0.72
SN_W = _r.uniform(3.0, 5.5, SN_N)


def supernova(c, g, x, y, a, dim):
    if a < 0 or dim <= 0.01:
        return
    k = 1.6
    f = (1 - math.exp(-k * a)) / k
    f0 = (1 - math.exp(-k * max(0.0, a - 0.12))) / k
    al = dim * (1 - 0.6 * prog(a, 1.5, 3.5))
    c.set_line_cap(cairo.LINE_CAP_ROUND); g.set_line_cap(cairo.LINE_CAP_ROUND)
    for i in range(SN_N):
        dx, dy = math.cos(SN_ANG[i]), math.sin(SN_ANG[i])
        x1, y1 = x + dx * SN_SP[i] * f, y + dy * SN_SP[i] * f
        x0_, y0_ = x + dx * SN_SP[i] * f0, y + dy * SN_SP[i] * f0
        col = OXY if SN_O[i] else hexc('ffb36b')
        cc = lerpc(col, WHITE, 0.6 * (1 - prog(a, 0, 0.5)))
        c.move_to(x0_, y0_); c.line_to(x1, y1); c.set_line_width(SN_W[i]); c.set_source_rgba(*cc, al); c.stroke()
        g.move_to(x0_, y0_); g.line_to(x1, y1); g.set_line_width(SN_W[i] * 3); g.set_source_rgba(*col, 0.6 * al); g.stroke()


def s5(c, g, lt):
    # left: a Sun-like star swells, sheds its shell, leaves a white dwarf
    lx, ly = 290, 1060
    grow = eio(prog(lt, 0.6, 2.0))
    shed = eio(prog(lt, 2.0, 3.2))
    if shed < 1:
        r = lerp(lerp(85, 165, grow), 40, shed)
        cols = [lerp_hex(a, b, grow) for a, b in zip(SUNC, GIANT)]
        star(c, g, lx, ly, r, lt, cols, seed=3, alpha=prog(lt, 0.0, 0.4) * (1 - shed), glow=0.6)
    if 2.0 < lt:
        u = prog(lt, 2.0, 4.2)
        if u < 1:
            rr = lerp(160, 260, eo(u))
            c.new_path(); c.arc(lx, ly, rr, 0, TAU); c.set_line_width(22 * (1 - u) + 3)
            c.set_source_rgba(1, .6, .45, 0.4 * (1 - u)); c.stroke()
        wa = prog(lt, 2.4, 3.0)
        star(c, g, lx, ly, 40, lt, WDWARF, seed=3, alpha=wa, glow=0.5)
        txt(c, "white dwarf", lx, ly + 170, 38, FONT_B, hexc('cfe0ff'), prog(lt, 2.8, 3.2))
        padlock(c, lx, ly + 245, 1.1, OXY_L, prog(lt, 3.2, 3.6))
        txt(c, "oxygen stays inside", lx, ly + 330, 30, FONT_M, SOFT, prog(lt, 3.4, 3.8))
    # right: a heavy star explodes
    rx, ry = 790, 1060
    ha = prog(lt, 0.6, 1.0)
    if ha > 0 and lt < 5.9:
        pulse = 1 + 0.04 * math.sin(lt * 7) + 0.3 * prog(lt, 5.1, 5.9) ** 2
        star(c, g, rx, ry, 120 * pulse * eback(prog(lt, 0.6, 1.2)), lt, BLUEST, seed=2, alpha=ha, glow=0.7)
        txt(c, "heavy star", rx, ry + 200, 38, FONT_B, OXY_L, prog(lt, 1.0, 1.4) * (1 - prog(lt, 5.4, 5.8)))
    if lt >= 5.9:
        a = lt - 5.9
        flash(c, g, rx, ry, prog(lt, 5.9, 6.7), R=420, col=(0.85, 0.92, 1))
        supernova(c, g, rx, ry, a, 1.0)
        txt(c, "supernova", rx, ry + 200, 42, FONT_XB, OXY, prog(lt, 6.3, 6.7))
        gtxt(g, "supernova", rx, ry + 200, 42, FONT_XB, OXY, 0.35 * prog(lt, 6.3, 6.7))
    caption(c, g, "Stars like our Sun make some too, but keep it locked inside a *white dwarf.*",
            lt, 0.1, 4.6, y=390, size=74)
    caption(c, g, "Heavy stars *explode* instead, blasting their *oxygen* into space.", lt, 4.6, 9.2, y=400, size=80)


# ------------------------------------------------------------------ S6 Cassiopeia A
_r = np.random.default_rng(601)
KN = 190
K_ANG = _r.uniform(0, TAU, KN)
K_R = np.clip(_r.normal(1.0, 0.11, KN), 0.62, 1.3)
K_SZ = _r.uniform(5, 17, KN)
K_O = _r.random(KN) < 0.62
K_ST = _r.uniform(0.2, 1.6, KN)
K_PH = _r.uniform(0, TAU, KN)
WARM = [hexc('ff8a5c'), hexc('ffc46b'), hexc('ff6f91')]
K_WC = [WARM[i % 3] for i in range(KN)]
O_TAGS = [i for i in range(KN) if K_O[i] and 0.95 < K_R[i] < 1.15][:7]


def s6(c, g, lt):
    cx, cy, R = 540, 1060, 262
    exp_ = 1 + 0.012 * lt
    ra = prog(lt, 0.2, 1.0)
    oa = eio(prog(lt, 6.8, 7.8))
    # diffuse shell
    if ra > 0:
        p = cairo.RadialGradient(cx, cy, R * 0.55 * exp_, cx, cy, R * 1.25 * exp_)
        p.add_color_stop_rgba(0, *hexc('3a4a8a'), 0)
        p.add_color_stop_rgba(0.55, *lerpc(hexc('8a5a9a'), OXY, oa), 0.28 * ra)
        p.add_color_stop_rgba(1, *hexc('3a4a8a'), 0)
        c.set_source(p); c.arc(cx, cy, R * 1.25 * exp_, 0, TAU); c.fill()
        glowdot(g, cx, cy, R * 1.3, lerpc(hexc('9a6aa8'), OXY, oa), 0.18 * ra)
    for i in range(KN):
        a = prog(lt, K_ST[i], K_ST[i] + 0.6)
        if a <= 0:
            continue
        rr = R * K_R[i] * exp_
        x, y = cx + rr * math.cos(K_ANG[i]), cy + rr * math.sin(K_ANG[i])
        col = lerpc(K_WC[i], OXY, oa) if K_O[i] else K_WC[i]
        al = a * (0.75 + 0.25 * math.sin(lt * 2 + K_PH[i])) * (1 - 0.55 * oa * (not K_O[i]))
        ball(c, x, y, K_SZ[i] * 0.55, lerpc(col, WHITE, 0.25), al)
        glowdot(g, x, y, K_SZ[i] * 2.2, col, 0.55 * al * (1 + 0.6 * oa * K_O[i]))
    # the neutron star left behind
    glowdot(c, cx + 20, cy + 10, 16, WHITE, 0.9 * ra)
    glowdot(g, cx + 20, cy + 10, 40, (0.8, 0.9, 1), 0.6 * ra)
    # oxygen tags
    for j, i in enumerate(O_TAGS):
        ta = prog(lt, 7.6 + 0.12 * j, 7.9 + 0.12 * j)
        if ta > 0:
            rr = R * K_R[i] * exp_
            x, y = cx + rr * math.cos(K_ANG[i]), cy + rr * math.sin(K_ANG[i])
            txt(c, "O", x, y - 24, 42, FONT_XB, WHITE, ta)
            gtxt(g, "O", x, y - 24, 42, FONT_XB, OXY, 0.6 * ta)
    # outward arrows
    aa = prog(lt, 8.6, 9.0)
    if aa > 0:
        for k in range(8):
            ang = k * TAU / 8 + math.pi / 8
            u = ((lt - 8.6) * 0.8 + k * 0.13) % 1.0
            r0 = R * 1.16 + 45 * u
            x0, y0 = cx + r0 * math.cos(ang), cy + r0 * math.sin(ang)
            x1, y1 = cx + (r0 + 58) * math.cos(ang), cy + (r0 + 58) * math.sin(ang)
            al = aa * math.sin(math.pi * u)
            c.move_to(x0, y0); c.line_to(x1, y1); c.set_line_width(6); c.set_line_cap(cairo.LINE_CAP_ROUND)
            c.set_source_rgba(*OXY_L, al); c.stroke()
            hx, hy = math.cos(ang), math.sin(ang)
            c.move_to(x1 + hx * 14, y1 + hy * 14)
            c.line_to(x1 - hy * 13 - hx * 6, y1 + hx * 13 - hy * 6)
            c.line_to(x1 + hy * 13 - hx * 6, y1 - hx * 13 - hy * 6); c.close_path()
            c.set_source_rgba(*OXY_L, al); c.fill()
    na = prog(lt, 1.8, 2.3)
    txt(c, "Cassiopeia A", 540, 1478, 48, FONT_XB, WHITE, na)
    pill(c, 540, 1536, "its light reached Earth ~1680", 30, AMBER, prog(lt, 3.4, 3.8) * (1 - prog(lt, 6.6, 7.0)))
    pill(c, 540, 1536, "oxygen-rich, thousands of km/s", 30, OXY, prog(lt, 7.0, 7.4))
    caption(c, g, "How do we know?", lt, 0.1, 1.6, y=430, size=100)
    caption(c, g, "Look at *Cassiopeia A,* the wreck of a star whose light reached Earth around 1680.",
            lt, 1.6, 6.6, y=390, size=72)
    caption(c, g, "Its debris is rich in *oxygen,* still racing outward at thousands of kilometers per second.",
            lt, 6.6, 11.8, y=390, size=70)


# ------------------------------------------------------------------ S7 new stars and planets, crust and body
_r = np.random.default_rng(71)
DISK_N = 110
D_R0 = _r.uniform(300, 750, DISK_N)
D_A0 = _r.uniform(0, TAU, DISK_N)
D_R1 = _r.uniform(90, 400, DISK_N)
D_ST = _r.uniform(0, 0.6, DISK_N)
PLANETS = [(150, 1.3, 9, hexc('c9b8a0'), 1.4), (240, 0.9, 13, hexc('e0b070'), 1.7), (330, 0.65, 15, EARTHC, 2.0)]
_r2 = np.random.default_rng(73)
CONT = [(_r2.uniform(-0.7, 0.7), _r2.uniform(-0.7, 0.7), _r2.uniform(0.15, 0.32)) for _ in range(9)]


def earth(c, g, x, y, r, a, lt):
    if a <= 0.01:
        return
    glowdot(g, x, y, r * 1.5, EARTHC, 0.5 * a)
    ball(c, x, y, r, EARTHC, a)
    c.save(); c.arc(x, y, r, 0, TAU); c.clip()
    for bx, by, br in CONT:
        xx = x + (bx + 0.05 * math.sin(lt * 0.3)) * r
        p = cairo.RadialGradient(xx, y + by * r, 0, xx, y + by * r, br * r)
        p.add_color_stop_rgba(0, *LAND, 0.75 * a); p.add_color_stop_rgba(0.7, *LAND, 0.55 * a); p.add_color_stop_rgba(1, *LAND, 0)
        c.set_source(p); c.paint()
    p = cairo.RadialGradient(x - 0.35 * r, y - 0.4 * r, r * 0.1, x, y, r)
    p.add_color_stop_rgba(0, 0, 0, 0, 0); p.add_color_stop_rgba(1, 0, 0, 0.05, 0.55 * a)
    c.set_source(p); c.paint()
    c.restore()


def s7(c, g, lt):
    cx, cy = 540, 1080
    sa = 1 - prog(lt, 2.9, 3.4)
    if sa > 0:
        star(c, g, cx, cy, 46 * eback(prog(lt, 0.5, 1.0)), lt, SUNC, seed=3, alpha=sa * prog(lt, 0.5, 0.8), glow=0.8)
        for i in range(DISK_N):
            u = eio(prog(lt, D_ST[i], D_ST[i] + 1.6))
            r = lerp(D_R0[i], D_R1[i], u)
            a_ = D_A0[i] + 0.8 * u + lt * 0.35 * (300 / r) ** 1.5 * 0.4
            x, y = cx + r * math.cos(a_), cy + r * math.sin(a_) * lerp(0.9, 0.32, u)
            c.arc(x, y, 4.2, 0, TAU); c.set_source_rgba(*OXY, 0.85 * sa); c.fill()
            g.arc(x, y, 10, 0, TAU); g.set_source_rgba(*OXY, 0.3 * sa); g.fill()
        for R, w, rad, col, t0 in PLANETS:
            pa = prog(lt, t0, t0 + 0.3) * sa
            if pa > 0:
                c.save(); c.translate(cx, cy); c.scale(1, 0.32); c.arc(0, 0, R, 0, TAU); c.restore()
                c.set_line_width(1.5); c.set_source_rgba(1, 1, 1, 0.18 * pa); c.stroke()
                ang = lt * w + R
                ball(c, cx + R * math.cos(ang), cy + 0.32 * R * math.sin(ang), rad * eback(prog(lt, t0, t0 + 0.4)), col, pa)
    ba = prog(lt, 3.1, 3.5)
    if ba > 0:
        ex, ey = 290, 1060
        earth(c, g, ex, ey, 140 * eback(prog(lt, 3.1, 3.6)), ba, lt)
        f1 = 0.46 * eio(prog(lt, 3.6, 4.6))
        donut(c, g, ex, ey, 190, f1, OXY, ba, w=26)
        txt(c, f"{int(round(f1 * 100))}%", ex, 1335, 68, FONT_XB, WHITE, ba)
        txt(c, "of Earth's crust", ex, 1395, 32, FONT_M, SOFT, prog(lt, 3.8, 4.2))
        px = 790
        pa2 = prog(lt, 4.6, 5.0)
        person(c, g, px, ey, 300, SKIN, 0.85 * pa2, glow=0.25)
        f2 = 0.65 * eio(prog(lt, 5.0, 6.0))
        if pa2 > 0:
            donut(c, g, px, ey, 190, f2, OXY, pa2, w=26)
            txt(c, f"{int(round(f2 * 100))}%", px, 1335, 68, FONT_XB, WHITE, pa2)
            txt(c, "of your body", px, 1395, 32, FONT_M, SOFT, prog(lt, 5.2, 5.6))
        txt(c, "by weight", 540, 1480, 34, FONT_SB, OXY_L, prog(lt, 6.2, 6.6))
    caption(c, g, "Blasts like that seeded new stars and planets with *oxygen.*", lt, 0.1, 3.0, y=400, size=80)
    caption(c, g, "Today, it's almost *half* of Earth's crust, and about *two thirds* of your body, by weight.",
            lt, 3.0, 8.2, y=390, size=70)


# ------------------------------------------------------------------ S8 microbes fill the air, every breath
_r = np.random.default_rng(801)
CYANO = [(_r.uniform(150, 930), _r.uniform(1310, 1430), _r.uniform(0, TAU), _r.integers(3, 6)) for _ in range(9)]
BUBBLES = [(_r.uniform(170, 910), _r.uniform(0.6, 5.0), _r.uniform(0, TAU), _r.uniform(0.75, 1.1)) for _ in range(30)]
SKYO2 = [(_r.uniform(130, 950), _r.uniform(780, 1180), _r.uniform(0, TAU), _r.uniform(1.0, 5.2)) for _ in range(34)]
PX0, PY0, PW, PH = 90, 720, 900, 760
SEA = 1250


def cell(c, g, x, y, ang, a):
    c.save(); c.translate(x, y); c.rotate(ang)
    rrect(c, -20, -12, 40, 24, 12)
    c.set_source_rgba(*hexc('3fbf6a'), 0.95 * a); c.fill_preserve()
    c.set_line_width(2.5); c.set_source_rgba(*hexc('a8ffb8'), 0.8 * a); c.stroke()
    c.restore()
    glowdot(g, x, y, 34, hexc('4dff88'), 0.35 * a)


def s8(c, g, lt):
    pa = prog(lt, 0.0, 0.4) * (1 - prog(lt, 5.4, 5.9))
    if pa > 0:
        c.push_group(); g.push_group()
        c.save(); rrect(c, PX0, PY0, PW, PH, 36); c.clip()
        g.save(); rrect(g, PX0, PY0, PW, PH, 36); g.clip()
        ox = eio(prog(lt, 1.0, 5.0))
        lg = cairo.LinearGradient(0, PY0, 0, SEA)
        lg.add_color_stop_rgba(0, *lerpc(hexc('4a2a1c'), hexc('1d4fae'), ox), 1)
        lg.add_color_stop_rgba(1, *lerpc(hexc('b06a3a'), hexc('7fb8ff'), ox), 1)
        c.set_source(lg); c.paint()
        lg = cairo.LinearGradient(0, SEA, 0, PY0 + PH)
        lg.add_color_stop_rgba(0, *hexc('1f6b7a'), 1); lg.add_color_stop_rgba(1, *hexc('082a3a'), 1)
        c.set_source(lg); c.rectangle(PX0, SEA, PW, PH); c.fill()
        for k in range(3):
            yy = SEA + 4 + k * 9
            c.move_to(PX0, yy)
            for xx in range(PX0, PX0 + PW + 20, 20):
                c.line_to(xx, yy + 3 * math.sin(xx * 0.05 + lt * 2 + k))
            c.set_line_width(2); c.set_source_rgba(1, 1, 1, 0.18 - 0.05 * k); c.stroke()
        # microbes splitting water, oxygen bubbles up into the air
        for x, y, ph, n in CYANO:
            for j in range(n):
                cell(c, g, x + (j - n / 2) * 38 * math.cos(ph * 0.3), y + 10 * math.sin(lt * 1.5 + ph + j * 0.7),
                     0.3 * math.sin(lt + ph + j), prog(lt, 0.3, 0.8))
        for x, t0, ph, s in BUBBLES:
            u = (lt - t0) / 2.4
            if 0 < u < 1:
                y = lerp(1420, SEA - 40, eio(min(1.0, u * 1.3)))
                if u > 0.77:
                    y = lerp(SEA - 40, 820, eio((u - 0.77) / 0.23))
                a = math.sin(math.pi * u) ** 0.5
                o2(c, g, x + 14 * math.sin(lt * 3 + ph), y, ph + lt, s, a, glow=0.6)
        for x, y, ph, t0 in SKYO2:
            a = prog(lt, t0, t0 + 0.6)
            if a > 0:
                o2(c, g, x + 10 * math.sin(lt * 0.7 + ph), y + 8 * math.cos(lt * 0.6 + ph), ph + lt * 0.4, 0.75, 0.8 * a, glow=0.35)
        c.restore(); g.restore()
        rrect(c, PX0, PY0, PW, PH, 36); c.set_line_width(3); c.set_source_rgba(1, 1, 1, 0.25); c.stroke()
        g.pop_group_to_source(); g.paint_with_alpha(pa)
        c.pop_group_to_source(); c.paint_with_alpha(pa)
        pill(c, 540, 790, "2.4 billion years ago", 38, AMBER, pa * prog(lt, 0.5, 0.9))
        txt(c, "microbes split water and release oxygen", 540, 1530, 30, FONT_M, SOFT, pa * prog(lt, 1.2, 1.6))
    # every breath is stardust
    qa = prog(lt, 5.6, 6.1)
    if qa > 0:
        person(c, g, 540, 1120, 520, SKIN, 0.9 * qa, glow=0.25)
        breath_in(c, g, lt, 540, 1120, 520, 5.6, stars=1.0)
    caption(c, g, "But it only built up in the air about *2.4 billion years ago,* when tiny microbes began splitting water.",
            lt, 0.1, 5.6, y=380, size=66)
    caption(c, g, "So every breath is *stardust,* set free by ~life.~", lt, 5.6, 9.2, y=410, size=86)


# ------------------------------------------------------------------ S9 outro
def s9(c, g, lt):
    caption(c, g, "Next: *iron*", lt, 0.0, 5.6, y=430, size=104, fout=0.01)
    ta = prog(lt, 0.2, 0.5)
    tile(c, g, 540, 900, 300, 350, 26, IRON, alpha=ta, scale=eback(prog(lt, 0.2, 0.7)), glow=0.45 + 0.15 * math.sin(lt * 4))
    follow_block(c, g, lt, 0.7)


core.SCENES = [(0.0, 6.6, s1), (6.2, 12.8, s2), (12.4, 19.8, s3), (19.4, 33.6, s4), (33.2, 42.4, s5),
               (42.0, 53.8, s6), (53.4, 61.6, s7), (61.2, 70.4, s8), (70.0, TOTAL, s9)]

import json
_nj = os.path.join(HERE, 'narration.json')
if os.path.exists(_nj) and os.environ.get('NO_NARRATION') != '1':
    _n = json.load(open(_nj))
    _old, _new = _n['old'], _n['new']
    core.TIMEMAP = lambda T: float(np.interp(T, _new, _old))
    core.OUT_TOTAL = _n['total']

if __name__ == '__main__':
    core.main()
