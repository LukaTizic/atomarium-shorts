// Episode 12: How Lead Was Born. 3D, engagement rules (WORKFLOW.md "Engagement rules"), built on components/Scenes.tsx.
// All times are ANIMATION time (lines.json bounds); EpisodeFrame maps them to the narrated video.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import narration from '../../../episodes/ep12-lead/narration.json';
import {EpisodeFrame, Scene} from '../components/Episode';
import {Caption, Label, Pill} from '../components/Text';
import {Tile} from '../components/Tile';
import {GiantStarScene, NextRow} from '../components/Scenes';
import {Stage, frameAt, toScreen, type Camera3D} from '../components/three/Stage';
import {Earth, Glow, StarField} from '../components/three/Bodies';
import {Balls, NucleusLights, type Ball} from '../components/Nucleus3D';
import {buildNucleus, mulberry32, rotate, type Vec3} from '../lib/nucleus';
import {eback, eio, prog, type NarrationMap} from '../lib/timeline';
import {COLORS, FONT} from '../lib/style';
import {DecayScene} from './Ep11Uranium';

const N = narration as unknown as NarrationMap;
export const EP12_TOTAL_FRAMES = Math.round(N.total * 30);
const ANIM_END = N.old[N.old.length - 1];

const LEAD = '#9aa6bd';
const LEAD_HI = '#c9d3e8';
const TECH = '#7fd6c2';
const FUEL = '#ffb347';

// ---------------------------------------------------------------- a lumpy iron meteorite
const useRockGeometry = (seed: number) =>
  useMemo(() => {
    const g = new THREE.IcosahedronGeometry(1, 4);
    const r = mulberry32(seed);
    const bumps = Array.from({length: 9}, () => ({d: new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), a: 0.08 + 0.14 * r()}));
    const p = g.attributes.position;
    const v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).normalize();
      let s = 1;
      bumps.forEach((b) => (s += b.a * Math.pow(Math.max(0, v.dot(b.d)), 3)));
      s += 0.03 * Math.sin(v.x * 13 + v.y * 7) * Math.cos(v.z * 11);
      v.multiply(new THREE.Vector3(1.15 * s, 0.85 * s, 1.0 * s));
      p.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals();
    return g;
  }, [seed]);

const Meteorite: React.FC<{pos?: Vec3; rot?: Vec3; scale?: number}> = ({pos = [0, 0, 0], rot = [0, 0, 0], scale = 1}) => {
  const geo = useRockGeometry(1201);
  return (
    <mesh geometry={geo} position={pos} rotation={rot} scale={scale}>
      <meshStandardMaterial color="#6f6a66" roughness={0.55} metalness={0.75} />
    </mesh>
  );
};

