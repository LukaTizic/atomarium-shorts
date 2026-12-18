#!/usr/bin/env python3
"""Convert animation times (lines.json clock) to video frame numbers of the narrated episode.

Usage: python3 -I engine/anim_frames.py episodes/ep05-iron 1.2 4.0 8.0
Prints a comma-separated frame list for `npx remotion render ... --frames=<list>` (stills to check),
and the video time of each. Use `--range a b` for a frame range a-b (re-render one scene).
"""
import json, os, sys

import numpy as np


def main():
    if len(sys.argv) < 3:
        print(__doc__); sys.exit(2)
    ep, args = sys.argv[1], sys.argv[2:]
    n = json.load(open(os.path.join(ep, 'narration.json')))
    W = lambda t: float(np.interp(t, n['old'], n['new']))
    if args[0] == '--range':
        a, b = float(args[1]), float(args[2])
        last = int(round(n['total'] * 30)) - 1
        print(f"{max(0, int(W(a) * 30) - 1)}-{min(last, int(W(b) * 30) + 1)}")
        return
    frames = [int(round(W(float(t)) * 30)) for t in args]
    print(','.join(str(f) for f in frames))
    for t, f in zip(args, frames):
        print(f"  anim {t}s -> video {f / 30:.2f}s (frame {f})", file=sys.stderr)


if __name__ == '__main__':
    main()
