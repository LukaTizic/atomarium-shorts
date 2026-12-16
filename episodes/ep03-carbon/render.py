#!/usr/bin/env python3
"""Episode 3: How Carbon Was Born (1080x1920, 30 fps)."""
import sys, os, math
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', '..', 'engine'))
import numpy as np
import cairocffi as cairo
import core
from core import *  # noqa: F401,F403

core.TOTAL = 72.9
core.TAG = "HOW EVERY ELEMENT WAS BORN  ·  EP. 03"
TOTAL = core.TOTAL

core.ELEM.update({3: ('Li', 'Lithium'), 4: ('Be', 'Beryllium')})

CARBON = hexc('d7dde8')
CARB_D = hexc('8a94a8')
OXY = hexc('6fb8ff')
HYD = ELECTRON
HEL = AMBER
PENCIL_Y = hexc('f2b134')
PENCIL_D = hexc('c9801a')
WOOD = hexc('ecc896')
GRAPH = hexc('4a505c')
DIAM_L = hexc('f0fcff')
DIAM_M = hexc('a6e6ff')
DIAM_D = hexc('3f86c4')
EARTHC = hexc('3d8bff')
NC = (540, 1080)


# ------------------------------------------------------------------ icons
def sparkle(c, g, x, y, s, a, col=(1, 1, 0.95)):
    if a <= 0.01 or s <= 0.5:
        return
    c.save(); c.translate(x, y)
    c.move_to(0, -s); c.line_to(s * 0.16, 0); c.line_to(0, s); c.line_to(-s * 0.16, 0); c.close_path()
    c.move_to(-s, 0); c.line_to(0, s * 0.16); c.line_to(s, 0); c.line_to(0, -s * 0.16); c.close_path()
    c.set_source_rgba(*col, a); c.fill(); c.restore()
    glowdot(g, x, y, s * 2.2, (0.85, 0.92, 1), 0.7 * a)


def pencil(c, g, cx, cy, L, ang, alpha):
    """Pencil along its own +x axis, tip at +L/2, rotated by ang (radians)."""
    if alpha <= 0.01:
        return
    w = L * 0.13
    c.save(); c.translate(cx, cy); c.rotate(ang)
    x0 = -L / 2
    xb = L / 2 - L * 0.2
    xt = L / 2 - L * 0.065
    rrect(c, x0, -w / 2, L * 0.11, w, w * 0.3)
    c.set_source_rgba(*hexc('ff8fa3'), alpha); c.fill()
    lg = cairo.LinearGradient(0, -w / 2, 0, w / 2)
    lg.add_color_stop_rgba(0, *hexc('e9edf5'), alpha); lg.add_color_stop_rgba(0.5, *hexc('9aa3b5'), alpha)
    lg.add_color_stop_rgba(1, *hexc('d5dae5'), alpha)
    c.rectangle(x0 + L * 0.09, -w / 2, L * 0.075, w); c.set_source(lg); c.fill()
    for k, col in enumerate((hexc('ffd36b'), PENCIL_Y, PENCIL_D)):
        c.rectangle(x0 + L * 0.163, -w / 2 + k * w / 3, xb - (x0 + L * 0.163), w / 3 + 0.5)
        c.set_source_rgba(*col, alpha); c.fill()
    c.move_to(xb, -w / 2); c.line_to(xt, -w * 0.17); c.line_to(xt, w * 0.17); c.line_to(xb, w / 2); c.close_path()
    c.set_source_rgba(*WOOD, alpha); c.fill()
    c.move_to(xt, -w * 0.17); c.line_to(L / 2, 0); c.line_to(xt, w * 0.17); c.close_path()
    c.set_source_rgba(*GRAPH, alpha); c.fill()
    c.restore()


def diamond(c, g, cx, cy, s, alpha, t):
    if alpha <= 0.01 or s <= 1:
        return
    top, gir, bot = cy - s * 0.5, cy - s * 0.12, cy + s * 0.9
    tw = s * 0.55
    glowdot(g, cx, cy, s * 2.2, DIAM_M, 0.45 * alpha)
    c.move_to(cx - tw, top); c.line_to(cx + tw, top); c.line_to(cx + s, gir); c.line_to(cx - s, gir); c.close_path()
    lg = cairo.LinearGradient(cx - s, top, cx + s, gir)
    lg.add_color_stop_rgba(0, *DIAM_L, alpha); lg.add_color_stop_rgba(0.5, *DIAM_M, alpha)
    lg.add_color_stop_rgba(1, *DIAM_L, alpha)
    c.set_source(lg); c.fill()
    c.move_to(cx - s, gir); c.line_to(cx + s, gir); c.line_to(cx, bot); c.close_path()
    lg = cairo.LinearGradient(cx - s, gir, cx + s, bot)
    lg.add_color_stop_rgba(0, *DIAM_M, alpha); lg.add_color_stop_rgba(0.55, *DIAM_D, alpha)
    lg.add_color_stop_rgba(1, *DIAM_M, alpha)
    c.set_source(lg); c.fill()
    c.set_line_width(max(1.5, s * 0.025)); c.set_source_rgba(1, 1, 1, 0.75 * alpha)
    for fx in (-tw, -tw * 0.35, tw * 0.35, tw):
        c.move_to(cx + fx, top); c.line_to(cx + fx * 1.45 if abs(fx) < tw else cx + fx * 1.82, gir)
    for fx in (-s, -s * 0.5, 0, s * 0.5, s):
        c.move_to(cx + fx, gir); c.line_to(cx, bot)
    c.stroke()
    c.move_to(cx - tw, top); c.line_to(cx + tw, top); c.line_to(cx + s, gir); c.line_to(cx, bot)
    c.line_to(cx - s, gir); c.close_path(); c.set_line_width(max(2, s * 0.035)); c.stroke()
    tw_ = max(0.0, math.sin(t * 2.7)) ** 4
    sparkle(c, g, cx + s * 0.45, top + s * 0.05, s * 0.35 * tw_, alpha)


