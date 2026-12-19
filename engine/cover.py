#!/usr/bin/env python3
"""Episode cover (1080x1920) in the same style as the videos: the element name (capitalised, no
"How ... was born" since 19 Dec 2026), its tile and "Ep. NN".

    python3 -I engine/cover.py <episode number> <atomic number> <tile colour hex> <out.jpg>
    e.g. python3 -I engine/cover.py 2 79 f2c040 covers/ep02-gold.jpg

Profile grids show only the middle of a tall cover, so the title, tile and episode
number all sit between y 360 and 1400 (inside a centred 3:4 and 4:5 crop)."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cv2
import core
from core import FONT_SB, FONT_XB, W, WHITE, glowdot, hexc, rrect, tile, txt, gtxt

TITLE_SIZE = 200


def title_size(c, text, max_w=940):
    """Largest size up to TITLE_SIZE at which the text fits the cover width."""
    c.select_font_face(FONT_XB); c.set_font_size(TITLE_SIZE)
    w = c.text_extents(text)[4]
    return TITLE_SIZE if w <= max_w else TITLE_SIZE * max_w / w


def title_line(c, g, parts, y, col, size):
    """Draws one centred line made of (text, highlighted) parts."""
    c.select_font_face(FONT_XB); c.set_font_size(size)
    widths = [c.text_extents(s)[4] for s, _ in parts]
    x = W / 2 - sum(widths) / 2
    for (s, hl), w in zip(parts, widths):
        txt(c, s, x, y, size, FONT_XB, col if hl else WHITE, align='l')
        if hl:
            gtxt(g, s, x, y, size, FONT_XB, col, 0.35, align='l')
        x += w


def cover_scene(ep, z, col):
    name = core.ELEM[z][1]  # capitalised, e.g. "Oxygen" (owner, 19 Dec 2026: just the element name)

    def scene(c, g, lt):
        size = min(200, title_size(c, name))  # long names (molybdenum) shrink to fit
        title_line(c, g, [(name, True)], 640, col, size)
        glowdot(g, W / 2, 1020, 520, col, 0.30)
        tile(c, g, W / 2, 1020, 380, 450, z, col, glow=0.75)
        label = f"Ep. {ep:02d}"
        c.select_font_face(FONT_SB); c.set_font_size(44)
        tw = c.text_extents(label)[4]
        pw, ph = tw + 64, 76
        rrect(c, W / 2 - pw / 2, 1315 - ph / 2, pw, ph, ph / 2)
        c.set_source_rgba(*col, 0.14); c.fill_preserve()
        c.set_line_width(2.5); c.set_source_rgba(*col, 0.7); c.stroke()
        txt(c, label, W / 2, 1331, 44, FONT_SB, WHITE, shadow=False)

    return scene


def main():
    ep, z, colour, out = int(sys.argv[1]), int(sys.argv[2]), hexc(sys.argv[3]), sys.argv[4]
    core.TOTAL = 100.0
    core.TAG = ""  # no series line on the cover: just the element name, the tile and "Ep. NN"
    core.SCENES = [(0.0, core.TOTAL, cover_scene(ep, z, colour))]
    img = core.Renderer().frame(10.0)
    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
    cv2.imwrite(out, img[:, :, :3], [cv2.IMWRITE_JPEG_QUALITY, 92])


if __name__ == "__main__":
    main()