// ---------------------------------------------------------------- opening shot: Earth inside a ticking clock ring, a meteorite on orbit
const clockRing = new THREE.RingGeometry(1.98, 2.02, 160);
const tickGeo = new THREE.PlaneGeometry(0.03, 0.18);
const EarthClock: React.FC<{t: number}> = ({t}) => {
  const cam: Camera3D = {pos: [0, 0.5, 10.4 - 0.12 * t], target: [0, -0.55, 0], fov: 38};
  const hand = -t * 0.9;
  const ma = 0.55 * t + 0.6;
  const mpos: Vec3 = [2.6 * Math.cos(ma), 0.5 * Math.sin(ma), 2.6 * Math.sin(ma)];
  return (
    <Stage cam={cam}>
      <StarField count={1200} radius={90} seed={1202} size={0.5} />
      <ambientLight intensity={0.35} />
      <directionalLight position={[5, 3, 6]} intensity={2.2} color="#ffffff" />
      <Earth radius={1.3} spin={0.5 + t * 0.07} pos={[0, 0, 0]} />
      <Glow pos={[0, 0, -1]} size={4.6} color="#6fb8ff" opacity={0.28} />
      <mesh geometry={clockRing}>
        <meshBasicMaterial color={LEAD_HI} transparent opacity={0.55} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      {Array.from({length: 12}, (_, k) => {
        const a = (k / 12) * Math.PI * 2;
        return (
          <mesh key={k} geometry={tickGeo} position={[2.2 * Math.sin(a), 2.2 * Math.cos(a), 0]} rotation={[0, 0, -a]}>
            <meshBasicMaterial color={LEAD_HI} transparent opacity={0.7} />
          </mesh>
        );
      })}
      <group rotation={[0, 0, hand]}>
        <mesh position={[0, 2.0, 0.01]}>
          <circleGeometry args={[0.09, 32]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
        <Glow pos={[0, 2.0, 0.02]} size={0.6} color={LEAD_HI} opacity={0.9} depthTest={false} />
      </group>
      <Meteorite pos={mpos} rot={[t * 0.4, t * 0.6, 0]} scale={0.22} />
    </Stage>
  );
};

// ---------------------------------------------------------------- the s-process: one neutron at a time, iron-56 to lead-208
const SSTAGES: [number, number, string][] = [
  [26, 56, 'iron'], [30, 68, 'zinc'], [38, 88, 'strontium'], [42, 96, 'molybdenum'], [50, 118, 'tin'], [56, 138, 'barium'],
  [60, 144, 'neodymium'], [64, 158, 'gadolinium'], [70, 174, 'ytterbium'], [74, 184, 'tungsten'], [78, 196, 'platinum'], [82, 208, 'lead'],
];
const SGROW = [0.4, 4.4];
const SProcess: React.FC<{lt: number}> = ({lt}) => {
  const nuclei = useMemo(() => SSTAGES.map(([z, a], i) => buildNucleus(z, a - z, 1210 + i)), []);
  const g = prog(lt, SGROW[0], SGROW[1]);
  const s = Math.min(11, Math.floor(g * 11.999));
  const [z, a, name] = SSTAGES[s];
  const aCont = 56 + 152 * eio(g);
  const camZ = 14 + 3.6 * Math.cbrt(aCont);
  const cam: Camera3D = {pos: [0, 0.2, camZ], target: [0, -0.35 - 0.012 * camZ, 0], fov: 32};
  const rad = 0.42 * Math.cbrt(a) * 1.05;
  const spin = lt * 0.35;
  const balls: Ball[] = nuclei[s].map((n) => ({p: rotate(n.p, spin, 0.3), proton: n.proton}));
  // one slow neutron drifting in for each step
  const step = (SGROW[1] - SGROW[0]) / 11.999;
  if (lt > SGROW[0] - step && lt < SGROW[1]) {
    const u = (((lt - SGROW[0] + step) / step) % 1);
    const k = Math.floor((lt - SGROW[0] + step) / step);
    const ang = k * 2.4;
    const d: Vec3 = [Math.cos(ang), 0.35 * Math.sin(ang * 1.7), Math.sin(ang) * 0.4];
    const dist = rad + 0.3 + 4.5 * (1 - eio(u));
    balls.push({p: [d[0] * dist, d[1] * dist, d[2] * dist], proton: false});
  }
  const since = lt - (SGROW[0] + s * step);
  const done = s === 11;
  return (
    <>
      <Stage cam={cam}>
        <StarField count={1000} radius={90} seed={1224} size={0.5} />
        <NucleusLights rim={done ? LEAD_HI : '#ffbf47'} />
        <Balls balls={balls} />
        {s > 0 && since >= 0 && since < 0.3 ? <Glow pos={[rad * 0.7, rad * 0.4, rad]} size={2 * (1 - since / 0.3)} color="#ffe2b0" opacity={1 - since / 0.3} depthTest={false} /> : null}
        <Glow pos={[0, 0, -4]} size={4 * rad} color={done ? LEAD_HI : '#ffbf47'} opacity={0.22} />
      </Stage>
      <Label text={`${name}-${a}`} x={540} y={1265} color={done ? LEAD_HI : '#dfe6f5'} from={0} size={52} now={lt} />
      <Label text={`${z} protons`} x={540} y={1330} color={COLORS.proton} from={0} to={7.0} size={36} now={lt} />
      <Pill text="slow neutron capture: the s-process" x={540} y={1490} color="#ffbf47" from={0.6} to={4.4} size={36} now={lt} />
      <Pill text="82 protons, 126 neutrons" x={540} y={1490} color={LEAD_HI} from={4.6} to={7.0} size={36} now={lt} />
      <Pill text="lead-208: the heaviest stable atom" x={540} y={1490} color={LEAD_HI} from={7.2} size={36} now={lt} />
    </>
  );
};

// ---------------------------------------------------------------- the dead end: lead -> bismuth -> polonium -> back to lead
const DeadEnd: React.FC<{lt: number}> = ({lt}) => {
  const pts: [number, number][] = [[540, 800], [820, 1150], [260, 1150]];
  const tiles: [number, string, string][] = [[82, 'lead-208', LEAD_HI], [83, 'bismuth-209', '#ff9ad5'], [84, 'polonium-210', '#ffd27a']];
  const steps: [string, string][] = [['+ neutron', '#cfe6ff'], ['+ neutron', '#cfe6ff'], ['alpha decay', '#ffd27a']];
  const cyc = 3.0;
  const ph = ((lt - 0.4) % cyc) / cyc;
  const active = lt < 0.4 ? -1 : Math.floor(ph * 3);
  const sub = (ph * 3) % 1;
  const cam: Camera3D = {pos: [0, 0, 12], target: [0, 0, 0], fov: 38};
  return (
    <>
      <Stage cam={cam}>
        <StarField count={1200} radius={90} seed={1230} size={0.5} />
        <Glow pos={[0, -0.6, -3]} size={9} color={LEAD} opacity={0.25} />
      </Stage>
      <svg width={1080} height={1920} style={{position: 'absolute', left: 0, top: 0}}>
        <defs>
          <marker id="ah12" markerWidth="10" markerHeight="10" refX="6" refY="5" orient="auto">
            <path d="M0,0 L10,5 L0,10 z" fill="#dfe6f5" />
          </marker>
        </defs>
        {pts.map((p, i) => {
          const q = pts[(i + 1) % 3];
          const mx = (p[0] + q[0]) / 2;
          const my = (p[1] + q[1]) / 2;
          const cx = 540 + (mx - 540) * 1.5;
          const cy = 1033 + (my - 1033) * 1.5;
          const a = prog(lt, 0.3 + i * 0.25, 0.6 + i * 0.25);
          const shrink = 0.28;
          const sx = p[0] + (q[0] - p[0]) * shrink;
          const sy = p[1] + (q[1] - p[1]) * shrink;
          const ex = q[0] + (p[0] - q[0]) * shrink;
          const ey = q[1] + (p[1] - q[1]) * shrink;
          const on = active === i;
          return (
            <g key={i} opacity={a}>
              <path d={`M${sx},${sy} Q${cx},${cy} ${ex},${ey}`} fill="none" stroke={on ? steps[i][1] : '#dfe6f5'} strokeWidth={on ? 7 : 4} markerEnd="url(#ah12)" opacity={on ? 1 : 0.55} />
              {on ? (() => {
                const u = eio(sub);
                const bx = (1 - u) * (1 - u) * sx + 2 * (1 - u) * u * cx + u * u * ex;
                const by = (1 - u) * (1 - u) * sy + 2 * (1 - u) * u * cy + u * u * ey;
                return <circle cx={bx} cy={by} r={16} fill={steps[i][1]} />;
              })() : null}
            </g>
          );
        })}
      </svg>
      {steps.map(([t, c], i) => {
        const p = pts[i];
        const q = pts[(i + 1) % 3];
        const x = 540 + (((p[0] + q[0]) / 2) - 540) * 1.75;
        const y = 1033 + (((p[1] + q[1]) / 2) - 1033) * 1.75;
        return <Label key={i} text={t} x={x} y={y} color={c} from={0.4 + i * 0.25} size={34} now={lt} />;
      })}
      {tiles.map(([z, nm, c], i) => {
        const hit = active >= 0 && (active + 1) % 3 === i && sub > 0.85;
        return (
          <React.Fragment key={z}>
            <Tile z={z} x={pts[i][0]} y={pts[i][1]} w={150} h={176} color={c} alpha={prog(lt, 0.1 + i * 0.2, 0.4 + i * 0.2)} glow={hit ? 0.9 : 0.35} scale={hit ? 1.08 : 1} />
            <Label text={nm} x={pts[i][0]} y={pts[i][1] + 125} color={c} from={0.2 + i * 0.2} size={32} now={lt} />
          </React.Fragment>
        );
      })}
      <Pill text="a dead end: it always falls back to lead" x={540} y={1490} color={LEAD_HI} from={2.6} size={34} now={lt} />
    </>
  );
};

// ---------------------------------------------------------------- Patterson's meteorite: counting lead atoms
const MeteoriteScene: React.FC<{lt: number}> = ({lt}) => {
  const cam = frameAt([0, 0, 0], 8.5 - 0.15 * lt, 0.3 + 0.03 * lt, 0.15, 0, 40, 36);
  const atoms = useMemo(() => {
    const r = mulberry32(1240);
    return Array.from({length: 40}, (_, i) => ({a: r() * Math.PI * 2, y: (r() - 0.5) * 1.4, t0: 0.9 + i * 0.09, sp: 0.6 + 0.6 * r()}));
  }, []);
  const counted = atoms.filter((a) => lt > a.t0 + 0.9).length;
  const big = prog(lt, 4.9, 5.4);
  return (
    <>
      <Stage cam={cam}>
        <StarField count={1200} radius={90} seed={1241} size={0.5} />
        <ambientLight intensity={0.3} />
        <directionalLight position={[4, 5, 6]} intensity={2.4} color="#fff2e0" />
        <pointLight position={[-4, -2, 3]} intensity={30} color="#6fb8ff" />
        <Meteorite rot={[0.3, lt * 0.25, 0.1]} scale={1.5} />
        {atoms.map((a, i) => {
          const age = lt - a.t0;
          if (age < 0 || age > 0.9) return null;
          const u = age / 0.9;
          const ang = a.a + age * a.sp;
          const rr = 1.6 + 2.2 * u;
          return <Glow key={i} pos={[rr * Math.cos(ang), a.y + 1.6 * u, rr * Math.sin(ang) * 0.5 + 1]} size={0.35} color={LEAD_HI} opacity={1 - u} depthTest={false} />;
        })}
        <Glow pos={[0, 0, -2]} size={6} color={LEAD} opacity={0.3} />
      </Stage>
      <div style={{position: 'absolute', left: 0, width: 1080, top: 1185, textAlign: 'center', fontFamily: FONT.family, fontWeight: FONT.xb, opacity: prog(lt, 1.0, 1.4) * (1 - big)}}>
        <div style={{fontSize: 34, color: LEAD_HI}}>lead atoms counted</div>
        <div style={{fontSize: 64, color: COLORS.white}}>{(counted * 1371).toLocaleString('en-US')}</div>
      </div>
      <div style={{position: 'absolute', left: 0, width: 1080, top: 1170, textAlign: 'center', fontFamily: FONT.family, fontWeight: FONT.xb, opacity: big, transform: `scale(${0.85 + 0.15 * eback(big)})`}}>
        <div style={{fontSize: 104, color: LEAD_HI, textShadow: '0 4px 0 rgba(0,0,0,0.5)'}}>4.55 billion years</div>
      </div>
      <Pill text="Canyon Diablo meteorite, Arizona" x={540} y={1420} color={LEAD_HI} from={0.6} to={4.8} size={34} now={lt} />
      <Pill text="Clair Patterson, 1953" x={540} y={1500} color="#dfe6f5" from={1.2} to={4.8} size={34} now={lt} />
      <Pill text="Earth's age, and it still stands today" x={540} y={1490} color={LEAD_HI} from={5.3} size={34} now={lt} />
    </>
  );
};

// ---------------------------------------------------------------- lead dust everywhere, then a clean room
const edgeGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(4.4, 3.6, 3.6));
const CleanRoom: React.FC<{lt: number; roomAt: number}> = ({lt, roomAt}) => {
  const cam = frameAt([0, 0, 0], 10.5 - 0.12 * lt, 0.5, 0.22, 0, 110, 38);
  const dust = useMemo(() => {
    const r = mulberry32(1250);
    return Array.from({length: 160}, () => ({p: [(r() - 0.5) * 9, (r() - 0.5) * 6, (r() - 0.5) * 6] as Vec3, w: 0.3 + 0.6 * r(), ph: r() * 6.28}));
  }, []);
  const room = eio(prog(lt, roomAt, roomAt + 0.8));
  return (
    <Stage cam={cam}>
      <StarField count={600} radius={90} seed={1251} size={0.4} />
      <ambientLight intensity={0.5} />
      <directionalLight position={[3, 5, 6]} intensity={2} color="#ffffff" />
      <mesh position={[0, -0.4, 0]}>
        <cylinderGeometry args={[0.7, 0.7, 1.8, 64, 1, true]} />
        <meshPhysicalMaterial color="#cfe6ff" transparent opacity={0.28} roughness={0.05} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, -1.3, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.7, 64]} />
        <meshPhysicalMaterial color="#cfe6ff" transparent opacity={0.35} />
      </mesh>
      <mesh position={[0, -0.9, 0]}>
        <cylinderGeometry args={[0.66, 0.66, 0.75, 64]} />
        <meshStandardMaterial color="#6fb8ff" transparent opacity={0.55} />
      </mesh>
      {dust.map((d, i) => {
        const x = d.p[0] + 0.35 * Math.sin(lt * d.w + d.ph);
        const y = d.p[1] + 0.3 * Math.cos(lt * d.w * 0.8 + d.ph);
        const z = d.p[2] + 0.3 * Math.sin(lt * d.w * 0.6 + d.ph * 2);
        const inside = Math.abs(x) < 2.2 && Math.abs(y + 0.2) < 1.8 && Math.abs(z) < 1.8;
        const op = inside ? 0.85 * (1 - room) : 0.85;
        return op > 0.02 ? <Glow key={i} pos={[x, y, z]} size={0.16} color={LEAD_HI} opacity={op} /> : null;
      })}
      {room > 0.01 ? (
        <>
          <lineSegments geometry={edgeGeo} position={[0, -0.2, 0]}>
            <lineBasicMaterial color="#8fe3ff" transparent opacity={room} />
          </lineSegments>
          <mesh position={[0, -0.2, 0]}>
            <boxGeometry args={[4.4, 3.6, 3.6]} />
            <meshBasicMaterial color="#8fe3ff" transparent opacity={0.06 * room} depthWrite={false} side={THREE.DoubleSide} />
          </mesh>
        </>
      ) : null}
    </Stage>
  );
};

