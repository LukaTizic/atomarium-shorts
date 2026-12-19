// Episode 13: How Technetium Was Born. 3D, engagement rules incl. week 2 (40-50 s, a turn every 8-10 s).
// All times are ANIMATION time (lines.json bounds); EpisodeFrame maps them to the narrated video.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import narration from '../../../episodes/ep13-technetium/narration.json';
import {EpisodeFrame, Scene} from '../components/Episode';
import {Caption, Label, Pill} from '../components/Text';
import {Tile} from '../components/Tile';
import {NextRow} from '../components/Scenes';
import {Stage, toScreen, type Camera3D} from '../components/three/Stage';
import {Earth, Glow, GlowStar, StarField} from '../components/three/Bodies';
import {Balls, NucleusLights, type Ball} from '../components/Nucleus3D';
import {buildNucleus, mulberry32, rotate, type Vec3} from '../lib/nucleus';
import {eio, prog, type NarrationMap} from '../lib/timeline';
import {FONT} from '../lib/style';

const N = narration as unknown as NarrationMap;
export const EP13_TOTAL_FRAMES = Math.round(N.total * 30);
const ANIM_END = N.old[N.old.length - 1];

const TC = '#7fd6c2';
const MO = '#b7c3d9';
const RU = '#d6b7ff';
const BERYL = '#b8ff8a';

// ---------------------------------------------------------------- opening shot: Earth below a periodic-table row with a ghost gap at 43
const EarthGap: React.FC<{t: number}> = ({t}) => {
  const cam: Camera3D = {pos: [0, 0.3, 10 - 0.1 * t], target: [0, 0.3, 0], fov: 38};
  const flick = 0.22 + 0.18 * Math.pow(Math.max(0, Math.sin(t * 2.6)), 3) + 0.06 * Math.sin(t * 11);
  return (
    <>
      <Stage cam={cam}>
        <StarField count={1200} radius={90} seed={1301} size={0.5} />
        <ambientLight intensity={0.35} />
        <directionalLight position={[5, 3, 6]} intensity={2.2} color="#ffffff" />
        <Earth radius={1.15} spin={0.5 + t * 0.07} pos={[0, -0.75, 0]} />
        <Glow pos={[0, -0.75, -1]} size={4.2} color="#6fb8ff" opacity={0.28} />
      </Stage>
      <Tile z={42} x={330} y={760} w={150} h={176} color={MO} alpha={1} glow={0.25} />
      <Tile z={43} x={540} y={760} w={150} h={176} color={TC} alpha={flick} glow={0.15} />
      <div style={{position: 'absolute', left: 540 - 79, top: 760 - 92, width: 158, height: 184, borderRadius: 22, border: `3px dashed ${TC}`, opacity: 0.55 + 0.25 * Math.sin(t * 2.6)}} />
      <Tile z={44} x={750} y={760} w={150} h={176} color={RU} alpha={1} glow={0.25} />
    </>
  );
};

