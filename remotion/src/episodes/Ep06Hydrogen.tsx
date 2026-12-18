// Episode 06: How Hydrogen Was Born. Second 3D episode; first with the engagement rules
// (WORKFLOW.md "Engagement rules"): "Your..." hook, search phrase on screen from frame 0,
// a 2 s outro with a small "Next" label, and an ending that loops back to the opening shot.
// All times are ANIMATION time (lines.json bounds); EpisodeFrame maps them to the narrated video.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill} from 'remotion';
import narration from '../../../episodes/ep06-hydrogen/narration.json';
import {EpisodeFrame, Scene} from '../components/Episode';
import {Caption, Label, Pill} from '../components/Text';
import {Tile} from '../components/Tile';
import {Stage, frameAt, toScreen, type Camera3D} from '../components/three/Stage';
import {Debris, Glow, GlowStar, StarField} from '../components/three/Bodies';
import {Balls, NucleusLights, type Ball} from '../components/Nucleus3D';
import {mulberry32, type Vec3} from '../lib/nucleus';
import {eback, eio, eo, lerp, prog, type NarrationMap} from '../lib/timeline';
import {COLORS, FONT} from '../lib/style';

const N = narration as unknown as NarrationMap;
export const EP06_TOTAL_FRAMES = Math.round(N.total * 30);
const ANIM_END = N.old[N.old.length - 1];

const HYDROGEN = '#4fd8ff';
const HELIUM = '#ffbf47';
const LITHIUM = '#c8a2ff';
const OXY = '#ff6b5c';
const FOG = '255,138,58';

const jit = (t: number, f: number, ph: number) => Math.sin(t * f + ph) * 0.6 + Math.sin(t * f * 1.7 + ph * 2.3) * 0.4;

// ---------------------------------------------------------------- water (opening and closing shot: the loop)
const MOLS = (() => {
  const r = mulberry32(606);
  return Array.from({length: 24}, () => ({
    p: [(r() - 0.5) * 10, -6.5 + r() * 6.0, -16 + r() * 13] as Vec3,
    rot: [r() * 6.28, r() * 6.28, r() * 6.28] as Vec3,
    w: [(r() - 0.5) * 0.5, (r() - 0.5) * 0.5, (r() - 0.5) * 0.4] as Vec3,
    v: 0.12 + r() * 0.2,
  }));
})();
const HERO = {p: [0.15, -0.45, 1.6] as Vec3, rot: [0.25, 0.4, 0.1] as Vec3, w: [0.05, 0.22, 0.03] as Vec3, s: 1.05};
const H_OFF: Vec3[] = [
  [0.617, -0.477, 0],
  [-0.617, -0.477, 0],
];

const useWaterMats = () =>
  useMemo(() => {
    const mk = (c: string, e: string) =>
      new THREE.MeshPhysicalMaterial({color: c, roughness: 0.28, metalness: 0.02, clearcoat: 0.9, clearcoatRoughness: 0.15, emissive: new THREE.Color(e), emissiveIntensity: 0});
    return {o: mk(OXY, '#ff6b5c'), h: mk('#bdefff', HYDROGEN)};
  }, []);

const Molecule: React.FC<{pos: Vec3; rot: Vec3; scale: number; mats: {o: THREE.Material; h: THREE.Material}}> = ({pos, rot, scale, mats}) => (
  <group position={pos} rotation={rot} scale={scale}>
    <mesh material={mats.o}>
      <sphereGeometry args={[0.5, 48, 32]} />
    </mesh>
    {H_OFF.map((h, i) => (
      <mesh key={i} material={mats.h} position={h}>
        <sphereGeometry args={[0.34, 40, 28]} />
      </mesh>
    ))}
  </group>
);

const worldOf = (local: Vec3, pos: Vec3, rot: Vec3, s: number): Vec3 => {
  const v = new THREE.Vector3(...local).multiplyScalar(s).applyEuler(new THREE.Euler(...rot));
  return [v.x + pos[0], v.y + pos[1], v.z + pos[2]];
};

const WATER_CAM: Camera3D = {pos: [0, 0.2, 9], target: [0, -0.9, 0], fov: 40};

