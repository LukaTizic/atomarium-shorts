// Episode 17: How Nitrogen Was Born. 3D, engagement rules incl. week 2 (40-50 s, a turn every 8-10 s).
// All times are ANIMATION time (lines.json bounds); EpisodeFrame maps them to the narrated video.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import narration from '../../../episodes/ep17-nitrogen/narration.json';
import {EpisodeFrame, Scene} from '../components/Episode';
import {Caption, Label, Pill} from '../components/Text';
import {Tile} from '../components/Tile';
import {GiantStarScene, NextRow} from '../components/Scenes';
import {Stage, type Camera3D} from '../components/three/Stage';
import {Glow, GlowStar, StarField} from '../components/three/Bodies';
import {DNA} from '../components/three/Tech';
import {mulberry32, type Vec3} from '../lib/nucleus';
import {eio, prog, type NarrationMap} from '../lib/timeline';
import {FONT} from '../lib/style';

const N = narration as unknown as NarrationMap;
export const EP17_TOTAL_FRAMES = Math.round(N.total * 30);
const ANIM_END = N.old[N.old.length - 1];

const NITRO = '#7fb2ff';
const OXY = '#ff6b6b';
const SODIUM = '#ffd34a';

// ---------------------------------------------------------------- opening shot: air molecules drifting (78% N2, 21% O2, a little argon)
const Air: React.FC<{t: number}> = ({t}) => {
  const cam: Camera3D = {pos: [0, 0, 11 - 0.08 * t], target: [0, 0.2, 0], fov: 38};
  const mols = useMemo(() => {
    const r = mulberry32(1701);
    return Array.from({length: 46}, (_, i) => ({
      p: [(r() - 0.5) * 6.5, (r() - 0.5) * 6.0 - 0.6, (r() - 0.5) * 3] as Vec3,
      kind: i < 36 ? 0 : i < 45 ? 1 : 2,
      w: 0.2 + 0.4 * r(),
      ph: r() * 6.28,
      ax: [r() - 0.5, r() - 0.5, r() - 0.5] as Vec3,
    }));
  }, []);
  const geo = useMemo(() => new THREE.SphereGeometry(0.17, 32, 24), []);
  const matN = useMemo(() => new THREE.MeshPhysicalMaterial({color: NITRO, roughness: 0.3, clearcoat: 0.8, emissive: new THREE.Color(NITRO), emissiveIntensity: 0.15}), []);
  const matO = useMemo(() => new THREE.MeshPhysicalMaterial({color: OXY, roughness: 0.3, clearcoat: 0.8, emissive: new THREE.Color(OXY), emissiveIntensity: 0.15}), []);
  const matA = useMemo(() => new THREE.MeshPhysicalMaterial({color: '#e0d0ff', roughness: 0.3, clearcoat: 0.8}), []);
  return (
    <Stage cam={cam}>
      <StarField count={1100} radius={90} seed={1702} size={0.5} />
      <ambientLight intensity={0.45} />
      <directionalLight position={[4, 5, 6]} intensity={2.2} color="#ffffff" />
      {mols.map((m, i) => {
        const p: Vec3 = [m.p[0] + 0.25 * Math.sin(t * m.w + m.ph), m.p[1] + 0.25 * Math.cos(t * m.w * 0.8 + m.ph), m.p[2]];
        const rot: Vec3 = [m.ax[0] * t * 2 + m.ph, m.ax[1] * t * 2, m.ax[2] * t * 2];
        if (m.kind === 2) return <mesh key={i} geometry={geo} material={matA} position={p} scale={1.15} />;
        return (
          <group key={i} position={p} rotation={rot}>
            <mesh geometry={geo} material={m.kind === 0 ? matN : matO} position={[-0.12, 0, 0]} />
            <mesh geometry={geo} material={m.kind === 0 ? matN : matO} position={[0.12, 0, 0]} />
          </group>
        );
      })}
      <Glow pos={[0, -0.4, -2]} size={8} color={NITRO} opacity={0.18} />
    </Stage>
  );
};

