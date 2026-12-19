// Episode 11: How Uranium Was Born. 3D, engagement rules (WORKFLOW.md "Engagement rules"), built on components/Scenes.tsx.
// All times are ANIMATION time (lines.json bounds); EpisodeFrame maps them to the narrated video.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import narration from '../../../episodes/ep11-uranium/narration.json';
import {EpisodeFrame, Scene} from '../components/Episode';
import {Caption, Label, Pill} from '../components/Text';
import {GiantStarScene, NewWorldsScene, NextRow} from '../components/Scenes';
import {Stage, frameAt, toScreen, type Camera3D} from '../components/three/Stage';
import {Debris, Earth, Glow, Shock, StarField} from '../components/three/Bodies';
import {glowTexture} from '../components/three/textures';
import {Balls, NucleusLights, type Ball} from '../components/Nucleus3D';
import {buildNucleus, mulberry32, rotate, type Vec3} from '../lib/nucleus';
import {eio, prog, type NarrationMap} from '../lib/timeline';
import {COLORS, FONT} from '../lib/style';

const N = narration as unknown as NarrationMap;
export const EP11_TOTAL_FRAMES = Math.round(N.total * 30);
const ANIM_END = N.old[N.old.length - 1];

const URAN = '#8dff6a';
const NS = '#bfe0ff';
const LEAD = '#9aa6bd';
const HEAT = '#ffb347';

// ---------------------------------------------------------------- Earth cut open, uranium atoms flickering in the mantle
const EARTH_R = 1.4;
const useSparks = (seed: number, count: number) =>
  useMemo(() => {
    const r = mulberry32(seed);
    return Array.from({length: count}, () => {
      const rad = EARTH_R * (0.58 + 0.38 * Math.sqrt(r()));
      const face = r() < 0.5;
      const a = face ? (r() - 0.5) * Math.PI * 0.94 : (r() - 0.5) * Math.PI * 0.94;
      const p: Vec3 = face ? [0.03, rad * Math.sin(a), rad * Math.cos(a)] : [rad * Math.cos(a), rad * Math.sin(a), 0.03];
      return {p, w: 1.2 + 2.4 * r(), ph: r() * 6.28};
    });
  }, [seed, count]);

/** The opening shot: a pure function of t so the last scene can replay it (t < 0) and loop. */
export const EarthShot: React.FC<{t: number; heat?: number}> = ({t, heat = 0}) => {
  const sparks = useSparks(1101, 70);
  const cam = frameAt([0, 0, 0], 10 - 0.15 * t, Math.PI / 4 + 0.02 * t, 0.26, 0, 150, 38);
  const pulse = 0.5 + 0.5 * Math.sin(t * 2.2);
  return (
    <Stage cam={cam}>
      <StarField count={1200} radius={90} seed={1102} size={0.5} />
      <ambientLight intensity={0.35} />
      <directionalLight position={[5, 3, 6]} intensity={2.0} color="#ffffff" />
      <Earth radius={EARTH_R} spin={0.6 + t * 0.06} open={1} pos={[0, 0, 0]} />
      {sparks.map((s, i) => {
        const f = Math.pow(Math.max(0, Math.sin(t * s.w + s.ph)), 6);
        return <Glow key={i} pos={s.p} size={0.14 + 0.26 * f} color="#3dff2a" opacity={0.35 + 0.65 * f} depthTest={false} />;
      })}
      <Glow pos={[0.4, 0, 0.4]} size={2.6 + 0.6 * heat * pulse} color={HEAT} opacity={0.35 + 0.25 * heat * pulse} depthTest={false} />
      <Glow pos={[0, 0, -1]} size={5} color="#6fb8ff" opacity={0.22} />
    </Stage>
  );
};

