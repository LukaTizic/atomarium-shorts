#!/usr/bin/env python3
"""Episode 2: How Gold Was Born (1080x1920, 30 fps)."""
import sys, os, math
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', '..', 'engine'))
import numpy as np
import cairocffi as cairo
import core
from core import *  # noqa: F401,F403

core.TOTAL = 63.5
core.TAG = "HOW EVERY ELEMENT WAS BORN  ·  EP. 02"
TOTAL = core.TOTAL

core.ELEM.update({57: ('La', 'Lanthanum'), 58: ('Ce', 'Cerium'), 59: ('Pr', 'Praseodymium'), 60: ('Nd', 'Neodymium'),
                  61: ('Pm', 'Promethium'), 62: ('Sm', 'Samarium'), 63: ('Eu', 'Europium'), 64: ('Gd', 'Gadolinium'),
                  65: ('Tb', 'Terbium'), 66: ('Dy', 'Dysprosium'), 67: ('Ho', 'Holmium'), 68: ('Er', 'Erbium'),
                  69: ('Tm', 'Thulium'), 70: ('Yb', 'Ytterbium'), 71: ('Lu', 'Lutetium'), 72: ('Hf', 'Hafnium'),
                  73: ('Ta', 'Tantalum'), 74: ('W', 'Tungsten'), 75: ('Re', 'Rhenium'), 76: ('Os', 'Osmium'),
                  77: ('Ir', 'Iridium'), 78: ('Pt', 'Platinum'), 92: ('U', 'Uranium')})

GOLD_D = hexc('a8740a')
GOLD_M = hexc('f2c040')
GOLD_L = hexc('fff3b8')
NSTAR = hexc('d6ecff')
WAVE = hexc('8fd0ff')
CARBON = hexc('d7dde8')


# ------------------------------------------------------------------ shared bits
def sparkle(c, g, x, y, s, a):
    if a <= 0.01:
        return
    c.save(); c.translate(x, y)
    c.move_to(0, -s); c.line_to(s * 0.16, 0); c.line_to(0, s); c.line_to(-s * 0.16, 0); c.close_path()
    c.move_to(-s, 0); c.line_to(0, s * 0.16); c.line_to(s, 0); c.line_to(0, -s * 0.16); c.close_path()
    c.set_source_rgba(1, 1, 0.92, a); c.fill(); c.restore()
    glowdot(g, x, y, s * 2.2, (1, .88, .55), 0.8 * a)


def ring_half(c, g, cx, cy, R, tilt, front, alpha):
    if alpha <= 0.01:
        return
    a0, a1 = (0, math.pi) if front else (math.pi, TAU)
    for width, cols, dy in ((44, (GOLD_D, GOLD_L, GOLD_M, GOLD_D, GOLD_L), 0), (12, (GOLD_M, (1, 1, .95), GOLD_L, GOLD_M, (1, 1, .95)), -9)):
        c.save(); c.translate(cx, cy + dy); c.scale(1, tilt)
        c.new_path(); c.arc(0, 0, R, a0, a1)
        c.restore()
        lg = cairo.LinearGradient(cx - R, cy - R * tilt, cx + R, cy + R * tilt)
        for k, col in enumerate(cols):
            lg.add_color_stop_rgba(k / 4, *col, alpha * (0.85 if not front else 1.0))
        c.set_line_width(width); c.set_line_cap(cairo.LINE_CAP_ROUND); c.set_source(lg); c.stroke()
    g.save(); g.translate(cx, cy); g.scale(1, tilt); g.new_path(); g.arc(0, 0, R, a0, a1); g.restore()
    g.set_line_width(60); g.set_source_rgba(*GOLD_M, 0.35 * alpha); g.stroke()


_r = np.random.default_rng(202)
DUST = [(_r.uniform(80, 1000), _r.uniform(700, 1700), _r.uniform(1.5, 3.5), _r.uniform(0, TAU), _r.uniform(20, 60)) for _ in range(40)]