// ---------------------------------------------------------------- the CNO cycle; a bottleneck at nitrogen-14
const NODES: [number, string, number][] = [
  [6, 'C-12', 0], [7, 'N-13', 1], [6, 'C-13', 0], [7, 'N-14', 1], [8, 'O-15', 2], [7, 'N-15', 1],
];
const NODE_COL = ['#d7dde8', NITRO, '#ff8a6a'];
const CNO: React.FC<{lt: number; jamAt: number}> = ({lt, jamAt}) => {
  const cx = 540;
  const cy = 1020;
  const R = 290;
  const pos = NODES.map((_, i) => {
    const a = -Math.PI / 2 + (i / 6) * Math.PI * 2;
    return [cx + R * Math.cos(a), cy + R * Math.sin(a)] as [number, number];
  });
  // the marker travels around; after jamAt it waits longer at N-14 (step 3 -> 4)
  const jam = prog(lt, jamAt, jamAt + 0.5);
  const stepDur = (k: number) => (k === 3 ? 0.55 + 2.6 * jam : 0.55);
  let tt = Math.max(0, lt - 0.6);
  let k = 0;
  let loops = 0;
  while (tt > stepDur(k)) {
    tt -= stepDur(k);
    k = (k + 1) % 6;
    if (k === 0) loops++;
    if (loops > 40) break;
  }
  const u = eio(Math.min(1, tt / stepDur(k)));
  const a0 = pos[k];
  const a1 = pos[(k + 1) % 6];
  const mx = a0[0] + (a1[0] - a0[0]) * u;
  const my = a0[1] + (a1[1] - a0[1]) * u;
  const pile = Math.floor(prog(lt, jamAt + 0.4, jamAt + 4.2) * 9);
  const protonSteps = [0, 2, 3, 5];
  return (
    <>
      <Stage cam={{pos: [0, 0, 12], target: [0, 0, 0], fov: 38}}>
        <StarField count={1200} radius={90} seed={1710} size={0.5} />
        <Glow pos={[0, -0.6, -3]} size={9} color={NITRO} opacity={0.18} />
      </Stage>
      <svg width={1080} height={1920} style={{position: 'absolute', left: 0, top: 0}}>
        <circle cx={cx} cy={cy} r={R} fill="none" stroke="#dfe6f5" strokeWidth={3} strokeDasharray="10 12" opacity={0.45 * prog(lt, 0.1, 0.5)} />
        <circle cx={mx} cy={my} r={18} fill="#ffe2b0" opacity={prog(lt, 0.6, 0.8)} />
      </svg>
      {NODES.map(([z, nm, c], i) => {
        const isJam = i === 3 && jam > 0;
        return (
          <React.Fragment key={i}>
            <Tile z={z} x={pos[i][0]} y={pos[i][1]} w={104} h={122} color={NODE_COL[c]} alpha={prog(lt, 0.1 + i * 0.08, 0.4 + i * 0.08)} glow={isJam ? 0.9 : k === i ? 0.6 : 0.1} scale={isJam ? 1.1 : 1} />
            <Label text={nm} x={pos[i][0]} y={pos[i][1] + 88} color={NODE_COL[c]} from={0.2 + i * 0.08} size={28} now={lt} />
          </React.Fragment>
        );
      })}
      {protonSteps.map((s) => {
        const p = pos[s];
        const q = pos[(s + 1) % 6];
        const ox = (p[0] + q[0]) / 2 + ((p[0] + q[0]) / 2 - cx) * 0.32;
        const oy = (p[1] + q[1]) / 2 + ((p[1] + q[1]) / 2 - cy) * 0.32;
        return <Label key={s} text="+p" x={ox} y={oy} color="#ff8a8a" from={0.7} size={30} now={lt} />;
      })}
      <Label text="helium-4 out" x={cx - 170} y={cy - R - 60} color="#ffbf47" from={1.0} size={28} now={lt} />
      <div style={{position: 'absolute', left: cx - 130, top: cy - 70, width: 260, textAlign: 'center', fontFamily: FONT.family, fontWeight: FONT.xb, fontSize: 30, color: '#dfe6f5', opacity: prog(lt, 0.8, 1.2) * (1 - jam)}}>
        4 hydrogen
        <br />→ 1 helium
      </div>
      {Array.from({length: pile}, (_, i) => (
        <div key={i} style={{position: 'absolute', left: cx - 30 + (i % 3) * 32 - 32, top: cy + 40 - Math.floor(i / 3) * 34, width: 28, height: 28, borderRadius: 6, background: NITRO, boxShadow: `0 0 10px ${NITRO}`}} />
      ))}
      <Label text="nitrogen-14 piles up" x={cx} y={cy + 110} color={NITRO} from={jamAt + 0.6} size={32} now={lt} />
      <Pill text="the CNO cycle" x={540} y={1490} color="#dfe6f5" from={0.4} to={jamAt - 0.1} size={36} now={lt} />
      <Pill text="the slowest step: a proton hitting nitrogen-14" x={540} y={1490} color={NITRO} from={jamAt + 0.1} size={32} now={lt} />
    </>
  );
};

