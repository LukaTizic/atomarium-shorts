import React from 'react';
import {Easing, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {COLORS, FONT, W} from '../lib/style';

const ease = Easing.bezier(0.16, 1, 0.3, 1);
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

const HL: Record<string, string> = {'*': COLORS.amber, '~': COLORS.green, '^': COLORS.gold};

// Same marker syntax as engine/core.py: *amber*, ~green~, ^gold^ (may span several words).
const parse = (text: string) => {
  const out: {w: string; m: string}[] = [];
  let cur = '';
  for (const raw of text.split(' ')) {
    let w = raw;
    let m = cur;
    if (!cur && w[0] in HL) {
      cur = w[0];
      m = cur;
      w = w.slice(1);
    }
    if (cur && w.length && w[w.length - 1] === cur) {
      w = w.slice(0, -1);
      cur = '';
    } else if (cur && /[.,!?]$/.test(w) && w[w.length - 2] === cur) {
      w = w.slice(0, -2) + w[w.length - 1];
      cur = '';
    }
    out.push({w, m});
  }
  return out;
};

/** Word-by-word caption like the Python engine: rise + fade in, fade out at the end. */
export const Caption: React.FC<{text: string; from: number; to: number; y?: number; size?: number; now?: number}> = ({
  text,
  from,
  to,
  y = 410,
  size = 84,
  now,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = now ?? frame / fps;
  if (t < from || t > to) return null;
  const out = interpolate(t, [to - 0.3, to], [1, 0], {...clamp, easing: ease});
  const words = parse(text);
  const inA = interpolate(t, [from, from + 0.4], [0, 1], clamp);
  return (
    <>
    <div
      style={{
        position: 'absolute',
        left: 0,
        width: W,
        top: y - size * 1.9,
        height: size * 5.2,
        background: 'radial-gradient(ellipse 75% 50% at 50% 50%, rgba(2,3,12,0.55) 0%, rgba(2,3,12,0.3) 55%, transparent 100%)',
        opacity: out * inA,
      }}
    />
    <div
      style={{
        position: 'absolute',
        left: (W - 900) / 2,
        width: 900,
        top: y - size * 0.86,
        textAlign: 'center',
        fontFamily: FONT.family,
        fontWeight: FONT.xb,
        fontSize: size,
        lineHeight: 1.16,
        opacity: out,
      }}
    >
      {words.map(({w, m}, i) => {
        const a = interpolate(t, [from + i * 0.06, from + i * 0.06 + 0.38], [0, 1], {...clamp, easing: ease});
        const col = m ? HL[m] : COLORS.white;
        return (
          <span
            key={i}
            style={{
              display: 'inline-block',
              marginRight: '0.24em',
              color: col,
              opacity: a,
              translate: `0px ${(1 - a) * 26}px`,
              textShadow: `0 4px 0 rgba(0,0,0,0.5)${m ? `, 0 0 28px ${col}99` : ''}`,
            }}
          >
            {w}
          </span>
        );
      })}
    </div>
    </>
  );
};

export const SeriesTag: React.FC<{text: string}> = ({text}) => (
  <div
    style={{
      position: 'absolute',
      top: 214 - 27 * 0.86,
      width: W,
      textAlign: 'center',
      fontFamily: FONT.family,
      fontWeight: FONT.sb,
      fontSize: 27,
      letterSpacing: 4.2,
      color: 'rgba(255,255,255,0.62)',
    }}
  >
    {text}
  </div>
);

/** A label centred at (x, y), fading between `from` and `to` seconds. */
export const Label: React.FC<{
  text: string;
  x: number;
  y: number;
  color: string;
  from: number;
  to?: number;
  size?: number;
  now?: number;
}> = ({text, x, y, color, from, to = 1e9, size = 40, now}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = now ?? frame / fps;
  const a =
    interpolate(t, [from, from + 0.3], [0, 1], clamp) * interpolate(t, [to - 0.3, to], [1, 0], clamp);
  if (a <= 0) return null;
  return (
    <div
      style={{
        position: 'absolute',
        left: x - 300,
        width: 600,
        top: y - size * 0.6,
        textAlign: 'center',
        fontFamily: FONT.family,
        fontWeight: FONT.sb,
        fontSize: size,
        color,
        opacity: a,
        textShadow: '0 3px 0 rgba(0,0,0,0.45)',
      }}
    >
      {text}
    </div>
  );
};

export const Pill: React.FC<{text: string; x: number; y: number; color: string; from: number; to?: number; size?: number; now?: number}> = ({
  text,
  x,
  y,
  color,
  from,
  to = 1e9,
  size = 40,
  now,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = now ?? frame / fps;
  const a =
    interpolate(t, [from, from + 0.35], [0, 1], {...clamp, easing: ease}) * interpolate(t, [to - 0.3, to], [1, 0], clamp);
  if (a <= 0) return null;
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        translate: '-50% -50%',
        scale: String(0.85 + 0.15 * a),
        opacity: a,
        padding: `${size * 0.32}px ${size * 0.65}px`,
        borderRadius: 999,
        border: `2.5px solid ${color}bf`,
        background: 'rgba(11,15,31,0.75)',
        boxShadow: `0 0 24px ${color}55`,
        fontFamily: FONT.family,
        fontWeight: FONT.sb,
        fontSize: size,
        color,
        whiteSpace: 'nowrap',
      }}
    >
      {text}
    </div>
  );
};