def gold_dust(c, g, t, alpha):
    for x, y, r, ph, sp in DUST:
        yy = y - (t * sp) % 1000
        if yy < 650:
            yy += 1000
        a = alpha * (0.35 + 0.65 * (0.5 + 0.5 * math.sin(t * 2.2 + ph)))
        c.arc(x + 12 * math.sin(t * 0.7 + ph), yy, r, 0, TAU); c.set_source_rgba(*GOLD_L, 0.7 * a); c.fill()


def ring_scene(c, g, t, cx, cy, R, alpha, inner=None):
    tilt = 0.34 + 0.03 * math.sin(t * 0.8)
    glowdot(g, cx, cy, R * 1.3, GOLD_M, 0.22 * alpha)
    ring_half(c, g, cx, cy, R, tilt, False, alpha)
    if inner:
        inner()
    ring_half(c, g, cx, cy, R, tilt, True, alpha)
    for k in range(5):
        ang = t * 0.5 + k * TAU / 5
        x = cx + R * math.cos(ang); y = cy + R * tilt * math.sin(ang)
        tw = max(0.0, math.sin(t * 2.6 + k * 1.7)) ** 3
        sparkle(c, g, x, y - 6, 26 + 14 * tw, alpha * tw)


# ------------------------------------------------------------------ S1 hook
def s1(c, g, lt):
    gold_dust(c, g, lt, 1.0)
    ta = prog(lt, 2.4, 2.65) * (1 - prog(lt, 6.4, 6.8))
    tp = eback(prog(lt, 2.4, 2.85))

    def inner():
        tile(c, g, 540, 1020, 230, 270, 79, GOLD, alpha=ta, scale=tp, glow=0.6 + 0.2 * math.sin(lt * 4))
    ring_scene(c, g, lt, 540, 1130, 300, 1.0, inner)
    caption(c, g, "Your ^gold^ is older than Earth.", lt, -0.6, 2.4, y=430, size=100)
    caption(c, g, "It was made before the Sun even existed.", lt, 2.4, 4.7, y=420, size=84)
    caption(c, g, "Most likely in a crash between two dead stars.", lt, 4.7, 7.0, y=420, size=82)


# ------------------------------------------------------------------ S2 slow vs fast
FLOOD = [(_r.uniform(0, 1), _r.uniform(-34, 34)) for _ in range(26)]


def s2(c, g, lt):
    a1 = prog(lt, 0.3, 0.6)
    tile(c, g, 230, 880, 200, 240, 26, AMBER, alpha=a1, scale=eback(prog(lt, 0.3, 0.7)), glow=0.4)
    tile(c, g, 850, 880, 200, 240, 56, GREEN, alpha=prog(lt, 0.5, 0.8), scale=eback(prog(lt, 0.5, 0.9)), glow=0.4)
    la = eo(prog(lt, 0.7, 1.2))
    if la > 0:
        c.save(); c.set_dash([14, 12], -lt * 20); c.set_line_width(4)
        c.move_to(345, 880); c.line_to(345 + 390 * la, 880); c.set_source_rgba(1, 1, 1, 0.4); c.stroke(); c.restore()
        txt(c, "slow, one at a time", 540, 840, 32, FONT_M, (0.85, 0.87, 0.95), la * 0.9)
        for k in range(2):
            u = ((lt * 0.22 + k / 2) % 1)
            ball(c, 360 + 360 * u, 880, 13, NEUTRON, la * min(1, 6 * min(u, 1 - u)))
    b = prog(lt, 3.6, 3.9)
    if b > 0:
        tile(c, g, 230, 1300, 200, 240, 26, AMBER, alpha=b, scale=eback(prog(lt, 3.6, 4.0)), glow=0.4)
        tile(c, g, 850, 1300, 200, 240, 79, GOLD, alpha=prog(lt, 3.8, 4.1), scale=eback(prog(lt, 3.8, 4.2)), glow=0.7)
        fa = eo(prog(lt, 4.0, 4.4))
        txt(c, "fast, dozens at once", 540, 1235, 34, FONT_B, AMBER, fa)
        for u0, dy in FLOOD:
            u = (lt * 1.7 + u0) % 1
            x = 350 + 380 * u
            a = fa * min(1, 6 * min(u, 1 - u))
            c.move_to(x - 40, 1300 + dy); c.line_to(x, 1300 + dy); c.set_line_width(5)
            c.set_source_rgba(*NEUTRON, 0.35 * a); c.stroke()
            ball(c, x, 1300 + dy, 11, NEUTRON, a)
    caption(c, g, "Last episode: red giants built ~barium~ slowly, one neutron at a time.", lt, 0.2, 3.6, y=400, size=72)
    caption(c, g, "But almost all ^gold^ needs the opposite: a flood of neutrons, *fast.*", lt, 3.6, 8.0, y=400, size=72)