/** t = shot time. The opening uses t = 0 .. 5, the ending t = -7.3 .. 0, so the last frame is the first frame. */
const WaterField: React.FC<{t: number; hiH?: number; labelT?: number}> = ({t, hiH = 0, labelT}) => {
  const mats = useWaterMats();
  (mats.h as THREE.MeshPhysicalMaterial).emissiveIntensity = 0.15 + 0.55 * hiH;
  const heroRot: Vec3 = [HERO.rot[0] + HERO.w[0] * t, HERO.rot[1] + HERO.w[1] * t, HERO.rot[2] + HERO.w[2] * t];
  const h1 = toScreen(worldOf(H_OFF[0], HERO.p, heroRot, HERO.s), WATER_CAM);
  const h2 = toScreen(worldOf(H_OFF[1], HERO.p, heroRot, HERO.s), WATER_CAM);
  const o = toScreen(HERO.p, WATER_CAM);
  return (
    <>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 85% 60% at 50% 58%, rgba(40,120,210,0.42) 0%, rgba(40,120,210,0.16) 45%, rgba(40,120,210,0) 100%)'}} />
      <Stage cam={WATER_CAM} fog={['#0a1630', 10, 30]}>
        <StarField count={900} radius={90} seed={61} size={0.45} opacity={0.7} />
        <ambientLight intensity={0.45} color="#cfe6ff" />
        <hemisphereLight args={['#cfeaff', '#0a1630', 0.6]} />
        <pointLight position={[4, 5, 8]} intensity={220} color="#ffffff" />
        <pointLight position={[-5, -3, 2]} intensity={90} color={HYDROGEN} />
        {MOLS.map((m, i) => (
          <Molecule
            key={i}
            pos={[m.p[0], m.p[1], m.p[2] + m.v * t]}
            rot={[m.rot[0] + m.w[0] * t, m.rot[1] + m.w[1] * t, m.rot[2] + m.w[2] * t]}
            scale={0.8}
            mats={mats}
          />
        ))}
        <Molecule pos={HERO.p} rot={heroRot} scale={HERO.s} mats={mats} />
        <Glow pos={[HERO.p[0], HERO.p[1], HERO.p[2] - 1]} size={5} color={HYDROGEN} opacity={0.18 + 0.25 * hiH} />
      </Stage>
      {labelT !== undefined ? (
        <>
          <Label text="H" x={o.x + 2.1 * (h1.x - o.x)} y={o.y + 2.1 * (h1.y - o.y)} color={HYDROGEN} from={0.5} to={2.9} size={56} now={labelT} />
          <Label text="H" x={o.x + 2.1 * (h2.x - o.x)} y={o.y + 2.1 * (h2.y - o.y)} color={HYDROGEN} from={0.5} to={2.9} size={56} now={labelT} />
        </>
      ) : null}
    </>
  );
};

// ---------------------------------------------------------------- rewind 13.8 billion years
const Rewind: React.FC<{lt: number}> = ({lt}) => {
  const e = eio(prog(lt, 0, 3.4));
  const cam: Camera3D = {pos: [0, 0, lerp(40, -60, e)], target: [0, 0, -200], fov: lerp(40, 75, e)};
  const flash = prog(lt, 3.1, 3.75);
  return (
    <>
      <Stage cam={cam}>
        <StarField count={2600} radius={120} seed={62} size={0.6 + 0.9 * e} />
        <Glow pos={[0, 0, -150]} size={30 + 160 * flash} color="#fff3d6" opacity={0.3 + 0.7 * flash} depthTest={false} />
      </Stage>
      <Pill text="13.8 billion years ago" x={540} y={1490} color={COLORS.amber} from={0.6} size={40} now={lt} />
    </>
  );
};

// ---------------------------------------------------------------- quark soup -> protons and neutrons
const SOUP_CAM = frameAt([0, 0, 0], 16, 0.05, 0.06, 0, 130);
const SOUP = (() => {
  const r = mulberry32(63);
  return Array.from({length: 14}, (_, i) => ({
    c: [(r() - 0.5) * 5.4, (r() - 0.5) * 4.2, (r() - 0.5) * 3] as Vec3,
    proton: i < 10,
    ph: [r() * 6.28, r() * 6.28, r() * 6.28],
    f: 5 + r() * 4,
  }));
})();
const QCOL = ['#ff5a5a', '#5aff8a', '#5a9cff'];

