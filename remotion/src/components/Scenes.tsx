// Reusable 3D scenes for Atomarium episodes (from Ep. 09). Each takes the scene's local time `lt`.
// Built from the Ep. 05-08 scenes so new episodes only write what is new to their element.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Label, Pill} from './Text';
import {Tile} from './Tile';
import {Stage, frameAt, toScreen, type Camera3D} from './three/Stage';
import {Debris, Glow, GlowStar, OnionStar, Shock, StarField, type Layer} from './three/Bodies';
import {glowTexture} from './three/textures';
import {mulberry32, type Vec3} from '../lib/nucleus';
import {eback, eio, eo, lerp, prog} from '../lib/timeline';
import {COLORS, FONT} from '../lib/style';

/** A star at least 8x the Sun, with the Sun for scale. */
export const GiantStarScene: React.FC<{lt: number; pill?: string; seed?: number; pillY?: number}> = ({lt, pill = "at least 8x the Sun's mass", seed = 902, pillY = 1490}) => {
  const e = eio(prog(lt, 0, 3.8));
  const cam: Camera3D = {pos: [lerp(0.2, 0.9, e), 0.1, lerp(21, 12, e)], target: [0, 0.49, 0], fov: 36};
  const sunPos: Vec3 = [-1.9, -1.9, 1.5];
  const sun = toScreen(sunPos, cam);
  return (
    <>
      <Stage cam={cam}>
        <StarField count={1200} radius={90} seed={seed} size={0.5} />
        <GlowStar radius={1.6} colors={['#ffc070', '#fff1c8', '#ff8a3a']} rim="#ffb070" halo="#ff9a4a" haloSize={4.2} intensity={1.1} spin={lt * 0.02} seed={11} />
        <GlowStar pos={sunPos} radius={0.16} colors={['#ffe08a', '#fff6cc', '#ffb030']} halo="#ffcf4a" haloSize={5} seed={2} />
      </Stage>
      <Label text="Sun" x={sun.x} y={sun.y + 70} color="#ffd27a" from={0.6} size={36} now={lt} />
      <Pill text={pill} x={540} y={pillY} color={COLORS.amber} from={1.2} size={38} now={lt} />
    </>
  );
};

/** A massive star cut open, layers labelled one by one; `hi` highlights a layer (e.g. a burning shell). */
export const OnionScene: React.FC<{lt: number; layers: Layer[]; labelFrom?: number[]; hi?: number; glow?: number; open?: number; labelX?: number}> = ({lt, layers, labelFrom, hi = -1, glow = 0.3, open, labelX = 800}) => {
  const op = open ?? eio(prog(lt, 0.4, 2.2));
  const cam = frameAt([0, 0, 0], lerp(14.3, 12.4, eio(prog(lt, 3.0, 7.0))), Math.PI / 4 - 0.05 + lt * 0.008, 0.07, -120, 120);
  const R = 1.6;
  const rows = layers.map((L, i) => {
    const inner = (layers[i + 1]?.r ?? 0) * R;
    return {L, i, p: toScreen([(L.r * R + inner) / 2, 0, 0.001], cam)};
  });
  const from = (i: number) => labelFrom?.[i] ?? 1.6 + 0.4 * i;
  return (
    <>
      <Stage cam={cam}>
        <StarField count={1200} radius={90} seed={903} size={0.5} />
        <ambientLight intensity={0.5} />
        <pointLight position={[5, 4, 6]} intensity={120} color="#fff0e0" />
        <OnionStar radius={R} layers={layers} open={op} spin={lt * 0.02} highlight={hi} glowCore={glow} />
      </Stage>
      <svg width={1080} height={1920} style={{position: 'absolute', left: 0, top: 0}}>
        {rows.map(({L, i, p}) => {
          const a = prog(lt, from(i), from(i) + 0.3);
          return a > 0 ? <line key={i} x1={p.x} y1={p.y} x2={labelX - 10} y2={780 + i * 110} stroke={L.color} strokeWidth={2.5} opacity={0.7 * a} /> : null;
        })}
      </svg>
      {rows.map(({L, i}) => (
        <div key={i} style={{position: 'absolute', left: labelX, top: 780 + i * 110 - 30, opacity: prog(lt, from(i), from(i) + 0.3), fontFamily: FONT.family, fontWeight: FONT.xb, fontSize: hi === i ? 40 : 34, color: L.color, textShadow: '0 3px 0 rgba(0,0,0,0.5)'}}>
          {L.label}
        </div>
      ))}
    </>
  );
};

