// Episode 07: How Lithium Was Born. 3D, engagement rules (WORKFLOW.md "Engagement rules"):
// "Your..." hook, search phrase from frame 0, 2 s outro with a small "Next" row, ending that loops to the opening shot.
// All times are ANIMATION time (lines.json bounds); EpisodeFrame maps them to the narrated video.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill} from 'remotion';
import narration from '../../../episodes/ep07-lithium/narration.json';
import {EpisodeFrame, Scene} from '../components/Episode';
import {Caption, Label, Pill} from '../components/Text';
import {Tile} from '../components/Tile';
import {Panel} from '../components/Charts';
import {Stage, frameAt, toScreen, type Camera3D} from '../components/three/Stage';
import {Debris, DwarfGalaxy, Earth, Glow, GlowStar, Shock, StarField} from '../components/three/Bodies';
import {Balls, NucleusLights, type Ball} from '../components/Nucleus3D';
import {buildNucleus, mulberry32, type Vec3} from '../lib/nucleus';
import {eback, eio, eo, lerp, prog, type NarrationMap} from '../lib/timeline';
import {COLORS, FONT} from '../lib/style';

const N = narration as unknown as NarrationMap;
export const EP07_TOTAL_FRAMES = Math.round(N.total * 30);
const ANIM_END = N.old[N.old.length - 1];

const LITHIUM = '#c8a2ff';
const BERYL = '#7fe0c0';
const HELIUM = '#ffbf47';
const SILICON = '#c8a2ff';
const SI_COL = '#9fd0ff';

const rotY = (p: Vec3, a: number, tilt = 0.3): Vec3 => {
  const x = p[0] * Math.cos(a) + p[2] * Math.sin(a);
  const z = -p[0] * Math.sin(a) + p[2] * Math.cos(a);
  const y = p[1] * Math.cos(tilt) - z * Math.sin(tilt);
  return [x, y, p[1] * Math.sin(tilt) + z * Math.cos(tilt)];
};

// ---------------------------------------------------------------- the phone (opening and closing shot: the loop)
const PHONE_CAM: Camera3D = {pos: [0, 0.3, 13.5], target: [0, -1.25, 0], fov: 38};
const SPARKS = (() => {
  const r = mulberry32(707);
  return Array.from({length: 26}, () => ({x: (r() - 0.5) * 1.5, y: (r() - 0.5) * 2.2, ph: r() * 6.28, f: 0.6 + r() * 0.8}));
})();

const Phone: React.FC<{t: number; glow?: number}> = ({t, glow = 0}) => {
  const mats = useMemo(
    () => ({
      body: new THREE.MeshPhysicalMaterial({color: '#1b2236', roughness: 0.35, metalness: 0.6, clearcoat: 0.8, transparent: true, opacity: 0.55}),
      rim: new THREE.MeshPhysicalMaterial({color: '#aab4cc', roughness: 0.25, metalness: 0.9}),
      batt: new THREE.MeshPhysicalMaterial({color: '#6a4fb0', roughness: 0.4, metalness: 0.3, emissive: new THREE.Color(LITHIUM), emissiveIntensity: 0.35}),
    }),
    [],
  );
  (mats.batt as THREE.MeshPhysicalMaterial).emissiveIntensity = 0.35 + 0.5 * glow;
  const ry = -0.55 + 0.11 * t;
  const rx = 0.18 + 0.03 * Math.sin(t * 0.5);
  return (
    <group position={[0, -0.9, 0]} rotation={[rx, ry, 0.08]} scale={0.85}>
      <mesh material={mats.rim}>
        <boxGeometry args={[2.36, 4.66, 0.22]} />
      </mesh>
      <mesh material={mats.body} position={[0, 0, 0.0]}>
        <boxGeometry args={[2.42, 4.72, 0.26]} />
      </mesh>
      <mesh material={mats.batt} position={[0, -0.15, 0]}>
        <boxGeometry args={[1.7, 2.7, 0.14]} />
      </mesh>
      {SPARKS.map((s, i) => (
        <Glow key={i} pos={[s.x * 0.95, -0.15 + s.y * 0.95 + 0.12 * Math.sin(t * s.f + s.ph), 0.16]} size={0.32} color={LITHIUM} opacity={0.5 + 0.4 * Math.sin(t * 2 * s.f + s.ph)} />
      ))}
      <mesh position={[0, 0, 0.14]}>
        <planeGeometry args={[2.2, 4.5]} />
        <meshBasicMaterial color="#3a2f7a" transparent opacity={0.22} />
      </mesh>
    </group>
  );
};

const PhoneShot: React.FC<{t: number; glow?: number}> = ({t, glow = 0}) => (
  <>
    <AbsoluteFill style={{background: 'radial-gradient(ellipse 80% 55% at 50% 58%, rgba(150,110,255,0.34) 0%, rgba(150,110,255,0.12) 45%, rgba(150,110,255,0) 100%)'}} />
    <Stage cam={PHONE_CAM}>
      <StarField count={1000} radius={90} seed={71} size={0.45} opacity={0.8} />
      <ambientLight intensity={0.5} />
      <pointLight position={[4, 5, 7]} intensity={240} color="#ffffff" />
      <pointLight position={[-5, -2, 3]} intensity={120} color={LITHIUM} />
      <Phone t={t} glow={glow} />
      <Glow pos={[0, -0.75, -1.5]} size={7} color={LITHIUM} opacity={0.25 + 0.2 * glow} />
    </Stage>
  </>
);

