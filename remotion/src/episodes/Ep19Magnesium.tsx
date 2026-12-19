// Episode 19: How Magnesium Was Born. 3D, engagement rules incl. week 2 (40-50 s, a turn every 8-10 s).
// All times are ANIMATION time (lines.json bounds); EpisodeFrame maps them to the narrated video.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import narration from '../../../episodes/ep19-magnesium/narration.json';
import {EpisodeFrame, Scene} from '../components/Episode';
import {Caption, Label, Pill} from '../components/Text';
import {NextRow, OnionScene} from '../components/Scenes';
import {Stage, frameAt, type Camera3D} from '../components/three/Stage';
import {Glow, StarField, type Layer} from '../components/three/Bodies';
import {glowTexture} from '../components/three/textures';
import {Balls, NucleusLights, type Ball} from '../components/Nucleus3D';
import {buildNucleus, mulberry32, rotate, type Vec3} from '../lib/nucleus';
import {eio, prog, type NarrationMap} from '../lib/timeline';

const N = narration as unknown as NarrationMap;
export const EP19_TOTAL_FRAMES = Math.round(N.total * 30);
const ANIM_END = N.old[N.old.length - 1];

const MG = '#9be38a';
const NE = '#ff6a4a';
const AL = '#c88aff';
const SULF = '#ffe14a';

const LAYERS: Layer[] = [
  {r: 1.0, color: '#5b8cff', label: 'Hydrogen'},
  {r: 0.76, color: '#ffbf47', label: 'Helium'},
  {r: 0.56, color: '#d7dde8', label: 'Carbon'},
  {r: 0.36, color: NE, label: 'Neon + oxygen'},
];

// ---------------------------------------------------------------- opening shot: a chlorophyll molecule with magnesium at its heart
// Porphyrin-style ring: four 5-atom rings (nitrogen pointing at the magnesium), joined by bridge carbons, plus a tail.
type Atom = {p: Vec3; n?: boolean};
const MOL = (() => {
  const atoms: Atom[] = [];
  const bonds: [number, number][] = [];
  const pyr: number[][] = [];
  for (let q = 0; q < 4; q++) {
    const a = (q / 4) * Math.PI * 2 + Math.PI / 4;
    const cx = Math.cos(a) * 1.05;
    const cy = Math.sin(a) * 1.05;
    const ids: number[] = [];
    for (let k = 0; k < 5; k++) {
      const b = a + Math.PI + (k / 5) * Math.PI * 2;
      ids.push(atoms.length);
      atoms.push({p: [cx + 0.42 * Math.cos(b), cy + 0.42 * Math.sin(b), 0], n: k === 0});
    }
    for (let k = 0; k < 5; k++) bonds.push([ids[k], ids[(k + 1) % 5]]);
    pyr.push(ids);
  }
  for (let q = 0; q < 4; q++) {
    const a2 = (q / 4) * Math.PI * 2 + Math.PI / 2;
    const id = atoms.length;
    atoms.push({p: [Math.cos(a2) * 1.4, Math.sin(a2) * 1.4, 0]});
    bonds.push([id, pyr[q][4]], [id, pyr[(q + 1) % 4][1]]);
  }
  // tail (phytol chain), zigzagging away from the fourth ring
  let prev = pyr[3][2];
  for (let i = 0; i < 9; i++) {
    const id = atoms.length;
    atoms.push({p: [0.95 + 0.2 * i, -1.42 - 0.13 * i + (i % 2 ? 0.14 : 0), -0.12 * i]});
    bonds.push([prev, id]);
    prev = id;
  }
  const nIds = pyr.map((ids) => ids[0]);
  return {atoms, bonds, nIds};
})();
const UP = new THREE.Vector3(0, 1, 0);
const bondTransform = (a: Vec3, b: Vec3) => {
  const va = new THREE.Vector3(...a);
  const vb = new THREE.Vector3(...b);
  const d = vb.clone().sub(va);
  const q = new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize());
  const e = new THREE.Euler().setFromQuaternion(q);
  return {pos: va.add(vb).multiplyScalar(0.5).toArray() as Vec3, rot: [e.x, e.y, e.z] as Vec3, len: d.length()};
};
const Chlorophyll: React.FC<{t: number; light?: number}> = ({t, light = 0}) => {
  const cam: Camera3D = {pos: [0, 0.3, 9.5 - 0.08 * t], target: [0, 0.3, 0], fov: 38};
  const geoC = useMemo(() => new THREE.SphereGeometry(0.13, 24, 16), []);
  const matC = useMemo(() => new THREE.MeshPhysicalMaterial({color: '#5ccf6a', roughness: 0.35, clearcoat: 0.7}), []);
  const matN = useMemo(() => new THREE.MeshPhysicalMaterial({color: '#8fb8ff', roughness: 0.3, clearcoat: 0.8}), []);
  const geoB = useMemo(() => new THREE.CylinderGeometry(0.045, 0.045, 1, 10), []);
  const matB = useMemo(() => new THREE.MeshStandardMaterial({color: '#cfe8d2', roughness: 0.5}), []);
  const matMgB = useMemo(() => new THREE.MeshStandardMaterial({color: MG, emissive: MG, emissiveIntensity: 0.5, roughness: 0.4}), []);
  const bonds = useMemo(
    () => [
      ...MOL.bonds.map(([i, j]) => ({...bondTransform(MOL.atoms[i].p, MOL.atoms[j].p), mg: false})),
      ...MOL.nIds.map((i) => ({...bondTransform([0, 0, 0], MOL.atoms[i].p), mg: true})),
    ],
    [],
  );
  const rays = useMemo(() => {
    const r = mulberry32(1901);
    return Array.from({length: 10}, () => ({x: (r() - 0.5) * 3, ph: r()}));
  }, []);
  // spin in the molecule's own plane, with a gentle tilt, so it never turns edge-on
  const rot: Vec3 = [0.45 + 0.12 * Math.sin(t * 0.5), 0.22 * Math.sin(t * 0.4), t * 0.25];
  return (
    <Stage cam={cam}>
      <StarField count={1200} radius={90} seed={1902} size={0.5} />
      <ambientLight intensity={0.45} />
      <directionalLight position={[4, 5, 6]} intensity={2.2} color="#ffffff" />
      <group position={[0, -0.6, 0]} rotation={rot}>
        {MOL.atoms.map((a, i) => <mesh key={i} geometry={geoC} material={a.n ? matN : matC} position={a.p} scale={i >= 24 ? 0.8 : 1} />)}
        {bonds.map((b, i) => <mesh key={`b${i}`} geometry={geoB} material={b.mg ? matMgB : matB} position={b.pos} rotation={b.rot} scale={[1, b.len, 1]} />)}
        <mesh>
          <sphereGeometry args={[0.3, 48, 32]} />
          <meshPhysicalMaterial color={MG} emissive={MG} emissiveIntensity={0.6} roughness={0.2} clearcoat={1} />
        </mesh>
        <Glow size={1.05 + 0.2 * Math.sin(t * 2.5)} color={MG} opacity={0.55} depthTest={false} />
      </group>
      {light > 0
        ? rays.map((r, i) => {
            const u = (t * 0.6 + r.ph) % 1;
            return <Glow key={i} pos={[r.x * (1 - u), 3.6 - 4.2 * u, 0.5]} size={0.3} color="#fff1a8" opacity={0.8 * light * (1 - u)} depthTest={false} />;
          })
        : null}
      <Glow pos={[0, -0.6, -1.5]} size={5} color={MG} opacity={0.2} />
    </Stage>
  );
};

