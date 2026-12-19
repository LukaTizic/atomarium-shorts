// Episode 18: How Sodium Was Born. 3D, engagement rules incl. week 2 (40-50 s, a turn every 8-10 s).
// All times are ANIMATION time (lines.json bounds); EpisodeFrame maps them to the narrated video.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import narration from '../../../episodes/ep18-sodium/narration.json';
import {EpisodeFrame, Scene} from '../components/Episode';
import {Caption, Label, Pill} from '../components/Text';
import {Tile} from '../components/Tile';
import {NextRow, OnionScene, SupernovaScene} from '../components/Scenes';
import {Stage, type Camera3D} from '../components/three/Stage';
import {Earth, Glow, StarField, type Layer} from '../components/three/Bodies';
import {Balls, NucleusLights, type Ball} from '../components/Nucleus3D';
import {buildNucleus, mulberry32, rotate} from '../lib/nucleus';
import {eio, prog, type NarrationMap} from '../lib/timeline';
import {FONT} from '../lib/style';

const N = narration as unknown as NarrationMap;
export const EP18_TOTAL_FRAMES = Math.round(N.total * 30);
const ANIM_END = N.old[N.old.length - 1];

const NA = '#ffd34a';
const CL = '#7dff9a';
const MG = '#9be38a';

const LAYERS: Layer[] = [
  {r: 1.0, color: '#5b8cff', label: 'Hydrogen'},
  {r: 0.74, color: '#ffbf47', label: 'Helium'},
  {r: 0.45, color: '#d7dde8', label: 'Carbon + oxygen'},
];
const SN_LAYERS: Layer[] = [
  {r: 1.0, color: '#5b8cff', label: 'Hydrogen'},
  {r: 0.74, color: '#ffbf47', label: 'Helium'},
  {r: 0.5, color: NA, label: 'Sodium'},
  {r: 0.3, color: '#9fd0ff', label: 'Silicon'},
];