def person(c, g, cx, cy, h, col, alpha, glow=0.4):
    if alpha <= 0.01:
        return
    y0 = cy - h / 2
    lg = cairo.LinearGradient(0, y0, 0, y0 + h)
    lg.add_color_stop_rgba(0, *lerpc(col, WHITE, 0.45), alpha); lg.add_color_stop_rgba(1, *col, alpha)
    for ctx, a in ((c, 1.0), (g, glow)):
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


# ------------------------------------------------------------------ S1 hook
ICON_X = [230, 540, 850]
ICON_X2 = [300, 540, 780]


def s1(c, g, lt):
    m = eio(prog(lt, 2.2, 2.9))
    for k in range(3):
        a = prog(lt, 0.15 + 0.45 * k, 0.4 + 0.45 * k)
        s = eback(prog(lt, 0.15 + 0.45 * k, 0.55 + 0.45 * k)) * lerp(1.0, 0.5, m)
        x = lerp(ICON_X[k], ICON_X2[k], m)
        y = lerp(1100, 800, m)
        if k == 0:
            pencil(c, g, x, y, 430 * s, -math.radians(58) + 0.04 * math.sin(lt * 1.3), a)
        elif k == 1:
            diamond(c, g, x, y - 20 * s, 125 * s, a, lt)
        else:
            person(c, g, x, y, 400 * s, hexc('ffcf9e'), a, glow=0.25)
    # carbon tile, links from the icons
    ta = prog(lt, 2.4, 2.7)
    tx = lerp(540, 330, eio(prog(lt, 3.9, 4.6)))
    ty = 1180
    la = eo(prog(lt, 2.6, 3.3))
    if la > 0:
        for k in range(3):
            x0, y0 = ICON_X2[k], 905
            x1, y1 = tx + (k - 1) * 60, ty - 160
            c.move_to(x0, y0); c.line_to(lerp(x0, x1, la), lerp(y0, y1, la))
            c.set_line_width(3); c.set_dash([10, 10], -lt * 30)
            c.set_source_rgba(*CARBON, 0.45 * (1 - 0.75 * prog(lt, 4.0, 4.6))); c.stroke(); c.set_dash([])
    tile(c, g, tx, ty, 260, 310, 6, CARBON, alpha=ta, scale=eback(prog(lt, 2.4, 2.85)),
         glow=0.45 + 0.15 * math.sin(lt * 4))
    da = prog(lt, 4.1, 4.5)
    if da > 0:
        fr = 0.18 * eio(prog(lt, 4.3, 5.2))
        donut(c, g, 770, ty, 130, fr, CARBON, da)
        txt(c, f"{int(round(fr * 100))}%", 770, ty + 26, 76, FONT_XB, WHITE, da)
        txt(c, "of your body weight", 770, ty + 210, 32, FONT_M, SOFT, prog(lt, 4.6, 5.0))
    caption(c, g, "Your pencil, a diamond, and *you.*", lt, -0.6, 2.2, y=430, size=92)
    caption(c, g, "All built on *carbon.* You're about 18% carbon, by weight.", lt, 2.2, 6.4, y=400, size=78)


# ------------------------------------------------------------------ S2 Big Bang
_r = np.random.default_rng(31)
BB_N = 220
BB_ANG = _r.uniform(0, TAU, BB_N)
BB_SP = _r.uniform(250, 900, BB_N)
BB_H = _r.random(BB_N) < 0.75
BB_SZ = _r.uniform(2.0, 4.5, BB_N)


def s2(c, g, lt):
    cool = eio(prog(lt, 3.2, 5.8))
    cx, cy = 540, 1080
    hot = lerpc((1, .62, .3), (0.25, 0.35, 0.8), cool)
    p = cairo.RadialGradient(cx, cy, 0, cx, cy, 900)
    p.add_color_stop_rgba(0, *hot, 0.5 * prog(lt, 0.1, 0.5) * (1 - 0.55 * cool))
    p.add_color_stop_rgba(1, *hot, 0)
    c.set_source(p); c.paint()
    u = prog(lt, 0.15, 1.3)
    flash(c, g, cx, cy, u, R=420, col=(1, .95, .85))
    k = 1.4
    a = max(0.0, lt - 0.15)
    d = BB_SP * (1 - np.exp(-k * a)) / k
    pa = prog(lt, 0.15, 0.4) * (1 - 0.5 * cool)
    if pa > 0:
        xs, ys = cx + np.cos(BB_ANG) * d, cy + np.sin(BB_ANG) * d
        for i in range(BB_N):
            col = HYD if BB_H[i] else HEL
            c.arc(xs[i], ys[i], BB_SZ[i], 0, TAU); c.set_source_rgba(*col, 0.8 * pa); c.fill()
    for z, x, col, t0, al in ((1, 290, HYD, 0.9, 1.0), (2, 540, HEL, 1.2, 1.0), (6, 790, CARBON, 1.8, 0.3)):
        m = eo(prog(lt, t0, t0 + 0.6))
        tile(c, g, lerp(cx, x, m), lerp(cy, 1100, m), 210, 250, z, col, alpha=al * prog(lt, t0, t0 + 0.25),
             scale=eback(prog(lt, t0, t0 + 0.5)), glow=0.4 if z != 6 else 0.0)
    na = prog(lt, 2.1, 2.5)
    if na > 0:
        c.save(); c.set_dash([12, 10]); rrect(c, 790 - 112, 1100 - 132, 224, 264, 26)
        c.set_line_width(3); c.set_source_rgba(*AMBER, 0.7 * na); c.stroke(); c.restore()
        txt(c, "almost none", 790, 1290, 36, FONT_B, AMBER, na)
    txt(c, "fusion stopped after about 20 minutes", 540, 1420, 34, FONT_M, SOFT, prog(lt, 3.8, 4.3))
    caption(c, g, "But the Big Bang made almost *none* of it.", lt, 0.1, 3.0, y=410, size=84)
    caption(c, g, "It made hydrogen and helium, then cooled too fast.", lt, 3.0, 6.4, y=410, size=82)