// ---------------------------------------------------------------- neon burning: light breaks neon, helium builds magnesium
const NeonBurn: React.FC<{lt: number; buildAt: number}> = ({lt, buildAt}) => {
  const ne1 = useMemo(() => buildNucleus(10, 10, 1910), []);
  const o16 = useMemo(() => buildNucleus(8, 8, 1911), []);
  const he = useMemo(() => buildNucleus(2, 2, 4), []);
  const ne2 = useMemo(() => buildNucleus(10, 10, 1912), []);
  const mg = useMemo(() => buildNucleus(12, 12, 1913), []);
  const cam: Camera3D = {pos: [0, 0.2, 32], target: [0, -0.3, 0], fov: 32};
  const spin = lt * 0.5;
  const BREAK = 1.2;
  const HIT = buildAt + 1.4;
  const balls: Ball[] = [];
  const left: Vec3 = [-2.4, 0, 0];
  const right: Vec3 = [2.4, -0.4, 0];
  const put = (nuc: typeof ne1, at: Vec3, s: number) =>
    nuc.forEach((n) => {
      const q = rotate(n.p, s, 0.3);
      balls.push({p: [q[0] + at[0], q[1] + at[1], q[2] + at[2]], proton: n.proton});
    });
  put(lt < BREAK ? ne1 : o16, left, spin);
  if (lt < HIT) put(ne2, right, -spin);
  else put(mg, right, -spin);
  if (lt >= BREAK && lt < HIT) {
    const u = eio(prog(lt, BREAK, HIT));
    const fly: Vec3 = [left[0] + 1.6 + (right[0] - 1.6 - left[0] - 1.6) * u, 1.2 + 0.6 * Math.sin(u * Math.PI), 0.8];
    put(he, fly, spin * 2);
  }
  const g = prog(lt, BREAK - 0.8, BREAK);
  const ray: Vec3 = [-9 + 6.6 * g, 3.5 - 3.5 * g, 0.5];
  return (
    <>
      <Stage cam={cam}>
        <StarField count={1000} radius={90} seed={1914} size={0.5} />
        <NucleusLights rim={lt > HIT ? MG : NE} />
        <Balls balls={balls} />
        {g > 0 && g < 1
          ? Array.from({length: 14}, (_, j) => <Glow key={j} pos={[ray[0] - j * 0.35, ray[1] + j * 0.19 + 0.15 * Math.sin(j * 1.8), ray[2]]} size={0.5 * (1 - j / 14)} color="#fff1a8" opacity={1 - j / 14} depthTest={false} />)
          : null}
        {lt > BREAK && lt < BREAK + 0.5 ? <Glow pos={left} size={6 * (1 - (lt - BREAK) / 0.5)} color="#fff1a8" opacity={1 - (lt - BREAK) / 0.5} depthTest={false} /> : null}
        {lt > HIT && lt < HIT + 0.6 ? <Glow pos={right} size={7 * (1 - (lt - HIT) / 0.6)} color="#eaffd8" opacity={1 - (lt - HIT) / 0.6} depthTest={false} /> : null}
        <Glow pos={[0, 0, -4]} size={12} color={lt > HIT ? MG : NE} opacity={0.2} />
      </Stage>
      <Label text={lt < BREAK ? 'neon-20' : 'oxygen-16'} x={300} y={1200} color={lt < BREAK ? NE : '#6fb8ff'} from={0.1} size={38} now={lt} />
      <Label text={lt < HIT ? 'neon-20' : 'magnesium-24'} x={780} y={1200} color={lt < HIT ? NE : MG} from={0.1} size={lt < HIT ? 38 : 46} now={lt} />
      <Label text="gamma ray" x={200} y={640} color="#fff1a8" from={0.3} to={BREAK + 0.4} size={32} now={lt} />
      <Label text="helium-4" x={540} y={840} color="#ffbf47" from={BREAK + 0.3} to={HIT} size={32} now={lt} />
      <Pill text="neon burning: over a billion degrees" x={540} y={1490} color={NE} from={0.5} to={HIT} size={34} now={lt} />
      <Pill text="neon + helium = magnesium" x={540} y={1490} color={MG} from={HIT + 0.2} size={36} now={lt} />
    </>
  );
};