const QuarkSoup: React.FC<{lt: number}> = ({lt}) => {
  const u = eio(prog(lt, 3.6, 5.4));
  const heat = 1 - 0.8 * u;
  const balls: Ball[] = [];
  const glows: React.ReactNode[] = [];
  SOUP.forEach((n, i) => {
    const grow = eback(prog(lt, 4.9 + i * 0.05, 5.7 + i * 0.05));
    if (grow > 0.01) balls.push({p: n.c, proton: n.proton, scale: 0.95 * grow, emissive: 0.15});
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2 + lt * 2;
      const home: Vec3 = [n.c[0] + 0.26 * Math.cos(a), n.c[1] + 0.26 * Math.sin(a), n.c[2] + 0.1 * Math.sin(a * 2)];
      const wild: Vec3 = [
        n.c[0] + 1.5 * jit(lt, n.f, n.ph[k]),
        n.c[1] + 1.5 * jit(lt, n.f * 0.9, n.ph[(k + 1) % 3] + k),
        n.c[2] + 1.2 * jit(lt, n.f * 1.1, n.ph[(k + 2) % 3] + 2 * k),
      ];
      const p: Vec3 = [lerp(wild[0], home[0], u), lerp(wild[1], home[1], u), lerp(wild[2], home[2], u)];
      glows.push(<Glow key={`${i}-${k}`} pos={p} size={0.75 + 0.3 * heat} color={QCOL[k]} opacity={0.95 * (1 - 0.85 * grow)} />);
    }
  });
  return (
    <>
      <AbsoluteFill style={{background: `radial-gradient(ellipse 80% 60% at 50% 58%, rgba(255,200,140,${0.4 * heat}) 0%, rgba(255,200,140,${0.12 * heat}) 50%, rgba(255,200,140,0) 100%)`}} />
      <Stage cam={SOUP_CAM}>
        <StarField count={700} radius={90} seed={64} size={0.45} opacity={0.5} />
        <NucleusLights rim={HYDROGEN} />
        {glows}
        <Balls balls={balls} />
        <Glow pos={[0, 0, -3]} size={14} color="#ffd2a0" opacity={0.35 * heat} />
      </Stage>
      <Pill text="trillions of degrees" x={540} y={1490} color="#ff9a5a" from={0.6} to={3.6} size={40} now={lt} />
      <Pill text="protons and neutrons" x={540} y={1490} color={COLORS.white} from={4.4} size={40} now={lt} />
    </>
  );
};

// ---------------------------------------------------------------- one proton = a hydrogen nucleus
const LoneProton: React.FC<{lt: number}> = ({lt}) => {
  const cam = frameAt([0, 0, 0], lerp(7.5, 5.2, eo(prog(lt, 0, 2.4))), 0.3 + lt * 0.12, 0.12, 0, 60);
  return (
    <>
      <Stage cam={cam}>
        <StarField count={900} radius={90} seed={65} size={0.45} />
        <NucleusLights rim={HYDROGEN} />
        <Balls balls={[{p: [0, 0, 0], proton: true, emissive: 0.05}]} />
        <Glow pos={[0, 0, -0.6]} size={4.5} color={HYDROGEN} opacity={0.55 * prog(lt, 0.6, 1.6)} />
      </Stage>
      <Pill text="1 proton = a hydrogen nucleus" x={540} y={1380} color={HYDROGEN} from={1.0} size={42} now={lt} />
    </>
  );
};

// ---------------------------------------------------------------- the first minutes: fusion
const fuseCam = (ex: number) => frameAt([0, 0, 0], 16 * (1 + 0.95 * ex), -0.05, 0.08, 0, 130);
type Grp = {c: Vec3; t: number; p: number; n: number; members: Vec3[]};
const FUSE = (() => {
  const r = mulberry32(66);
  const box = (): Vec3 => [(r() - 0.5) * 4.8, (r() - 0.5) * 3.6, (r() - 0.5) * 2.4];
  const free = Array.from({length: 48}, () => ({b: box(), ph: [r() * 6.28, r() * 6.28, r() * 6.28], f: 1.2 + r() * 1.4}));
  const tet: Vec3[] = [
    [0.3, 0.3, 0.3],
    [-0.3, -0.3, 0.3],
    [-0.3, 0.3, -0.3],
    [0.3, -0.3, -0.3],
  ];
  const HE_C: Vec3[] = [[-1.0, -0.3, 0.8], [1.3, 0.7, 0], [0.3, -1.2, 0.4], [-0.9, 1.0, -0.4]];
  const groups: Grp[] = [4.3, 5.1, 5.9, 6.7].map((t, i) => ({c: HE_C[i], t, p: 2, n: 2, members: tet}));
  // lithium-7: 3 protons + 4 neutrons
  const li: Vec3[] = [
    [0, 0.36, 0],
    [0.34, 0, 0.12],
    [-0.34, 0, 0.12],
    [0, -0.36, 0],
    [0.2, 0.2, -0.3],
    [-0.2, -0.2, -0.3],
    [0, 0, 0.38],
  ];
  groups.push({c: [1.5, -1.1, 0.6], t: 7.3, p: 3, n: 4, members: li});
  const starts = groups.map((g) => g.members.map(() => box()));
  return {free, groups, starts};
})();