// ---------------------------------------------------------------- two neutron stars spiral in and collide
const MERGE = 4.0;
const nsPos = (lt: number): Vec3 => {
  const tau = Math.max(0, MERGE - lt);
  const r = 2.2 * Math.pow(tau / MERGE, 0.25);
  const ph = -13 * Math.pow(tau, 0.625);
  return [r * Math.cos(ph), 0, r * Math.sin(ph)];
};
const ringGeo = new THREE.RingGeometry(0.97, 1.0, 160);

export const MergerScene: React.FC<{lt: number}> = ({lt}) => {
  const cam = frameAt([0, 0, 0], 12 - 0.3 * lt, 0.2 + 0.05 * lt, 0.5, 0, 130, 38);
  const age = lt - MERGE;
  const p = nsPos(lt);
  const q: Vec3 = [-p[0], 0, -p[2]];
  const sa = toScreen(p, cam);
  const sb = toScreen(q, cam);
  const before = age < 0;
  return (
    <>
      <Stage cam={cam}>
        <StarField count={1400} radius={90} seed={1103} size={0.5} />
        {Array.from({length: 7}, (_, k) => {
          const rad = ((lt * 1.5 + k * 0.85) % 6) + 0.3;
          const fade = prog(lt, 0.2, 1.0) * (1 - rad / 6.3) * (before ? 1 : Math.max(0, 1 - age / 2.5));
          return fade > 0.01 ? (
            <mesh key={k} geometry={ringGeo} scale={rad} rotation={[-Math.PI / 2, 0, 0]}>
              <meshBasicMaterial color="#9fd0ff" transparent opacity={0.45 * fade} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
            </mesh>
          ) : null;
        })}
        {before ? (
          <>
            {[p, q].map((s, j) => (
              <React.Fragment key={j}>
                {Array.from({length: 14}, (_, k) => {
                  const pp = nsPos(lt - (k + 1) * 0.035);
                  const tp: Vec3 = j === 0 ? pp : [-pp[0], 0, -pp[2]];
                  return <Glow key={k} pos={tp} size={0.32 * (1 - k / 15)} color={NS} opacity={0.5 * (1 - k / 15)} />;
                })}
                <mesh position={s}>
                  <sphereGeometry args={[0.2, 48, 32]} />
                  <meshBasicMaterial color="#f2f8ff" />
                </mesh>
                <Glow pos={s} size={1.3} color={NS} opacity={0.9} />
              </React.Fragment>
            ))}
          </>
        ) : (
          <>
            <Glow size={7 * Math.exp(-1.4 * age) + 1.4} color="#fff1e0" opacity={Math.min(1, 0.5 + Math.exp(-0.8 * age))} depthTest={false} />
            <Shock age={age} speed={7} color="#ffb38a" life={1.8} />
            <Debris age={age * 0.6} count={650} speed={3.4} seed={1104} size={0.05} fade={8} colors={['#ff6a4a', '#ff9a5a', '#c86aff', '#ffd27a']} />
            <Glow size={2.4} color="#ff7a5a" opacity={0.55} />
          </>
        )}
      </Stage>
      {before ? (
        <>
          <Label text="neutron star" x={Math.min(900, Math.max(180, sa.x))} y={sa.y - 70} color={NS} from={0.5} to={2.8} size={34} now={lt} />
          <Label text="neutron star" x={Math.min(900, Math.max(180, sb.x))} y={sb.y - 70} color={NS} from={0.7} to={2.8} size={34} now={lt} />
        </>
      ) : null}
      <Pill text="each one city-sized, heavier than the Sun" x={540} y={1490} color={NS} from={1.0} to={3.8} size={34} now={lt} />
      <Pill text="neutron-rich debris flies out" x={540} y={1490} color="#ff9a5a" from={4.5} size={36} now={lt} />
    </>
  );
};

// ---------------------------------------------------------------- the r-process: iron-56 to uranium-238 in seconds
const STAGES: [number, number, string][] = [
  [26, 56, 'iron'], [32, 73, 'germanium'], [38, 89, 'strontium'], [44, 106, 'ruthenium'], [50, 122, 'tin'], [56, 138, 'barium'],
  [62, 155, 'samarium'], [68, 172, 'erbium'], [74, 188, 'tungsten'], [80, 205, 'mercury'], [86, 222, 'radon'], [92, 238, 'uranium'],
];
const GROW = [0.6, 6.0];