// ---------------------------------------------------------------- an aging giant puffs out nitrogen-rich shells
const Puff: React.FC<{lt: number}> = ({lt}) => {
  const cam: Camera3D = {pos: [0, 0.2, 13 - 0.2 * lt], target: [0, -0.3, 0], fov: 36};
  return (
    <>
      <Stage cam={cam}>
        <StarField count={1300} radius={90} seed={1720} size={0.5} />
        <GlowStar radius={1.0} colors={['#ff7a4a', '#ffc28a', '#c8402a']} rim="#ff8a5a" halo="#ff6a3a" haloSize={3} intensity={1.0} spin={lt * 0.03} seed={17} />
        {[0, 1, 2].map((k) => {
          const age = ((lt + k * 1.2) % 3.6);
          const rad = 1.2 + age * 1.3;
          return (
            <mesh key={k} scale={rad}>
              <sphereGeometry args={[1, 64, 48]} />
              <meshBasicMaterial color={NITRO} transparent opacity={0.14 * (1 - age / 3.6)} side={THREE.BackSide} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
          );
        })}
      </Stage>
      <Pill text="nitrogen-rich winds from aging giants" x={540} y={1490} color={NITRO} from={0.6} size={34} now={lt} />
    </>
  );
};

// ---------------------------------------------------------------- Borexino: neutrinos from the Sun's CNO cycle, under a mountain in Italy
const Borexino: React.FC<{lt: number; pieAt: number}> = ({lt, pieAt}) => {
  const cam: Camera3D = {pos: [0, 0.6, 10.5 - 0.12 * lt], target: [0, -0.2, 0], fov: 38};
  const pmts = useMemo(() => {
    const r = mulberry32(1730);
    return Array.from({length: 120}, () => {
      const u = r() * 2 - 1;
      const a = r() * Math.PI * 2;
      const s = Math.sqrt(1 - u * u);
      return [s * Math.cos(a), u, s * Math.sin(a)] as Vec3;
    });
  }, []);
  const nus = useMemo(() => {
    const r = mulberry32(1731);
    return Array.from({length: 10}, () => ({x: (r() - 0.5) * 3, ph: r()}));
  }, []);
  const flashT = [1.4, 3.1, 4.9, 6.4];
  const pie = prog(lt, pieAt, pieAt + 0.6);
  return (
    <>
      <Stage cam={cam}>
        <StarField count={900} radius={90} seed={1732} size={0.5} />
        <ambientLight intensity={0.4} />
        <directionalLight position={[3, 5, 6]} intensity={2.0} color="#ffffff" />
        <GlowStar pos={[2.3, 0.75, -2.5]} radius={0.35} colors={['#ffe08a', '#fff6cc', '#ffb030']} halo="#ffcf4a" haloSize={3} seed={2} spin={lt * 0.05} />
        <mesh position={[0, -1.0, 0]}>
          <sphereGeometry args={[1.6, 64, 48]} />
          <meshStandardMaterial color="#c0c8d8" transparent opacity={0.32} roughness={0.3} metalness={0.6} depthWrite={false} />
        </mesh>
        {pmts.map((d, i) => {
          const lit = flashT.some((f) => lt > f && lt < f + 0.35 && (i * 7) % 3 === 0);
          return <Glow key={i} pos={[d[0] * 1.6, -1.0 + d[1] * 1.6, d[2] * 1.6]} size={lit ? 0.26 : 0.13} color={lit ? '#ffffff' : '#ffd27a'} opacity={lit ? 1 : 0.55} />;
        })}
        {nus.map((n, i) => {
          const u = (lt * 0.5 + n.ph) % 1;
          const p: Vec3 = [2.3 - (2.3 - n.x * 0.4) * u, 0.75 - 2.75 * u, -2.5 + 2.5 * u];
          return Array.from({length: 6}, (_, j) => (
            <Glow key={`${i}-${j}`} pos={[p[0] + j * 0.08, p[1] + j * 0.17, p[2] - j * 0.09]} size={0.16 * (1 - j / 6)} color="#cfe6ff" opacity={0.7 * (1 - j / 6)} />
          ));
        })}
        {flashT.map((f, i) => (lt > f && lt < f + 0.5 ? <Glow key={i} pos={[0.3 * (i - 1.5), -1.0, 0]} size={1.6 * (1 - (lt - f) / 0.5)} color="#ffffff" opacity={1 - (lt - f) / 0.5} depthTest={false} /> : null))}
      </Stage>
      <Label text="Borexino detector" x={540} y={1300} color="#ffd27a" from={0.6} to={pieAt} size={36} now={lt} />
      <Pill text="Gran Sasso, Italy, 2020" x={540} y={1490} color="#cfe6ff" from={1.0} to={pieAt - 0.1} size={36} now={lt} />
      {pie > 0 ? (
        <div style={{position: 'absolute', left: 140, top: 1260, width: 800, fontFamily: FONT.family, fontWeight: FONT.xb, opacity: pie}}>
          <div style={{fontSize: 28, color: '#dfe6f5', marginBottom: 10}}>the Sun's energy</div>
          <div style={{display: 'flex', height: 40, borderRadius: 8, overflow: 'hidden'}}>
            <div style={{width: '99%', background: '#ffbf47'}} />
            <div style={{width: '1%', minWidth: 8, background: NITRO, boxShadow: `0 0 14px ${NITRO}`}} />
          </div>
          <div style={{display: 'flex', justifyContent: 'space-between', marginTop: 8, fontSize: 26}}>
            <span style={{color: '#ffbf47'}}>99% proton-proton chain</span>
            <span style={{color: NITRO}}>1% CNO</span>
          </div>
        </div>
      ) : null}
    </>
  );
};