# ------------------------------------------------------------------ S3 neutron star merger
MERGE = 7.4
DT = 0.001
_ts = np.arange(-5.0, MERGE + DT, DT)
_rad = np.where(_ts < 3.6, 230.0, 230.0 * np.clip(1 - (_ts - 3.6) / (MERGE - 3.6), 0, 1) ** 0.6)
_om = (TAU / 3.0) * (230.0 / np.maximum(_rad, 18.0)) ** 1.5
_th = np.cumsum(_om) * DT
_th -= _th[np.searchsorted(_ts, 0.0)]
EMIT = [float(_ts[i]) for i in range(1, len(_ts)) if math.floor(_th[i] / math.pi) != math.floor(_th[i - 1] / math.pi)]
_EOM = {}


def orbit(lt):
    i = min(len(_ts) - 1, max(0, int(round((lt + 5.0) / DT))))
    return float(_rad[i]), float(_th[i]), float(_om[i])


_r = np.random.default_rng(303)
EJ_N = 560
EJ_ANG = _r.uniform(0, TAU, EJ_N)
EJ_SP = _r.uniform(500, 1500, EJ_N)
EJ_YF = np.where(_r.random(EJ_N) < 0.75, 0.55, 1.0)
EJ_SZ = _r.uniform(2.5, 5.5, EJ_N)
EJ_GOLD = _r.random(EJ_N) < 0.3


def merger_view(c, g, lt, cx, cy, show_labels=True):
    if lt < MERGE:
        r, th, om = orbit(lt)
        # gravitational-wave ripples
        for te in EMIT:
            age = lt - te
            if 0 < age < 4.5:
                rr = 40 + 300 * age
                ri = orbit(te)[2]
                strength = min(1.0, 0.25 + 0.75 * (ri / _om[-1]) ** 0.5)
                a = strength * (1 - age / 4.5) * 0.55
                c.save(); c.translate(cx, cy); c.scale(1, 0.92)
                c.arc(0, 0, rr, 0, TAU); c.restore()
                c.set_line_width(3 + 5 * strength); c.set_source_rgba(*WAVE, a); c.stroke()
        for k in (0, 1):
            ang = th + k * math.pi
            x, y = cx + r * math.cos(ang), cy + r * math.sin(ang) * 0.55
            glowdot(g, x, y, 120, NSTAR, 0.9)
            glowdot(c, x, y, 60, NSTAR, 0.5)
            c.arc(x, y, 24, 0, TAU); c.set_source_rgb(1, 1, 1); c.fill()
            if k == 0 and show_labels:
                la = prog(lt, 0.6, 1.0) * (1 - prog(lt, 3.2, 3.6))
                txt(c, "neutron star", x, y - 50, 30, FONT_SB, WHITE, 0.9 * la)
        return
    a = lt - MERGE
    if a < 0.7:
        u = a / 0.7
        glowdot(g, cx, cy, 300 + 900 * u, (1, 1, 1), 1.0 * (1 - u))
        glowdot(c, cx, cy, 200 + 500 * u, (1, 1, 1), 0.85 * (1 - u) ** 2)
        c.save(); c.translate(cx, cy); c.scale(1, 0.92); c.arc(0, 0, 60 + 1400 * u, 0, TAU); c.restore()
        c.set_line_width(10 * (1 - u) + 2); c.set_source_rgba(*WAVE, 0.8 * (1 - u)); c.stroke()
    k = 1.6
    d = EJ_SP * (1 - np.exp(-k * a)) / k
    xs = cx + np.cos(EJ_ANG) * d
    ys = cy + np.sin(EJ_ANG) * d * EJ_YF
    redden = clamp(a / 3.0)
    base = lerpc((1, .95, .85), (1, .45, .25), redden)
    for i in range(EJ_N):
        col = GOLD_M if EJ_GOLD[i] else base
        al = 0.85 * (1 - 0.4 * redden)
        c.arc(xs[i], ys[i], EJ_SZ[i], 0, TAU); c.set_source_rgba(*col, al); c.fill()
        if EJ_GOLD[i]:
            g.arc(xs[i], ys[i], EJ_SZ[i] * 3, 0, TAU); g.set_source_rgba(*GOLD_M, 0.7); g.fill()
    glow_r = 160 + 260 * eo(clamp(a / 2.5))
    glowdot(g, cx, cy, glow_r, lerpc((1, .9, .7), (1, .4, .2), redden), 0.9)
    c.arc(cx, cy, 14, 0, TAU); c.set_source_rgb(1, 1, 1); c.fill()