// ---------------------------------------------------------------- technetium-98 decays; Earth's original supply is long gone
const DecayTc: React.FC<{lt: number; goneFrom: number}> = ({lt, goneFrom}) => {
  const nuc = useMemo(() => buildNucleus(43, 55, 1310), []);
  const cam: Camera3D = {pos: [0, 0.2, 31], target: [0, -0.3, 0], fov: 32};
  const spin = lt * 0.4;
  const balls: Ball[] = nuc.map((n) => ({p: rotate(n.p, spin, 0.3), proton: n.proton}));
  const beta = [0.9, 2.7, 4.5, 6.6, 8.4];
  const dirs: Vec3[] = [[0.9, 0.4, 0.3], [-0.8, 0.5, 0.4], [0.6, -0.6, 0.5], [-0.7, -0.5, 0.4], [0.85, 0.2, 0.5]];
  const order = useMemo(() => {
    const r = mulberry32(1311);
    const idx = Array.from({length: 20}, (_, i) => i);
    for (let i = 19; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [idx[i], idx[j]] = [idx[j], idx[i]];
    }
    return idx;
  }, []);
  return (
    <>
      <Stage cam={cam}>
        <StarField count={1000} radius={90} seed={1312} size={0.5} />
        <NucleusLights rim={TC} />
        <Balls balls={balls} />
        {beta.map((b, k) => {
          const age = lt - b;
          if (age < 0 || age > 1.0) return null;
          const d = dirs[k];
          const dist = 2.4 + 12 * age;
          return (
            <React.Fragment key={k}>
              <Glow pos={[d[0] * dist, d[1] * dist, d[2] * dist]} size={0.7} color="#8fe3ff" opacity={1 - age} depthTest={false} />
              {age < 0.4 ? <Glow pos={[d[0] * 2.4, d[1] * 2.4, d[2] * 2.4]} size={4 * (1 - age / 0.4)} color="#e0fff8" opacity={1 - age / 0.4} depthTest={false} /> : null}
            </React.Fragment>
          );
        })}
        <Glow pos={[0, 0, -4]} size={12} color={TC} opacity={0.22} />
      </Stage>
      <Label text="technetium-98" x={540} y={1180} color={TC} from={0.2} size={48} now={lt} />
      {Array.from({length: 20}, (_, i) => {
        const k = order.indexOf(i);
        const td = goneFrom + 0.2 + k * 0.12;
        const dec = prog(lt, td, td + 0.2);
        const col = new THREE.Color(TC).lerp(new THREE.Color('#4a5266'), dec).getStyle();
        const x = 270 + (i % 10) * 60;
        const y = 1270 + Math.floor(i / 10) * 60;
        const a = prog(lt, 0.6 + i * 0.03, 0.9 + i * 0.03);
        return <div key={i} style={{position: 'absolute', left: x - 18, top: y - 18, width: 36, height: 36, borderRadius: '50%', background: col, opacity: a * (1 - 0.6 * dec), boxShadow: dec < 0.5 ? `0 0 14px ${TC}` : 'none'}} />;
      })}
      <Pill text="half-life: about 4.2 million years" x={540} y={1490} color={TC} from={1.2} to={goneFrom - 0.1} size={36} now={lt} />
      <Pill text="Earth's age: over 1,000 half-lives" x={540} y={1490} color="#dfe6f5" from={goneFrom + 0.1} size={36} now={lt} />
    </>
  );
};

// ---------------------------------------------------------------- Merrill 1952: technetium lines in a giant star's spectrum
const LINES = (() => {
  const r = mulberry32(1320);
  return Array.from({length: 38}, () => ({x: r(), w: 1 + 3 * r(), a: 0.35 + 0.6 * r()}));
})();
const TC_LINES = [0.12, 0.2, 0.235];
const SpectrumScene: React.FC<{lt: number}> = ({lt}) => {
  const cam: Camera3D = {pos: [0, 0.2, 13 - 0.25 * lt], target: [0, -0.4, 0], fov: 36};
  const reveal = prog(lt, 0.8, 1.8);
  const hi = prog(lt, 1.6, 2.2);
  const made = prog(lt, 4.2, 5.0);
  return (
    <>
      <Stage cam={cam}>
        <StarField count={1300} radius={90} seed={1321} size={0.5} />
        <GlowStar radius={2.0} colors={['#ff7a4a', '#ffc28a', '#c8402a']} rim="#ff8a5a" halo="#ff6a3a" haloSize={5} intensity={1.0} spin={lt * 0.03} seed={13} />
        {made > 0 ? <Glow size={3.2 + 0.6 * Math.sin(lt * 4)} color={TC} opacity={0.45 * made} depthTest={false} /> : null}
      </Stage>
      <div style={{position: 'absolute', left: 110, top: 1230, width: 860, height: 92, borderRadius: 10, overflow: 'hidden', opacity: reveal, background: 'linear-gradient(90deg, #6a2cff 0%, #2f6bff 18%, #2fd0ff 32%, #39ff8a 46%, #f2ff3a 60%, #ffb32a 76%, #ff3a2a 92%, #9a1a1a 100%)'}}>
        {LINES.map((l, i) => (
          <div key={i} style={{position: 'absolute', left: l.x * 860, top: 0, width: l.w, height: 92, background: `rgba(0,0,0,${l.a})`}} />
        ))}
        {TC_LINES.map((x, i) => (
          <div key={i} style={{position: 'absolute', left: x * 860 - 2, top: 0, width: 5, height: 92, background: 'rgba(0,0,0,0.95)', boxShadow: `0 0 ${14 * hi}px ${TC}`, outline: hi > 0 ? `2px solid rgba(127,214,194,${hi})` : 'none'}} />
        ))}
      </div>
      <div style={{position: 'absolute', left: 110 + 0.12 * 860 - 20, top: 1336, width: 0.115 * 860 + 40, height: 6, borderRadius: 3, background: TC, opacity: hi}} />
      <Label text="technetium lines" x={110 + 0.18 * 860} y={1385} color={TC} from={1.8} size={36} now={lt} />
      <Label text="giant star (S-type)" x={540} y={1150} color="#ffb08a" from={0.5} to={4.2} size={34} now={lt} />
      <Pill text="Paul Merrill, Mount Wilson Observatory, 1952" x={540} y={1490} color="#ffb08a" from={1.0} to={4.0} size={32} now={lt} />
      <Pill text="made inside the star, right now" x={540} y={1490} color={TC} from={4.3} size={36} now={lt} />
    </>
  );
};