// ---------------------------------------------------------------- Big Bang: a trace of lithium
const BB_CAM = frameAt([0, 0, 0], 15, 0.1, 0.06, 0, 130);
const BBANG = (() => {
  const r = mulberry32(72);
  const box = (): Vec3 => [(r() - 0.5) * 4.8, (r() - 0.5) * 3.6, (r() - 0.5) * 2.4];
  return {free: Array.from({length: 40}, () => ({b: box(), ph: r() * 6.28})), he: Array.from({length: 4}, () => box())};
})();
const jit = (t: number, f: number, ph: number) => Math.sin(t * f + ph) * 0.6 + Math.sin(t * f * 1.7 + ph * 2.3) * 0.4;

const BigBangTrace: React.FC<{lt: number}> = ({lt}) => {
  const he = useMemo(() => buildNucleus(2, 2, 5), []);
  const li = useMemo(() => buildNucleus(3, 4, 7), []);
  const balls: Ball[] = [];
  BBANG.free.forEach((q) => balls.push({p: [q.b[0] + 0.4 * jit(lt, 1.3, q.ph), q.b[1] + 0.4 * jit(lt, 1.1, q.ph + 1), q.b[2]], proton: true, scale: 0.55}));
  BBANG.he.forEach((c, k) =>
    he.forEach((n) => {
      const q = rotY(n.p, lt * 0.8 + k, 0.4);
      balls.push({p: [c[0] + q[0] * 0.55, c[1] + q[1] * 0.55, c[2] + q[2] * 0.55], proton: n.proton, scale: 0.55});
    }),
  );
  const liC: Vec3 = [0.4, -0.3, 1.2];
  li.forEach((n) => {
    const q = rotY(n.p, lt * 0.9, 0.3);
    balls.push({p: [liC[0] + q[0] * 0.55, liC[1] + q[1] * 0.55, liC[2] + q[2] * 0.55], proton: n.proton, scale: 0.55, emissive: 0});
  });
  const p = toScreen(liC, BB_CAM);
  return (
    <>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 80% 60% at 50% 58%, rgba(255,170,90,0.28) 0%, rgba(255,170,90,0.1) 50%, rgba(255,170,90,0) 100%)'}} />
      <Stage cam={BB_CAM}>
        <StarField count={700} radius={90} seed={73} size={0.45} opacity={0.6} />
        <NucleusLights rim={LITHIUM} />
        <Balls balls={balls} />
        <Glow pos={liC} size={3.2} color={LITHIUM} opacity={0.55 * prog(lt, 0.8, 1.4)} />
      </Stage>
      <Label text="lithium-7: a tiny trace" x={p.x} y={p.y + 120} color={LITHIUM} from={1.0} size={38} now={lt} />
      <Pill text="the first 20 minutes" x={540} y={1490} color={COLORS.amber} from={0.4} size={38} now={lt} />
    </>
  );
};

// ---------------------------------------------------------------- the oldest stars and the lithium problem
const OldStars: React.FC<{lt: number}> = ({lt}) => {
  const cam = frameAt([0, 0, 0], 10 - 0.3 * lt, 0.2 + 0.03 * lt, 0.05, 0, 120);
  const chart = prog(lt, 2.6, 3.1);
  const bar = (x: number, h: number, col: string, a: number, label: string, sub: string) => (
    <div style={{position: 'absolute', left: x - 110, width: 220, bottom: 1920 - 1330, opacity: a}}>
      <div style={{height: h, borderRadius: 16, background: `linear-gradient(180deg, ${col} 0%, ${col}99 100%)`, boxShadow: `0 0 30px ${col}55`}} />
      <div style={{position: 'absolute', top: '100%', width: 220, marginTop: 16, textAlign: 'center', fontFamily: FONT.family}}>
        <div style={{fontSize: 34, fontWeight: FONT.xb, color: col}}>{label}</div>
        <div style={{fontSize: 26, fontWeight: FONT.m, color: '#cfd8ea'}}>{sub}</div>
      </div>
    </div>
  );
  const hPred = 480 * eio(prog(lt, 3.0, 3.8));
  const hObs = 160 * eio(prog(lt, 3.6, 4.4));
  return (
    <>
      <Stage cam={cam}>
        <StarField count={1400} radius={90} seed={74} size={0.5} />
        <GlowStar radius={0.9} colors={['#ffb070', '#ffe0b0', '#d0601e']} rim="#ff9a4a" halo="#ff9a4a" haloSize={3.4} haloOpacity={0.8} spin={lt * 0.03} seed={75} opacity={1 - chart} />
      </Stage>
      <Label text="one of the oldest stars" x={540} y={1440} color="#ffcf9a" from={0.4} to={2.7} size={38} now={lt} />
      {chart > 0 ? (
        <Panel a={chart} title="LITHIUM IN THE OLDEST STARS">
          <div />
        </Panel>
      ) : null}
      {chart > 0 ? (
        <>
          {bar(370, hPred, LITHIUM, chart, 'predicted', 'by the Big Bang')}
          {bar(710, hObs, '#ff9a6a', chart, 'measured', 'in old stars')}
          <div style={{position: 'absolute', left: 540 - 120, width: 240, top: 860, textAlign: 'center', fontFamily: FONT.family, fontWeight: FONT.xb, fontSize: 64, color: COLORS.amber, opacity: prog(lt, 4.6, 5.0)}}>3x</div>
          <div style={{position: 'absolute', left: 710 - 60, width: 120, top: 980, textAlign: 'center', fontFamily: FONT.family, fontWeight: FONT.xb, fontSize: 120, color: '#ff9a6a', opacity: prog(lt, 7.0, 7.4), scale: String(0.8 + 0.2 * eback(prog(lt, 7.0, 7.5)))}}>?</div>
        </>
      ) : null}
      <Pill text="the lithium problem" x={540} y={1490} color={COLORS.amber} from={7.0} size={40} now={lt} />
    </>
  );
};