// ---------------------------------------------------------------- the Milky Way glowing in aluminium-26 gamma rays
export const useDisk = (seed: number) =>
  useMemo(() => {
    const r = mulberry32(seed);
    const n = 9000;
    const pos = new Float32Array(n * 3);
    const col = new Float32Array(n * 3);
    const c1 = new THREE.Color('#ffe2c0');
    const c2 = new THREE.Color('#9fc0ff');
    for (let i = 0; i < n; i++) {
      const arm = i % 2;
      const t = Math.pow(r(), 0.7) * 3.2;
      const a = t * 2.1 + arm * Math.PI + (r() - 0.5) * 0.6;
      const rad = 0.25 + t * 1.05 + (r() - 0.5) * 0.35;
      pos.set([Math.cos(a) * rad, (r() - 0.5) * 0.12 * (1 + 2 * Math.exp(-rad)), Math.sin(a) * rad], i * 3);
      const c = (rad < 1.2 ? c1 : c2).clone().multiplyScalar(0.3 + 0.45 * r());
      col.set([c.r, c.g, c.b], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return {geo: g, tex: glowTexture(1.6)};
  }, [seed]);
const AlGlow: React.FC<{lt: number; decayAt: number}> = ({lt, decayAt}) => {
  const {geo, tex} = useDisk(1920);
  const cam = frameAt([0, -0.7, 0], 13 - 0.15 * lt, 0.3, 0.35, 0, 90, 38);
  const blobs = useMemo(() => {
    const r = mulberry32(1921);
    return Array.from({length: 26}, () => {
      const a = r() * Math.PI * 2;
      const rad = 0.6 + 2.6 * Math.sqrt(r());
      return {p: [Math.cos(a) * rad, (r() - 0.5) * 0.2, Math.sin(a) * rad] as Vec3, ph: r() * 6.28};
    });
  }, []);
  const on = prog(lt, 0.6, 2.0);
  const dec = prog(lt, decayAt, decayAt + 2.5);
  return (
    <>
      <Stage cam={cam}>
        <StarField count={1300} radius={90} seed={1922} size={0.5} />
        <points geometry={geo} rotation={[0, lt * 0.03, 0]}>
          <pointsMaterial map={tex} size={0.08} sizeAttenuation vertexColors transparent blending={THREE.AdditiveBlending} depthWrite={false} />
        </points>
        <group rotation={[0, lt * 0.03, 0]}>
          {blobs.map((b, i) => {
            const f = 0.6 + 0.4 * Math.sin(lt * 1.5 + b.ph);
            const c = new THREE.Color(AL).lerp(new THREE.Color(MG), dec).getStyle();
            return <Glow key={i} pos={b.p} size={0.9 * f} color={c} opacity={0.55 * on * f} depthTest={false} />;
          })}
        </group>
        <Glow size={3.2} color="#ffe0b8" opacity={0.4} />
      </Stage>
      <Label text="aluminum-26 glow, 1809 keV" x={540} y={1385} color={AL} from={0.8} to={decayAt + 0.5} size={34} now={lt} />
      <Label text="aluminum-26 → magnesium-26" x={540} y={1385} color={MG} from={decayAt + 0.6} size={34} now={lt} />
      <Pill text="gamma-ray maps: COMPTEL, INTEGRAL" x={540} y={1490} color={AL} from={1.0} to={decayAt - 0.1} size={34} now={lt} />
      <Pill text="about 3 Suns' worth of aluminum-26" x={540} y={1490} color={MG} from={decayAt + 2.0} size={34} now={lt} />
    </>
  );
};

// ---------------------------------------------------------------- the episode
const TAG = 'HOW EVERY ELEMENT WAS BORN  ·  EP. 19';
const SL = 37.33;
const LOOP_LEN = ANIM_END - SL;

export const Ep19Magnesium: React.FC = () => (
  <EpisodeFrame narration={N} tag={TAG} endFade={false}>
    <Scene st={0} en={5.08}>
      {(lt) => (
        <>
          <Chlorophyll t={lt} />
          <Caption text="Your plants run on *star-made metal.*" from={-0.9} to={2.22} y={430} size={96} now={lt} />
          <Caption text="*Magnesium.* So where does it come from?" from={2.22} to={4.68} y={430} size={92} now={lt} />
          <Pill text="Where does magnesium come from?" x={540} y={1530} color={MG} from={-0.6} to={4.68} size={38} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={4.68} en={10.88}>
      {(lt) => (
        <>
          <OnionScene lt={lt} layers={LAYERS} labelFrom={[0.4, 0.6, 0.8, 1.0]} hi={3} glow={0.4 + 1.3 * prog(lt, 1.5, 5.5)} open={1} labelX={760} />
          <Caption text="Deep inside a giant star, after carbon burns out, the core heats past *a billion degrees.*" from={0.1} to={5.8} y={380} size={72} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={10.48} en={18.87}>
      {(lt) => (
        <>
          <NeonBurn lt={lt} buildAt={3.61} />
          <Caption text="Light starts *breaking neon apart,* freeing helium nuclei." from={0.1} to={3.61} y={400} size={82} now={lt} />
          <Caption text="Those helium nuclei hit other neon atoms and *build magnesium.*" from={3.61} to={7.99} y={400} size={80} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={18.47} en={32.04}>
      {(lt) => (
        <>
          <AlGlow lt={lt} decayAt={7.53} />
          <Caption text="*And it's still being made* right now." from={0.1} to={1.97} y={430} size={96} now={lt} />
          <Caption text="Telescopes see a *gamma-ray glow* from radioactive aluminum all across our galaxy." from={1.97} to={7.53} y={380} size={74} now={lt} />
          <Caption text="It turns into magnesium within a few million years. About *3 Suns' worth* is out there now." from={7.53} to={13.17} y={380} size={72} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={31.64} en={37.73}>
      {(lt) => (
        <>
          <Chlorophyll t={lt - (SL - 31.64) - LOOP_LEN} light={prog(lt, 0.8, 1.6)} />
          <Caption text="On Earth, magnesium sits at *the heart of chlorophyll,* the molecule plants use to catch sunlight." from={0.1} to={5.69} y={370} size={70} now={lt} />
          <Pill text="every chlorophyll has one magnesium atom" x={540} y={1490} color={MG} from={1.2} size={34} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={SL} en={1e9}>
      {(lt) => (
        <>
          <Chlorophyll t={lt - LOOP_LEN} />
          <Caption text="So your plants run on *star-made metal.*" from={0.1} to={1e9} y={430} size={96} now={lt} />
          <NextRow lt={lt} from={0.6} z={16} name="sulfur" color={SULF} />
        </>
      )}
    </Scene>
  </EpisodeFrame>
);