def s3(c, g, lt):
    merger_view(c, g, lt, 540, 1120)
    caption(c, g, "A neutron star is the core of a dead star: a city-sized ball of neutrons.", lt, 0.2, 3.6, y=400, size=72)
    caption(c, g, "When two of them spiral together and collide…", lt, 3.6, 7.4, y=410, size=80)
    caption(c, g, "…they spray neutron-rich matter at a fraction of light speed.", lt, 7.4, 11.3, y=400, size=76)


# ------------------------------------------------------------------ S4 r-process
SEED = Nucleus(26, 30, 20, seed=9, extra=44)
FLOOD_N = 40
_r = np.random.default_rng(404)
FL_ANG = [(_r.uniform(0, TAU)) for _ in range(FLOOD_N)]
FL_T = [0.45 + 0.028 * k for k in range(FLOOD_N)]
DECAY_T = [3.5 + 0.13 * k for k in range(8)]
DECAY_SLOT = [56 + 5 * k for k in range(8)]
NC4 = (540, 1060)


def s4(c, g, lt):
    interior(c, lt + 40, 1.0)
    na = 1 - prog(lt, 4.7, 5.1)
    if na > 0:
        arrived = sum(1 for t0 in FL_T if lt >= t0 + 0.45)
        cols = [tcol(tp) for tp in SEED.types] + [NEUTRON] * arrived
        for k, (td, sl) in enumerate(zip(DECAY_T, DECAY_SLOT)):
            if sl < len(cols):
                cols[sl] = lerpc(NEUTRON, PROTON, prog(lt, td, td + 0.25))
        bump = 0.05 * sum(math.exp(-10 * (lt - t0 - 0.45)) for t0 in FL_T if lt >= t0 + 0.45) / 6
        sc = lerp(0.8, 1.0, eback(prog(lt, 0, 0.4))) * (1 + min(0.12, bump))
        c.save(); c.push_group(); g.save(); g.push_group()
        draw_nucleus(c, g, SEED, NC4[0], NC4[1], lt, cols, scale=sc, alpha=1.0)
        for k, t0 in enumerate(FL_T):
            u = prog(lt, t0, t0 + 0.45)
            if 0 < u < 1:
                e = u ** 1.4
                slot = SEED.slots[56 + k]
                fx, fy = NC4[0] + 1100 * math.cos(FL_ANG[k]), NC4[1] + 1100 * math.sin(FL_ANG[k])
                tx, ty = NC4[0] + slot[0] * sc, NC4[1] + slot[1] * sc
                x, y = lerp(fx, tx, e), lerp(fy, ty, e)
                dx, dy = (tx - fx) * 0.06, (ty - fy) * 0.06
                c.move_to(x - dx, y - dy); c.line_to(x, y); c.set_line_width(8); c.set_source_rgba(*NEUTRON, 0.35); c.stroke()
                ball(c, x, y, 20, NEUTRON, 1.0)
        for td, sl in zip(DECAY_T, DECAY_SLOT):
            tau = lt - td
            if 0 < tau < 0.9:
                sx, sy = SEED.slots[sl]
                ln = math.hypot(sx, sy) or 1
                ox, oy = NC4[0] + sx * sc, NC4[1] + sy * sc
                d = 1000 * tau
                x, y = ox + sx / ln * d, oy + sy / ln * d
                ea = 1 - prog(tau, 0.6, 0.9)
                ball(c, x, y, 9, ELECTRON, ea)
                glowdot(g, x, y, 36, ELECTRON, 0.9 * ea)
                if tau < 0.3:
                    glowdot(g, ox, oy, 60, (1, 1, 1), 1 - tau / 0.3)
        g.pop_group_to_source(); g.paint_with_alpha(na); g.restore()
        c.pop_group_to_source(); c.paint_with_alpha(na); c.restore()
    ta = prog(lt, 4.8, 5.1)
    if ta > 0:
        e = eio(prog(lt, 5.0, 6.3))
        v = 26 + 53 * e
        z = min(79, int(v + 1e-6))
        while z not in ELEM:
            z -= 1
        landed = lt >= 6.3
        pop = 0.12 * math.exp(-6 * (lt - 6.3)) if landed else 0.03 * (1 - (v - math.floor(v))) ** 6
        col = lerpc(AMBER, GOLD, prog(lt, 6.3, 6.5))
        tile(c, g, 540, 1040, 380, 440, z, col, alpha=ta, scale=1 + pop, glow=0.5 + 0.3 * prog(lt, 6.3, 6.5))
        if landed:
            u = prog(lt, 6.3, 7.3)
            glowdot(g, 540, 1040, 300 + 500 * u, GOLD, 0.7 * (1 - u))
        bx0, bx1, by = 150, 930, 1380
        rrect(c, bx0, by - 6, bx1 - bx0, 12, 6); c.set_source_rgba(1, 1, 1, 0.15 * ta); c.fill()
        f = (v - 26) / 53
        if f > 0.001:
            lg = cairo.LinearGradient(bx0, 0, bx1, 0)
            lg.add_color_stop_rgba(0, *AMBER, ta); lg.add_color_stop_rgba(1, *GOLD, ta)
            rrect(c, bx0, by - 6, (bx1 - bx0) * f, 12, 6); c.set_source(lg); c.fill()
            c.arc(bx0 + (bx1 - bx0) * f, by, 13, 0, TAU); c.set_source_rgba(1, 1, 1, ta); c.fill()
        txt(c, "26 Fe", bx0, by + 58, 34, FONT_SB, AMBER, 0.9 * ta, align='l')
        txt(c, "79 Au", bx1, by + 58, 34, FONT_SB, GOLD, 0.9 * ta, align='r')
    caption(c, g, "Nuclei get flooded: dozens of neutrons at once.", lt, 0.1, 3.4, y=420, size=82)
    caption(c, g, "Then they decay, again and again, into ^gold,^ platinum, uranium…", lt, 3.4, 6.6, y=400, size=76)
    caption(c, g, "Scientists call it the *r-process.* R for rapid: it takes about a second.", lt, 6.6, 9.9, y=400, size=74)