// ---------------------------------------------------------------- far more lithium today
const MoreToday: React.FC<{lt: number}> = ({lt}) => {
  const a = prog(lt, 0.05, 0.4);
  const bar = (x: number, h: number, col: string, label: string, sub: string) => (
    <div style={{position: 'absolute', left: x - 110, width: 220, bottom: 1920 - 1330, opacity: a}}>
      <div style={{height: h, borderRadius: 16, background: `linear-gradient(180deg, ${col} 0%, ${col}99 100%)`, boxShadow: `0 0 30px ${col}55`}} />
      <div style={{position: 'absolute', top: '100%', width: 220, marginTop: 16, textAlign: 'center', fontFamily: FONT.family}}>
        <div style={{fontSize: 34, fontWeight: FONT.xb, color: col}}>{label}</div>
        <div style={{fontSize: 26, fontWeight: FONT.m, color: '#cfd8ea'}}>{sub}</div>
      </div>
    </div>
  );
  return (
    <>
      <Panel a={a} title="LITHIUM IN OUR GALAXY">
        <div />
      </Panel>
      {bar(370, 50 * eio(prog(lt, 0.2, 0.8)), '#ff9a6a', 'Big Bang', 'made this much')}
      {bar(710, 500 * eio(prog(lt, 0.6, 1.6)), LITHIUM, 'today', 'in our galaxy')}
    </>
  );
};

// ---------------------------------------------------------------- cosmic rays chip lithium off carbon
const CR_CAM = frameAt([0, 0, 0], 12, -0.15, 0.08, 0, 130);
const CosmicRay: React.FC<{lt: number}> = ({lt}) => {
  const c12 = useMemo(() => buildNucleus(6, 6, 12), []);
  const hit = 1.5;
  const age = lt - hit;
  const r = useMemo(() => mulberry32(80), []);
  const dirs = useMemo(() => c12.map(() => [r() - 0.5, r() - 0.5, r() - 0.5] as Vec3), [c12, r]);
  // fragment: lithium-6 (3p3n) flies left-down as a cluster, the rest scatters
  const liIdx = useMemo(() => {
    const ps = c12.map((n, i) => (n.proton ? i : -1)).filter((i) => i >= 0).slice(0, 3);
    const ns = c12.map((n, i) => (!n.proton ? i : -1)).filter((i) => i >= 0).slice(0, 3);
    return new Set([...ps, ...ns]);
  }, [c12]);
  const balls: Ball[] = c12.map((n, i) => {
    const q = rotY(n.p, lt * 0.5, 0.3);
    if (age <= 0) return {p: q, proton: n.proton, scale: 0.8};
    const f = (1 - Math.exp(-1.6 * age)) / 1.6;
    if (liIdx.has(i)) return {p: [q[0] * 0.8 - 1.5 * f, q[1] * 0.8 - 0.9 * f, q[2] * 0.8 + 0.8 * f], proton: n.proton, scale: 0.8};
    const d = dirs[i];
    return {p: [q[0] + d[0] * 3.2 * f + 1.2 * f, q[1] + d[1] * 2.0 * f - 0.4 * f, q[2] + d[2] * 3.2 * f], proton: n.proton, scale: 0.8};
  });
  const proj: Vec3 = age <= 0 ? [lerp(9, 0.4, prog(lt, 0, hit)), lerp(5, 0.2, prog(lt, 0, hit)), lerp(2, 0.2, prog(lt, 0, hit))] : [-30, -30, -30];
  const fl = age > 0 ? Math.exp(-3 * age) : 0;
  const ff = age > 0 ? (1 - Math.exp(-1.6 * age)) / 1.6 : 0;
  const liP = toScreen([-1.5 * ff, -0.9 * ff, 0.8 * ff], CR_CAM);
  return (
    <>
      <Stage cam={CR_CAM}>
        <StarField count={1200} radius={90} seed={81} size={0.5} />
        <NucleusLights rim={LITHIUM} />
        <Balls balls={balls} />
        {age <= 0 ? (
          <>
            <Glow pos={proj} size={0.9} color="#ffffff" opacity={1} depthTest={false} />
            {Array.from({length: 10}, (_, k) => (
              <Glow key={k} pos={[proj[0] + k * 0.5, proj[1] + k * 0.27, proj[2] + k * 0.1]} size={0.7 - k * 0.05} color="#9fe8ff" opacity={0.6 * (1 - k / 10)} depthTest={false} />
            ))}
          </>
        ) : null}
        <Glow size={6 * fl + 0.1} color="#fff1d0" opacity={fl} depthTest={false} />
        <Glow pos={[-1.5 * ff, -0.9 * ff, 0.8 * ff]} size={2.6} color={LITHIUM} opacity={0.5 * prog(lt, hit + 0.4, hit + 0.9)} />
      </Stage>
      <Label text="carbon-12" x={540} y={1330} color="#d7dde8" from={0.2} to={hit} size={38} now={lt} />
      <Label text="cosmic ray" x={830} y={760} color="#9fe8ff" from={0.2} to={hit} size={34} now={lt} />
      <Label text="lithium" x={liP.x} y={liP.y + 100} color={LITHIUM} from={hit + 0.6} size={40} now={lt} />
    </>
  );
};