const Fusion: React.FC<{lt: number}> = ({lt}) => {
  const ex = eio(prog(lt, 8.4, 11.8));
  const s = 1 + 1.3 * ex;
  const FUSE_CAM = fuseCam(ex);
  const speed = 1 - 0.75 * ex;
  const T = lt * speed;
  const balls: Ball[] = [];
  FUSE.free.forEach((q) => {
    balls.push({p: [(q.b[0] + 0.6 * jit(T, q.f, q.ph[0])) * s, (q.b[1] + 0.6 * jit(T, q.f, q.ph[1])) * s, (q.b[2] + 0.5 * jit(T, q.f, q.ph[2])) * s], proton: true, scale: 0.55});
  });
  const flashes: React.ReactNode[] = [];
  FUSE.groups.forEach((g, gi) => {
    const u = eback(prog(lt, g.t - 0.7, g.t));
    const spin = (lt - g.t) * 1.2 + gi;
    const c: Vec3 = [(g.c[0] + 0.3 * Math.sin(T * 0.7 + gi)) * s, (g.c[1] + 0.3 * Math.cos(T * 0.6 + gi)) * s, g.c[2] * s];
    g.members.forEach((m, k) => {
      const a = Math.cos(spin);
      const b = Math.sin(spin);
      const mm: Vec3 = [m[0] * a + m[2] * b, m[1], -m[0] * b + m[2] * a];
      const st = FUSE.starts[gi][k];
      const home: Vec3 = [c[0] + mm[0], c[1] + mm[1], c[2] + mm[2]];
      const wander: Vec3 = [(st[0] + 0.5 * jit(T, 1.5, k + gi)) * s, (st[1] + 0.5 * jit(T, 1.3, k * 2 + gi)) * s, st[2] * s];
      balls.push({p: [lerp(wander[0], home[0], u), lerp(wander[1], home[1], u), lerp(wander[2], home[2], u)], proton: k < g.p, scale: 0.55});
    });
    const age = lt - g.t;
    if (age > 0 && age < 0.8) flashes.push(<Glow key={gi} pos={c} size={3.5 * (1 - age / 0.8) + 0.5} color="#fff1c8" opacity={1 - age / 0.8} depthTest={false} />);
  });
  // small sparks of collisions before helium forms (cosmetic, deterministic)
  const sparkTimes = [0.6, 1.3, 1.9, 2.6, 3.2, 3.7];
  sparkTimes.forEach((t0, i) => {
    const age = lt - t0;
    const q = FUSE.free[(i * 7) % 48];
    if (age > 0 && age < 0.5) flashes.push(<Glow key={`s${i}`} pos={[q.b[0] * s, q.b[1] * s, q.b[2] * s]} size={1.8 * (1 - age / 0.5)} color="#ffe2b0" opacity={0.9 * (1 - age / 0.5)} depthTest={false} />);
  });
  const he = FUSE.groups[0];
  const heP = toScreen([he.c[0] * s, he.c[1] * s, he.c[2] * s], FUSE_CAM);
  const liG = FUSE.groups[4];
  const liP = toScreen([liG.c[0] * s, liG.c[1] * s, liG.c[2] * s], FUSE_CAM);
  const hot = 1 - ex;
  return (
    <>
      <AbsoluteFill style={{background: `radial-gradient(ellipse 80% 60% at 50% 58%, rgba(255,170,90,${0.3 * hot}) 0%, rgba(255,170,90,${0.1 * hot}) 50%, rgba(255,170,90,0) 100%)`}} />
      <Stage cam={FUSE_CAM}>
        <StarField count={700} radius={90} seed={67} size={0.45} opacity={0.6} />
        <NucleusLights rim={HELIUM} />
        <Balls balls={balls} />
        {flashes}
      </Stage>
      <Label text="helium-4" x={heP.x} y={heP.y + 125} color={HELIUM} from={4.5} to={8.4} size={38} now={lt} />
      <Label text="lithium (a trace)" x={liP.x} y={liP.y + 110} color={LITHIUM} from={7.5} to={8.4} size={36} now={lt} />
      <Pill text="10 seconds after the Big Bang" x={540} y={1490} color={COLORS.amber} from={0.5} to={4.0} size={38} now={lt} />
      <Pill text="about 20 minutes in: fusion stops" x={540} y={1490} color="#ff8f8f" from={9.6} size={38} now={lt} />
    </>
  );
};