# ------------------------------------------------------------------ S5 proof: GW170817
def chirp_y(x):
    if x < 0.86:
        f = 2.0 + 60 * (x / 0.86) ** 5
        amp = 0.12 + 0.88 * (x / 0.86) ** 3
    else:
        f = 62.0
        amp = math.exp(-(x - 0.86) * 45)
    return amp, f


_cx = np.linspace(0, 1, 1400)
_phase = np.cumsum([chirp_y(x)[1] for x in _cx]) * (1 / 1400) * TAU
CHIRP = [(x, chirp_y(x)[0] * math.sin(p)) for x, p in zip(_cx, _phase)]


def s5(c, g, lt):
    px0, px1, py0, py1 = 90, 990, 760, 1040
    pa = prog(lt, 0.2, 0.6)
    if pa > 0:
        rrect(c, px0, py0, px1 - px0, py1 - py0, 22)
        c.set_source_rgba(*hexc('0b0f1f'), 0.8 * pa); c.fill_preserve()
        c.set_line_width(2); c.set_source_rgba(*WAVE, 0.4 * pa); c.stroke()
        txt(c, "GRAVITATIONAL WAVES  ·  GW170817", 540, py0 + 46, 28, FONT_SB, WAVE, 0.95 * pa, shadow=False)
        txt(c, "17 August 2017", 540, py1 - 24, 30, FONT_M, (0.85, 0.87, 0.95), 0.85 * pa, shadow=False)
        draw = eio(prog(lt, 0.6, 4.6))
        n = int(len(CHIRP) * draw)
        if n > 2:
            midy = (py0 + py1) / 2 + 6
            c.move_to(px0 + 40 + CHIRP[0][0] * (px1 - px0 - 80), midy - CHIRP[0][1] * 95)
            for x, y in CHIRP[1:n]:
                c.line_to(px0 + 40 + x * (px1 - px0 - 80), midy - y * 95)
            c.set_line_width(3.5); c.set_source_rgba(*WAVE, pa); c.stroke()
            hx, hy = CHIRP[n - 1]
            hx = px0 + 40 + hx * (px1 - px0 - 80); hy = midy - hy * 95
            glowdot(g, hx, hy, 40, WAVE, 0.9 * pa)
    ga = prog(lt, 5.0, 5.6)
    if ga > 0:
        gx, gy = 540, 1270
        c.save(); c.translate(gx, gy); c.scale(1, 0.55)
        p = cairo.RadialGradient(0, 0, 0, 0, 0, 230)
        p.add_color_stop_rgba(0, 1, .96, .85, 0.95 * ga); p.add_color_stop_rgba(0.25, 1, .85, .6, 0.55 * ga)
        p.add_color_stop_rgba(1, 1, .8, .55, 0)
        c.set_source(p); c.arc(0, 0, 230, 0, TAU); c.fill(); c.restore()
        glowdot(g, gx, gy, 200, (1, .85, .6), 0.5 * ga)
        ka = prog(lt, 5.8, 6.1)
        if ka > 0:
            red = prog(lt, 6.1, 8.8)
            kc = lerpc((0.8, 0.9, 1), (1, 0.35, 0.2), red)
            kx, ky = gx + 120, gy - 40
            glowdot(g, kx, ky, 70, kc, ka)
            glowdot(c, kx, ky, 26, kc, ka)
            c.arc(kx, ky, 6, 0, TAU); c.set_source_rgba(1, 1, 1, ka); c.fill()
            la = prog(lt, 6.3, 6.7)
            c.move_to(kx + 18, ky - 18); c.line_to(kx + 90, ky - 90); c.set_line_width(2)
            c.set_source_rgba(1, 1, 1, 0.7 * la); c.stroke()
            txt(c, "kilonova", kx + 100, ky - 98, 32, FONT_B, kc, la, align='l')
        txt(c, "galaxy NGC 4993  ·  130 million light-years away", 540, 1440, 30, FONT_M, (0.85, 0.87, 0.95), 0.85 * ga)
    caption(c, g, "How do we know?", lt, 0.1, 1.9, y=430, size=100)
    caption(c, g, "In 2017, detectors caught ripples in spacetime from a neutron star crash.", lt, 1.9, 5.3, y=400, size=74)
    caption(c, g, "Telescopes then saw it glow, lit by freshly made heavy elements.", lt, 5.3, 9.0, y=400, size=76)