// ---------------------------------------------------------------- one neutron at a time: Mo-98 + n -> Mo-99 -> beta -> Tc-99
const MoTc: React.FC<{lt: number}> = ({lt}) => {
  const nuclei = useMemo(() => [buildNucleus(42, 56, 1330), buildNucleus(42, 57, 1330), buildNucleus(43, 56, 1330)], []);
  const hitN = 0.8;
  const betaT = 1.7;
  const stage = lt < hitN ? 0 : lt < betaT ? 1 : 2;
  const cam: Camera3D = {pos: [0, 0.2, 30], target: [0, -0.2, 0], fov: 32};
  const spin = lt * 0.4;
  const balls: Ball[] = nuclei[stage].map((n) => ({p: rotate(n.p, spin, 0.3), proton: n.proton}));
  if (lt < hitN) {
    const u = eio(prog(lt, 0, hitN));
    balls.push({p: [6.5 - 3.8 * u, 1.6 - 0.9 * u, 1.5], proton: false});
  }
  const ba = lt - betaT;
  const tiles: [number, string, string][] = [[42, 'Mo-98', MO], [42, 'Mo-99', MO], [43, 'Tc-99', TC]];
  const xs = [230, 540, 850];
  const proof = prog(lt, 2.4, 2.9);
  return (
    <>
      <Stage cam={cam}>
        <StarField count={1000} radius={90} seed={1331} size={0.5} />
        <NucleusLights rim={stage === 2 ? TC : '#ffbf47'} />
        <Balls balls={balls} />
        {lt >= hitN && lt < hitN + 0.4 ? <Glow pos={[2.4, 0.9, 1.5]} size={4 * (1 - (lt - hitN) / 0.4)} color="#ffe2b0" opacity={1 - (lt - hitN) / 0.4} depthTest={false} /> : null}
        {ba > 0 && ba < 1.0 ? <Glow pos={[-2.4 - 12 * ba, 1.0 + 5 * ba, 1]} size={0.7} color="#8fe3ff" opacity={1 - ba} depthTest={false} /> : null}
        {ba > 0 && ba < 0.4 ? <Glow pos={[-2.2, 0.9, 1]} size={4 * (1 - ba / 0.4)} color="#e0fff8" opacity={1 - ba / 0.4} depthTest={false} /> : null}
        <Glow pos={[0, 0, -4]} size={11} color={stage === 2 ? TC : MO} opacity={0.22} />
      </Stage>
      {tiles.map(([z, nm, c], i) => {
        const lit = i <= stage;
        const at = i === 0 ? 0 : i === 1 ? hitN : betaT;
        return (
          <React.Fragment key={i}>
            <Tile z={z} x={xs[i]} y={1250} w={130} h={152} color={c} alpha={lit ? 1 : 0.25} glow={i === stage ? 0.7 : 0} scale={i === stage ? 1 + 0.08 * Math.exp(-6 * Math.max(0, lt - at)) : 1} />
            <Label text={nm} x={xs[i]} y={1365} color={c} from={0.1} size={32} now={lt} />
          </React.Fragment>
        );
      })}
      <Label text="+ neutron" x={385} y={1180} color="#cfe6ff" from={0.4} size={28} now={lt} />
      <Label text="beta decay" x={695} y={1180} color="#8fe3ff" from={1.4} size={28} now={lt} />
      {[0, 1].map((i) => (
        <div key={i} style={{position: 'absolute', left: (xs[i] + xs[i + 1]) / 2 - 30, width: 60, top: 1222, textAlign: 'center', fontFamily: FONT.family, fontSize: 40, fontWeight: FONT.xb, color: '#dfe6f5', opacity: i < stage ? 1 : 0.35}}>
          →
        </div>
      ))}
      <Pill text="the first direct proof that stars make elements" x={540} y={1490} color={TC} from={2.5} size={32} now={lt} />
      <div style={{position: 'absolute', inset: 0, background: `radial-gradient(circle at 50% 45%, rgba(127,214,194,${0.18 * proof * (1 - prog(lt, 3.2, 4.0))}) 0%, rgba(0,0,0,0) 55%)`}} />
    </>
  );
};