// ---------------------------------------------------------------- novae light up the galaxy
const NovaTease: React.FC<{lt: number}> = ({lt}) => {
  const cam: Camera3D = {pos: [0, 0.3, 14 - 0.8 * lt], target: [0, -0.9, 0], fov: 38};
  const age = lt - 0.5;
  const pos: Vec3 = [0.4, -0.9, 2];
  const p = toScreen(pos, cam);
  return (
    <>
      <Stage cam={cam}>
        <StarField count={2000} radius={90} seed={82} size={0.55} />
        <GlowStar pos={pos} radius={0.08} colors={['#e6f0ff', '#ffffff', '#9cc4ff']} halo="#cfe0ff" haloSize={8} seed={83} />
        {age > 0 ? <Glow pos={pos} size={7 * Math.exp(-0.8 * age) + 1.4} color="#fff1d0" opacity={Math.min(1, Math.exp(-0.5 * age) * 1.2)} depthTest={false} /> : null}
      </Stage>
      <Label text="a nova" x={p.x} y={p.y + 110} color={COLORS.amber} from={0.8} size={44} now={lt} />
    </>
  );
};

// ---------------------------------------------------------------- the binary: a white dwarf steals gas, then flashes
const Binary: React.FC<{lt: number}> = ({lt}) => {
  const giant: Vec3 = [-1.5, -1.0, -0.5];
  const wd: Vec3 = [1.5, -0.8, 0.6];
  const flashT = 5.4;
  const age = lt - flashT;
  const pile = prog(lt, 3.0, flashT);
  const cam: Camera3D = {pos: [0.2, 1.2, 15.5 - 0.3 * lt], target: [0, 0.35, 0], fov: 36};
  const stream = useMemo(() => Array.from({length: 70}, (_, i) => i / 70), []);
  const w = toScreen(wd, cam);
  return (
    <>
      <Stage cam={cam}>
        <StarField count={1200} radius={90} seed={84} size={0.5} />
        <GlowStar pos={giant} radius={0.95} colors={['#ff9a5a', '#ffd0a0', '#d0451e']} rim="#ff8040" halo="#ff7a3a" haloSize={3} haloOpacity={0.6} spin={lt * 0.03} seed={85} />
        <GlowStar pos={wd} radius={0.1} colors={['#e6f0ff', '#ffffff', '#9cc4ff']} halo="#9cc4ff" haloSize={7} seed={86} />
        {stream.map((u0, i) => {
          const u = (u0 + lt * 0.35) % 1;
          const a = u * Math.PI * 1.2;
          const x = lerp(giant[0] + 1.05, wd[0], u) + Math.sin(a) * 0.15;
          const y = lerp(giant[1] + 0.25, wd[1], u) + Math.sin(u * Math.PI) * 0.35;
          const z = lerp(giant[2], wd[2], u);
          return <Glow key={i} pos={[x, y, z]} size={0.35 * (1 - 0.5 * u)} color="#ffb070" opacity={0.6 * (age > 0 ? Math.max(0.2, 1 - Math.exp(-0.8 * age)) : 1)} />;
        })}
        {Array.from({length: 48}, (_, i) => {
          const a = (i / 48) * Math.PI * 2 + lt * 2.2;
          return <Glow key={`d${i}`} pos={[wd[0] + Math.cos(a) * 0.42, wd[1] + Math.sin(a) * 0.1, wd[2] + Math.sin(a) * 0.42]} size={0.22} color="#ffd2a0" opacity={0.7} />;
        })}
        <Glow pos={wd} size={0.8 + 1.6 * pile} color="#fff0c8" opacity={0.3 + 0.6 * pile * (age > 0 ? 0 : 1)} />
        {age > 0 ? (
          <>
            <Glow pos={wd} size={12 * Math.exp(-1.4 * age) + 1.0} color="#e8f2ff" opacity={Math.min(1, 1.2 * Math.exp(-0.9 * age))} depthTest={false} />
            <Shock age={age} center={wd} speed={5} color="#cfe6ff" life={2} />
            <Debris age={age} center={wd} count={500} speed={6} seed={87} size={0.06} colors={[BERYL, LITHIUM, '#ffffff', '#cfe6ff']} fade={5} towardCamera={[0, 0.1, 1]} />
          </>
        ) : null}
      </Stage>
      <Label text="white dwarf" x={w.x} y={w.y + 90} color="#cfe6ff" from={0.3} size={34} now={lt} />
      <Pill text="the gas piles up" x={540} y={1490} color="#ffb070" from={3.1} to={flashT} size={38} now={lt} />
      <Pill text="nova: the white dwarf survives" x={540} y={1490} color="#cfe6ff" from={flashT + 0.2} size={38} now={lt} />
    </>
  );
};