# ------------------------------------------------------------------ S3 red giant
def s3(c, g, lt):
    u = eio(prog(lt, 0.4, 3.0))
    r = lerp(140, 300, u)
    cols = [lerp_hex(a, b, u) for a, b in zip(SUNC, GIANT)]
    sa = prog(lt, 0.0, 0.4)
    cx, cy = 540, 1110
    star(c, g, cx, cy, r, lt, cols, seed=2, alpha=sa, glow=0.55)
    la = prog(lt, 2.5, 2.9) * (1 - prog(lt, 3.6, 4.0))
    txt(c, "red giant", cx, cy + r + 80, 40, FONT_B, hexc('ff9a5c'), la)
    ca = prog(lt, 3.7, 4.3)
    if ca > 0:
        heat = eio(prog(lt, 3.9, 6.2))
        hc = lerpc((1, .75, .35), (0.8, 0.9, 1), heat)
        rr = 62 + 6 * math.sin(lt * 7)
        glowdot(g, cx, cy, 170, hc, 0.6 * ca * (0.5 + 0.5 * heat))
        glowdot(c, cx, cy, rr * 1.6, hc, 0.45 * ca)
        c.arc(cx, cy, rr * 0.7, 0, TAU); c.set_source_rgba(*lerpc(hc, WHITE, 0.5), 0.9 * ca); c.fill()
        c.save(); c.set_dash([10, 9], lt * 12); c.arc(cx, cy, rr * 1.5, 0, TAU)
        c.set_line_width(3.5); c.set_source_rgba(1, 1, 1, 0.75 * ca); c.stroke(); c.restore()
        lx0, ly0 = cx + rr * 1.06, cy - rr * 1.06
        lw = eo(prog(lt, 4.0, 4.5))
        c.move_to(lx0, ly0); c.line_to(lerp(lx0, 880, lw), lerp(ly0, cy - 330, lw)); c.set_line_width(3)
        c.set_source_rgba(1, 1, 1, 0.8 * ca); c.stroke()
        txt(c, "core", 892, cy - 320, 38, FONT_B, WHITE, prog(lt, 4.3, 4.6), align='l')
        v = int(round(100 * heat))
        pill(c, cx, 1490, f"{v} million degrees", 40, lerpc(AMBER, (0.8, 0.9, 1), heat), ca)
    caption(c, g, "Carbon had to wait for aging stars, called *red giants.*", lt, 0.1, 3.6, y=400, size=80)
    caption(c, g, "Their cores heat up to *100 million degrees.*", lt, 3.6, 7.1, y=410, size=84)


# ------------------------------------------------------------------ S4 triple-alpha
HE = [Nucleus(2, 2, 30, seed=s) for s in (41, 42, 43, 44, 45, 46)]
BE8 = Nucleus(4, 4, 30, seed=48)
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