// ---------------------------------------------------------------- 78% of the air
const AirShare: React.FC<{lt: number}> = ({lt}) => {
  const g = eio(prog(lt, 0.3, 1.4));
  const C = 2 * Math.PI * 210;
  return (
    <>
      <Air t={lt + 12} />
      <div style={{position: 'absolute', inset: 0, background: 'rgba(8,10,24,0.45)'}} />
      <svg width={1080} height={1920} style={{position: 'absolute', left: 0, top: 0}}>
        <circle cx={540} cy={1010} r={210} fill="none" stroke="#2a3148" strokeWidth={70} />
        <circle cx={540} cy={1010} r={210} fill="none" stroke={NITRO} strokeWidth={70} strokeDasharray={`${C * 0.78 * g} ${C}`} transform="rotate(-90 540 1010)" style={{filter: `drop-shadow(0 0 12px ${NITRO})`}} />
        <circle cx={540} cy={1010} r={210} fill="none" stroke={OXY} strokeWidth={70} strokeDasharray={`${C * 0.21 * g} ${C}`} strokeDashoffset={-C * 0.78 * g} transform="rotate(-90 540 1010)" />
      </svg>
      <div style={{position: 'absolute', left: 0, width: 1080, top: 950, textAlign: 'center', fontFamily: FONT.family, fontWeight: FONT.xb, fontSize: 96, color: NITRO, opacity: prog(lt, 0.8, 1.2)}}>{Math.round(78 * g)}%</div>
      <Label text="nitrogen" x={540} y={1090} color={NITRO} from={0.9} size={36} now={lt} />
      <Label text="oxygen 21%" x={850} y={1290} color={OXY} from={1.2} size={30} now={lt} />
    </>
  );
};

