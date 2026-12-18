// Timing helpers shared by every Remotion episode.
// Episodes are written in "animation time" (the bounds in lines.json), exactly like the Python engine.
// narration.json (made by engine/narrate.py) maps animation time <-> final video time.
export type NarrationMap = {old: number[]; new: number[]; total: number};

export const interp = (x: number, xs: number[], ys: number[]) => {
  if (x <= xs[0]) return ys[0];
  if (x >= xs[xs.length - 1]) return ys[ys.length - 1];
  let lo = 0;
  let hi = xs.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (xs[mid] <= x) lo = mid;
    else hi = mid;
  }
  const u = (x - xs[lo]) / (xs[hi] - xs[lo] || 1);
  return ys[lo] + u * (ys[hi] - ys[lo]);
};

export const makeTimeline = (n: NarrationMap) => ({
  toAnim: (videoT: number) => interp(videoT, n.new, n.old),
  toVideo: (animT: number) => interp(animT, n.old, n.new),
  videoTotal: n.total,
  animTotal: n.old[n.old.length - 1],
});

// Same easing helpers as engine/core.py
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const prog = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
export const eio = (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
export const eo = (u: number) => 1 - Math.pow(1 - u, 3);
export const eback = (u: number) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2);
};
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const XF = 0.4; // crossfade between scenes, seconds of animation time