/** Core collapse and supernova; debris in the episode's colours. Boom at `boomAt` (local time). */
export const SupernovaScene: React.FC<{lt: number; layers: Layer[]; colors: string[]; boomAt?: number}> = ({lt, layers, colors, boomAt = 1.3}) => {
  const boom = lt - boomAt;
  const pull = eo(prog(lt, boomAt, boomAt + 3));
  const cam = frameAt([0, 0, 0], 11.5 + 9 * pull, Math.PI / 4 - 0.02 + lt * 0.01, 0.16, -120 * (1 - pull), 120);
  const n = layers.length;
  return (
    <Stage cam={cam}>
      <StarField count={1200} radius={90} seed={904} size={0.5} />
      <ambientLight intensity={0.5} />
      <pointLight position={[5, 4, 6]} intensity={120} color="#fff0e0" />
      {boom < 0 ? (
        <>
          <OnionStar radius={1.6} layers={layers} open={1} spin={lt * 0.02} highlight={n - 1} glowCore={0.4 + 0.6 * prog(lt, 0.3, boomAt)} squeeze={layers.map((_, i) => (i === n - 1 ? 1 - 0.7 * prog(lt, 0.2, boomAt - 0.1) : 1))} />
          <Glow size={1.6 + 2.5 * prog(lt, boomAt - 0.5, boomAt)} color="#ffffff" opacity={prog(lt, boomAt - 0.7, boomAt)} depthTest={false} />
        </>
      ) : (
        <>
          <Glow size={22 * Math.exp(-1.2 * boom) + 2} color="#fff1d0" opacity={Math.min(1, Math.exp(-0.9 * boom) * 1.2)} depthTest={false} />
          <Shock age={boom} speed={9} color="#ffd9a0" life={2.4} />
          <Debris age={boom} count={900} speed={11} seed={905} size={0.08} towardCamera={[0.55, 0.1, 0.83]} colors={colors} fade={9} />
        </>
      )}
    </Stage>
  );
};

/** A young Sun with a dusty disc forming planets; `spark` colours the episode's element in the dust. */
export const NewWorldsScene: React.FC<{lt: number; spark: string}> = ({lt, spark}) => {
  const cam: Camera3D = {pos: [0, 2.4 - 0.2 * lt, 11.5 - 0.5 * lt], target: [0, -0.3, 0], fov: 38};
  const dust = useMemo(() => {
    const r = mulberry32(906);
    return Array.from({length: 480}, () => ({rad: 0.7 + 4.0 * Math.sqrt(r()), a: r() * Math.PI * 2, y: (r() - 0.5) * 0.18, el: r() < 0.25, s: 0.06 + 0.12 * r()}));
  }, []);
  const planets: [number, number, string, number][] = [
    [1.6, 1.4, '#c9b8a0', 0.11],
    [2.6, 0.9, '#e0b070', 0.15],
    [3.5, 0.65, '#3d8bff', 0.17],
  ];
  return (
    <Stage cam={cam}>
      <StarField count={1200} radius={90} seed={907} size={0.5} />
      <GlowStar pos={[0, -0.8, 0]} radius={0.35} colors={['#ffe08a', '#fff6cc', '#ffb030']} halo="#ffcf4a" haloSize={6} seed={2} spin={lt * 0.05} />
      {dust.map((d, i) => {
        const a = d.a + lt * (0.9 / Math.pow(d.rad, 1.5));
        return <Glow key={i} pos={[Math.cos(a) * d.rad, -0.8 + d.y, Math.sin(a) * d.rad]} size={d.el ? d.s * 1.5 : d.s} color={d.el ? spark : '#ffd8a8'} opacity={0.8 * (1 - 0.5 * prog(lt, 1.5, 3.4))} />;
      })}
      <ambientLight intensity={0.35} />
      <pointLight position={[0, -0.8, 0]} intensity={140} color="#fff0c0" />
      {planets.map(([rad, w, col, s], i) => {
        const a = lt * w + i * 2;
        const g = eback(prog(lt, 0.8 + i * 0.4, 1.4 + i * 0.4));
        return g > 0 ? (
          <mesh key={i} position={[Math.cos(a) * rad, -0.8, Math.sin(a) * rad]} scale={s * g * 1.6}>
            <sphereGeometry args={[1, 48, 32]} />
            <meshStandardMaterial color={col} roughness={0.7} />
          </mesh>
        ) : null;
      })}
    </Stage>
  );
};