// ---------------------------------------------------------------- in every protein and in DNA
const Life: React.FC<{lt: number}> = ({lt}) => {
  const cam: Camera3D = {pos: [0, 0.2, 11.5 - 0.15 * lt], target: [0, -0.5, 0], fov: 36};
  const ns = useMemo(() => {
    const r = mulberry32(1740);
    return Array.from({length: 26}, () => ({y: -3 + 5.6 * r(), a: r() * Math.PI * 2, ph: r() * 6.28}));
  }, []);
  return (
    <>
      <Stage cam={cam}>
        <StarField count={1000} radius={90} seed={1741} size={0.5} />
        <ambientLight intensity={0.5} />
        <directionalLight position={[3, 5, 6]} intensity={2.2} color="#ffffff" />
        <DNA pos={[0, -1.0, 0]} scale={0.5} spin={lt * 0.5} turns={1.5} pColor="#ffa05a" />
        {ns.map((n, i) => {
          const a = n.a + lt * 0.5;
          const f = 0.5 + 0.5 * Math.sin(lt * 3 + n.ph);
          return <Glow key={i} pos={[0.32 * Math.cos(a), -1.0 + n.y * 0.5 * 0.45, 0.32 * Math.sin(a) + 0.4]} size={0.18 + 0.12 * f} color={NITRO} opacity={0.6 + 0.4 * f} depthTest={false} />;
        })}
      </Stage>
      <Pill text="nitrogen: in every base of DNA" x={540} y={1490} color={NITRO} from={0.6} size={36} now={lt} />
    </>
  );
};

// ---------------------------------------------------------------- the episode
const TAG = 'HOW EVERY ELEMENT WAS BORN  ·  EP. 17';
const SL = 40.81;
const LOOP_LEN = ANIM_END - SL;

export const Ep17Nitrogen: React.FC = () => (
  <EpisodeFrame narration={N} tag={TAG} endFade={false}>
    <Scene st={0} en={5.95}>
      {(lt) => (
        <>
          <Air t={lt} />
          <Caption text="Your every breath is mostly *star-made nitrogen.*" from={-0.9} to={3.11} y={430} size={96} now={lt} />
          <Caption text="*Nitrogen.* So where does it come from?" from={3.11} to={5.55} y={430} size={92} now={lt} />
          <Pill text="Where does nitrogen come from?" x={540} y={1530} color={NITRO} from={-0.6} to={5.55} size={38} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={5.55} en={9.8}>
      {(lt) => (
        <>
          <GiantStarScene lt={lt} pill="main engine in stars over about 1.3 Suns" seed={1703} pillY={1560} />
          <Caption text="Stars heavier than the Sun burn hydrogen with a *helper cycle.*" from={0.1} to={3.85} y={400} size={82} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={9.4} en={20.38}>
      {(lt) => (
        <>
          <CNO lt={lt} jamAt={5.61} />
          <Caption text="Carbon, nitrogen and oxygen work like a *machine* that turns hydrogen into helium." from={0.1} to={5.61} y={380} size={74} now={lt} />
          <Caption text="One step is the slowest, so *nitrogen piles up,* like cars at a bottleneck." from={5.61} to={10.58} y={380} size={74} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={19.98} en={23.66}>
      {(lt) => (
        <>
          <Puff lt={lt} />
          <Caption text="Aging giant stars then *puff it out* into space." from={0.1} to={3.28} y={410} size={86} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={23.26} en={34.47}>
      {(lt) => (
        <>
          <Borexino lt={lt} pieAt={7.43} />
          <Caption text="How do we know the cycle is real? In *2020,* a detector deep under Italy caught neutrinos from it, coming from our Sun." from={0.1} to={7.43} y={370} size={68} now={lt} />
          <Caption text="In the Sun, it makes only about *1 percent* of the energy." from={7.43} to={10.81} y={410} size={84} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={34.07} en={37.82}>
      {(lt) => (
        <>
          <AirShare lt={lt} />
          <Caption text="That nitrogen became *78 percent* of our air." from={0.1} to={3.35} y={420} size={90} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={37.42} en={41.21}>
      {(lt) => (
        <>
          <Life lt={lt} />
          <Caption text="And it's in every protein in your body, and *in your DNA.*" from={0.1} to={3.39} y={400} size={82} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={SL} en={1e9}>
      {(lt) => (
        <>
          <Air t={lt - LOOP_LEN} />
          <Caption text="So your every breath is mostly *star-made nitrogen.*" from={0.1} to={1e9} y={430} size={96} now={lt} />
          <NextRow lt={lt} from={0.6} z={11} name="sodium" color={SODIUM} />
        </>
      )}
    </Scene>
  </EpisodeFrame>
);