// ---------------------------------------------------------------- the mix: 75% hydrogen, 25% helium
const Mix: React.FC<{lt: number}> = ({lt}) => {
  const cx = 540;
  const cy = 1090;
  const R = 230;
  const C = 2 * Math.PI * R;
  const sweep = eio(prog(lt, 0.3, 1.6));
  const hFrac = 0.75 * sweep;
  const heFrac = 0.25 * eio(prog(lt, 1.2, 2.2));
  return (
    <>
      <svg width={1080} height={1920} style={{position: 'absolute', left: 0, top: 0}}>
        <circle cx={cx} cy={cy} r={R} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth={96} />
        <circle cx={cx} cy={cy} r={R} fill="none" stroke={HYDROGEN} strokeWidth={96} strokeDasharray={`${C * hFrac} ${C}`} transform={`rotate(-90 ${cx} ${cy})`} />
        <circle cx={cx} cy={cy} r={R} fill="none" stroke={HELIUM} strokeWidth={96} strokeDasharray={`${C * heFrac} ${C}`} transform={`rotate(${-90 + 270} ${cx} ${cy})`} />
      </svg>
      <div style={{position: 'absolute', left: cx - 200, width: 400, top: cy - 62, textAlign: 'center', fontFamily: FONT.family, opacity: prog(lt, 0.8, 1.3)}}>
        <div style={{fontSize: 74, fontWeight: FONT.xb, color: HYDROGEN, lineHeight: 1}}>75% H</div>
        <div style={{fontSize: 46, fontWeight: FONT.xb, color: HELIUM, marginTop: 10, opacity: prog(lt, 1.6, 2.0)}}>25% He</div>
      </div>
      <Pill text="by mass, plus a trace of lithium" x={540} y={1490} color="#aab8d4" from={2.0} size={34} now={lt} />
    </>
  );
};

// ---------------------------------------------------------------- 380,000 years of fog, then atoms, then light
const FOG_CAM = frameAt([0, 0, 0], 15, 0.1, 0.05, 0, 120);
const ATOMS = (() => {
  const r = mulberry32(68);
  return Array.from({length: 16}, () => ({
    c: [(r() - 0.5) * 5.6, (r() - 0.5) * 4.4, (r() - 0.5) * 3] as Vec3,
    ph: [r() * 6.28, r() * 6.28, r() * 6.28],
    ep: [r() * 6.28, r() * 6.28, r() * 6.28],
    tilt: r() * 1.2,
  }));
})();
const FOG_BLOBS = (() => {
  const r = mulberry32(69);
  return Array.from({length: 40}, () => ({p: [(r() - 0.5) * 12, (r() - 0.5) * 9, -4 + (r() - 0.5) * 6] as Vec3, s: 3 + r() * 4, ph: r() * 6.28}));
})();

const FogAndAtoms: React.FC<{lt: number}> = ({lt}) => {
  const settle = (i: number) => eio(prog(lt, 3.6 + i * 0.07, 5.2 + i * 0.07));
  const fogA = (1 - 0.6 * prog(lt, 3.8, 6.8)) * (1 - eio(prog(lt, 7.75, 8.7)));
  const free = lt - 7.75;
  const balls: Ball[] = [];
  const glows: React.ReactNode[] = [];
  ATOMS.forEach((a, i) => {
    const c: Vec3 = [a.c[0] + 0.25 * jit(lt, 0.9, a.ph[0]), a.c[1] + 0.25 * jit(lt, 0.8, a.ph[1]), a.c[2]];
    balls.push({p: c, proton: true, scale: 0.6});
    const u = settle(i);
    const wild: Vec3 = [a.c[0] + 2.2 * jit(lt, 4.5, a.ep[0]), a.c[1] + 2.0 * jit(lt, 4.1, a.ep[1]), a.c[2] + 1.2 * jit(lt, 3.7, a.ep[2])];
    const ang = lt * 4.2 + i;
    const orb: Vec3 = [c[0] + 0.72 * Math.cos(ang), c[1] + 0.72 * Math.sin(ang) * Math.cos(a.tilt), c[2] + 0.72 * Math.sin(ang) * Math.sin(a.tilt)];
    glows.push(<Glow key={`e${i}`} pos={[lerp(wild[0], orb[0], u), lerp(wild[1], orb[1], u), lerp(wild[2], orb[2], u)]} size={0.55} color={HYDROGEN} opacity={0.95} />);
    if (u > 0.05) glows.push(<Glow key={`a${i}`} pos={c} size={2.0} color={HYDROGEN} opacity={0.28 * u} />);
  });
  const mid = ATOMS.reduce((b, a, i) => (Math.abs(a.c[0]) + Math.abs(a.c[1] + 0.6) < Math.abs(ATOMS[b].c[0]) + Math.abs(ATOMS[b].c[1] + 0.6) ? i : b), 0);
  const show = toScreen(ATOMS[mid].c, FOG_CAM);
  return (
    <>
      <Stage cam={FOG_CAM}>
        <StarField count={1200} radius={90} seed={70} size={0.5} opacity={0.4 + 0.6 * (1 - fogA)} />
        <NucleusLights rim={HYDROGEN} />
        <Balls balls={balls} />
        {glows}
        {FOG_BLOBS.map((b, i) => (
          <Glow key={`f${i}`} pos={[b.p[0] + 0.4 * Math.sin(lt * 0.4 + b.ph), b.p[1], b.p[2]]} size={b.s} color="#ff9a4a" opacity={0.22 * fogA} />
        ))}
        {free > 0 ? (
          <>
            <Debris age={free} count={500} speed={14} seed={71} size={0.07} towardCamera={[0, 0.05, 1]} colors={['#fff1d0', '#ffd27a', '#ffffff', '#ffb070']} fade={3} />
            <Glow size={18 * Math.exp(-2 * free)} color="#fff3dc" opacity={Math.exp(-1.6 * free)} depthTest={false} />
          </>
        ) : null}
      </Stage>
      <AbsoluteFill style={{background: `radial-gradient(ellipse 90% 70% at 50% 55%, rgba(${FOG},0.55) 0%, rgba(${FOG},0.32) 60%, rgba(${FOG},0.18) 100%)`, opacity: fogA}} />
      <Label text="hydrogen atom" x={show.x} y={show.y + 110} color={HYDROGEN} from={5.6} to={7.7} size={38} now={lt} />
      <Pill text="380,000 years after the Big Bang" x={540} y={1490} color={COLORS.amber} from={0.4} to={7.7} size={38} now={lt} />
      <Pill text="the universe turns transparent" x={540} y={1490} color="#fff1d0" from={7.9} size={38} now={lt} />
    </>
  );
};