# ------------------------------------------------------------------ S6 how much
EARTHC = hexc('3d8bff')


def s6(c, g, lt):
    ea = prog(lt, 0.2, 0.5)
    shrink = 1 - 0.25 * eio(prog(lt, 3.7, 4.4))
    ball(c, 200, 1060, 80, EARTHC, ea)
    c.save(); c.arc(200, 1060, 80, 0, TAU); c.clip()
    for (dx, dy, r) in [(-20, -25, 30), (25, 15, 24), (-35, 30, 16)]:
        c.arc(200 + dx, 1060 + dy, r, 0, TAU); c.set_source_rgba(*hexc('4fbf6a'), 0.75 * ea); c.fill()
    c.restore()
    glowdot(g, 200, 1060, 130, EARTHC, 0.5 * ea)
    txt(c, "Earth", 200, 1185, 34, FONT_SB, WHITE, ea)
    xs = [430, 650, 870]
    for k, x in enumerate(xs):
        a = prog(lt, 0.7 + 0.35 * k, 0.95 + 0.35 * k)
        s = eback(prog(lt, 0.7 + 0.35 * k, 1.1 + 0.35 * k)) * shrink
        if a > 0:
            ball(c, x, 1060, 80 * s, GOLD_M, a)
            glowdot(g, x, 1060, 140 * s, GOLD_M, 0.6 * a)
            sparkle(c, g, x - 30 * s, 1030, 16 * max(0.0, math.sin(lt * 3 + k)) ** 2, a)
    ga = prog(lt, 1.8, 2.1)
    txt(c, "gold", 650, 1185, 34, FONT_SB, GOLD, ga)
    caption(c, g, "Estimates vary widely between studies.", lt, 1.4, 3.7, y=1300, size=36, font=FONT_M, maxw=900, stagger=0.03, base=(0.85, 0.87, 0.95))
    qa = prog(lt, 4.0, 4.4)
    if qa > 0:
        sx, sy = 540, 1380
        for k in range(12):
            ang = k * TAU / 12 + lt * 0.3
            r0, r1 = 30, 75 + 15 * math.sin(lt * 5 + k)
            c.move_to(sx + r0 * math.cos(ang), sy + r0 * math.sin(ang)); c.line_to(sx + r1 * math.cos(ang), sy + r1 * math.sin(ang))
            c.set_line_width(5); c.set_line_cap(cairo.LINE_CAP_ROUND); c.set_source_rgba(1, .8, .5, 0.8 * qa); c.stroke()
        glowdot(g, sx, sy, 120, (1, .7, .4), 0.8 * qa)
        c.arc(sx, sy, 22, 0, TAU); c.set_source_rgba(1, 1, .9, qa); c.fill()
        txt(c, "rare exploding stars?", sx, sy + 130, 32, FONT_SB, (1, .8, .5), qa)
    caption(c, g, "Estimates say that one crash made several Earths' worth of ^gold.^", lt, 0.1, 3.7, y=400, size=76)
    caption(c, g, "Rare exploding stars may make gold too. Scientists still debate the mix.", lt, 3.7, 7.3, y=400, size=74)