// ---------------------------------------------------------------- helium-3 + helium-4 -> beryllium-7 -> lithium-7
const NUC_CAM: Camera3D = {pos: [0, -0.3, 13], target: [0, -0.3, 0], fov: 32};
const Fuse7: React.FC<{lt: number}> = ({lt}) => {
  const he3 = useMemo(() => buildNucleus(2, 1, 3), []);
  const he4 = useMemo(() => buildNucleus(2, 2, 4), []);
  const be7 = useMemo(() => buildNucleus(4, 3, 7), []);
  const meet = 1.6;
  const u = eio(prog(lt, 0.2, meet));
  const fly = eo(prog(lt, 2.0, 3.6));
  const decayT = 4.75;
  const spin = lt * 0.7;
  const flipIdx = be7.findIndex((n) => n.proton);
  let balls: Ball[];
  if (lt < meet) {
    const a = he3.map((n) => {
      const q = rotY(n.p, spin, 0.3);
      return {p: [q[0] + lerp(-1.25, -0.6, u), q[1] - 0.3, q[2]] as Vec3, proton: n.proton};
    });
    const b = he4.map((n) => {
      const q = rotY(n.p, -spin, 0.3);
      return {p: [q[0] + lerp(1.25, 0.7, u), q[1] - 0.3, q[2]] as Vec3, proton: n.proton};
    });
    balls = [...a, ...b];
  } else {
    const off: Vec3 = [lerp(0, 0.4, fly), lerp(-0.3, 0.1, fly), lerp(0, -0.5, fly)];
    balls = be7.map((n, i) => {
      const q = rotY(n.p, spin, 0.3);
      return {p: [q[0] + off[0], q[1] + off[1], q[2] + off[2]] as Vec3, proton: i === flipIdx && lt >= decayT ? false : n.proton};
    });
  }
  const fage = lt - meet;
  const dage = lt - decayT;
  const stage = lt < meet ? 0 : lt < decayT ? 1 : 2;
  const xs = [250, 540, 830];
  return (
    <>
      <Stage cam={NUC_CAM}>
        <StarField count={1000} radius={90} seed={88} size={0.5} />
        <NucleusLights rim={stage === 2 ? LITHIUM : BERYL} />
        <Balls balls={balls} />
        {fage > 0 && fage < 0.8 ? <Glow pos={[0, -0.3, 0.5]} size={6 * (1 - fage / 0.8)} color="#fff1c8" opacity={1 - fage / 0.8} depthTest={false} /> : null}
        {dage > 0 && dage < 0.9 ? <Glow pos={balls[flipIdx].p} size={3 * (1 - dage / 0.9)} color="#ffffff" opacity={1 - dage / 0.9} depthTest={false} /> : null}
        <Glow pos={[0.3, 0, -2]} size={8} color={stage === 2 ? LITHIUM : stage === 1 ? BERYL : HELIUM} opacity={0.3} />
      </Stage>
      <Label text="helium-3" x={300} y={1290} color={HELIUM} from={0.2} to={meet} size={36} now={lt} />
      <Label text="helium-4" x={790} y={1290} color={HELIUM} from={0.2} to={meet} size={36} now={lt} />
      <Label text={stage === 2 ? 'lithium-7' : 'beryllium-7'} x={560} y={1300} color={stage === 2 ? LITHIUM : BERYL} from={meet + 0.2} size={44} now={lt} />
      {[2, 4, 3].map((z, i) => (
        <Tile key={z} z={z} x={xs[i]} y={1470} w={120} h={142} color={[HELIUM, BERYL, LITHIUM][i]} alpha={i <= stage ? 1 : 0.25} glow={i === stage ? 0.7 : 0} />
      ))}
      {['fuse', '53-day half-life'].map((s, i) => (
        <div key={s} style={{position: 'absolute', left: xs[i] + 60, width: 170, top: 1430, textAlign: 'center', fontFamily: FONT.family, opacity: prog(lt, 0.4 + i * 3.6, 0.8 + i * 3.6)}}>
          <div style={{fontSize: 40, fontWeight: FONT.xb, color: '#dfe6f5', lineHeight: 1}}>→</div>
          <div style={{fontSize: 22, fontWeight: FONT.sb, color: COLORS.amber}}>{s}</div>
        </div>
      ))}
    </>
  );
};