// ---------------------------------------------------------------- the cosmic microwave background, all around us
const cmbTexture = (() => {
  let tex: THREE.Texture | null = null;
  return () => {
    if (tex) return tex;
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 512;
    const g = c.getContext('2d')!;
    g.fillStyle = '#b8683c';
    g.fillRect(0, 0, 1024, 512);
    const r = mulberry32(72);
    const pal: [number, number, number][] = [
      [40, 80, 200],
      [80, 150, 255],
      [255, 210, 120],
      [255, 120, 60],
      [200, 50, 40],
    ];
    for (let i = 0; i < 2200; i++) {
      const x = r() * 1024;
      const y = r() * 512;
      const rad = 6 + r() * 34;
      const [cr, cg, cb] = pal[Math.floor(r() * pal.length)];
      for (const dx of [-1024, 0, 1024]) {
        const gr = g.createRadialGradient(x + dx, y, 0, x + dx, y, rad);
        gr.addColorStop(0, `rgba(${cr},${cg},${cb},0.42)`);
        gr.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
        g.fillStyle = gr;
        g.fillRect(x + dx - rad, y - rad, 2 * rad, 2 * rad);
      }
    }
    tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };
})();

const CMBSky: React.FC<{lt: number}> = ({lt}) => {
  const tex = useMemo(() => cmbTexture(), []);
  const reveal = eio(prog(lt, 0.0, 1.6));
  const yaw = 0.4 + lt * 0.16;
  const cam: Camera3D = {pos: [0, 0, 0.01], target: [Math.sin(yaw) * 10, -1.2 + 0.4 * Math.sin(lt * 0.3), Math.cos(yaw) * 10], fov: lerp(30, 62, reveal)};
  return (
    <>
      <Stage cam={cam}>
        <mesh>
          <sphereGeometry args={[60, 96, 64]} />
          <meshBasicMaterial map={tex} side={THREE.BackSide} color={new THREE.Color(0.62, 0.62, 0.62)} transparent opacity={reveal} />
        </mesh>
      </Stage>
      <Pill text="the cosmic microwave background" x={540} y={1430} color="#ffd27a" from={1.6} size={38} now={lt} />
      <Pill text="seen in every direction" x={540} y={1505} color={HYDROGEN} from={2.6} size={34} now={lt} />
    </>
  );
};

// ---------------------------------------------------------------- the oldest gas clouds
const CLOUD = (() => {
  const r = mulberry32(73);
  return Array.from({length: 60}, () => ({p: [(r() - 0.5) * 3.4, -1.0 + (r() - 0.5) * 2.0, -14 + (r() - 0.5) * 3] as Vec3, s: 1.2 + r() * 2.4, c: r() < 0.5 ? '#7a8cff' : '#b08cff'}));
})();