# ------------------------------------------------------------------ S7 gold on Earth
_r = np.random.default_rng(707)
GDOTS = [(_r.uniform(0, TAU), _r.uniform(170, 300), _r.uniform(0, TAU), _r.uniform(20, 135), _r.uniform(0, 0.8)) for _ in range(70)]
METEORS = [(3.9 + 0.45 * k, _r.uniform(-2.3, -0.9)) for k in range(7)]
EC = (540, 1120)
ER = 330


def s7(c, g, lt):
    cool = eio(prog(lt, 3.4, 4.6))
    cx, cy = EC
    glowdot(g, cx, cy, ER * 1.25, lerpc((1, .45, .2), (0.3, 0.5, 1), cool), 0.45)
    p = cairo.RadialGradient(cx, cy, 140, cx, cy, ER)
    p.add_color_stop_rgb(0, *lerpc(hexc('ff6a2a'), hexc('a8341a'), cool))
    p.add_color_stop_rgb(1, *lerpc(hexc('c2380e'), hexc('6e1f10'), cool))
    c.arc(cx, cy, ER, 0, TAU); c.set_source(p); c.fill()
    for k in range(10):
        ang = k * 0.63 + lt * 0.15
        rr = 200 + 60 * math.sin(k * 1.7)
        x, y = cx + rr * math.cos(ang), cy + rr * math.sin(ang)
        q = cairo.RadialGradient(x, y, 0, x, y, 70)
        q.add_color_stop_rgba(0, 1, .7, .3, 0.25 * (1 - cool)); q.add_color_stop_rgba(1, 1, .7, .3, 0)
        c.set_source(q); c.arc(x, y, 70, 0, TAU); c.fill()
    c.arc(cx, cy, ER, 0, TAU); c.set_line_width(10 + 12 * cool)
    c.set_source_rgb(*lerpc(hexc('ffb060'), hexc('5a4030'), cool)); c.stroke()
    q = cairo.RadialGradient(cx - 30, cy - 30, 10, cx, cy, 140)
    q.add_color_stop_rgb(0, *hexc('fff1b0')); q.add_color_stop_rgb(0.6, *hexc('ffc23a')); q.add_color_stop_rgb(1, *hexc('d08a10'))
    c.arc(cx, cy, 140, 0, TAU); c.set_source(q); c.fill()
    glowdot(g, cx, cy, 200, GOLD_M, 0.5)
    for ang, r0, ang2, r1, stg in GDOTS:
        u = eio(prog(lt, 0.5 + stg, 2.6 + stg))
        a_ = lerp(ang, ang2, u)
        r = lerp(r0, r1, u)
        x, y = cx + r * math.cos(a_), cy + r * math.sin(a_)
        c.arc(x, y, 5.5, 0, TAU); c.set_source_rgba(*GOLD_L, 0.95); c.fill()
        g.arc(x, y, 14, 0, TAU); g.set_source_rgba(*GOLD_M, 0.6); g.fill()
    for tm, ang in METEORS:
        tau = lt - tm
        hx, hy = cx + (ER + 4) * math.cos(ang), cy + (ER + 4) * math.sin(ang)
        if -0.5 < tau < 0:
            u = 1 + tau / 0.5
            sx, sy = hx + 700 * (1 - u) * 0.8, hy - 700 * (1 - u)
            c.move_to(sx + 90, sy - 110); c.line_to(sx, sy); c.set_line_width(7); c.set_line_cap(cairo.LINE_CAP_ROUND)
            c.set_source_rgba(1, .85, .6, 0.8); c.stroke()
            glowdot(g, sx, sy, 50, (1, .8, .5), 1.0)
        elif tau >= 0:
            if tau < 0.5:
                glowdot(g, hx, hy, 90, (1, .85, .5), 1 - tau / 0.5)
            for j in range(4):
                jx = hx + 16 * math.cos(ang + 1.6 + j * 1.1)
                jy = hy + 16 * math.sin(ang + 1.6 + j * 1.1)
                tw = 0.5 + 0.5 * math.sin(lt * 5 + j + tm)
                c.arc(jx, jy, 4.5, 0, TAU); c.set_source_rgba(*GOLD_L, 0.9); c.fill()
                g.arc(jx, jy, 12, 0, TAU); g.set_source_rgba(*GOLD_M, 0.5 + 0.4 * tw); g.fill()
    caption(c, g, "On young, molten Earth, most gold sank into the core.", lt, 0.1, 3.6, y=410, size=80)
    caption(c, g, "The gold we mine likely arrived later, on meteorites.", lt, 3.6, 7.5, y=410, size=80)