// ---------------------------------------------------------------- the Berkeley cyclotron and a molybdenum foil
const Cyclotron: React.FC<{lt: number}> = ({lt}) => {
  const cam: Camera3D = {pos: [0, 5.2 - 0.1 * lt, 9.0 - 0.15 * lt], target: [0.3, -0.6, 0], fov: 38};
  const spiral = useMemo(() => {
    const pts: Vec3[] = [];
    for (let i = 0; i <= 600; i++) {
      const u = i / 600;
      const a = u * Math.PI * 2 * 7;
      const r = 0.1 + 2.0 * u;
      pts.push([r * Math.cos(a), 0.2, r * Math.sin(a)]);
    }
    return pts;
  }, []);
  const lineGeo = useMemo(() => new THREE.BufferGeometry().setFromPoints(spiral.map((p) => new THREE.Vector3(...p))), [spiral]);
  const head = Math.floor(((lt * 0.5) % 1) * 600);
  const hp = spiral[head];
  const exitA = 0;
  const foil: Vec3 = [2.75, 0.2, 0.0];
  const sparkPh = ((lt * 0.5) % 1);
  const fs = toScreen(foil, cam);
  const cs = toScreen([-1.0, 0.2, 1.2], cam);
  return (
    <>
      <Stage cam={cam}>
        <StarField count={900} radius={90} seed={1340} size={0.5} />
        <ambientLight intensity={0.4} />
        <directionalLight position={[3, 8, 5]} intensity={2.4} color="#fff2e0" />
        {[0, 1].map((k) => (
          <mesh key={k} position={[0, 0, k === 0 ? 0.08 : -0.08]} rotation={[0, k === 0 ? 0 : Math.PI, 0]}>
            <cylinderGeometry args={[2.3, 2.3, 0.35, 96, 1, false, Math.PI / 2, Math.PI]} />
            <meshStandardMaterial color="#c87a4a" metalness={0.8} roughness={0.32} transparent opacity={0.55} />
          </mesh>
        ))}
        <line>
          <primitive object={lineGeo} attach="geometry" />
          <lineBasicMaterial color={TC} transparent opacity={0.5} />
        </line>
        <Glow pos={hp} size={0.5} color="#e0fff8" opacity={1} depthTest={false} />
        <mesh position={[2.2 + 0.0 * exitA, 0.2, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.02, 0.02, 1.0, 8]} />
          <meshBasicMaterial color={TC} transparent opacity={0.6} />
        </mesh>
        <mesh position={foil}>
          <boxGeometry args={[0.06, 0.6, 0.6]} />
          <meshStandardMaterial color={MO} metalness={0.9} roughness={0.25} emissive={TC} emissiveIntensity={sparkPh > 0.92 ? 0.8 : 0.1} />
        </mesh>
        {sparkPh > 0.92 ? <Glow pos={foil} size={1.6} color="#e0fff8" opacity={1} depthTest={false} /> : null}
        <Glow pos={[0, 0, 0]} size={5.5} color={TC} opacity={0.18} />
      </Stage>
      <Label text="cyclotron" x={Math.max(180, cs.x)} y={cs.y + 90} color="#ffb08a" from={0.4} size={36} now={lt} />
      <Label text="molybdenum foil" x={Math.min(880, fs.x)} y={fs.y - 70} color={MO} from={3.3} size={34} now={lt} />
      <Pill text="the first element made by humans" x={540} y={1490} color={TC} from={0.6} to={3.0} size={36} now={lt} />
      <Pill text="Berkeley foil, analyzed in Palermo by Perrier and Segrè" x={540} y={1490} color={MO} from={3.3} size={30} now={lt} />
    </>
  );
};

