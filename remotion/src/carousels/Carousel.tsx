// Atomarium image carousels: 1080x1350 (4:5) slides for Instagram carousels and TikTok photo posts.
// One still per slide: render with inputProps {deck, i}. Same look as the episodes (starfield, tiles, Inter Display).
import React from 'react';
import * as THREE from 'three';
import {AbsoluteFill} from 'remotion';
import {COLORS, FONT} from '../lib/style';
import {Tile} from '../components/Tile';
import {Stage, type Camera3D} from '../components/three/Stage';
import {Glow, GlowStar, StarField, Shock} from '../components/three/Bodies';
import {Water, DNA, Bone} from '../components/three/Tech';
import {DECKS, type Hero, type SlideData} from './decks';

export const CW = 1080;
export const CH = 1350;

const HL: Record<string, string> = {'*': COLORS.amber, '~': COLORS.green, '^': COLORS.gold};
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
    } else if (cur && /[.,!?:]$/.test(w) && w[w.length - 2] === cur) {
      w = w.slice(0, -2) + w[w.length - 1];
      cur = '';
    }
    out.push({w, m});
  }
  return out;
};
const Rich: React.FC<{text: string}> = ({text}) => (
  <>
    {parse(text).map((p, i) => (
      <span key={i} style={{color: p.m ? HL[p.m] : undefined, textShadow: p.m ? `0 0 28px ${HL[p.m]}66` : undefined}}>
        {p.w}
        {' '}
      </span>
    ))}
  </>
);

// ---------------------------------------------------------------- 3D heroes (centred at y = 400 on the slide)
const HERO_Y = 370;
const HeroStage: React.FC<{cam: Camera3D; children: React.ReactNode}> = ({cam, children}) => (
  <div style={{position: 'absolute', left: 0, top: HERO_Y - 960, width: 1080, height: 1920}}>
    <Stage cam={cam}>
      <StarField count={1500} radius={90} seed={2601} size={0.5} />
      <ambientLight intensity={0.5} />
      <directionalLight position={[4, 5, 6]} intensity={2.3} color="#ffffff" />
      {children}
    </Stage>
  </div>
);
const HeroView: React.FC<{hero: Hero}> = ({hero}) => {
  const cam: Camera3D = {pos: [0, 0, 10], target: [0, 0, 0], fov: 36};
  switch (hero.kind) {
    case 'water':
      return (
        <HeroStage cam={cam}>
          <Water pos={[0, 0, 0]} rot={[0.3, 0.5, 0.1]} scale={0.82} hGlow={0.6} />
          <Glow pos={[0, 0, -2]} size={7} color="#4fd8ff" opacity={0.22} />
        </HeroStage>
      );
    case 'dna':
      return (
        <HeroStage cam={cam}>
          <DNA pos={[0, 0, 0]} rot={[0.15, 0.4, 1.25]} scale={0.42} turns={2} spin={0.6} pColor={hero.color} />
          <Glow pos={[0, 0, -2]} size={7} color={hero.color} opacity={0.2} />
        </HeroStage>
      );
    case 'bone':
      return (
        <HeroStage cam={cam}>
          <Bone pos={[0, 0, 0]} rot={[0.2, 0.3, 0.7]} scale={0.55} />
          <Glow pos={[0, 0, -2]} size={7} color={hero.color} opacity={0.22} />
        </HeroStage>
      );
    case 'star':
      return (
        <HeroStage cam={cam}>
          <GlowStar radius={hero.r ?? 0.75} colors={hero.colors} rim={hero.rim} halo={hero.halo} haloSize={3} intensity={1} spin={0.4} seed={hero.seed ?? 7} />
        </HeroStage>
      );
    case 'supernova':
      return (
        <HeroStage cam={cam}>
          <Glow size={1.2} color="#ffffff" opacity={1} />
          <Glow size={2.8} color={hero.color} opacity={0.7} />
          <Shock age={0.3} speed={4.2} color={hero.color} life={2} />
          <Shock age={0.18} speed={4.2} color="#ffe2b8" life={2} />
          <Glow size={6} color={hero.color} opacity={0.22} />
        </HeroStage>
      );
    case 'nebula':
      return (
        <HeroStage cam={cam}>
          <group rotation={[0.55, 0.15, 0.3]}>
            {[0.78, 0.86, 0.94, 1.02].map((r, k) => (
              <mesh key={k}>
                <torusGeometry args={[r, 0.07 + 0.03 * k, 16, 140]} />
                <meshBasicMaterial color={k % 2 ? hero.color2 : hero.color} transparent opacity={0.16} blending={THREE.AdditiveBlending} depthWrite={false} />
              </mesh>
            ))}
          </group>
          <Glow size={2.9} color={hero.color2} opacity={0.3} />
          <Glow size={1.9} color={hero.color} opacity={0.22} />
          <Glow size={0.5} color="#ffffff" opacity={1} />
          <Glow size={1.1} color="#cfe6ff" opacity={0.6} />
        </HeroStage>
      );
    case 'bigbang':
      return (
        <HeroStage cam={cam}>
          <Glow size={3.2} color="#ffffff" opacity={1} />
          <Glow size={7} color="#ffd9a0" opacity={0.6} />
          <Glow size={13} color="#ff9a5a" opacity={0.25} />
        </HeroStage>
      );
    case 'none':
    default:
      return (
        <HeroStage cam={cam}>
          <Glow size={8} color="#6f8cff" opacity={0.12} />
        </HeroStage>
      );
  }
};