// ---------------------------------------------------------------- how we know: beryllium-7 in a nova's light
const Spectrum: React.FC<{lt: number}> = ({lt}) => {
  const draw = eio(prog(lt, 1.4, 3.2));
  const X0 = 110;
  const X1 = 790;
  const pts: string[] = [];
  const n = 160;
  for (let i = 0; i <= n * draw; i++) {
    const u = i / n;
    const x = X0 + (X1 - X0) * u;
    let y = 0.55 - 0.18 * u + 0.03 * Math.sin(u * 40) + 0.02 * Math.sin(u * 97);
    y -= 0.32 * Math.exp(-Math.pow((u - 0.38) / 0.018, 2));
    y -= 0.16 * Math.exp(-Math.pow((u - 0.72) / 0.02, 2));
    pts.push(`${x.toFixed(1)},${(600 - y * 600).toFixed(1)}`);
  }
  const dipX = X0 + (X1 - X0) * 0.38;
  const showDip = prog(lt, 3.0, 3.4);
  return (
    <>
      <Stage cam={{pos: [0, 0, 10], target: [0, 0, 0], fov: 40}}>
        <StarField count={1200} radius={90} seed={89} size={0.5} />
      </Stage>
      <Panel a={prog(lt, 1.2, 1.6)} title="NOVA DELPHINI 2013: ITS LIGHT, SPLIT">
        <svg width={900} height={800} style={{position: 'absolute', left: 0, top: 0}}>
          <line x1={X0} y1={640} x2={X1} y2={640} stroke="#55607a" strokeWidth={2} />
          <polyline points={pts.join(' ')} fill="none" stroke="#9fd0ff" strokeWidth={5} strokeLinejoin="round" />
          <line x1={dipX} y1={250} x2={dipX} y2={470} stroke={BERYL} strokeWidth={3} strokeDasharray="8 8" opacity={showDip} />
        </svg>
        <div style={{position: 'absolute', left: dipX - 150, width: 300, top: 200, textAlign: 'center', fontFamily: FONT.family, fontWeight: FONT.xb, fontSize: 40, color: BERYL, opacity: showDip}}>beryllium-7</div>
        <div style={{position: 'absolute', left: 0, width: 900, top: 670, textAlign: 'center', fontFamily: FONT.family, fontWeight: FONT.m, fontSize: 26, color: '#aab8d4'}}>colour (wavelength) →</div>
      </Panel>
      <Pill text="Subaru Telescope, 2013" x={540} y={1560 - 70} color="#9fd0ff" from={1.6} size={34} now={lt} />
    </>
  );
};

// ---------------------------------------------------------------- it's gone within months
const Gone: React.FC<{lt: number}> = ({lt}) => {
  const be7 = useMemo(() => buildNucleus(4, 3, 7), []);
  const flipIdx = be7.findIndex((n) => n.proton);
  const flipT = 1.6;
  const balls: Ball[] = be7.map((n, i) => {
    const q = rotY(n.p, lt * 0.8, 0.3);
    return {p: [q[0], q[1] - 0.3, q[2]], proton: i === flipIdx && lt >= flipT ? false : n.proton};
  });
  const months = Math.min(6, Math.floor(prog(lt, 0.2, 2.6) * 6));
  return (
    <>
      <Stage cam={NUC_CAM}>
        <StarField count={1000} radius={90} seed={90} size={0.5} />
        <NucleusLights rim={lt >= flipT ? LITHIUM : BERYL} />
        <Balls balls={balls} />
        <Glow pos={[0, -0.3, -2]} size={8} color={lt >= flipT ? LITHIUM : BERYL} opacity={0.3} />
        {lt > flipT && lt < flipT + 0.9 ? <Glow pos={balls[flipIdx].p} size={3 * (1 - (lt - flipT) / 0.9)} color="#ffffff" opacity={1 - (lt - flipT) / 0.9} depthTest={false} /> : null}
      </Stage>
      <Label text={lt >= flipT ? 'lithium-7' : 'beryllium-7'} x={540} y={1300} color={lt >= flipT ? LITHIUM : BERYL} from={0.1} size={44} now={lt} />
      <Pill text={`${months} month${months === 1 ? '' : 's'}`} x={540} y={1490} color={COLORS.amber} from={0.2} size={40} now={lt} />
    </>
  );
};

// ---------------------------------------------------------------- about 50 novae a year in our galaxy
const NOVAE = (() => {
  const r = mulberry32(91);
  return Array.from({length: 14}, () => ({p: [(r() - 0.5) * 3.2, (r() - 0.5) * 0.4, (r() - 0.5) * 3.2] as Vec3, t: r() * 3.2}));
})();
const GalaxyNovae: React.FC<{lt: number}> = ({lt}) => {
  const cam = frameAt([0, 0, 0], 8.5 - 0.3 * lt, 0.3 + 0.06 * lt, 0.6, 0, 110, 38);
  return (
    <>
      <Stage cam={cam}>
        <StarField count={1200} radius={90} seed={92} size={0.5} />
        <DwarfGalaxy count={7000} size={0.07} seed={33} />
        <Glow size={4} color="#ffe6c0" opacity={0.35} />
        {NOVAE.map((n, i) => {
          const age = lt - n.t;
          if (age < 0 || age > 1.4) return null;
          return <Glow key={i} pos={n.p} size={1.4 * Math.exp(-1.5 * age) + 0.3} color={i % 2 ? LITHIUM : '#fff1d0'} opacity={Math.exp(-1.2 * age)} depthTest={false} />;
        })}
      </Stage>
      <Pill text="about 50 novae a year in the Milky Way" x={540} y={1490} color={COLORS.amber} from={0.4} size={34} now={lt} />
    </>
  );
};