# ------------------------------------------------------------------ S8 outro
def s8(c, g, lt):
    ra = 1 - prog(lt, 3.0, 3.5)
    gold_dust(c, g, lt + 30, 1.0)
    if ra > 0:
        ring_scene(c, g, lt + 20, 540, 1120, 300, ra)
    caption(c, g, "So your ring? Most likely star-crash debris.", lt, 0.1, 3.3, y=420, size=86)
    caption(c, g, "Next: *carbon*", lt, 3.3, 7.0, y=430, size=104, fout=0.01)
    ta = prog(lt, 3.5, 3.8)
    tile(c, g, 540, 900, 300, 350, 6, CARBON, alpha=ta, scale=eback(prog(lt, 3.5, 4.0)), glow=0.45 + 0.15 * math.sin(lt * 4))
    txt(c, "Follow so you don't miss it.", 540, 1185, 46, FONT_SB, WHITE, prog(lt, 4.0, 4.4))
    txt(c, "@atomariumhq", 540, 1262, 52, FONT_XB, GREEN, prog(lt, 4.3, 4.7))
    gtxt(g, "@atomariumhq", 540, 1262, 52, FONT_XB, GREEN, 0.4 * prog(lt, 4.3, 4.7))


core.SCENES = [(0.0, 7.0, s1), (6.6, 14.6, s2), (14.2, 25.5, s3), (25.1, 35.0, s4), (34.6, 43.6, s5),
               (43.2, 50.5, s6), (50.1, 57.6, s7), (57.2, TOTAL, s8)]

import json
_nj = os.path.join(HERE, 'narration.json')
if os.path.exists(_nj) and os.environ.get('NO_NARRATION') != '1':
    _n = json.load(open(_nj))
    _old, _new = _n['old'], _n['new']
    core.TIMEMAP = lambda T: float(np.interp(T, _new, _old))
    core.OUT_TOTAL = _n['total']

if __name__ == '__main__':
    core.main()
