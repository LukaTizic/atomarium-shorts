import React, {createContext, useContext, useMemo} from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {eio, makeTimeline, prog, XF, type NarrationMap} from '../lib/timeline';
import {mulberry32} from '../lib/nucleus';
import {H, W} from '../lib/style';
import {SeriesTag} from './Text';

type Ctx = {t: number; total: number};
const AnimTime = createContext<Ctx>({t: 0, total: 1});

/** Animation time of the current frame (seconds, lines.json clock). */
export const useAnimTime = () => useContext(AnimTime);

/**
 * Wraps an episode: converts the video frame to animation time through narration.json,
 * draws the engine's space background, the twinkles, the series tag and the final fade.
 */
export const EpisodeFrame: React.FC<{narration: NarrationMap; tag: string; endFade?: boolean; children: React.ReactNode}> = ({
  narration,
  tag,
  endFade = true,
  children,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const tl = useMemo(() => makeTimeline(narration), [narration]);
  const t = tl.toAnim(frame / fps);
  const total = tl.animTotal;
  // endFade=false for looping episodes (Ep. 06+): the last frame must match the first, not fade to black.
  const fade = endFade ? 1 - prog(t, total - 0.35, total) : 1;
  return (
    <AnimTime.Provider value={{t, total}}>
      <AbsoluteFill style={{backgroundColor: '#020309'}}>
        <AbsoluteFill style={{opacity: fade}}>
          <Img src={staticFile('bg_space.jpg')} style={{position: 'absolute', width: W, height: H}} />
          <Twinkles t={t} />
          {children}
          <div style={{opacity: endFade ? 1 - prog(t, total - 0.4, total) : 1}}>
            <SeriesTag text={tag} />
          </div>
        </AbsoluteFill>
      </AbsoluteFill>
    </AnimTime.Provider>
  );
};

const TW = (() => {
  const r = mulberry32(21);
  return Array.from({length: 45}, () => ({x: r() * W, y: r() * H, s: 1.2 + r() * 1.1, ph: r() * 6.283, f: 1.4 + r() * 1.8}));
})();

const Twinkles: React.FC<{t: number}> = ({t}) => (
  <>
    {TW.map((p, i) => {
      const a = 0.3 + 0.7 * Math.pow(0.5 + 0.5 * Math.sin(t * p.f + p.ph), 3);
      return (
        <div
          key={i}
          style={{
            position: 'absolute',
            left: p.x - p.s,
            top: p.y - p.s,
            width: 2 * p.s,
            height: 2 * p.s,
            borderRadius: '50%',
            background: '#fff',
            opacity: a * 0.9,
            boxShadow: `0 0 ${p.s * 4}px rgba(205,215,255,${a * 0.5})`,
          }}
        />
      );
    })}
  </>
);

/**
 * One scene, active from st to en (animation time), with the engine's 0.4 s crossfades.
 * children(lt) gets the scene's local time. Nothing is mounted outside the scene's window,
 * so 3D canvases only exist while visible.
 */
export const Scene: React.FC<{st: number; en: number; children: (lt: number) => React.ReactNode}> = ({st, en, children}) => {
  const {t, total} = useAnimTime();
  if (t < st || t > en) return null;
  let a = 1;
  if (st > 0) a = Math.min(a, eio(prog(t, st, st + XF)));
  if (en < total) a = Math.min(a, 1 - eio(prog(t, en - XF, en)));
  if (a <= 0.001) return null;
  return <AbsoluteFill style={{opacity: a}}>{children(t - st)}</AbsoluteFill>;
};