// ---------------------------------------------------------------- lithium seeds the gas that built Earth
const BuildEarth: React.FC<{lt: number}> = ({lt}) => {
  const cam: Camera3D = {pos: [0, 2.2 - 0.2 * lt, 11 - 0.6 * lt], target: [0, -0.3, 0], fov: 38};
  const dust = useMemo(() => {
    const r = mulberry32(93);
    return Array.from({length: 480}, () => ({rad: 0.7 + 4.0 * Math.sqrt(r()), a: r() * Math.PI * 2, y: (r() - 0.5) * 0.18, li: r() < 0.18, s: 0.06 + 0.12 * r()}));
  }, []);
  const g = eback(prog(lt, 1.6, 2.6));
  const ea = -0.95 + lt * 0.08;
  const ep: Vec3 = [Math.cos(ea) * 1.9, -0.8, Math.sin(ea) * 1.9];
  const e = toScreen(ep, cam);
  return (
    <>
      <Stage cam={cam}>
        <StarField count={1200} radius={90} seed={94} size={0.5} />
        <GlowStar pos={[0, -0.8, 0]} radius={0.35} colors={['#ffe08a', '#fff6cc', '#ffb030']} halo="#ffcf4a" haloSize={6} seed={2} spin={lt * 0.05} />
        {dust.map((d, i) => {
          const a = d.a + lt * (0.9 / Math.pow(d.rad, 1.5));
          return <Glow key={i} pos={[Math.cos(a) * d.rad, -0.8 + d.y, Math.sin(a) * d.rad]} size={d.li ? d.s * 1.6 : d.s} color={d.li ? LITHIUM : '#ffd8a8'} opacity={0.8 * (1 - 0.5 * prog(lt, 1.5, 3.4))} />;
        })}
        <ambientLight intensity={0.35} />
        <pointLight position={[0, -0.8, 0]} intensity={140} color="#fff0c0" />
        {g > 0.01 ? <Earth radius={0.3 * g} spin={lt * 0.4} pos={ep} /> : null}
      </Stage>
      <Label text="Earth" x={e.x} y={e.y + 105} color="#9fd0ff" from={2.2} size={34} now={lt} />
      <Pill text="4.6 billion years ago" x={540} y={1490} color={COLORS.amber} from={0.4} size={38} now={lt} />
    </>
  );
};

// ---------------------------------------------------------------- mined and packed into batteries
const Battery: React.FC<{lt: number}> = ({lt}) => {
  const cam = frameAt([0, 0, 0], 11.5, 0.5 + lt * 0.12, 0.25, 0, 150);
  const mats = useMemo(
    () => ({
      shell: new THREE.MeshPhysicalMaterial({color: '#9aa6c0', roughness: 0.3, metalness: 0.85, transparent: true, opacity: 0.35}),
      cap: new THREE.MeshPhysicalMaterial({color: '#d8dee9', roughness: 0.25, metalness: 0.95}),
    }),
    [],
  );
  const ions = useMemo(() => {
    const r = mulberry32(95);
    return Array.from({length: 40}, () => ({a: r() * 6.28, rr: r() * 0.65, y0: r(), ph: r() * 6.28}));
  }, []);
  return (
    <>
      <Stage cam={cam}>
        <StarField count={1000} radius={90} seed={96} size={0.5} />
        <ambientLight intensity={0.5} />
        <pointLight position={[4, 5, 6]} intensity={200} color="#ffffff" />
        <pointLight position={[-4, -2, 3]} intensity={120} color={LITHIUM} />
        <mesh material={mats.shell}>
          <cylinderGeometry args={[0.8, 0.8, 3.2, 64, 1, true]} />
        </mesh>
        <mesh material={mats.cap} position={[0, 1.65, 0]}>
          <cylinderGeometry args={[0.8, 0.8, 0.12, 64]} />
        </mesh>
        <mesh material={mats.cap} position={[0, 1.78, 0]}>
          <cylinderGeometry args={[0.25, 0.25, 0.14, 32]} />
        </mesh>
        <mesh material={mats.cap} position={[0, -1.65, 0]}>
          <cylinderGeometry args={[0.8, 0.8, 0.12, 64]} />
        </mesh>
        {ions.map((s, i) => {
          const y = -1.4 + 2.8 * ((s.y0 + lt * 0.25 * (i % 2 ? 1 : -1) + 10) % 1);
          return <Glow key={i} pos={[Math.cos(s.a + lt) * s.rr, y, Math.sin(s.a + lt) * s.rr]} size={0.34} color={LITHIUM} opacity={0.8} />;
        })}
        <Glow pos={[0, 0, -1.5]} size={7} color={LITHIUM} opacity={0.25} />
      </Stage>
      <Pill text="from rocks and salt flats" x={540} y={1420} color="#ffe2c0" from={0.3} size={34} now={lt} />
      <Pill text="lithium-ion battery" x={540} y={1500} color={LITHIUM} from={2.0} size={36} now={lt} />
    </>
  );
};

// ---------------------------------------------------------------- 2 s outro: small "Next" row (engagement rule 1)
const NextRow: React.FC<{lt: number; from: number}> = ({lt, from}) => {
  const a = prog(lt, from, from + 0.4);
  if (a <= 0) return null;
  return (
    <>
      <div style={{position: 'absolute', left: 236, top: 1392, width: 608, height: 152, borderRadius: 30, background: 'rgba(11,15,31,0.78)', border: `2px solid ${SI_COL}66`, opacity: a}} />
      <Tile z={14} x={318} y={1468} w={110} h={130} color={SI_COL} alpha={a} scale={0.9 + 0.1 * eback(prog(lt, from, from + 0.5))} glow={0.5} />
      <div style={{position: 'absolute', left: 400, top: 1418, opacity: a, fontFamily: FONT.family, textShadow: '0 3px 0 rgba(0,0,0,0.5)'}}>
        <div style={{fontSize: 50, fontWeight: FONT.xb, color: COLORS.white, lineHeight: 1.05}}>
          Next: <span style={{color: SI_COL}}>silicon</span>
        </div>
        <div style={{fontSize: 32, fontWeight: FONT.xb, color: COLORS.green, marginTop: 6}}>@atomariumhq</div>
      </div>
    </>
  );
};