def s4(c, g, lt):
    interior(c, lt + 12, 1.0)
    x0, y0 = NC
    # --- two helium nuclei fuse into beryllium-8 (0.3-1.6), it falls apart (3.9)
    if lt < 1.6:
        for k, sx in enumerate((-1, 1)):
            x, y = approach(lt, 0.2, 1.6, (x0 + sx * 400, y0), (x0 + sx * 50, y0))
            nuc(c, g, HE[k], x, y, lt, alpha=prog(lt, 0.0, 0.3))
            label(c, "helium-4", x, y + 105, HEL, prog(lt, 0.3, 0.6) * (1 - prog(lt, 1.3, 1.6)))
    elif lt < 3.9:
        j = 3 * prog(lt, 3.0, 3.9) ** 2
        jx, jy = j * math.sin(lt * 61), j * math.cos(lt * 53)
        nuc(c, g, BE8, x0 + jx, y0 + jy, lt, scale=1 + 0.12 * math.exp(-8 * (lt - 1.6)))
        flash(c, g, x0, y0, prog(lt, 1.6, 2.2), R=240)
        label(c, "beryllium-8", x0, y0 + 150, WHITE, prog(lt, 1.8, 2.1) * (1 - prog(lt, 3.6, 3.9)))
    elif lt < 5.6:
        m = eo(prog(lt, 3.9, 4.8))
        for k, sx in enumerate((-1, 1)):
            nuc(c, g, HE[k], x0 + sx * lerp(40, 300, m), y0 + sx * 20 * m, lt)
        flash(c, g, x0, y0, prog(lt, 3.9, 4.3), R=150, col=(1, .7, .5))
    # lifetime readout
    ra = prog(lt, 3.2, 3.6) * (1 - prog(lt, 5.4, 5.8))
    pill(c, x0, 1440, "lasts < 0.0000000000000001 s", 36, AMBER, ra)
    # --- again, and a third helium hits it in time (5.6-7.6)
    if 5.6 <= lt < 6.4:
        for k, sx in enumerate((-1, 1)):
            x, y = approach(lt, 5.6, 6.4, (x0 + sx * 300, y0 + sx * 20), (x0 + sx * 40, y0))
            nuc(c, g, HE[k], x, y, lt)
    if 6.4 <= lt < 7.6:
        nuc(c, g, BE8, x0, y0, lt, scale=1 + 0.12 * math.exp(-8 * (lt - 6.4)))
        flash(c, g, x0, y0, prog(lt, 6.4, 6.9), R=200)
    if 6.0 <= lt < 7.6:
        x, y = approach(lt, 6.0, 7.6, (x0 + 340, y0 + 520), (x0 + 60, y0 + 60))
        nuc(c, g, HE[2], x, y, lt, alpha=prog(lt, 6.0, 6.3))
        label(c, "third helium-4", x, y - 95, HEL, prog(lt, 6.4, 6.7) * (1 - prog(lt, 7.1, 7.4)))
    # --- carbon-12 (7.6-12.0), equation (9.4-12.0)
    eq = eio(prog(lt, 9.4, 10.2)) * (1 - eio(prog(lt, 12.0, 12.6)))
    if 7.6 <= lt < 13.8:
        cx = lerp(x0, 820, eq); cy = y0
        sc = lerp(1.0, 0.75, eq) * (1 + 0.15 * math.exp(-7 * (lt - 7.6)))
        nuc(c, g, C12, cx, cy, lt, scale=sc, glow=0.5)
        flash(c, g, x0, y0, prog(lt, 7.6, 8.3), R=260)
        if lt < 8.4:
            for k in range(3):
                u = prog(lt, 7.6, 8.4)
                ang = -0.4 + k * 2.1
                d = 120 + 700 * u
                gx, gy = x0 + d * math.cos(ang), y0 + d * math.sin(ang)
                wa = (1 - u)
                c.move_to(gx, gy)
                for s in range(1, 13):
                    pd = d - s * 9
                    off = 9 * math.sin(s * 1.6 + lt * 30)
                    c.line_to(x0 + pd * math.cos(ang) - off * math.sin(ang), y0 + pd * math.sin(ang) + off * math.cos(ang))
                c.set_line_width(4); c.set_source_rgba(*ELECTRON, wa); c.stroke()
                glowdot(g, gx, gy, 40, ELECTRON, wa)
        la = prog(lt, 8.1, 8.5) * (1 - prog(lt, 9.3, 9.6))
        label(c, "carbon-12", x0, y0 + 175, WHITE, la, size=46)
        if eq > 0:
            for k, hx in enumerate((150, 320, 490)):
                nuc(c, g, HE[3 + k], hx, cy, lt + k, scale=0.68, alpha=eq)
            for px in (235, 405):
                txt(c, "+", px, cy + 18, 54, FONT_B, WHITE, eq)
            ax = eo(prog(lt, 10.0, 10.6))
            c.move_to(560, cy); c.line_to(560 + 105 * ax, cy); c.set_line_width(6)
            c.set_source_rgba(1, 1, 1, eq); c.stroke()
            if ax > 0.9:
                c.move_to(680, cy); c.line_to(655, cy - 18); c.line_to(655, cy + 18); c.close_path()
                c.set_source_rgba(1, 1, 1, eq); c.fill()
            txt(c, "3 helium-4  \u2192  1 carbon-12", 540, 1290, 44, FONT_B, AMBER, eq * prog(lt, 10.2, 10.6))
            txt(c, "(an alpha particle is a helium-4 nucleus)", 540, 1362, 34, FONT_M, SOFT, eq * prog(lt, 10.6, 11.0))
    # --- one more helium: oxygen-16 (12.6-13.8)
    if 12.4 <= lt < 13.8:
        x, y = approach(lt, 12.4, 13.8, (x0 - 520, y0 + 560), (x0 - 60, y0 + 60))
        nuc(c, g, HE[5], x, y, lt, alpha=prog(lt, 12.4, 12.7))
    if lt >= 13.8:
        nuc(c, g, O16, x0, y0, lt, scale=1 + 0.15 * math.exp(-7 * (lt - 13.8)), glow=0.5)
        flash(c, g, x0, y0, prog(lt, 13.8, 14.5), R=300, col=OXY)
        label(c, "oxygen-16", x0, y0 + 185, OXY, prog(lt, 14.1, 14.5), size=46)
    caption(c, g, "Two *helium* nuclei fuse into beryllium-8.", lt, 0.1, 3.0, y=410, size=84)
    caption(c, g, "But it falls apart, almost *instantly.*", lt, 3.0, 5.6, y=410, size=86)
    caption(c, g, "Unless a third *helium* hits it first. Then, it becomes *carbon.*", lt, 5.6, 9.4, y=400, size=78)
    caption(c, g, "Scientists call it the *triple-alpha process.*", lt, 9.4, 12.0, y=410, size=84)
    caption(c, g, "Some carbon grabs one more helium, and becomes *oxygen.*", lt, 12.0, 15.5, y=400, size=80)


# ------------------------------------------------------------------ S5 how we know
LAD_X, LAD_Y0, LAD_PX = 240, 1390, 62.0
HOYLE_Y = LAD_Y0 - 7.68 * LAD_PX


