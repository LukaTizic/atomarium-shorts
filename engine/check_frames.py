#!/usr/bin/env python3
"""Flag frames that jump suddenly from the previous one (scrambled tiles, half-drawn frames, flicker).

Usage: python3 -I engine/check_frames.py video.mp4 [--allow 60-66 --allow 120-125]
--allow marks frame ranges where a big jump is intended (a flash, a hard cut).
Exit code 1 if any unexpected jump is found. Needs ffmpeg.
"""
import os, statistics, subprocess, sys, tempfile


def main():
    args = sys.argv[1:]
    if not args:
        print(__doc__); sys.exit(2)
    video, allow = args[0], []
    for i, a in enumerate(args):
        if a == '--allow':
            lo, hi = args[i + 1].split('-'); allow.append((int(lo), int(hi)))
    with tempfile.TemporaryDirectory() as d:
        out = os.path.join(d, 'ydif.txt')
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', video, '-vf',
                        f'signalstats,metadata=print:key=lavfi.signalstats.YDIF:file={out}', '-f', 'null', '-'], check=True)
        v = [float(l.split('=')[1]) for l in open(out) if 'YDIF' in l]
    med = statistics.median(v[1:]) if len(v) > 2 else 0
    # A glitch frame jumps away and straight back (two big changes in a row), while real motion
    # (flashes, explosions, crossfades) builds up or dies down over several frames.
    # So compare each change with the frames around it, leaving out its immediate neighbours.
    spikes = []
    for i in range(1, len(v)):
        around = v[max(1, i - 7):max(1, i - 2)] + v[i + 3:i + 8]
        base = statistics.median(around) if around else med
        if v[i] > 8 and v[i] > 4 * base + 3 and not any(lo <= i <= hi for lo, hi in allow):
            spikes.append((i, round(v[i], 1)))
    print(f"{video}: {len(v)} frames, median change {med:.2f}, unexpected jumps: {spikes if spikes else 'none'}")
    sys.exit(1 if spikes else 0)


if __name__ == '__main__':
    main()