/** A supernova remnant shell (Cassiopeia A style) with the episode's element glowing in `hiColor` knots. */
export const RemnantScene: React.FC<{lt: number; hiColor: string; hiShare?: number; children?: React.ReactNode}> = ({lt, hiColor, hiShare = 0.12, children}) => {
  const {geo, tex} = useMemo(() => {
    const r = mulberry32(908);
    const n = 5200;
    const pos = new Float32Array(n * 3);
    const col = new Float32Array(n * 3);
    const base = [new THREE.Color('#ff7a5a'), new THREE.Color('#ffd25a'), new THREE.Color('#b47cff'), new THREE.Color('#6fb8ff')];
    const hi = new THREE.Color(hiColor);
    const knots: Vec3[] = Array.from({length: 7}, () => {
      const u = r() * 2 - 1;
      const th = r() * Math.PI * 2;
      const s = Math.sqrt(1 - u * u);
      return [s * Math.cos(th), u, s * Math.sin(th)];
    });
    for (let i = 0; i < n; i++) {
      let d: Vec3 = [r() * 2 - 1, r() * 2 - 1, r() * 2 - 1];
      const isHi = r() < hiShare;
      if (isHi) {
        const k = knots[Math.floor(r() * knots.length)];
        d = [k[0] + 0.25 * (r() - 0.5), k[1] + 0.25 * (r() - 0.5), k[2] + 0.25 * (r() - 0.5)];
      }
      const l = Math.hypot(...d) || 1;
      d = [d[0] / l, d[1] / l, d[2] / l];
      const rad = 1.7 + 0.5 * r();
      const c = isHi ? hi : base[Math.floor(r() * base.length)];
      pos.set([d[0] * rad, d[1] * rad, d[2] * rad], i * 3);
      const k2 = (isHi ? 0.85 : 0.45) + 0.4 * r();
      col.set([c.r * k2, c.g * k2, c.b * k2], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return {geo: g, tex: glowTexture(1.6)};
  }, [hiColor, hiShare]);
  const cam = frameAt([0, 0, 0], 17 - 0.3 * lt, 0.2 + 0.04 * lt, 0.1, 0, 140);
  const a = prog(lt, 0.2, 1.2);
  return (
    <>
      <Stage cam={cam}>
        <StarField count={1400} radius={90} seed={909} size={0.5} />
        <group scale={1 + 0.03 * lt}>
          <points geometry={geo}>
            <pointsMaterial map={tex} size={0.2} sizeAttenuation vertexColors transparent opacity={a} blending={THREE.AdditiveBlending} depthWrite={false} />
          </points>
        </group>
        <Glow size={6} color={hiColor} opacity={0.2 * a} />
      </Stage>
      {children}
    </>
  );
};

/** The 2 s outro row (engagement rule 1): small tile, "Next: <name>", @atomariumhq. */
export const NextRow: React.FC<{lt: number; from: number; z: number; name: string; color: string}> = ({lt, from, z, name, color}) => {
  const a = prog(lt, from, from + 0.4);
  if (a <= 0) return null;
  const w = Math.max(608, 420 + name.length * 30);
  const left = 540 - w / 2;
  return (
    <>
      <div style={{position: 'absolute', left, top: 1392, width: w, height: 152, borderRadius: 30, background: 'rgba(11,15,31,0.78)', border: `2px solid ${color}66`, opacity: a}} />
      <Tile z={z} x={left + 82} y={1468} w={110} h={130} color={color} alpha={a} scale={0.9 + 0.1 * eback(prog(lt, from, from + 0.5))} glow={0.5} />
      <div style={{position: 'absolute', left: left + 164, top: 1418, opacity: a, fontFamily: FONT.family, textShadow: '0 3px 0 rgba(0,0,0,0.5)'}}>
        <div style={{fontSize: 50, fontWeight: FONT.xb, color: COLORS.white, lineHeight: 1.05}}>
          Next: <span style={{color}}>{name}</span>
        </div>
        <div style={{fontSize: 32, fontWeight: FONT.xb, color: COLORS.green, marginTop: 6}}>@atomariumhq</div>
      </div>
    </>
  );
};