// ---------------------------------------------------------------- slide
const TAG = 'ATOMARIUM  ·  HOW EVERY ELEMENT WAS BORN';

export const SlideView: React.FC<{s: SlideData; n: number; i: number}> = ({s, n, i}) => {
  const tiles = s.tiles ?? [];
  const tw = tiles.length > 3 ? 150 : 190;
  const th = tw * 1.19;
  const gap = tiles.length > 3 ? 22 : 34;
  const rowW = tiles.length * tw + (tiles.length - 1) * gap;
  const tileY = s.tileY ?? 690;
  const textTop = s.textTop ?? 905;
  const bodyTop = s.bodyTop ?? 1085;
  return (
    <AbsoluteFill style={{background: 'radial-gradient(ellipse 120% 80% at 50% 30%, #121a3a 0%, #070a1a 55%, #04050d 100%)', overflow: 'hidden'}}>
      <HeroView hero={s.hero} />
      {/* soft dark band behind the text */}
      <div style={{position: 'absolute', left: 0, top: 800, width: CW, height: 550, background: 'linear-gradient(180deg, rgba(4,5,13,0) 0%, rgba(4,5,13,0.72) 30%, rgba(4,5,13,0.88) 100%)'}} />
      <div style={{position: 'absolute', top: 52, width: CW, textAlign: 'center', fontFamily: FONT.family, fontWeight: FONT.sb, fontSize: 24, letterSpacing: 4, color: 'rgba(255,255,255,0.6)'}}>{TAG}</div>
      {tiles.map((t, k) => (
        <Tile key={k} z={t.z} x={CW / 2 - rowW / 2 + tw / 2 + k * (tw + gap)} y={tileY} w={tw} h={th} color={t.color} glow={0.55} />
      ))}
      {s.kicker ? (
        <div style={{position: 'absolute', top: textTop - 62, width: CW, textAlign: 'center', fontFamily: FONT.family, fontWeight: FONT.b, fontSize: 32, letterSpacing: 3, color: s.kickerColor ?? COLORS.soft}}>{s.kicker}</div>
      ) : null}
      <div style={{position: 'absolute', top: textTop, left: 70, width: CW - 140, textAlign: 'center', fontFamily: FONT.family, fontWeight: FONT.xb, fontSize: s.titleSize ?? 66, lineHeight: 1.12, color: COLORS.white, textShadow: '0 4px 24px rgba(0,0,0,0.6)'}}>
        <Rich text={s.title} />
      </div>
      {s.body ? (
        <div style={{position: 'absolute', top: bodyTop, left: 90, width: CW - 180, textAlign: 'center', fontFamily: FONT.family, fontWeight: FONT.m, fontSize: s.bodySize ?? 36, lineHeight: 1.36, color: 'rgba(235,240,255,0.88)'}}>
          <Rich text={s.body} />
        </div>
      ) : null}
      {/* footer */}
      <div style={{position: 'absolute', bottom: 46, left: 60, fontFamily: FONT.family, fontWeight: FONT.sb, fontSize: 28, color: 'rgba(255,255,255,0.72)'}}>@atomariumhq</div>
      <div style={{position: 'absolute', bottom: 46, right: 60, fontFamily: FONT.family, fontWeight: FONT.sb, fontSize: 28, color: i === 0 ? COLORS.amber : 'rgba(255,255,255,0.55)'}}>
        {i === 0 ? 'Swipe  →' : `${i + 1} / ${n}`}
      </div>
    </AbsoluteFill>
  );
};

export const Carousel: React.FC<{deck: string; i: number}> = ({deck, i}) => {
  const d = DECKS[deck];
  return <SlideView s={d.slides[i]} n={d.slides.length} i={i} />;
};
