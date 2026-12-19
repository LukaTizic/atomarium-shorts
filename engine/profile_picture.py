#!/usr/bin/env python3
"""Atomarium profile picture (the atom logo used on Instagram, TikTok and YouTube), redrawn as vectors at any size.
Traced from the live 240x240 Instagram picture on 19 Dec 2026: navy background, 19-ball nucleus
(protons red, neutrons white), green orbit tilted 30 degrees, amber electron. Safe for a circular crop.
Usage: python3 engine/profile_picture.py out.png [size]"""
import math
import sys

import cairocffi as cairo

BG = (11, 15, 42)
RED = (255, 80, 94)
WHITE = (235, 239, 250)
GREEN = (93, 253, 145)
AMBER = (249, 195, 63)

# layout in a 960 x 960 frame (traced)
CX, CY = 479.0, 480.0          # orbit centre
A, B = 381.0, 136.0            # orbit semi-axes
PHI = math.radians(-30.0)      # orbit tilt (up to the right)
RING_W = 28.0
BALL_R = 32.0
BALL_EDGE = 2.5
ROWS = [  # (y, first x, colours) with a 66 px hex step
    (367, 414, 'WRR'),
    (424, 381, 'WRWW'),
    (481, 348, 'RWRRW'),
    (538, 381, 'RRWR'),
    (594, 414, 'WWR'),
]
ELECTRON = (789.0, 391.0, 31.0)
ELECTRON_EDGE = 4.5


def rgb(c):
    return tuple(v / 255 for v in c)


def orbit_path(ctx, t0, t1, steps=400):
    for k in range(steps + 1):
        t = t0 + (t1 - t0) * k / steps
        u, v = A * math.cos(t), B * math.sin(t)
        x = CX + u * math.cos(PHI) - v * math.sin(PHI)
        y = CY + u * math.sin(PHI) + v * math.cos(PHI)
        (ctx.move_to if k == 0 else ctx.line_to)(x, y)


def draw(size, path):
    surf = cairo.ImageSurface(cairo.FORMAT_RGB24, size, size)
    ctx = cairo.Context(surf)
    ctx.scale(size / 960, size / 960)
    ctx.set_source_rgb(*rgb(BG))
    ctx.paint()
    ctx.set_line_cap(cairo.LINE_CAP_BUTT)
    # back half of the orbit (behind the nucleus): the upper side
    ctx.set_source_rgb(*rgb(GREEN))
    ctx.set_line_width(RING_W)
    orbit_path(ctx, math.pi + 0.03, 2 * math.pi - 0.03)
    ctx.stroke()
    # nucleus
    for y, x0, cols in ROWS:
        for k, c in enumerate(cols):
            x = x0 + 66 * k
            ctx.arc(x, y, BALL_R + BALL_EDGE, 0, 2 * math.pi)
            ctx.set_source_rgb(*rgb(BG))
            ctx.fill()
            ctx.arc(x, y, BALL_R, 0, 2 * math.pi)
            ctx.set_source_rgb(*rgb(RED if c == 'R' else WHITE))
            ctx.fill()
    # front half (over the nucleus): dark edge first, slightly longer, which leaves the small notches at both ends
    ctx.set_source_rgb(*rgb(BG))
    ctx.set_line_width(RING_W + 2 * BALL_EDGE + 2)
    orbit_path(ctx, -0.045, math.pi + 0.045)
    ctx.stroke()
    ctx.set_source_rgb(*rgb(GREEN))
    ctx.set_line_width(RING_W)
    orbit_path(ctx, -0.03, math.pi + 0.03)
    ctx.stroke()
    # electron
    ex, ey, er = ELECTRON
    ctx.arc(ex, ey, er + ELECTRON_EDGE, 0, 2 * math.pi)
    ctx.set_source_rgb(*rgb(BG))
    ctx.fill()
    ctx.arc(ex, ey, er, 0, 2 * math.pi)
    ctx.set_source_rgb(*rgb(AMBER))
    ctx.fill()
    surf.write_to_png(path)


if __name__ == '__main__':
    draw(int(sys.argv[2]) if len(sys.argv) > 2 else 2048, sys.argv[1])