const GasCloud: React.FC<{lt: number}> = ({lt}) => {
  const cam: Camera3D = {pos: [0.4, 0.4, 8 - 0.35 * lt], target: [0, -0.95, -20], fov: 38};
  const quasar: Vec3 = [0.1, -0.95, -42];
  const q = toScreen(quasar, cam);
  const cl = toScreen([0, -1.0, -14], cam);
  return (
    <>
      <Stage cam={cam}>
        <StarField count={1400} radius={90} seed={74} size={0.5} />
        <GlowStar pos={quasar} radius={0.25} colors={['#dfe9ff', '#ffffff', '#9cc4ff']} halo="#b8d0ff" haloSize={10} haloOpacity={1} seed={75} />
        {CLOUD.map((b, i) => (
          <Glow key={i} pos={[b.p[0] + 0.15 * Math.sin(lt * 0.5 + i), b.p[1], b.p[2]]} size={b.s} color={b.c} opacity={0.2} />
        ))}
        {Array.from({length: 6}, (_, k) => {
          const u = (k / 6 + lt * 0.35) % 1;
          const p: Vec3 = [lerp(quasar[0], 0.3, u), lerp(quasar[1], -0.2, u), lerp(quasar[2], 4, u)];
          return <Glow key={`b${k}`} pos={p} size={0.5 + 0.6 * u} color="#e6f0ff" opacity={0.7 * Math.sin(Math.PI * u)} />;
        })}
      </Stage>
      <Label text="distant quasar" x={q.x} y={q.y - 90} color="#cfe0ff" from={0.4} size={34} now={lt} />
      <Label text="ancient gas cloud" x={cl.x} y={cl.y + 190} color="#b8a8ff" from={0.8} size={34} now={lt} />
      <Pill text="helium predicted: 24.7%" x={540} y={1420} color={HELIUM} from={1.4} size={36} now={lt} />
      <Pill text="helium measured: about 25%" x={540} y={1500} color={HYDROGEN} from={2.1} size={36} now={lt} />
    </>
  );
};

// ---------------------------------------------------------------- the Sun burns hydrogen
const SunBurn: React.FC<{lt: number}> = ({lt}) => {
  const cam = frameAt([0, 0, 0], lerp(10, 8.6, eio(prog(lt, 0, 5.5))), 0.2 + lt * 0.03, 0.05, 0, 130);
  const pulse = 0.5 + 0.5 * Math.sin(lt * 2.2);
  return (
    <>
      <Stage cam={cam}>
        <StarField count={1200} radius={90} seed={76} size={0.5} />
        <GlowStar radius={1.05} colors={['#ffc070', '#fff1c8', '#ff8a3a']} rim="#ffb070" halo="#ffb050" haloSize={3.6 + 0.2 * pulse} haloOpacity={0.9} intensity={1.05} spin={lt * 0.03} seed={77} />
      </Stage>
      <Label text="the Sun" x={540} y={1440} color="#ffd27a" from={0.4} to={2.3} size={38} now={lt} />
      <Pill text="600 million tonnes of hydrogen every second" x={540} y={1500} color={COLORS.amber} from={2.4} size={32} now={lt} />
    </>
  );
};

// ---------------------------------------------------------------- as old as the universe
const OldTile: React.FC<{lt: number}> = ({lt}) => {
  const cam: Camera3D = {pos: [0, 0, 20 - 0.6 * lt], target: [0, -1, 0], fov: 40};
  const g = eback(prog(lt, 0.1, 0.7));
  return (
    <>
      <Stage cam={cam}>
        <StarField count={1600} radius={90} seed={78} size={0.5} />
        <Glow pos={[0, -1, -6]} size={16} color={HYDROGEN} opacity={0.25} />
      </Stage>
      <Tile z={1} x={540} y={1060} w={280} h={330} color={HYDROGEN} alpha={prog(lt, 0.1, 0.4)} scale={g} glow={0.6 + 0.15 * Math.sin(lt * 3)} />
      <Pill text="about 13.8 billion years old" x={540} y={1440} color={COLORS.amber} from={0.9} size={40} now={lt} />
    </>
  );
};

// ---------------------------------------------------------------- 2 s outro: small "Next" row (engagement rule 1)
const NextRow: React.FC<{lt: number; from: number}> = ({lt, from}) => {
  const a = prog(lt, from, from + 0.4);
  if (a <= 0) return null;
  return (
    <>
      <div style={{position: 'absolute', left: 236, top: 1392, width: 608, height: 152, borderRadius: 30, background: 'rgba(11,15,31,0.78)', border: `2px solid ${LITHIUM}66`, opacity: a}} />
      <Tile z={3} x={318} y={1468} w={110} h={130} color={LITHIUM} alpha={a} scale={0.9 + 0.1 * eback(prog(lt, from, from + 0.5))} glow={0.5} />
      <div style={{position: 'absolute', left: 400, top: 1418, opacity: a, fontFamily: FONT.family, textShadow: '0 3px 0 rgba(0,0,0,0.5)'}}>
        <div style={{fontSize: 50, fontWeight: FONT.xb, color: COLORS.white, lineHeight: 1.05}}>
          Next: <span style={{color: LITHIUM}}>lithium</span>
        </div>
        <div style={{fontSize: 32, fontWeight: FONT.xb, color: COLORS.green, marginTop: 6}}>@atomariumhq</div>
      </div>
    </>
  );
};

