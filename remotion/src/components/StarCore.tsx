import React, {useMemo} from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {mulberry32} from '../lib/nucleus';
import {H, W} from '../lib/style';

/** The inside of a star: hot gradient, slow plasma blobs, rising sparks. All driven by the frame. */
export const StarCore: React.FC<{tint?: number}> = ({tint = 0}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const blobs = useMemo(() => {
    const r = mulberry32(7);
    return Array.from({length: 6}, () => ({
      x: r() * W, y: 500 + r() * 1300, s: 380 + r() * 420, ph: r() * 6.28, sp: 0.15 + r() * 0.25,
      c: ['#ff9a3c', '#ff5a1f', '#ffcf7a'][Math.floor(r() * 3)],
    }));
  }, []);
  const sparks = useMemo(() => {
    const r = mulberry32(11);
    return Array.from({length: 70}, () => ({x: r() * W, y: r() * H, v: 30 + r() * 70, s: 1.5 + r() * 3, ph: r() * 6.28}));
  }, []);
  return (
    <AbsoluteFill style={{background: 'radial-gradient(ellipse 85% 60% at 50% 57%, #ff7a2e 0%, #b8360f 24%, #561107 50%, #1a0508 76%, #07040a 100%)'}}>
      {blobs.map((b, i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            left: b.x + 90 * Math.sin(t * b.sp + b.ph) - b.s / 2,
            top: b.y + 70 * Math.cos(t * b.sp * 0.8 + b.ph) - b.s / 2,
            width: b.s,
            height: b.s,
            borderRadius: '50%',
            background: `radial-gradient(circle, ${b.c} 0%, transparent 68%)`,
            opacity: 0.32,
            mixBlendMode: 'screen',
          }}
        />
      ))}
      {sparks.map((p, i) => {
        const y = (((p.y - p.v * t) % H) + H) % H;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: p.x + 8 * Math.sin(t * 1.3 + p.ph),
              top: y,
              width: p.s,
              height: p.s,
              borderRadius: '50%',
              background: '#ffd9a0',
              boxShadow: '0 0 8px #ffb060',
              opacity: 0.5 + 0.4 * Math.sin(t * 3 + p.ph),
            }}
          />
        );
      })}
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 55%, transparent 45%, rgba(4,3,10,0.75) 100%)'}} />
      {tint > 0 ? <AbsoluteFill style={{background: '#0a1430', opacity: tint}} /> : null}
    </AbsoluteFill>
  );
};