const RProcess: React.FC<{lt: number}> = ({lt}) => {
  const nuclei = useMemo(() => STAGES.map(([z, a], i) => buildNucleus(z, a - z, 1110 + i)), []);
  const dirs = useMemo(() => {
    const r = mulberry32(1123);
    return Array.from({length: 26}, () => {
      const u = r() * 2 - 1;
      const a = r() * Math.PI * 2;
      const s = Math.sqrt(1 - u * u);
      return {d: [s * Math.cos(a), u, s * Math.sin(a)] as Vec3, ph: r()};
    });
  }, []);
  const g = eio(prog(lt, GROW[0], GROW[1]));
  const s = Math.min(11, Math.floor(g * 11.999));
  const [z, a, name] = STAGES[s];
  const aCont = 56 + 182 * g;
  const camZ = 14 + 3.6 * Math.cbrt(aCont);
  const cam: Camera3D = {pos: [0, 0.2, camZ], target: [0, -0.35 - 0.012 * camZ, 0], fov: 32};
  const rad = 0.42 * Math.cbrt(a) * 1.05;
  const spin = lt * 0.45;
  const balls: Ball[] = nuclei[s].map((n) => ({p: rotate(n.p, spin, 0.3), proton: n.proton}));
  const flowing = lt > GROW[0] - 0.4 && lt < GROW[1] + 0.2;
  if (flowing) {
    dirs.forEach(({d, ph}) => {
      const u = (lt * 1.3 + ph) % 1;
      const dist = rad + 0.4 + 4.8 * (1 - u);
      if (u < 0.95) balls.push({p: [d[0] * dist, d[1] * dist * (d[1] > 0 ? 0.35 : 0.8), d[2] * dist * 0.5], proton: false});
    });
  }
  // a beta decay flash each time the element changes
  const tChange = GROW[0] + ((s / 11.999) * (GROW[1] - GROW[0]));
  const since = lt - tChange;
  return (
    <>
      <Stage cam={cam}>
        <StarField count={1000} radius={90} seed={1124} size={0.5} />
        <NucleusLights rim={URAN} />
        <Balls balls={balls} />
        {s > 0 && since >= 0 && since < 0.5 ? <Glow pos={[rad * 0.8, rad * 0.5, rad]} size={3 * (1 - since / 0.5)} color="#cfe6ff" opacity={1 - since / 0.5} depthTest={false} /> : null}
        <Glow pos={[0, 0, -4]} size={4 * rad} color={s === 11 ? URAN : '#9fd0ff'} opacity={0.25} />
      </Stage>
      <Label text={`${name}-${a}`} x={540} y={1265} color={s === 11 ? URAN : '#dfe6f5'} from={0} size={52} now={lt} />
      <Label text={`${z} protons`} x={540} y={1330} color={COLORS.proton} from={0} to={6.1} size={36} now={lt} />
      <Pill text="rapid neutron capture: the r-process" x={540} y={1490} color="#cfe6ff" from={0.8} to={6.1} size={36} now={lt} />
      <Pill text="92 protons" x={540} y={1420} color={COLORS.proton} from={6.4} size={36} now={lt} />
      <Pill text="146 neutrons" x={540} y={1500} color={COLORS.neutron} from={6.9} size={36} now={lt} />
    </>
  );
};

