#!/usr/bin/env python3
"""Narration for Atomarium episodes (Kokoro TTS, voice af_heart).

Each line of narration belongs to one segment of the original animation timeline
(the caption it is read with). The voice decides how long each segment lasts in the
final video, and narration.json records the old -> new time map that render.py and
audio.py use to retime picture and sound.

usage: narrate.py <episode_dir> <kokoro_model.onnx> <voices.bin>
The episode dir holds lines.json: {"bounds": [t0, t1, ...], "lines": ["...", ...]}
with len(bounds) == len(lines) + 1 (old-timeline seconds).
"""
import sys, os, json
import numpy as np
import soundfile as sf

VOICE = "af_heart"
SPEED = 1.1
PAD = 0.32        # pause after each line (s)
LEAD = 0.12       # voice starts this long after its segment starts
MIN_STRETCH = 0.78  # a segment never plays faster than 1/0.78 of its original speed


def trim(a, sr, thr=0.006):
    idx = np.where(np.abs(a) > thr)[0]
    if len(idx) == 0:
        return a
    s = max(0, idx[0] - int(0.02 * sr)); e = min(len(a), idx[-1] + int(0.05 * sr))
    return a[s:e]


def main():
    ep, model, voices = sys.argv[1], sys.argv[2], sys.argv[3]
    from kokoro_onnx import Kokoro
    spec = json.load(open(os.path.join(ep, 'lines.json')))
    bounds, lines = spec['bounds'], spec['lines']
    assert len(bounds) == len(lines) + 1
    k = Kokoro(model, voices)
    clips, sr = [], 24000
    for line in lines:
        a, sr = k.create(line, voice=VOICE, speed=SPEED, lang="en-us")
        clips.append(trim(np.asarray(a, dtype=np.float32), sr))
    new_b = [0.0]
    for i, a in enumerate(clips):
        old = bounds[i + 1] - bounds[i]
        need = LEAD + len(a) / sr + PAD
        new_b.append(new_b[-1] + max(need, MIN_STRETCH * old))
    total = new_b[-1]
    track = np.zeros(int((total + 0.5) * sr), dtype=np.float32)
    for i, a in enumerate(clips):
        s = int((new_b[i] + LEAD) * sr)
        track[s:s + len(a)] += a
    sf.write(os.path.join(ep, 'narration.wav'), track, sr)
    json.dump({"old": bounds, "new": new_b, "total": total, "voice": VOICE, "speed": SPEED,
               "durations": [round(len(a) / sr, 3) for a in clips]}, open(os.path.join(ep, 'narration.json'), 'w'), indent=1)
    for i, line in enumerate(lines):
        print(f"{bounds[i]:6.2f}->{new_b[i]:6.2f}  {len(clips[i]) / sr:5.2f}s  x{(new_b[i + 1] - new_b[i]) / (bounds[i + 1] - bounds[i]):.2f}  {line}")
    print("total", round(total, 2))


if __name__ == '__main__':
    main()