// ---------------------------------------------------------------- the episode
const TAG = 'HOW EVERY ELEMENT WAS BORN  ·  EP. 06';
const S13 = 61.89;
const LOOP_LEN = ANIM_END - S13;

export const Ep06Hydrogen: React.FC = () => (
  <EpisodeFrame narration={N} tag={TAG} endFade={false}>
    <Scene st={0} en={4.98}>
      {(lt) => (
        <>
          <WaterField t={lt} />
          <Caption text="Your atoms are mostly from the *Big Bang.*" from={-0.9} to={2.45} y={430} size={96} now={lt} />
          <Caption text="So where does *hydrogen* come from?" from={2.45} to={4.58} y={430} size={92} now={lt} />
          <Pill text="Where does hydrogen come from?" x={540} y={1490} color={HYDROGEN} from={-0.6} to={4.58} size={40} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={4.58} en={8.73}>
      {(lt) => (
        <>
          <Rewind lt={lt} />
          <Caption text="Rewind *13.8 billion years,* to the first second." from={0.1} to={3.75} y={410} size={84} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={8.33} en={15.73}>
      {(lt) => (
        <>
          <QuarkSoup lt={lt} />
          <Caption text="The universe is a soup of *quarks,* trillions of degrees hot." from={0.1} to={3.6} y={400} size={80} now={lt} />
          <Caption text="As it cools, quarks clump into *protons* and *neutrons.*" from={3.6} to={7.0} y={400} size={80} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={15.33} en={19.19}>
      {(lt) => (
        <>
          <LoneProton lt={lt} />
          <Caption text="And a lone proton is already a *hydrogen nucleus.*" from={0.1} to={3.46} y={410} size={84} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={18.79} en={31.64}>
      {(lt) => (
        <>
          <Fusion lt={lt} />
          <Caption text="Then, for a few minutes, the whole universe is a *fusion reactor.*" from={0.1} to={3.96} y={400} size={78} now={lt} />
          <Caption text="Protons and neutrons fuse into *helium,* plus a trace of lithium." from={3.96} to={8.24} y={400} size={78} now={lt} />
          <Caption text="But space cools too fast. After about *20 minutes,* fusion stops." from={8.24} to={12.45} y={400} size={78} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={31.24} en={35.25}>
      {(lt) => (
        <>
          <Mix lt={lt} />
          <Caption text="What's left: three quarters *hydrogen,* one quarter helium." from={0.1} to={3.61} y={410} size={82} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={34.85} en={44.56}>
      {(lt) => (
        <>
          <FogAndAtoms lt={lt} />
          <Caption text="For *380,000 years,* it's a glowing fog." from={0.1} to={3.41} y={420} size={88} now={lt} />
          <Caption text="Then electrons settle around protons: the first *hydrogen atoms.*" from={3.41} to={7.73} y={400} size={78} now={lt} />
          <Caption text="And light *breaks free.*" from={7.73} to={9.31} y={430} size={100} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={44.16} en={49.72}>
      {(lt) => (
        <>
          <CMBSky lt={lt} />
          <Caption text="How do we know?" from={0.05} to={1.26} y={430} size={100} now={lt} />
          <Caption text="That light still reaches us as *microwaves,* from every direction." from={1.26} to={5.16} y={400} size={78} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={49.32} en={53.23}>
      {(lt) => (
        <>
          <GasCloud lt={lt} />
          <Caption text="And the oldest gas clouds match the *Big Bang's recipe.*" from={0.1} to={3.51} y={410} size={82} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={52.83} en={58.74}>
      {(lt) => (
        <>
          <SunBurn lt={lt} />
          <Caption text="Stars *burn* hydrogen, they don't make it." from={0.1} to={2.4} y={420} size={88} now={lt} />
          <Caption text="The Sun burns *600 million tons* a second." from={2.4} to={5.51} y={420} size={88} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={58.34} en={62.29}>
      {(lt) => (
        <>
          <OldTile lt={lt} />
          <Caption text="So almost all hydrogen is as old as *the universe.*" from={0.1} to={3.55} y={410} size={84} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={S13} en={1e9}>
      {(lt) => (
        <>
          <WaterField t={lt - LOOP_LEN} hiH={prog(lt, 0.4, 1.0) * (1 - prog(lt, 2.6, 3.2))} labelT={lt} />
          <Caption text="Two of the three atoms in water are *hydrogen.*" from={0.1} to={2.93} y={410} size={84} now={lt} />
          <Caption text="That's why most of your atoms are from the *Big Bang.*" from={2.93} to={99} y={420} size={86} now={lt} />
          <NextRow lt={lt} from={3.1} />
        </>
      )}
    </Scene>
  </EpisodeFrame>
);