def s5(c, g, lt):
    # 0-1.8: carbon nucleus, question
    qa = 1 - prog(lt, 1.6, 2.0)
    if qa > 0:
        nuc(c, g, C12, NC[0], NC[1], lt, alpha=0.9 * qa, glow=0.4)
        c.save(); c.set_dash([12, 12], lt * 15); c.arc(NC[0], NC[1], 170, 0, TAU)
        c.set_line_width(3); c.set_source_rgba(*CARBON, 0.4 * qa); c.stroke(); c.restore()
    # 1.8-6.8: expected vs observed
    ba = prog(lt, 1.8, 2.2) * (1 - prog(lt, 6.6, 7.0))
    if ba > 0:
        px0, px1, py0, py1 = 120, 960, 760, 1450
        rrect(c, px0, py0, px1 - px0, py1 - py0, 24)
        c.set_source_rgba(*hexc('0b0f1f'), 0.8 * ba); c.fill_preserve()
        c.set_line_width(2); c.set_source_rgba(*CARBON, 0.35 * ba); c.stroke()
        txt(c, "CARBON MADE IN STARS", 540, py0 + 56, 28, FONT_SB, SOFT, ba, shadow=False)
        base = 1335
        for bx, hmax, col, lab, t0 in ((340, 12, AMBER, "expected", 2.5), (740, 430, hexc('9aa6bc'), "observed", 2.9)):
            h = hmax * eio(prog(lt, t0, t0 + 0.9))
            if h > 0.5:
                rrect(c, bx - 80, base - h, 160, h, min(12, h / 2))
                lg = cairo.LinearGradient(0, base - h, 0, base)
                lg.add_color_stop_rgba(0, *lerpc(col, WHITE, 0.35), ba); lg.add_color_stop_rgba(1, *lerpc(col, (0, 0, 0), 0.35), ba)
                c.set_source(lg); c.fill()
                if hmax > 100:
                    rrect(g, bx - 80, base - h, 160, h, 12); g.set_source_rgba(*col, 0.12 * ba); g.fill()
            txt(c, lab, bx, base + 62, 36, FONT_SB, WHITE, ba * prog(lt, t0, t0 + 0.3), shadow=False)
        txt(c, "far too little", 340, base - 60, 38, FONT_B, AMBER, ba * prog(lt, 3.8, 4.2))
        c.move_to(px0 + 60, base); c.line_to(px1 - 60, base); c.set_line_width(2)
        c.set_source_rgba(1, 1, 1, 0.3 * ba); c.stroke()
    # 6.8-15.4: carbon-12 energy levels
    la = prog(lt, 6.8, 7.3)
    if la > 0:
        txt(c, "ENERGY LEVELS OF CARBON-12", 540, 790, 28, FONT_SB, SOFT, la, shadow=False)
        top = LAD_Y0 - 9 * LAD_PX
        c.move_to(LAD_X, LAD_Y0 + 10); c.line_to(LAD_X, top - 20); c.set_line_width(3)
        c.set_source_rgba(1, 1, 1, 0.5 * la); c.stroke()
        c.move_to(LAD_X - 12, top - 8); c.line_to(LAD_X, top - 30); c.line_to(LAD_X + 12, top - 8)
        c.set_source_rgba(1, 1, 1, 0.5 * la); c.stroke()
        for v in (0, 3, 6, 9):
            yy = LAD_Y0 - v * LAD_PX
            c.move_to(LAD_X - 10, yy); c.line_to(LAD_X, yy); c.stroke()
            txt(c, f"{v} MeV" if v == 9 else str(v), LAD_X - 22, yy + 11, 28, FONT_M, SOFT, la, align='r', shadow=False)
        gw = eo(prog(lt, 7.0, 7.6))
        c.move_to(LAD_X + 30, LAD_Y0); c.line_to(LAD_X + 30 + 400 * gw, LAD_Y0); c.set_line_width(8)
        c.set_line_cap(cairo.LINE_CAP_ROUND); c.set_source_rgba(*CARBON, la); c.stroke()
        txt(c, "ground state", LAD_X + 460, LAD_Y0 + 12, 34, FONT_SB, CARBON, prog(lt, 7.3, 7.7), align='l')
        # predicted level
        pw = eo(prog(lt, 7.8, 8.6))
        found = prog(lt, 11.7, 12.0)
        if pw > 0:
            c.save(); c.set_dash([18, 14], -lt * 40)
            c.move_to(LAD_X + 30, HOYLE_Y); c.line_to(LAD_X + 30 + 400 * pw, HOYLE_Y)
            c.set_line_width(7); c.set_source_rgba(*AMBER, (1 - found) * la); c.stroke(); c.restore()
            glowdot(g, LAD_X + 30 + 400 * pw, HOYLE_Y, 50, AMBER, 0.8 * (1 - prog(lt, 8.6, 9.2)))
            pa = prog(lt, 8.4, 8.8) * (1 - found)
            txt(c, "predicted", LAD_X + 460, HOYLE_Y - 14, 34, FONT_SB, AMBER, pa, align='l')
            txt(c, "7.68 MeV", LAD_X + 460, HOYLE_Y + 30, 34, FONT_B, AMBER, pa, align='l')
        # arrow from ground to the level: "speeds it up"
        aa = prog(lt, 9.0, 9.4) * (1 - prog(lt, 11.4, 11.8))
        if aa > 0:
            ay = lerp(LAD_Y0 - 30, HOYLE_Y + 40, eo(prog(lt, 9.0, 10.0)))
            c.move_to(LAD_X + 230, LAD_Y0 - 30); c.line_to(LAD_X + 230, ay); c.set_line_width(5)
            c.set_source_rgba(1, 1, 1, 0.7 * aa); c.stroke()
            ball(c, LAD_X + 230, ay, 14, AMBER, aa); glowdot(g, LAD_X + 230, ay, 40, AMBER, 0.8 * aa)
        # measured
        if found > 0:
            sw = eo(prog(lt, 11.7, 12.3))
            c.move_to(LAD_X + 30, HOYLE_Y); c.line_to(LAD_X + 30 + 400 * sw, HOYLE_Y); c.set_line_width(9)
            c.set_line_cap(cairo.LINE_CAP_ROUND); c.set_source_rgba(*GREEN, 1.0); c.stroke()
            g.move_to(LAD_X + 30, HOYLE_Y); g.line_to(LAD_X + 30 + 400 * sw, HOYLE_Y); g.set_line_width(30)
            g.set_source_rgba(*GREEN, 0.7); g.stroke()
            flash(c, g, LAD_X + 230, HOYLE_Y, prog(lt, 12.3, 13.0), R=220, col=GREEN)
            fa = prog(lt, 12.2, 12.6)
            txt(c, "found", LAD_X + 460, HOYLE_Y - 14, 34, FONT_SB, GREEN, fa, align='l')
            txt(c, "7.68 MeV", LAD_X + 460, HOYLE_Y + 30, 34, FONT_B, GREEN, fa, align='l')
            txt(c, "Caltech, 1953", LAD_X + 460, HOYLE_Y + 74, 28, FONT_M, SOFT, prog(lt, 12.5, 12.9), align='l')
            ha = prog(lt, 13.0, 13.5)
            txt(c, "the Hoyle state", 540, 1175, 50, FONT_XB, AMBER, ha)
            gtxt(g, "the Hoyle state", 540, 1175, 50, FONT_XB, AMBER, 0.35 * ha)
    caption(c, g, "How do we know?", lt, 0.1, 1.6, y=430, size=100)
    caption(c, g, "In 1953, Fred Hoyle saw a problem: this should be far too slow to make so much carbon.",
            lt, 1.6, 6.6, y=390, size=70)
    caption(c, g, "So he predicted that carbon has a *special energy level* that speeds it up.", lt, 6.6, 11.0, y=400, size=74)
    caption(c, g, "That same year, a Caltech lab found it, right where he said.", lt, 11.0, 15.4, y=400, size=78)