// ---------------------------------------------------------------- the episode
const TAG = 'HOW EVERY ELEMENT WAS BORN  ·  EP. 07';
const SL = 62.11;
const LOOP_LEN = ANIM_END - SL;
void SILICON;

export const Ep07Lithium: React.FC = () => (
  <EpisodeFrame narration={N} tag={TAG} endFade={false}>
    <Scene st={0} en={4.97}>
      {(lt) => (
        <>
          <PhoneShot t={lt} />
          <Caption text="Your phone runs on a *cosmic mystery.*" from={-0.9} to={2.62} y={430} size={96} now={lt} />
          <Caption text="So where does *lithium* come from?" from={2.62} to={4.57} y={430} size={92} now={lt} />
          <Pill text="Where does lithium come from?" x={540} y={1490} color={LITHIUM} from={-0.6} to={4.57} size={40} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={4.57} en={8.24}>
      {(lt) => (
        <>
          <BigBangTrace lt={lt} />
          <Caption text="The Big Bang made a *tiny trace* of it in its first minutes." from={0.1} to={3.27} y={400} size={80} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={7.84} en={18.48}>
      {(lt) => (
        <>
          <OldStars lt={lt} />
          <Caption text="But measure *the oldest stars,* and something's off." from={0.1} to={2.81} y={410} size={84} now={lt} />
          <Caption text="They hold about *three times less* lithium than the Big Bang should have made." from={2.81} to={6.83} y={390} size={72} now={lt} />
          <Caption text="That's *the lithium problem,* and scientists still debate it." from={6.83} to={10.24} y={400} size={80} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={18.08} en={21.57}>
      {(lt) => (
        <>
          <MoreToday lt={lt} />
          <Caption text="And today there's *far more* lithium than the Big Bang made." from={0.1} to={3.09} y={400} size={80} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={21.17} en={26.21}>
      {(lt) => (
        <>
          <CosmicRay lt={lt} />
          <Caption text="Some is chipped off by *cosmic rays* smashing into carbon and oxygen." from={0.1} to={4.64} y={400} size={78} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={25.81} en={28.52}>
      {(lt) => (
        <>
          <NovaTease lt={lt} />
          <Caption text="But most of it likely comes from *novae.*" from={0.1} to={2.31} y={420} size={90} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={28.12} en={34.95}>
      {(lt) => (
        <>
          <Binary lt={lt} />
          <Caption text="A *white dwarf* steals gas from its partner star." from={0.1} to={3.0} y={410} size={84} now={lt} />
          <Caption text="The gas piles up until it blows off in a *flash of fusion.*" from={3.0} to={6.43} y={400} size={80} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={34.55} en={42.11}>
      {(lt) => (
        <>
          <Fuse7 lt={lt} />
          <Caption text="Helium fuses into *beryllium-7,* which is flung out fast and cools." from={0.1} to={4.7} y={400} size={78} now={lt} />
          <Caption text="Within months, it decays into *lithium.*" from={4.7} to={7.16} y={420} size={90} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={41.71} en={47.65}>
      {(lt) => (
        <>
          <Spectrum lt={lt} />
          <Caption text="How do we know?" from={0.05} to={1.26} y={430} size={100} now={lt} />
          <Caption text="In *2013,* telescopes caught beryllium-7 in a nova's light." from={1.26} to={5.54} y={400} size={80} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={47.25} en={50.93}>
      {(lt) => (
        <>
          <Gone lt={lt} />
          <Caption text="It's gone *within months,* so it had to be made in the blast." from={0.1} to={3.28} y={400} size={80} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={50.53} en={54.25}>
      {(lt) => (
        <>
          <GalaxyNovae lt={lt} />
          <Caption text="About *50 novae* flare up in our galaxy every year." from={0.1} to={3.32} y={410} size={84} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={53.85} en={58.38}>
      {(lt) => (
        <>
          <BuildEarth lt={lt} />
          <Caption text="Over billions of years, their lithium seeded the gas that built *the Earth.*" from={0.1} to={4.13} y={390} size={74} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={57.98} en={62.51}>
      {(lt) => (
        <>
          <Battery lt={lt} />
          <Caption text="Now it's mined from rocks and salt flats, and packed into *batteries.*" from={0.1} to={4.13} y={390} size={74} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={SL} en={1e9}>
      {(lt) => (
        <>
          <PhoneShot t={lt - LOOP_LEN} glow={prog(lt, 0.2, 0.8) * (1 - prog(lt, LOOP_LEN - 1.4, LOOP_LEN - 0.2))} />
          <Caption text="So there's a *cosmic mystery* in your phone." from={0.1} to={99} y={430} size={90} now={lt} />
          <NextRow lt={lt} from={0.6} />
        </>
      )}
    </Scene>
  </EpisodeFrame>
);
