#!/usr/bin/env python3
"""Instagram carousel for Ep. 04 (oxygen): 1080x1350 (4:5) slides built from the episode's scenes.

Usage: python3 carousel.py <out_dir>
Each slide = a title + one line of body text on top of a still from the video, moved up to fit 4:5.
Keep anything important on the cover inside x 40-1040 (the profile grid crops it to 3:4).
"""
import sys, os, math
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', '..', 'engine'))
sys.path.insert(0, HERE)
os.environ['NO_NARRATION'] = '1'
import cv2
import core
import render as R

core.W, core.H = 1080, 1350
core.TAG = ""                              # drawn by head() instead, above the title
R.caption = lambda *a, **k: None          # the video's captions are replaced by slide text
from core import txt, tile, glowdot, rrect, hexc, AMBER, SOFT, WHITE, FONT_M, FONT_SB, FONT_B, FONT_XB

SHIFT = 400          # video y 700-1550 lands at 300-1150
N_SLIDES = 9


def wrap(c, text, size, font, maxw):
    c.select_font_face(font); c.set_font_size(size)
    out, cur = [], ""
    for w in text.split():
        t = (cur + " " + w).strip()
        if cur and c.text_extents(t)[4] > maxw:
            out.append(cur); cur = w
        else:
            cur = t
    out.append(cur)
    return out


def head(c, g, title, body, k):
    txt(c, "ATOMARIUM  ·  HOW EVERY ELEMENT WAS BORN", 540, 78, 24, FONT_SB, SOFT, 0.9, shadow=False)
    core.caption(c, g, title, 5, 0, 10, y=165, size=68, maxw=940)
    lines = wrap(c, body, 36, FONT_M, 900)
    y0 = 1238 - 23 * (len(lines) - 1)
    for i, ln in enumerate(lines):
        txt(c, ln, 540, y0 + 46 * i, 36, FONT_M, hexc('dfe6f5'), 1.0)
    # slide dots
    for i in range(N_SLIDES):
        x = 540 + (i - (N_SLIDES - 1) / 2) * 22
        c.arc(x, 1318, 5 if i == k else 4, 0, 2 * math.pi)
        c.set_source_rgba(1, 1, 1, 0.9 if i == k else 0.3); c.fill()


def scene(c, g, fn, lt, shift=SHIFT):
    c.save(); g.save()
    c.translate(0, -shift); g.translate(0, -shift)
    fn(c, g, lt)
    c.restore(); g.restore()


def cta(c, g, lt):
    els = [(56, hexc('4dff88')), (79, hexc('f2c040')), (6, hexc('d7dde8')), (8, R.OXY)]
    for i, (z, col) in enumerate(els):
        tile(c, g, 180 + i * 180, 640, 150, 180, z, col, glow=0.45)
    c.save(); c.set_dash([12, 10]); rrect(c, 540 - 95, 820, 190, 220, 24)
    c.set_line_width(3); c.set_source_rgba(*R.IRON, 0.9); c.stroke(); c.restore()
    tile(c, g, 540, 930, 150, 180, 26, R.IRON, alpha=0.55, glow=0.2)
    txt(c, "next", 540, 1090, 34, FONT_B, R.IRON, 1.0)


SLIDES = [
    ("You breathe *stardust.*", "Where every oxygen atom in your lungs came from. Swipe.", R.s1, 4.6),
    ("The Big Bang made almost *none.*", "The early universe was hydrogen and helium. Oxygen had to be built later.", R.s2, 3.0),
    ("It's forged in *heavy stars.*", "Stars over 8 times the Sun's mass fuse helium into carbon in their cores.", R.s3, 3.0),
    ("Carbon catches one more *helium.*", "6 + 2 protons = 8. That's oxygen-16, nearly all the oxygen you breathe.", R.s4, 4.2),
    ("Small stars keep it. Big stars *throw it.*", "Sun-like stars lock theirs in white dwarfs. Heavy stars explode and scatter it.", R.s5, 7.2),
    ("We can still see it *flying.*", "Cassiopeia A's debris is oxygen-rich, racing out at thousands of km/s.", R.s6, 10.0),
    ("Now it's part of *you.*", "About 46% of Earth's crust and 65% of your body, by weight.", R.s7, 7.4),
    ("Life set it *free.*", "Oxygen built up in the air about 2.4 billion years ago, once microbes began splitting water.", R.s8, 4.6),
    ("Every element has a *birth story.*", "New episode every day. Follow @atomariumhq so you don't miss iron.", cta, 1.0),
]


def make(k):
    title, body, fn, lt = SLIDES[k]

    def slide(c, g, t):
        if fn is cta:
            fn(c, g, lt)
        else:
            scene(c, g, fn, lt)
        head(c, g, title, body, k)
    return slide


if __name__ == '__main__':
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    core.TOTAL = 100.0
    rd = core.Renderer()
    for k in range(N_SLIDES):
        core.SCENES = [(0.0, 100.0, make(k))]
        img = rd.frame(50.0)
        cv2.imwrite(os.path.join(out, f"{k + 1:02d}.jpg"), img[:, :, :3], [cv2.IMWRITE_JPEG_QUALITY, 92])
        print("slide", k + 1)