# ------------------------------------------------------------------ S6 out into space
_r = np.random.default_rng(61)
RISE = [(_r.uniform(0, TAU), _r.uniform(-1.2, 1.2), 0.4 + 0.24 * k) for k in range(12)]
WIND_N = 70
WIND_ANG = _r.uniform(0, TAU, WIND_N)
WIND_SP = _r.uniform(0.7, 1.0, WIND_N)
WIND_T = _r.uniform(2.3, 3.6, WIND_N)
SN = Burst(5.9, 800, 1060, seed=66, n=130, V=620, col=CARBON)


def giant_group(c, g, lt, cx, cy, sc):
    shrink = eio(prog(lt, 2.4, 4.4))
    r = lerp(270, 190, shrink) * sc
    cols = [lerp_hex(a, b, 0.4 * shrink) for a, b in zip(GIANT, ('ff9e5e', 'e0582a', 'a82a12', '4a0c06'))]
    for k in range(3):
        t0 = 2.3 + 0.55 * k
        u = prog(lt, t0, t0 + 3.2)
        if 0 < u < 1:
            rr = (270 + 380 * eo(u)) * sc
            c.save(); c.translate(cx, cy); c.scale(1, 0.9); c.arc(0, 0, rr, 0, TAU); c.restore()
            c.set_line_width(26 * sc * (1 - u) + 4); c.set_source_rgba(*lerpc(CARBON, (1, .6, .4), 0.3), 0.32 * (1 - u)); c.stroke()
    star(c, g, cx, cy, r, lt, cols, seed=1, glow=0.45)
    glowdot(c, cx, cy, 45 * sc, (1, 1, 1), 0.9)
    for ang, curl, t0 in RISE:
        u = prog(lt, t0, t0 + 1.4)
        if 0 < u < 1:
            rr = lerp(25, 270, eio(u)) * sc
            a_ = ang + curl * u
            x, y = cx + rr * math.cos(a_), cy + rr * math.sin(a_)
            c.arc(x, y, 11 * sc, 0, TAU); c.set_source_rgba(*hexc('262a33'), 0.95); c.fill_preserve()
            c.set_line_width(3 * sc); c.set_source_rgba(*CARBON, 0.95); c.stroke()
    for i in range(WIND_N):
        a = lt - WIND_T[i]
        if a > 0:
            d = (270 + 520 * WIND_SP[i] * (1 - math.exp(-0.9 * a))) * sc
            x, y = cx + d * math.cos(WIND_ANG[i]), cy + 0.9 * d * math.sin(WIND_ANG[i])
            al = prog(a, 0, 0.3) * (1 - 0.5 * prog(a, 2.5, 5.0))
            c.arc(x, y, 4.5 * sc + 1, 0, TAU); c.set_source_rgba(*CARBON, 0.85 * al); c.fill()
            g.arc(x, y, 12 * sc, 0, TAU); g.set_source_rgba(*CARBON, 0.4 * al); g.fill()