// ---------------------------------------------------------------- GW170817: a chirp, then a kilonova in NGC 4993
const useElliptical = (seed: number) =>
  useMemo(() => {
    const r = mulberry32(seed);
    const gauss = () => Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(2 * Math.PI * r());
    const n = 8000;
    const pos = new Float32Array(n * 3);
    const col = new Float32Array(n * 3);
    const c = new THREE.Color('#ffd9b0');
    for (let i = 0; i < n; i++) {
      const k = Math.pow(r(), 1.6) * 1.6;
      pos.set([gauss() * 1.5 * k, gauss() * 0.9 * k, gauss() * 1.1 * k], i * 3);
      const b = c.clone().multiplyScalar(0.25 + 0.5 * r());
      col.set([b.r, b.g, b.b], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return {geo: g, tex: glowTexture(1.6)};
  }, [seed]);

const CHIRP = [1.4, 4.0];
const chirpPath = (upTo: number) => {
  const pts: string[] = [];
  const n = 420;
  for (let i = 0; i <= n; i++) {
    const s = i / n;
    if (s > upTo) break;
    const x = 150 + 780 * s;
    let y = 1300;
    if (s < 0.86) {
      const tau = 1 - s / 0.86 + 0.015;
      const ph = -55 * Math.pow(tau, 0.625);
      y += Math.sin(ph) * (8 + 52 * Math.pow(1 - tau, 3));
    } else {
      y += Math.sin(-55 * Math.pow(0.015, 0.625) + (s - 0.86) * 160) * 60 * Math.exp(-(s - 0.86) * 40);
    }
    pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return pts.join(' ');
};

const GWScene: React.FC<{lt: number}> = ({lt}) => {
  const {geo, tex} = useElliptical(1130);
  const cam = frameAt([0, 0, 0], 9 - 0.12 * lt, 0.2, 0.15, 0, 60, 38);
  const spot: Vec3 = [1.05, 0.4, 0.6];
  const sp = toScreen(spot, cam);
  const age = lt - CHIRP[1];
  const red = prog(lt, 6.0, 11.0);
  const kc = new THREE.Color(NS).lerp(new THREE.Color('#ff5a3a'), red).getStyle();
  const chirpA = prog(lt, CHIRP[0] - 0.2, CHIRP[0]) * (1 - prog(lt, 7.4, 7.9));
  return (
    <>
      <Stage cam={cam}>
        <StarField count={1300} radius={90} seed={1131} size={0.5} />
        <points geometry={geo} rotation={[0, lt * 0.02, 0.25]}>
          <pointsMaterial map={tex} size={0.08} sizeAttenuation vertexColors transparent blending={THREE.AdditiveBlending} depthWrite={false} />
        </points>
        <Glow size={3.4} color="#ffe0b8" opacity={0.55} />
        {age > 0 ? <Glow pos={spot} size={(0.5 + 0.9 * prog(age, 0, 0.6)) * (1 - 0.3 * red)} color={kc} opacity={0.95} depthTest={false} /> : null}
      </Stage>
      <svg width={1080} height={1920} style={{position: 'absolute', left: 0, top: 0}}>
        {lt > CHIRP[0] && lt < CHIRP[1] + 1.5
          ? [0, 1, 2, 3].map((k) => {
              const r = ((lt - CHIRP[0]) * 260 + k * 85) % 420;
              return <circle key={k} cx={sp.x} cy={sp.y} r={r} fill="none" stroke="#9fd0ff" strokeWidth={3} opacity={0.6 * (1 - r / 420) * (1 - prog(lt, CHIRP[1], CHIRP[1] + 1.5))} />;
            })
          : null}
        {chirpA > 0 ? <polyline points={chirpPath(prog(lt, CHIRP[0], CHIRP[1]))} fill="none" stroke="#9fd0ff" strokeWidth={5} strokeLinejoin="round" opacity={chirpA} /> : null}
      </svg>
      <Label text="gravitational-wave chirp" x={540} y={1210} color="#9fd0ff" from={CHIRP[0]} to={7.8} size={32} now={lt} />
      <Label text="kilonova" x={Math.min(880, sp.x + 40)} y={sp.y + 80} color={kc} from={CHIRP[1] + 0.3} size={36} now={lt} />
      <Pill text="GW170817, galaxy NGC 4993" x={540} y={1490} color="#9fd0ff" from={1.6} to={7.7} size={36} now={lt} />
      <Pill text="its glow: freshly made heavy elements" x={540} y={1490} color="#ff8a6a" from={7.9} size={34} now={lt} />
    </>
  );
};

// ---------------------------------------------------------------- uranium-238 decays: alpha particles, half the atoms gone
const EMIT = [0.8, 2.6, 4.4];
export const DecayScene: React.FC<{lt: number; labelMinY?: number}> = ({lt, labelMinY = 0}) => {
  const u238 = useMemo(() => buildNucleus(92, 146, 1121), []);
  const alpha = useMemo(() => buildNucleus(2, 2, 4), []);
  const order = useMemo(() => {
    const r = mulberry32(1140);
    const idx = Array.from({length: 20}, (_, i) => i);
    for (let i = 19; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [idx[i], idx[j]] = [idx[j], idx[i]];
    }
    return idx.slice(0, 10);
  }, []);
  const cam: Camera3D = {pos: [0, 0.2, 40], target: [0, -0.4, 0], fov: 32};
  const spin = lt * 0.35;
  const balls: Ball[] = u238.map((n) => ({p: rotate(n.p, spin, 0.3), proton: n.proton}));
  const dirs: Vec3[] = [[0.8, 0.55, 0.25], [-0.85, 0.4, 0.3], [0.6, -0.7, 0.4]];
  EMIT.forEach((e, k) => {
    const age = lt - e;
    if (age > 0 && age < 1.6) {
      const d = dirs[k];
      const dist = 3.0 + 14 * Math.pow(age, 0.85);
      alpha.forEach((n) => {
        const q = rotate(n.p, lt * 2, 0.3);
        balls.push({p: [d[0] * dist + q[0], d[1] * dist + q[1], d[2] * dist + q[2]], proton: n.proton});
      });
    }
  });
  const first = toScreen([dirs[0][0] * 7, dirs[0][1] * 7, dirs[0][2] * 7], cam);
  return (
    <>
      <Stage cam={cam}>
        <StarField count={1000} radius={90} seed={1141} size={0.5} />
        <NucleusLights rim={URAN} />
        <Balls balls={balls} />
        {EMIT.map((e, k) => {
          const age = lt - e;
          return age > 0 && age < 0.6 ? <Glow key={k} pos={[dirs[k][0] * 3, dirs[k][1] * 3, dirs[k][2] * 3]} size={5 * (1 - age / 0.6)} color="#fff1c8" opacity={1 - age / 0.6} depthTest={false} /> : null;
        })}
        <Glow pos={[0, 0, -4]} size={14} color={URAN} opacity={0.22} />
      </Stage>
      <Label text="alpha particle" x={Math.min(900, first.x)} y={Math.max(labelMinY, first.y - 50)} color="#ffd27a" from={1.1} to={2.4} size={34} now={lt} />
      {Array.from({length: 20}, (_, i) => {
        const k = order.indexOf(i);
        const td = k >= 0 ? 2.0 + k * 0.36 : 1e9;
        const dec = prog(lt, td, td + 0.25);
        const col = new THREE.Color(URAN).lerp(new THREE.Color(LEAD), dec).getStyle();
        const pop = k >= 0 ? 1 + 0.35 * Math.exp(-Math.pow((lt - td - 0.1) / 0.12, 2)) : 1;
        const x = 270 + (i % 10) * 60;
        const y = 1255 + Math.floor(i / 10) * 60;
        const a = prog(lt, 0.4 + i * 0.03, 0.7 + i * 0.03);
        return <div key={i} style={{position: 'absolute', left: x - 18 * pop, top: y - 18 * pop, width: 36 * pop, height: 36 * pop, borderRadius: '50%', background: col, opacity: a, boxShadow: dec < 0.5 ? `0 0 14px ${URAN}` : 'none'}} />;
      })}
      <div style={{position: 'absolute', left: 0, width: 1080, top: 1352, textAlign: 'center', fontFamily: FONT.family, fontSize: 30, fontWeight: FONT.xb, opacity: prog(lt, 0.8, 1.2)}}>
        <span style={{color: URAN}}>uranium-238</span>
        <span style={{color: '#dfe6f5'}}>{'   →   '}</span>
        <span style={{color: LEAD, opacity: 0.4 + 0.6 * prog(lt, 2.0, 2.4)}}>lead-206</span>
      </div>
      <Pill text="half-life 4.5 billion years: about Earth's age" x={540} y={1490} color={URAN} from={1.0} size={32} now={lt} />
    </>
  );
};

// ---------------------------------------------------------------- Oklo: a natural reactor in the rock, pulsing with groundwater
const STRATA: [number, string][] = [
  [0.45, '#5e4630'],
  [0.85, '#a8845a'],
  [0.42, '#3a3a2a'],
  [0.85, '#8f6e4a'],
  [0.9, '#4c4a52'],
];
const OkloScene: React.FC<{lt: number}> = ({lt}) => {
  const cam = frameAt([0, 0, 0], 19 - 0.25 * lt, 0.32 - 0.02 * lt, 0.24, 0, 140, 38);
  const period = 2.4;
  const ph = (lt % period) / period;
  const on = ph < 1 / 6 ? Math.sin((ph * 6) * Math.PI) : 0;
  let y = 1.7;
  const seamY = 1.7 - 0.45 - 0.85 - 0.21;
  const seam = toScreen([0, seamY - 0.21, 1.5], cam);
  const drops = Array.from({length: 6}, (_, k) => {
    const u = ((lt + period - 0.5 + k * 0.4) % period) / period;
    return {x: -2.0 + k * 0.8, y: 2.4 - 2.7 * u, a: u < 0.95 ? 1 : 0};
  });
  const w = toScreen([-2.0, 1.7, 1.5], cam);
  return (
    <>
      <Stage cam={cam}>
        <StarField count={900} radius={90} seed={1150} size={0.5} />
        <ambientLight intensity={0.45} />
        <directionalLight position={[4, 6, 7]} intensity={2.2} color="#fff2e0" />
        {STRATA.map(([h, c], i) => {
          const cy = y - h / 2;
          y -= h;
          const isSeam = i === 2;
          return (
            <mesh key={i} position={[0, cy, 0]}>
              <boxGeometry args={[5.2, h, 3]} />
              <meshStandardMaterial color={c} roughness={0.9} emissive={isSeam ? URAN : '#000000'} emissiveIntensity={isSeam ? 0.15 + 0.85 * on : 0} />
            </mesh>
          );
        })}
        <Glow pos={[0, seamY, 1.6]} size={3 + 3 * on} color={URAN} opacity={0.2 + 0.6 * on} depthTest={false} />
        {drops.map((d, k) => (d.a > 0 && d.y > seamY ? <Glow key={k} pos={[d.x, d.y, 1.6]} size={0.22} color="#6fb8ff" opacity={0.9} depthTest={false} /> : null))}
      </Stage>
      <Label text="uranium ore" x={seam.x} y={seam.y + 60} color={URAN} from={0.6} size={36} now={lt} />
      <Label text="groundwater" x={Math.max(200, w.x + 30)} y={w.y - 50} color="#6fb8ff" from={1.0} size={34} now={lt} />
      <Pill text="Oklo, Gabon: about 2 billion years ago" x={540} y={1420} color={URAN} from={0.8} size={34} now={lt} />
      <Pill text="on for 30 minutes, off for 2.5 hours" x={540} y={1500} color="#6fb8ff" from={2.4} size={34} now={lt} />
    </>
  );
};

// ---------------------------------------------------------------- the episode
const TAG = 'HOW EVERY ELEMENT WAS BORN  ·  EP. 11';
const SL = 58.84;
const LOOP_LEN = ANIM_END - SL;

export const Ep11Uranium: React.FC = () => (
  <EpisodeFrame narration={N} tag={TAG} endFade={false}>
    <Scene st={0} en={5.23}>
      {(lt) => (
        <>
          <EarthShot t={lt} />
          <Caption text="Your planet is heated by *ancient star ash.*" from={-0.9} to={2.73} y={430} size={96} now={lt} />
          <Caption text="So where does *uranium* come from?" from={2.73} to={4.83} y={430} size={92} now={lt} />
          <Pill text="Where does uranium come from?" x={540} y={1530} color={URAN} from={-0.6} to={4.83} size={40} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={4.83} en={8.74}>
      {(lt) => (
        <>
          <GiantStarScene lt={lt} pill="slow neutron capture in stars stops at lead" seed={1105} pillY={1560} />
          <Caption text="Normal stars can't make it. You need a *flood of neutrons.*" from={0.1} to={3.51} y={400} size={80} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={8.34} en={16.01}>
      {(lt) => (
        <>
          <MergerScene lt={lt} />
          <Caption text="The best candidate: two *neutron stars,* spiraling together." from={0.1} to={3.81} y={400} size={80} now={lt} />
          <Caption text="When they collide, they spray out matter *packed with neutrons.*" from={3.81} to={7.27} y={400} size={80} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={15.61} en={26.01}>
      {(lt) => (
        <>
          <RProcess lt={lt} />
          <Caption text="Atoms swallow neutrons *faster than they can decay.*" from={0.1} to={3.15} y={410} size={84} now={lt} />
          <Caption text="In seconds, they climb all the way to *uranium.*" from={3.15} to={6.23} y={410} size={84} now={lt} />
          <Caption text="*Ninety-two protons,* a hundred and forty-six neutrons." from={6.23} to={10.0} y={400} size={80} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={25.61} en={37.62}>
      {(lt) => (
        <>
          <GWScene lt={lt} />
          <Caption text="How do we know?" from={0.05} to={1.26} y={430} size={100} now={lt} />
          <Caption text="In *2017,* detectors felt two neutron stars merge, 130 million light-years away." from={1.26} to={7.84} y={390} size={74} now={lt} />
          <Caption text="Telescopes then caught the glow of *freshly made heavy elements.*" from={7.84} to={11.61} y={400} size={80} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={37.22} en={41.91}>
      {(lt) => (
        <>
          <NewWorldsScene lt={lt} spark={URAN} />
          <Caption text="That uranium drifted into the cloud that became *the Sun and the Earth.*" from={0.1} to={4.29} y={390} size={76} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={41.51} en={48.06}>
      {(lt) => (
        <>
          <DecayScene lt={lt} />
          <Caption text="It's been decaying ever since. About *half* of Earth's uranium-238 is already gone." from={0.1} to={6.15} y={390} size={72} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={47.66} en={54.72}>
      {(lt) => (
        <>
          <EarthShot t={lt - 3} heat={prog(lt, 0.3, 1.5)} />
          <Caption text="As it decays, it *heats our planet* from the inside." from={0.1} to={3.11} y={410} size={84} now={lt} />
          <Caption text="Decay like this supplies about *half of the heat* inside Earth." from={3.11} to={6.66} y={400} size={80} now={lt} />
          <Pill text="radioactive decay in the crust and mantle" x={540} y={1530} color={HEAT} from={0.6} to={3.0} size={34} now={lt} />
          <Pill text="measured with geoneutrinos (KamLAND, 2011)" x={540} y={1530} color={HEAT} from={3.3} size={32} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={54.32} en={59.24}>
      {(lt) => (
        <>
          <OkloScene lt={lt} />
          <Caption text="Two billion years ago, it even ran *natural nuclear reactors* in Gabon." from={0.1} to={4.52} y={390} size={76} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={SL} en={1e9}>
      {(lt) => (
        <>
          <EarthShot t={lt - LOOP_LEN} />
          <Caption text="So your planet is heated by *ancient star ash.*" from={0.1} to={1e9} y={430} size={96} now={lt} />
          <NextRow lt={lt} from={0.6} z={82} name="lead" color={LEAD} />
        </>
      )}
    </Scene>
  </EpisodeFrame>
);
