#!/usr/bin/env python3
"""Re-voice an episode's sound effects with engine/sfx_palette.py (owner, 19 Dec 2026: not the same ding for everything).
Rewrites only the timeline section of episodes/<ep>/audio.py (from the first "# A" line to "reverb + mix"):
  bell -> arrive (scene start), impact_ring (next to a thump/boom/firework/zap), marimba (last scene: loop and
          next-episode card), chime (the element's name at 1.5-4.5 s and the loudest remaining moment = the real ding), else kalimba / vibe in turn;
          bells inside loops -> vibe
  pop  -> woodtick / blip / tap in turn; pops inside loops -> bubble
Usage: python3 engine/revoice_sfx.py episodes/ep19-magnesium/audio.py"""
import ast
import re
import sys

MARK = '# sfx palette v2 (19 Dec 2026): sounds from engine/sfx_palette.py, one kind per kind of moment'


def call_arg(line, start):
    """Return the text of the first top-level argument after position `start` (just after '(')."""
    depth, i = 0, start
    while i < len(line):
        c = line[i]
        if c in '([':
            depth += 1
        elif c in ')]':
            if depth == 0:
                return line[start:i]
            depth -= 1
        elif c == ',' and depth == 0:
            return line[start:i]
        i += 1
    return line[start:]


def add_time(line):
    m = re.match(r'\s*add\((SFX|NOISE),\s*', line)
    if not m:
        return None
    expr = call_arg(line, m.end())
    try:
        return float(_num(ast.parse(expr.strip(), mode='eval').body))
    except Exception:
        return None


def _num(node):
    """Evaluate plain arithmetic on number literals (e.g. 31.24 + 1.6); anything with a name fails."""
    if isinstance(node, ast.Constant) and isinstance(node.value, (int, float)):
        return node.value
    if isinstance(node, ast.UnaryOp) and isinstance(node.op, ast.USub):
        return -_num(node.operand)
    if isinstance(node, ast.BinOp):
        l, r = _num(node.left), _num(node.right)
        ops = {ast.Add: lambda: l + r, ast.Sub: lambda: l - r, ast.Mult: lambda: l * r, ast.Div: lambda: l / r}
        return ops[type(node.op)]()
    raise ValueError('not a number')


def main(path):
    src = open(path).read()
    if MARK in src:
        print(path, 'already re-voiced')
        return
    lines = src.split('\n')
    a = next(i for i, l in enumerate(lines) if l.startswith('# A'))
    b = next(i for i, l in enumerate(lines) if 'reverb + mix' in l)
    # scene starts: the first timed add() after each "# X:" section header of the timeline
    starts = []
    for i in range(a, b):
        if re.match(r'# [A-Z]:', lines[i]):
            for j in range(i + 1, b):
                if re.match(r'# [A-Z]:', lines[j]):
                    break
                t = add_time(lines[j]) if not lines[j].startswith(' ') else None
                if t is not None:
                    starts.append(t)
                    break
    last = starts[-1]
    impacts = []
    for l in lines[a:b]:
        if not l.startswith(' ') and re.search(r'\b(thump|boom|firework|zap)\(', l):
            t = add_time(l)
            if t is not None:
                impacts.append(t)
    bells = []  # (line index, t, gain, cls)
    pops = []
    for i in range(a, b):
        l = lines[i]
        loop = l.startswith(' ')
        if re.search(r'(?<![A-Za-z_])bell\(', l):
            t = add_time(l)
            g = re.search(r'gain=([0-9.]+)', l)
            g = float(g.group(1)) if g else 0.0
            if loop or t is None:
                cls = 'vibe'
            elif t >= last - 0.1:
                cls = 'marimba'
            elif any(abs(t - x) <= 0.15 for x in impacts):
                cls = 'impact_ring'
            elif any(-0.1 <= t - s <= 0.35 for s in starts):
                cls = 'arrive'
            else:
                cls = 'other'
            bells.append([i, t, g, cls])
        if re.search(r'(?<![A-Za-z_])pop\(', l):
            pops.append([i, l.startswith(' ')])
    others = [x for x in bells if x[3] == 'other']
    # the real ding twice: the element's name (first ordinary bell 1.5-4.5 s in) and the loudest other moment
    name = next((x for x in others if 1.5 <= x[1] <= 4.5), None)
    if name:
        name[3] = 'chime'
    rest = [x for x in others if x[3] == 'other']
    for x in sorted(rest, key=lambda x: (-x[2], x[1]))[:2 if name is None else 1]:
        x[3] = 'chime'
    k = 0
    for x in bells:
        if x[3] == 'other':
            x[3] = 'kalimba' if k % 2 == 0 else 'vibe'
            k += 1
    for i, t, g, cls in bells:
        lines[i] = re.sub(r'(?<![A-Za-z_])bell\(', cls + '(', lines[i], count=1)
    k = 0
    for i, loop in pops:
        if loop:
            new = 'bubble'
        else:
            new = ['woodtick', 'blip', 'tap'][k % 3]
            k += 1
        lines[i] = re.sub(r'(?<![A-Za-z_])pop\(', new + '(', lines[i])
    # import the palette right after the first block of imports
    imp = next(i for i, l in enumerate(lines) if l.startswith('import json, os'))
    lines[imp + 1:imp + 1] = [
        MARK,
        "sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'engine'))",
        'from sfx_palette import chime, kalimba, vibe, marimba, arrive, impact_ring, woodtick, blip, tap, bubble',
    ]
    open(path, 'w').write('\n'.join(lines))
    counts = {}
    for x in bells:
        counts[x[3]] = counts.get(x[3], 0) + 1
    print(path, 'bells ->', counts, '| pops:', len(pops))


if __name__ == '__main__':
    for p in sys.argv[1:]:
        main(p)