def s6(c, g, lt):
    m = eio(prog(lt, 4.3, 5.1))
    giant_group(c, g, lt, lerp(540, 290, m), lerp(1090, 1060, m), lerp(1.0, 0.55, m))
    la = prog(lt, 0.8, 1.2) * (1 - prog(lt, 2.4, 2.8))
    txt(c, "carbon rises to the surface", 540, 1500, 36, FONT_SB, CARBON, la)
    txt(c, "carbon-rich winds", 540, 1500, 36, FONT_SB, CARBON, prog(lt, 2.8, 3.2) * (1 - prog(lt, 4.0, 4.4)))
    ma = prog(lt, 4.7, 5.1)
    if ma > 0 and lt < 5.9:
        pulse = 1 + 0.06 * math.sin(lt * 9) + 0.25 * prog(lt, 5.4, 5.9) ** 2
        star(c, g, 800, 1060, 58 * pulse, lt, WDWARF, seed=3, alpha=ma, glow=0.4)
    if lt >= 5.9:
        u = prog(lt, 5.9, 6.6)
        flash(c, g, 800, 1060, u, R=360, col=(0.85, 0.9, 1))
        draw_burst(c, g, SN, lt, dim=1 - prog(lt, 7.6, 8.4))
    txt(c, "dying giants", 290, 1400, 36, FONT_B, hexc('ff9a5c'), prog(lt, 5.0, 5.4))
    txt(c, "massive stars", 800, 1400, 36, FONT_B, hexc('bcd9ff'), prog(lt, 5.3, 5.7))
    qa = prog(lt, 6.8, 7.2)
    if qa > 0:
        s = 1 + 0.06 * math.sin(lt * 5)
        txt(c, "?", 545, 1090, 120 * s, FONT_XB, AMBER, qa)
        gtxt(g, "?", 545, 1090, 120 * s, FONT_XB, AMBER, 0.5 * qa)
    caption(c, g, "Dying giants stir carbon up to the surface and blow it into space.", lt, 0.1, 4.3, y=400, size=78)
    caption(c, g, "Massive stars add theirs too. Scientists still debate which made more.", lt, 4.3, 8.7, y=400, size=76)


# ------------------------------------------------------------------ S7 into you, chains and rings
_r = np.random.default_rng(71)
DISK_N = 110
D_R0 = _r.uniform(300, 750, DISK_N)
D_A0 = _r.uniform(0, TAU, DISK_N)
D_R1 = _r.uniform(90, 400, DISK_N)
D_ST = _r.uniform(0, 0.6, DISK_N)
PLANETS = [(150, 1.3, 9, hexc('c9b8a0'), 1.4), (240, 0.9, 13, hexc('e0b070'), 1.7), (330, 0.65, 15, EARTHC, 2.0)]
_r2 = np.random.default_rng(72)
BODY_PTS = []
while len(BODY_PTS) < 60:
    x, y = _r2.uniform(-0.25, 0.25), _r2.uniform(0, 1)
    inside = (x * x + (y - 0.095) ** 2 < 0.088 ** 2) or (abs(x) < 0.16 and 0.21 < y < 0.57) or \
             (0.02 < abs(x) < 0.15 and 0.52 < y < 0.98)
    if inside:
        BODY_PTS.append((x, y, _r2.uniform(0, TAU), _r2.uniform(0, 0.5)))

CHAIN = [(170 + k * 148, 870 + (35 if k % 2 else -35)) for k in range(6)]
RING = [(540 + 118 * math.cos(-math.pi / 2 + k * TAU / 6), 1250 + 118 * math.sin(-math.pi / 2 + k * TAU / 6)) for k in range(6)]


def atom_c(c, g, x, y, r, a):
    if a <= 0.01:
        return
    ball(c, x, y, r, CARBON, a)
    glowdot(g, x, y, r * 1.8, CARBON, 0.22 * a)
    txt(c, "C", x, y + r * 0.38, r * 1.05, FONT_XB, hexc('1a2030'), a, shadow=False)


def bond(c, x0, y0, x1, y1, u, a, w=8):
    if u <= 0 or a <= 0.01:
        return
    c.move_to(x0, y0); c.line_to(lerp(x0, x1, u), lerp(y0, y1, u)); c.set_line_width(w)
    c.set_line_cap(cairo.LINE_CAP_ROUND); c.set_source_rgba(*CARBON, 0.85 * a); c.stroke()