// ---------------------------------------------------------------- leaded gasoline: exhaust full of lead
const Exhaust: React.FC<{lt: number}> = ({lt}) => {
  const cam = frameAt([0, 0, 0], 10 - 0.15 * lt, 0.35, 0.12, 0, 80, 38);
  const puffs = useMemo(() => {
    const r = mulberry32(1260);
    return Array.from({length: 120}, (_, i) => ({b: i * 0.05, y: (r() - 0.5) * 0.3, z: (r() - 0.5) * 0.3, s: 0.6 + 0.8 * r(), lead: r() < 0.35}));
  }, []);
  const period = 6;
  return (
    <Stage cam={cam}>
      <StarField count={800} radius={90} seed={1261} size={0.4} />
      <ambientLight intensity={0.4} />
      <directionalLight position={[3, 5, 6]} intensity={2.2} color="#ffffff" />
      <mesh position={[-3.2, -0.6, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.32, 0.32, 2.6, 48, 1, true]} />
        <meshStandardMaterial color="#9aa0a8" metalness={0.85} roughness={0.3} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[-1.9, -0.6, 0]} rotation={[0, Math.PI / 2, 0]}>
        <ringGeometry args={[0.24, 0.32, 48]} />
        <meshStandardMaterial color="#5c6168" metalness={0.8} roughness={0.4} side={THREE.DoubleSide} />
      </mesh>
      {puffs.map((p, i) => {
        const age = ((lt - p.b) % period + period) % period;
        if (age > 3.2) return null;
        const x = -1.9 + age * 1.6;
        const y = -0.6 + p.y + age * 0.35 + 0.15 * Math.sin(age * 2 + i);
        const z = p.z + age * 0.2 * Math.sin(i);
        const fade = 1 - age / 3.2;
        return p.lead ? (
          <Glow key={i} pos={[x, y, z]} size={0.14} color={LEAD_HI} opacity={0.95 * fade} depthTest={false} />
        ) : (
          <Glow key={i} pos={[x, y, z]} size={0.5 * p.s * (0.4 + age)} color="#8c8f99" opacity={0.28 * fade} />
        );
      })}
    </Stage>
  );
};