// ---------------------------------------------------------------- opening shot: a salt crystal (sodium and chlorine in a cube lattice)
const SaltCrystal: React.FC<{t: number}> = ({t}) => {
  const cam: Camera3D = {pos: [0, 0.5, 10.5 - 0.1 * t], target: [0, 0.3, 0], fov: 38};
  const geoNa = useMemo(() => new THREE.SphereGeometry(0.13, 32, 24), []);
  const geoCl = useMemo(() => new THREE.SphereGeometry(0.19, 32, 24), []);
  const matNa = useMemo(() => new THREE.MeshPhysicalMaterial({color: NA, roughness: 0.3, clearcoat: 0.8, emissive: new THREE.Color(NA), emissiveIntensity: 0.2}), []);
  const matCl = useMemo(() => new THREE.MeshPhysicalMaterial({color: CL, roughness: 0.3, clearcoat: 0.8, emissive: new THREE.Color(CL), emissiveIntensity: 0.1}), []);
  const n = 4;
  const s = 0.55;
  const atoms: [number, number, number, boolean][] = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (let k = 0; k < n; k++) atoms.push([(i - 1.5) * s, (j - 1.5) * s, (k - 1.5) * s, (i + j + k) % 2 === 0]);
  const bondGeo = useMemo(() => {
    const pts: number[] = [];
    const c = (i: number) => (i - 1.5) * s;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (let k = 0; k < n; k++) {
      if (i < n - 1) pts.push(c(i), c(j), c(k), c(i + 1), c(j), c(k));
      if (j < n - 1) pts.push(c(i), c(j), c(k), c(i), c(j + 1), c(k));
      if (k < n - 1) pts.push(c(i), c(j), c(k), c(i), c(j), c(k + 1));
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    return g;
  }, []);
  const sparks = useMemo(() => {
    const r = mulberry32(1801);
    return Array.from({length: 10}, () => ({a: Math.floor(r() * 64), w: 1.5 + 2 * r(), ph: r() * 6.28}));
  }, []);
  const rot: [number, number, number] = [0.45, 0.6 + t * 0.35, 0.15];
  return (
    <Stage cam={cam}>
      <StarField count={1200} radius={90} seed={1802} size={0.5} />
      <ambientLight intensity={0.45} />
      <directionalLight position={[4, 5, 6]} intensity={2.4} color="#ffffff" />
      <group position={[0, -0.55, 0]} rotation={rot} scale={0.9}>
        <lineSegments geometry={bondGeo}>
          <lineBasicMaterial color="#dfe6f5" transparent opacity={0.45} />
        </lineSegments>
        {atoms.map(([x, y, z, na], i) => (
          <mesh key={i} geometry={na ? geoNa : geoCl} material={na ? matNa : matCl} position={[x, y, z]} />
        ))}
        {sparks.map((sp, i) => {
          const [x, y, z] = atoms[sp.a];
          const f = Math.pow(Math.max(0, Math.sin(t * sp.w + sp.ph)), 10);
          return <Glow key={i} pos={[x, y, z]} size={0.3 + 0.5 * f} color="#fff8d8" opacity={f} depthTest={false} />;
        })}
      </group>
      <Glow pos={[0, -0.7, -1.5]} size={5} color={NA} opacity={0.22} />
    </Stage>
  );
};

// ---------------------------------------------------------------- carbon + carbon -> sodium + proton
const CCSodium: React.FC<{lt: number}> = ({lt}) => {
  const c1 = useMemo(() => buildNucleus(6, 6, 1810), []);
  const c2 = useMemo(() => buildNucleus(6, 6, 1811), []);
  const na = useMemo(() => buildNucleus(11, 12, 1812), []);
  const HIT = 1.4;
  const cam: Camera3D = {pos: [0, 0.2, 21], target: [0, -0.4, 0], fov: 32};
  const spin = lt * 0.5;
  const balls: Ball[] = [];
  const age = lt - HIT;
  if (age < 0) {
    const u = eio(prog(lt, 0, HIT));
    const off = 4.5 * (1 - u) + 1.0;
    c1.forEach((n) => {
      const q = rotate(n.p, spin, 0.3);
      balls.push({p: [q[0] - off, q[1], q[2]], proton: n.proton});
    });
    c2.forEach((n) => {
      const q = rotate(n.p, -spin, 0.3);
      balls.push({p: [q[0] + off, q[1], q[2]], proton: n.proton});
    });
  } else {
    const fly = 1 - Math.exp(-1.4 * age);
    na.forEach((n) => {
      const q = rotate(n.p, spin, 0.3);
      balls.push({p: [q[0] - 0.6 * fly, q[1] - 0.3 * fly, q[2]], proton: n.proton});
    });
    balls.push({p: [6.0 * fly, 2.6 * fly, 1], proton: true});
  }
  return (
    <>
      <Stage cam={cam}>
        <StarField count={1000} radius={90} seed={1813} size={0.5} />
        <NucleusLights rim={age > 0 ? NA : '#d7dde8'} />
        <Balls balls={balls} />
        {age > 0 && age < 0.6 ? <Glow size={8 * (1 - age / 0.6)} color="#fff1e0" opacity={1 - age / 0.6} depthTest={false} /> : null}
        <Glow pos={[0, 0, -4]} size={10} color={age > 0 ? NA : '#9fd0ff'} opacity={0.22} />
      </Stage>
      <Label text="carbon-12" x={250} y={1150} color="#d7dde8" from={0.1} to={HIT} size={36} now={lt} />
      <Label text="carbon-12" x={830} y={1150} color="#d7dde8" from={0.1} to={HIT} size={36} now={lt} />
      <Label text="sodium-23" x={480} y={1190} color={NA} from={HIT + 0.3} size={48} now={lt} />
      <Label text="proton" x={900} y={760} color="#ff8a8a" from={HIT + 0.5} size={34} now={lt} />
      {[[6, 'C'], '+', [6, 'C'], '→', [11, 'Na'], '+', 'p'].map((c, i) => {
        const x = 540 - 3 * 92 + i * 92;
        const a = prog(lt, HIT + 0.2 + i * 0.06, HIT + 0.45 + i * 0.06);
        return typeof c === 'string' ? (
          <div key={i} style={{position: 'absolute', left: x - 30, width: 60, top: 1300 - 30, textAlign: 'center', fontFamily: FONT.family, fontSize: 44, fontWeight: FONT.xb, color: c === 'p' ? '#ff8a8a' : '#dfe6f5', opacity: a}}>{c}</div>
        ) : (
          <Tile key={i} z={c[0] as number} x={x} y={1300} w={82} h={96} color={(c[0] as number) === 11 ? NA : '#d7dde8'} alpha={a} glow={(c[0] as number) === 11 ? 0.6 : 0} />
        );
      })}
      <Pill text="one of two ways carbon fuses" x={540} y={1490} color={NA} from={HIT + 0.8} size={34} now={lt} />
    </>
  );
};

// ---------------------------------------------------------------- Kirchhoff and Bunsen, 1859: salt in a flame, sodium in sunlight
const LINES = (() => {
  const r = mulberry32(1820);
  return Array.from({length: 30}, () => ({x: r(), w: 1 + 3 * r(), a: 0.3 + 0.6 * r()}));
})();
const D_POS = 0.6;
const SpectroScene: React.FC<{lt: number; sunAt: number; readAt: number}> = ({lt, sunAt, readAt}) => {
  const cam: Camera3D = {pos: [0, 0.3, 10], target: [0, 0.0, 0], fov: 38};
  const flick = 0.9 + 0.1 * Math.sin(lt * 13) + 0.05 * Math.sin(lt * 29);
  const em = prog(lt, 1.6, 2.2);
  const sun = prog(lt, sunAt, sunAt + 0.5);
  const match = prog(lt, sunAt + 1.0, sunAt + 1.6);
  const read = prog(lt, readAt, readAt + 0.5);
  const W = 860;
  const X0 = 110;
  return (
    <>
      <Stage cam={cam}>
        <StarField count={1200} radius={90} seed={1821} size={0.5} />
        <ambientLight intensity={0.4} />
        <directionalLight position={[3, 5, 6]} intensity={2.0} color="#ffffff" />
        <group position={[0, -0.1, 0]} scale={0.6}>
        <mesh position={[0, -0.2, 0]}>
          <cylinderGeometry args={[0.09, 0.12, 1.4, 32]} />
          <meshStandardMaterial color="#9aa0a8" metalness={0.85} roughness={0.3} />
        </mesh>
        <mesh position={[0, -0.95, 0]}>
          <cylinderGeometry args={[0.45, 0.5, 0.12, 48]} />
          <meshStandardMaterial color="#6a7078" metalness={0.8} roughness={0.35} />
        </mesh>
        <Glow pos={[0, 0.85, 0.2]} size={2.2 * flick} color="#7fb2ff" opacity={0.6 * (1 - em)} depthTest={false} />
        <Glow pos={[0, 0.95, 0.2]} size={3.2 * flick} color={NA} opacity={0.95 * em} depthTest={false} />
        <Glow pos={[0, 1.4, 0.2]} size={2.1 * flick} color="#ffb347" opacity={0.7 * em} depthTest={false} />
        </group>
      </Stage>
      <div style={{position: 'absolute', left: X0, top: 1180, width: W, opacity: em}}>
        <div style={{fontFamily: FONT.family, fontWeight: FONT.xb, fontSize: 28, color: NA, marginBottom: 6}}>salt in a flame</div>
        <div style={{position: 'relative', height: 64, background: '#05060c', borderRadius: 8, border: '1px solid #2a3148'}}>
          {[D_POS - 0.004, D_POS + 0.004].map((x, i) => (
            <div key={i} style={{position: 'absolute', left: x * W - 2, top: 0, width: 5, height: 64, background: NA, boxShadow: `0 0 16px ${NA}`}} />
          ))}
        </div>
      </div>
      <div style={{position: 'absolute', left: X0, top: 1300, width: W, opacity: sun}}>
        <div style={{fontFamily: FONT.family, fontWeight: FONT.xb, fontSize: 28, color: '#ffe8a8', marginBottom: 6}}>sunlight</div>
        <div style={{position: 'relative', height: 64, borderRadius: 8, overflow: 'hidden', background: 'linear-gradient(90deg, #6a2cff 0%, #2f6bff 18%, #2fd0ff 32%, #39ff8a 46%, #f2ff3a 58%, #ffb32a 72%, #ff3a2a 90%, #9a1a1a 100%)'}}>
          {LINES.map((l, i) => (
            <div key={i} style={{position: 'absolute', left: l.x * W, top: 0, width: l.w, height: 64, background: `rgba(0,0,0,${l.a})`}} />
          ))}
          {[D_POS - 0.004, D_POS + 0.004].map((x, i) => (
            <div key={i} style={{position: 'absolute', left: x * W - 2, top: 0, width: 5, height: 64, background: 'rgba(0,0,0,0.95)'}} />
          ))}
        </div>
      </div>
      <div style={{position: 'absolute', left: X0 + D_POS * W - 24, top: 1212, width: 48, height: 160, border: `3px solid ${NA}`, borderRadius: 10, opacity: match, boxShadow: `0 0 18px ${NA}88`}} />
      <Label text="the same two lines" x={X0 + D_POS * W} y={1420} color={NA} from={sunAt + 1.2} size={32} now={lt} />
      <Pill text="Kirchhoff and Bunsen, Heidelberg, 1859" x={540} y={1490} color={NA} from={0.8} to={readAt - 0.1} size={32} now={lt} />
      <Pill text="spectroscopy: reading starlight" x={540} y={1490} color="#ffe8a8" from={readAt + 0.1} size={36} now={lt} />
      <div style={{position: 'absolute', inset: 0, background: `radial-gradient(circle at 50% 40%, rgba(255,211,74,${0.1 * read}) 0%, rgba(0,0,0,0) 60%)`}} />
    </>
  );
};

// ---------------------------------------------------------------- the oceans
const Ocean: React.FC<{lt: number}> = ({lt}) => {
  const cam: Camera3D = {pos: [0, 0.3, 10.5 - 0.12 * lt], target: [0, 0.3, 0], fov: 38};
  return (
    <>
      <Stage cam={cam}>
        <StarField count={1200} radius={90} seed={1830} size={0.5} />
        <ambientLight intensity={0.35} />
        <directionalLight position={[5, 3, 6]} intensity={2.2} color="#ffffff" />
        <Earth radius={1.5} spin={2.4 + lt * 0.08} pos={[0, -0.5, 0]} />
        <Glow pos={[0, -0.5, -0.6]} size={4.4} color="#3d8bff" opacity={0.45} />
      </Stage>
      <Pill text="about 35 g of salt per liter of seawater" x={540} y={1490} color="#8fd0ff" from={0.6} size={34} now={lt} />
    </>
  );
};

// ---------------------------------------------------------------- a nerve signal: sodium ions rush in
const Nerve: React.FC<{lt: number}> = ({lt}) => {
  const cam: Camera3D = {pos: [0, 1.2, 8.5], target: [0, -0.3, 0], fov: 38};
  const ions = useMemo(() => {
    const r = mulberry32(1840);
    return Array.from({length: 40}, () => ({x: (r() - 0.5) * 7, a: r() * Math.PI * 2, ph: r()}));
  }, []);
  const wave = -3.6 + ((lt * 2.4) % 7.4);
  return (
    <>
      <Stage cam={cam}>
        <StarField count={900} radius={90} seed={1841} size={0.5} />
        <ambientLight intensity={0.45} />
        <directionalLight position={[3, 5, 6]} intensity={2.0} color="#ffffff" />
        <mesh rotation={[0, 0, Math.PI / 2]} position={[0, -0.3, 0]}>
          <cylinderGeometry args={[0.45, 0.45, 8, 64, 1, true]} />
          <meshPhysicalMaterial color="#c8a0ff" transparent opacity={0.35} roughness={0.2} side={THREE.DoubleSide} />
        </mesh>
        <Glow pos={[wave, -0.3, 0.2]} size={1.8} color={NA} opacity={0.85} depthTest={false} />
        {ions.map((n, i) => {
          const near = Math.abs(n.x - wave) < 0.7;
          const r0 = near ? 0.25 + 0.5 * Math.abs(n.x - wave) : 0.85 + 0.15 * Math.sin(lt * 2 + i);
          return <Glow key={i} pos={[n.x, -0.3 + r0 * Math.sin(n.a), r0 * Math.cos(n.a)]} size={0.18} color={NA} opacity={near ? 1 : 0.6} depthTest={false} />;
        })}
      </Stage>
      <Label text="nerve fiber" x={540} y={1250} color="#c8a0ff" from={0.4} size={34} now={lt} />
      <Pill text="sodium ions rush in: that's the signal" x={540} y={1490} color={NA} from={0.8} size={34} now={lt} />
    </>
  );
};

// ---------------------------------------------------------------- the episode
const TAG = 'HOW EVERY ELEMENT WAS BORN  ·  EP. 18';
const SL = 39.01;
const LOOP_LEN = ANIM_END - SL;

export const Ep18Sodium: React.FC = () => (
  <EpisodeFrame narration={N} tag={TAG} endFade={false}>
    <Scene st={0} en={5.55}>
      {(lt) => (
        <>
          <SaltCrystal t={lt} />
          <Caption text="Your salt shaker holds *ash from burning stars.*" from={-0.9} to={2.96} y={430} size={96} now={lt} />
          <Caption text="*Sodium.* So where does it come from?" from={2.96} to={5.15} y={430} size={92} now={lt} />
          <Pill text="Where does sodium come from?" x={540} y={1530} color={NA} from={-0.6} to={5.15} size={38} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={5.15} en={9.89}>
      {(lt) => (
        <>
          <OnionScene lt={lt} layers={LAYERS} labelFrom={[0.4, 0.6, 0.8]} hi={2} glow={0.4 + 1.1 * prog(lt, 1.0, 4.0)} open={1} labelX={760} />
          <Caption text="When a giant star runs out of helium, its core starts *fusing carbon.*" from={0.1} to={4.34} y={390} size={78} now={lt} />
          <Pill text="core: over 500 million degrees" x={540} y={1490} color="#ffbf47" from={1.0} size={36} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={9.49} en={14.34}>
      {(lt) => (
        <>
          <CCSodium lt={lt} />
          <Caption text="Sometimes two carbon nuclei fuse into *sodium* and spit out a proton." from={0.1} to={4.45} y={390} size={78} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={13.94} en={18.13}>
      {(lt) => (
        <>
          <SupernovaScene lt={lt} layers={SN_LAYERS} colors={[NA, NA, '#fff1c8', '#ffffff', '#ffb347']} boomAt={0.8} />
          <Caption text="When the star explodes, that sodium *spreads through the galaxy.*" from={0.1} to={3.79} y={400} size={80} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={17.73} en={31.74}>
      {(lt) => (
        <>
          <SpectroScene lt={lt} sunAt={5.9} readAt={10.79} />
          <Caption text="How do we know stars hold it? In *1859,* Kirchhoff and Bunsen burned salt in a flame." from={0.1} to={5.9} y={380} size={72} now={lt} />
          <Caption text="Its two yellow lines matched two dark lines in sunlight. *The Sun has sodium.*" from={5.9} to={10.79} y={380} size={74} now={lt} />
          <Caption text="That trick taught us to *read what stars are made of.*" from={10.79} to={13.61} y={410} size={84} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={31.34} en={36.14}>
      {(lt) => (
        <>
          <Ocean lt={lt} />
          <Caption text="Today, seawater holds about *35 grams of salt* in every liter." from={0.1} to={4.4} y={400} size={80} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={35.74} en={39.41}>
      {(lt) => (
        <>
          <Nerve lt={lt} />
          <Caption text="And every *nerve signal* in your body runs on sodium." from={0.1} to={3.27} y={410} size={84} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={SL} en={1e9}>
      {(lt) => (
        <>
          <SaltCrystal t={lt - LOOP_LEN} />
          <Caption text="So your salt shaker holds *ash from burning stars.*" from={0.1} to={1e9} y={430} size={96} now={lt} />
          <NextRow lt={lt} from={0.6} z={12} name="magnesium" color={MG} />
        </>
      )}
    </Scene>
  </EpisodeFrame>
);