def s7(c, g, lt):
    cx, cy = 540, 1080
    sa = 1 - prog(lt, 2.1, 2.55)
    if sa > 0:
        star(c, g, cx, cy, 46 * eback(prog(lt, 0.5, 1.0)), lt, SUNC, seed=3, alpha=sa * prog(lt, 0.5, 0.8), glow=0.8)
        for i in range(DISK_N):
            u = eio(prog(lt, D_ST[i], D_ST[i] + 1.6))
            r = lerp(D_R0[i], D_R1[i], u)
            a_ = D_A0[i] + 0.8 * u + lt * 0.35 * (300 / r) ** 1.5 * 0.4
            x, y = cx + r * math.cos(a_), cy + r * math.sin(a_) * lerp(0.9, 0.32, u)
            c.arc(x, y, 3.8, 0, TAU); c.set_source_rgba(*CARBON, 0.8 * sa); c.fill()
        for R, w, rad, col, t0 in PLANETS:
            pa = prog(lt, t0, t0 + 0.3) * sa
            if pa > 0:
                c.save(); c.translate(cx, cy); c.scale(1, 0.32); c.arc(0, 0, R, 0, TAU); c.restore()
                c.set_line_width(1.5); c.set_source_rgba(1, 1, 1, 0.18 * pa); c.stroke()
                ang = lt * w + R
                ball(c, cx + R * math.cos(ang), cy + 0.32 * R * math.sin(ang), rad * eback(prog(lt, t0, t0 + 0.4)), col, pa)
    pa = prog(lt, 2.55, 2.95) * (1 - prog(lt, 3.8, 4.2))
    if pa > 0:
        H_ = 520; y0 = 1110 - H_ / 2
        person(c, g, cx, 1110, H_, hexc('ffcf9e'), 0.32 * pa, glow=0.35)
        for bx, by, ph, st in BODY_PTS:
            u = eio(prog(lt, 2.55 + st, 3.3 + st))
            tx, ty = cx + bx * H_, y0 + by * H_
            fx, fy = cx + 700 * math.cos(ph), 1110 + 700 * math.sin(ph)
            x, y = lerp(fx, tx, u), lerp(fy, ty, u)
            c.arc(x, y, 6, 0, TAU); c.set_source_rgba(1, 1, 1, pa * prog(lt, 2.55 + st, 2.75 + st)); c.fill()
            glowdot(g, x, y, 20, CARBON, 0.9 * pa * u)
    # one carbon, four bonds
    ba = prog(lt, 4.0, 4.3) * (1 - prog(lt, 5.4, 5.8))
    if ba > 0:
        for k in range(4):
            ang = -math.pi / 2 + k * math.pi / 2
            u = eo(prog(lt, 4.3 + 0.12 * k, 4.8 + 0.12 * k))
            ex, ey = cx + 190 * math.cos(ang), cy + 190 * math.sin(ang)
            bond(c, cx, cy, ex, ey, u, ba, w=10)
            if u > 0.95:
                ball(c, ex, ey, 18, SOFT, ba)
        atom_c(c, g, cx, cy, 58, ba)
        txt(c, "4 bonds", cx, cy + 300, 40, FONT_B, AMBER, ba * prog(lt, 4.9, 5.2))
    # chains and rings
    ca = prog(lt, 5.4, 5.8)
    if ca > 0:
        for k in range(len(CHAIN) - 1):
            bond(c, *CHAIN[k], *CHAIN[k + 1], eo(prog(lt, 5.5 + 0.12 * k, 5.8 + 0.12 * k)), ca)
        for k, (x, y) in enumerate(CHAIN):
            atom_c(c, g, x, y, 34 * eback(prog(lt, 5.4 + 0.12 * k, 5.7 + 0.12 * k)), ca)
        txt(c, "chains", 540, 990, 36, FONT_SB, SOFT, prog(lt, 6.0, 6.4))
        for k in range(6):
            bond(c, *RING[k], *RING[(k + 1) % 6], eo(prog(lt, 6.1 + 0.1 * k, 6.4 + 0.1 * k)), ca)
        for k, (x, y) in enumerate(RING):
            atom_c(c, g, x, y, 34 * eback(prog(lt, 6.0 + 0.1 * k, 6.3 + 0.1 * k)), ca)
        txt(c, "rings", 540, 1440, 36, FONT_SB, SOFT, prog(lt, 6.6, 7.0))
    caption(c, g, "It drifted into new stars, new planets, and eventually, into *you.*", lt, 0.1, 3.8, y=400, size=78)
    caption(c, g, "Carbon bonds four ways, building the chains and rings of life.", lt, 3.8, 7.8, y=400, size=78)


# ------------------------------------------------------------------ S8 outro
def path_pt(u):
    x = lerp(150, 930, u)
    y = 1150 - 120 * math.sin(u * TAU * 1.15) * (0.6 + 0.4 * u) - 60 * u
    return x, y


_r = np.random.default_rng(81)
TRAIL_SP = [(_r.uniform(0, 1), _r.uniform(0, TAU), _r.uniform(10, 22)) for _ in range(26)]


def s8(c, g, lt):
    fa = 1 - prog(lt, 3.0, 3.5)
    if fa > 0:
        d = eio(prog(lt, 0.3, 2.8))
        n = max(2, int(200 * d))
        pts = [path_pt(k / 199) for k in range(n)]
        c.move_to(*pts[0])
        for p in pts[1:]:
            c.line_to(*p)
        c.set_line_cap(cairo.LINE_CAP_ROUND); c.set_line_join(cairo.LINE_JOIN_ROUND)
        c.set_line_width(9); c.set_source_rgba(*CARBON, 0.95 * fa); c.stroke_preserve()
        c.new_path()
        g.move_to(*pts[0])
        for p in pts[1:]:
            g.line_to(*p)
        g.set_line_width(28); g.set_source_rgba(*CARBON, 0.55 * fa); g.stroke()
        for u0, ph, s in TRAIL_SP:
            if u0 < d:
                x, y = path_pt(u0)
                tw = max(0.0, math.sin(lt * 3.1 + ph)) ** 3
                sparkle(c, g, x + 14 * math.cos(ph), y + 14 * math.sin(ph), s * tw, fa)
        tx, ty = pts[-1]
        ang = math.radians(118)
        L = 440
        pencil(c, g, tx - (L / 2) * math.cos(ang), ty - (L / 2) * math.sin(ang), L, ang,
               fa * prog(lt, 0.0, 0.3))
        glowdot(g, tx, ty, 40, (1, 1, 1), 0.8 * fa * (0 < d < 1))
    caption(c, g, "So your pencil writes with the *ash of ancient stars.*", lt, 0.1, 3.3, y=410, size=84)
    caption(c, g, "Next: *oxygen*", lt, 3.4, 7.4, y=430, size=104, fout=0.01)
    ta = prog(lt, 3.6, 3.9)
    tile(c, g, 540, 900, 300, 350, 8, OXY, alpha=ta, scale=eback(prog(lt, 3.6, 4.1)), glow=0.45 + 0.15 * math.sin(lt * 4))
    follow_block(c, g, lt, 4.1)


core.SCENES = [(0.0, 6.6, s1), (6.2, 12.8, s2), (12.4, 19.7, s3), (19.3, 35.0, s4), (34.6, 50.0, s5),
               (49.6, 58.3, s6), (57.9, 65.9, s7), (65.5, TOTAL, s8)]

import json
_nj = os.path.join(HERE, 'narration.json')
if os.path.exists(_nj) and os.environ.get('NO_NARRATION') != '1':
    _n = json.load(open(_nj))
    _old, _new = _n['old'], _n['new']
    core.TIMEMAP = lambda T: float(np.interp(T, _new, _old))
    core.OUT_TOTAL = _n['total']

if __name__ == '__main__':
    core.main()