// ---------------------------------------------------------------- the episode
const TAG = 'HOW EVERY ELEMENT WAS BORN  ·  EP. 12';
const SL = 56.37;
const LOOP_LEN = ANIM_END - SL;

export const Ep12Lead: React.FC = () => (
  <EpisodeFrame narration={N} tag={TAG} endFade={false}>
    <Scene st={0} en={4.86}>
      {(lt) => (
        <>
          <EarthClock t={lt} />
          <Caption text="Your planet's age was revealed by *lead.*" from={-0.9} to={2.65} y={430} size={96} now={lt} />
          <Caption text="So where does *lead* come from?" from={2.65} to={4.46} y={430} size={92} now={lt} />
          <Pill text="Where does lead come from?" x={540} y={1530} color={LEAD_HI} from={-0.6} to={4.46} size={40} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={4.46} en={9.77}>
      {(lt) => (
        <>
          <GiantStarScene lt={lt} pill="one neutron every 10 to 100 years" seed={1205} pillY={1560} />
          <Caption text="Inside aging giant stars, atoms catch a neutron *every few decades.*" from={0.1} to={4.91} y={390} size={76} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={9.37} en={20.39}>
      {(lt) => (
        <>
          <SProcess lt={lt} />
          <Caption text="Over *thousands of years,* they climb the periodic table, step by step." from={0.1} to={4.42} y={390} size={76} now={lt} />
          <Caption text="Until they reach *lead:* 82 protons." from={4.42} to={7.17} y={420} size={92} now={lt} />
          <Caption text="Lead-208 is the *heaviest stable atom* known." from={7.17} to={10.62} y={410} size={86} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={19.99} en={25.09}>
      {(lt) => (
        <>
          <DeadEnd lt={lt} />
          <Caption text="Add more neutrons, and the atoms decay back into lead. *It's a dead end.*" from={0.1} to={4.7} y={390} size={74} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={24.69} en={31.21}>
      {(lt) => (
        <>
          <DecayScene lt={lt} />
          <Caption text="Lead has a second source: *uranium* slowly decays into it." from={0.1} to={3.93} y={400} size={80} now={lt} />
          <Caption text="And that decay works *like a clock.*" from={3.93} to={6.12} y={420} size={92} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={30.81} en={39.65}>
      {(lt) => (
        <>
          <MeteoriteScene lt={lt} />
          <Caption text="In *1953,* Clair Patterson counted lead atoms in a meteorite." from={0.1} to={4.77} y={390} size={78} now={lt} />
          <Caption text="They showed that Earth is *4.55 billion years* old." from={4.77} to={8.44} y={410} size={84} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={39.25} en={46.81}>
      {(lt) => (
        <>
          <CleanRoom lt={lt} roomAt={4.7} />
          <Caption text="But first he had to clean lead out of his lab. It was everywhere, *even in the air.*" from={0.1} to={4.69} y={390} size={72} now={lt} />
          <Caption text="So he built one of the *first clean rooms.*" from={4.69} to={7.16} y={410} size={86} now={lt} />
          <Pill text="lead in dust, water, chemicals and air" x={540} y={1490} color={LEAD_HI} from={0.8} to={4.6} size={34} now={lt} />
          <Pill text="filtered air, no lead allowed" x={540} y={1490} color="#8fe3ff" from={5.0} size={36} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={46.41} en={52.74}>
      {(lt) => (
        <>
          <Exhaust lt={lt} />
          <Caption text="The culprit? *Leaded gasoline.*" from={0.1} to={2.18} y={430} size={96} now={lt} />
          <Caption text="Cars had been spraying it into the air *since the 1920s.*" from={2.18} to={5.93} y={400} size={80} now={lt} />
          <Tile z={82} x={820} y={1180} w={140} h={164} color={LEAD_HI} alpha={prog(lt, 0.6, 1.0)} glow={0.6} scale={0.9 + 0.1 * eback(prog(lt, 0.6, 1.1))} />
          <Pill text="tetraethyl lead, an anti-knock additive" x={540} y={1490} color={FUEL} from={0.8} size={34} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={52.34} en={56.77}>
      {(lt) => (
        <>
          <EarthClock t={lt - 8} />
          <Caption text="He fought it for decades. Today, *no country sells it for cars.*" from={0.1} to={4.03} y={390} size={78} now={lt} />
          <Pill text="2021: the last leaded petrol for cars ran out" x={540} y={1530} color="#7dff9a" from={0.8} size={32} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={SL} en={1e9}>
      {(lt) => (
        <>
          <EarthClock t={lt - LOOP_LEN} />
          <Caption text="So your planet's age was revealed by *lead.*" from={0.1} to={1e9} y={430} size={96} now={lt} />
          <NextRow lt={lt} from={0.6} z={43} name="technetium" color={TECH} />
        </>
      )}
    </Scene>
  </EpisodeFrame>
);