// ---------------------------------------------------------------- technetium-99m in medicine: gamma rays to a camera
const ScanScene: React.FC<{lt: number}> = ({lt}) => {
  const cam: Camera3D = {pos: [0, 0.6, 9.5 - 0.15 * lt], target: [0, -0.3, 0], fov: 38};
  const rays = useMemo(() => {
    const r = mulberry32(1350);
    return Array.from({length: 18}, () => ({x: (r() - 0.5) * 2.2, z: (r() - 0.5) * 0.8, ph: r()}));
  }, []);
  return (
    <>
      <Stage cam={cam}>
        <StarField count={900} radius={90} seed={1351} size={0.5} />
        <ambientLight intensity={0.45} />
        <directionalLight position={[3, 5, 6]} intensity={2.2} color="#ffffff" />
        <mesh position={[0, -1.4, 0]}>
          <cylinderGeometry args={[0.45, 0.45, 1.2, 64]} />
          <meshPhysicalMaterial color="#e8f4ff" transparent opacity={0.35} roughness={0.05} />
        </mesh>
        <mesh position={[0, -1.55, 0]}>
          <cylinderGeometry args={[0.41, 0.41, 0.8, 64]} />
          <meshStandardMaterial color={TC} emissive={TC} emissiveIntensity={0.9} transparent opacity={0.8} />
        </mesh>
        <Glow pos={[0, -1.5, 0.5]} size={2.6} color={TC} opacity={0.6} depthTest={false} />
        <mesh position={[0, 1.4, 0]}>
          <boxGeometry args={[3.2, 0.25, 1.4]} />
          <meshStandardMaterial color="#5c6a80" metalness={0.6} roughness={0.35} />
        </mesh>
        {rays.map((r, i) => {
          const u = (lt * 0.9 + r.ph) % 1;
          const y = -1.0 + 2.3 * u;
          const x = r.x * u;
          return <Glow key={i} pos={[x, y, r.z * u + 0.4]} size={0.22} color="#e0fff8" opacity={0.9 * (1 - Math.abs(u - 0.5) * 1.6)} depthTest={false} />;
        })}
      </Stage>
      <Label text="gamma camera" x={540} y={600} color="#dfe6f5" from={0.6} size={34} now={lt} />
      <Label text="technetium-99m" x={540} y={1290} color={TC} from={0.3} size={44} now={lt} />
      <Pill text="about 30 million scans a year" x={540} y={1490} color={TC} from={0.9} size={38} now={lt} />
    </>
  );
};

// ---------------------------------------------------------------- the episode
const TAG = 'HOW EVERY ELEMENT WAS BORN  ·  EP. 13';
const SL = 40.89;
const LOOP_LEN = ANIM_END - SL;

export const Ep13Technetium: React.FC = () => (
  <EpisodeFrame narration={N} tag={TAG} endFade={false}>
    <Scene st={0} en={5.47}>
      {(lt) => (
        <>
          <EarthGap t={lt} />
          <Caption text="Your planet has almost none of *this element.*" from={-0.9} to={2.63} y={430} size={96} now={lt} />
          <Caption text="*Technetium.* So where does it come from?" from={2.63} to={5.07} y={430} size={92} now={lt} />
          <Pill text="Where does technetium come from?" x={540} y={1560} color={TC} from={-0.6} to={5.07} size={38} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={5.07} en={15.28}>
      {(lt) => (
        <>
          <DecayTc lt={lt} goneFrom={6.35} />
          <Caption text="Every form of it is *radioactive.* Even the longest-lived has a half-life of about 4 million years." from={0.1} to={6.35} y={380} size={70} now={lt} />
          <Caption text="So any technetium Earth was born with is *long gone.*" from={6.35} to={9.81} y={400} size={82} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={14.88} en={23.1}>
      {(lt) => (
        <>
          <SpectrumScene lt={lt} />
          <Caption text="*But* in 1952, an astronomer found it in *giant stars.*" from={0.1} to={4.08} y={400} size={82} now={lt} />
          <Caption text="It couldn't be left over. Those stars had to be *making it right now.*" from={4.08} to={7.82} y={390} size={76} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={22.7} en={28.75}>
      {(lt) => (
        <>
          <MoTc lt={lt} />
          <Caption text="Slowly, *one neutron at a time.*" from={0.1} to={2.24} y={430} size={96} now={lt} />
          <Caption text="It was the first direct proof that *stars forge elements.*" from={2.24} to={5.65} y={400} size={82} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={28.35} en={36.7}>
      {(lt) => (
        <>
          <Cyclotron lt={lt} />
          <Caption text="Here on Earth, it was the *first element humans made.*" from={0.1} to={3.13} y={400} size={82} now={lt} />
          <Caption text="In *1937,* it turned up in molybdenum blasted in a cyclotron." from={3.13} to={7.95} y={400} size={78} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={36.3} en={41.29}>
      {(lt) => (
        <>
          <ScanScene lt={lt} />
          <Caption text="Today, a form of it is used in about *30 million medical scans* a year." from={0.1} to={4.59} y={380} size={74} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={SL} en={1e9}>
      {(lt) => (
        <>
          <EarthGap t={lt - LOOP_LEN} />
          <Caption text="Yet your planet has almost none of *this element.*" from={0.1} to={1e9} y={430} size={96} now={lt} />
          <NextRow lt={lt} from={0.6} z={4} name="beryllium" color={BERYL} />
        </>
      )}
    </Scene>
  </EpisodeFrame>
);

