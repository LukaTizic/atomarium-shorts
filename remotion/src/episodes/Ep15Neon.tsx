// Episode 15: How Neon Was Born. 3D, engagement rules incl. week 2 (40-50 s, a turn every 8-10 s).
// All times are ANIMATION time (lines.json bounds); EpisodeFrame maps them to the narrated video.
import React, {useMemo} from 'react';
import narration from '../../../episodes/ep15-neon/narration.json';
import {EpisodeFrame, Scene} from '../components/Episode';
import {Caption, Label, Pill} from '../components/Text';
import {Tile} from '../components/Tile';
import {GiantStarScene, NextRow, OnionScene, RemnantScene, SupernovaScene} from '../components/Scenes';
import {Stage, type Camera3D} from '../components/three/Stage';
import {Earth, Glow, StarField, type Layer} from '../components/three/Bodies';
import {Balls, NucleusLights, type Ball} from '../components/Nucleus3D';
import {buildNucleus, mulberry32, rotate, type Vec3} from '../lib/nucleus';
import {eio, prog, type NarrationMap} from '../lib/timeline';
import {FONT} from '../lib/style';

const N = narration as unknown as NarrationMap;
export const EP15_TOTAL_FRAMES = Math.round(N.total * 30);
const ANIM_END = N.old[N.old.length - 1];

const NEON = '#ff6a4a';
const NEON_HOT = '#ffb08a';
const PLAT = '#d9dde6';

const LAYERS: Layer[] = [
  {r: 1.0, color: '#5b8cff', label: 'Hydrogen'},
  {r: 0.74, color: '#ffbf47', label: 'Helium'},
  {r: 0.45, color: '#d7dde8', label: 'Carbon + oxygen'},
];
const SN_LAYERS: Layer[] = [
  {r: 1.0, color: '#5b8cff', label: 'Hydrogen'},
  {r: 0.74, color: '#ffbf47', label: 'Helium'},
  {r: 0.5, color: NEON, label: 'Neon'},
  {r: 0.3, color: '#9fd0ff', label: 'Silicon'},
];

// ---------------------------------------------------------------- opening shot: a neon sign in space, flickering
const NeonSign: React.FC<{t: number}> = ({t}) => {
  const cam: Camera3D = {pos: [0, 0, 10 - 0.05 * t], target: [0, 0, 0], fov: 38};
  const flickO = 1 - 0.75 * Math.pow(Math.max(0, Math.sin(t * 3.1 + 1.3)), 40);
  const hum = 0.92 + 0.08 * Math.sin(t * 9);
  const letters = ['N', 'E', 'O', 'N'];
  return (
    <>
      <Stage cam={cam}>
        <StarField count={1300} radius={90} seed={1501} size={0.5} />
        <Glow pos={[0, -0.4, -2]} size={8} color={NEON} opacity={0.32 * hum} />
      </Stage>
      <div style={{position: 'absolute', left: 0, width: 1080, top: 860, display: 'flex', justifyContent: 'center', gap: 18}}>
        {letters.map((l, i) => {
          const a = (i === 2 ? flickO : 1) * hum;
          return (
            <div
              key={i}
              style={{
                fontFamily: FONT.family,
                fontWeight: 400,
                fontSize: 250,
                lineHeight: 1,
                color: 'transparent',
                WebkitTextStroke: `9px ${NEON_HOT}`,
                opacity: 0.35 + 0.65 * a,
                filter: `drop-shadow(0 0 ${10 * a}px ${NEON}) drop-shadow(0 0 ${32 * a}px ${NEON}) drop-shadow(0 0 ${70 * a}px ${NEON})`,
              }}
            >
              {l}
            </div>
          );
        })}
      </div>
      <div style={{position: 'absolute', left: 140, width: 800, top: 1170, height: 6, borderRadius: 3, background: NEON_HOT, opacity: 0.55 * hum, boxShadow: `0 0 24px ${NEON}`}} />
    </>
  );
};

// ---------------------------------------------------------------- carbon + carbon -> neon + helium; oxygen + helium -> neon
const CCFusion: React.FC<{lt: number}> = ({lt}) => {
  const c1 = useMemo(() => buildNucleus(6, 6, 1510), []);
  const c2 = useMemo(() => buildNucleus(6, 6, 1511), []);
  const ne = useMemo(() => buildNucleus(10, 10, 1512), []);
  const he = useMemo(() => buildNucleus(2, 2, 4), []);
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
    ne.forEach((n) => {
      const q = rotate(n.p, spin, 0.3);
      balls.push({p: [q[0] - 0.6 * fly, q[1] - 0.3 * fly, q[2]], proton: n.proton});
    });
    he.forEach((n) => {
      const q = rotate(n.p, spin * 2, 0.3);
      balls.push({p: [q[0] + 5.5 * fly, q[1] + 2.4 * fly, q[2] + 1], proton: n.proton});
    });
  }
  const eq2 = prog(lt, 2.4, 2.8);
  return (
    <>
      <Stage cam={cam}>
        <StarField count={1000} radius={90} seed={1513} size={0.5} />
        <NucleusLights rim={age > 0 ? NEON : '#d7dde8'} />
        <Balls balls={balls} />
        {age > 0 && age < 0.6 ? <Glow size={8 * (1 - age / 0.6)} color="#fff1e0" opacity={1 - age / 0.6} depthTest={false} /> : null}
        <Glow pos={[0, 0, -4]} size={10} color={age > 0 ? NEON : '#9fd0ff'} opacity={0.22} />
      </Stage>
      <Label text="carbon-12" x={250} y={1150} color="#d7dde8" from={0.1} to={HIT} size={36} now={lt} />
      <Label text="carbon-12" x={830} y={1150} color="#d7dde8" from={0.1} to={HIT} size={36} now={lt} />
      <Label text="neon-20" x={480} y={1180} color={NEON} from={HIT + 0.3} size={48} now={lt} />
      <Label text="helium-4" x={880} y={760} color="#ffbf47" from={HIT + 0.5} size={34} now={lt} />
      {[
        {y: 1290, items: [[6, 'C'], '+', [6, 'C'], '→', [10, 'Ne'], '+', [2, 'He']], from: HIT + 0.2, hi: 1},
        {y: 1430, items: [[8, 'O'], '+', [2, 'He'], '→', [10, 'Ne']], from: 2.5, hi: eq2},
      ].map((row, r) => {
        const cells = row.items;
        const w = cells.length;
        const x0 = 540 - ((w - 1) * 92) / 2;
        return cells.map((c, i) => {
          const x = x0 + i * 92;
          const a = prog(lt, row.from + i * 0.06, row.from + 0.25 + i * 0.06);
          return typeof c === 'string' ? (
            <div key={`${r}-${i}`} style={{position: 'absolute', left: x - 30, width: 60, top: row.y - 30, textAlign: 'center', fontFamily: FONT.family, fontSize: 44, fontWeight: FONT.xb, color: '#dfe6f5', opacity: a}}>
              {c}
            </div>
          ) : (
            <Tile key={`${r}-${i}`} z={c[0] as number} x={x} y={row.y} w={82} h={96} color={(c[0] as number) === 10 ? NEON : '#d7dde8'} alpha={a} glow={(c[0] as number) === 10 ? 0.6 : 0} />
          );
        });
      })}
    </>
  );
};

// ---------------------------------------------------------------- fifth most common element
const RANK: [number, string, number, string][] = [
  [1, 'hydrogen', 1.0, '#5b8cff'],
  [2, 'helium', 0.82, '#ffbf47'],
  [8, 'oxygen', 0.46, '#6fb8ff'],
  [6, 'carbon', 0.4, '#d7dde8'],
  [10, 'neon', 0.34, NEON],
];
const RankScene: React.FC<{lt: number}> = ({lt}) => {
  const cam: Camera3D = {pos: [0, 0, 12], target: [0, 0, 0], fov: 38};
  return (
    <>
      <Stage cam={cam}>
        <StarField count={1400} radius={90} seed={1520} size={0.5} />
        <Glow pos={[0, 0, -3]} size={10} color={NEON} opacity={0.16} />
      </Stage>
      {RANK.map(([z, nm, len, c], i) => {
        const y = 760 + i * 128;
        const a = prog(lt, 0.2 + i * 0.25, 0.5 + i * 0.25);
        const grow = eio(prog(lt, 0.3 + i * 0.25, 0.9 + i * 0.25));
        const isNe = z === 10;
        return (
          <React.Fragment key={z}>
            <div style={{position: 'absolute', left: 90, top: y - 28, width: 60, fontFamily: FONT.family, fontSize: 44, fontWeight: FONT.xb, color: isNe ? NEON : '#8c96ad', opacity: a}}>{i + 1}</div>
            <Tile z={z} x={210} y={y} w={84} h={98} color={c} alpha={a} glow={isNe ? 0.8 : 0} scale={isNe ? 1 + 0.06 * Math.sin(lt * 4) * prog(lt, 1.6, 2.0) : 1} />
            <div style={{position: 'absolute', left: 280, top: y - 14, height: 28, width: 620 * len * grow, borderRadius: 6, background: c, opacity: 0.85 * a, boxShadow: isNe ? `0 0 20px ${NEON}` : 'none'}} />
            <div style={{position: 'absolute', left: 290, top: y + 18, fontFamily: FONT.family, fontSize: 28, fontWeight: FONT.xb, color: c, opacity: a}}>{nm}</div>
          </React.Fragment>
        );
      })}
      <Pill text="ranked by mass in the universe (bars not to scale)" x={540} y={1490} color="#dfe6f5" from={1.6} size={30} now={lt} />
    </>
  );
};

// ---------------------------------------------------------------- Earth: rare in the air, it escaped
const EarthEscape: React.FC<{lt: number; escapeFrom: number}> = ({lt, escapeFrom}) => {
  const cam: Camera3D = {pos: [0, 0.3, 10.5 - 0.1 * lt], target: [0, 0.3, 0], fov: 38};
  const atoms = useMemo(() => {
    const r = mulberry32(1530);
    return Array.from({length: 36}, () => {
      const u = r() * 2 - 1;
      const a = r() * Math.PI * 2;
      const s = Math.sqrt(1 - u * u);
      return {d: [s * Math.cos(a), u, s * Math.sin(a) * 0.6 + 0.4] as Vec3, ph: r(), sp: 0.5 + 0.5 * r()};
    });
  }, []);
  const esc = prog(lt, escapeFrom, escapeFrom + 0.4);
  return (
    <>
      <Stage cam={cam}>
        <StarField count={1200} radius={90} seed={1531} size={0.5} />
        <ambientLight intensity={0.35} />
        <directionalLight position={[5, 3, 6]} intensity={2.2} color="#ffffff" />
        <Earth radius={1.4} spin={0.6 + lt * 0.07} pos={[0, -0.5, 0]} />
        <Glow pos={[0, -0.5, -0.5]} size={4.0} color="#6fb8ff" opacity={0.4} />
        {atoms.map((a, i) => {
          const base = 1.6;
          const drift = esc > 0 ? ((lt - escapeFrom) * a.sp * 0.9 + a.ph * 0.3) : 0;
          const rr = base + 0.1 * Math.sin(lt * 2 + i) + drift * 2.2;
          const fade = esc > 0 ? Math.max(0, 1 - drift / 1.8) : 1;
          const show = i < 14 || esc > 0;
          return show ? <Glow key={i} pos={[a.d[0] * rr, -0.5 + a.d[1] * rr, a.d[2] * rr]} size={0.3} color="#ff8a5a" opacity={fade * (i < 14 ? 1 : esc)} depthTest={false} /> : null;
        })}
      </Stage>
      <Pill text="neon: about 18 ppm of the air" x={540} y={1490} color={NEON} from={0.6} to={escapeFrom - 0.1} size={36} now={lt} />
      <Pill text="a noble gas: it forms no compounds" x={540} y={1490} color={NEON_HOT} from={escapeFrom + 0.1} size={34} now={lt} />
    </>
  );
};

// ---------------------------------------------------------------- Paris, December 1910: two long red neon tubes
const ParisTubes: React.FC<{lt: number}> = ({lt}) => {
  const cam: Camera3D = {pos: [0.6 * Math.sin(lt * 0.2), 0.3, 11 - 0.2 * lt], target: [0, -0.2, 0], fov: 38};
  const on = (k: number) => prog(lt, 0.4 + 0.5 * k, 0.55 + 0.5 * k) * (0.94 + 0.06 * Math.sin(lt * 11 + k));
  return (
    <>
      <Stage cam={cam}>
        <StarField count={1200} radius={90} seed={1540} size={0.5} />
        <ambientLight intensity={0.3} />
        {[0, 1].map((k) => (
          <React.Fragment key={k}>
            <mesh position={[0, 0.5 - k * 1.3, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.13, 0.13, 6.5, 32]} />
              <meshStandardMaterial color="#ff5a3a" emissive="#ff3a1a" emissiveIntensity={0.15 + 1.1 * on(k)} roughness={0.25} />
            </mesh>
            {Array.from({length: 9}, (_, j) => (
              <Glow key={j} pos={[-3.0 + j * 0.75, 0.5 - k * 1.3, 0.2]} size={1.2} color="#ff4a2a" opacity={0.4 * on(k)} />
            ))}
          </React.Fragment>
        ))}
      </Stage>
      <Label text="Georges Claude" x={540} y={1250} color={NEON_HOT} from={1.2} size={44} now={lt} />
      <Pill text="Paris Motor Show, December 1910" x={540} y={1490} color={NEON} from={0.8} size={36} now={lt} />
    </>
  );
};

// ---------------------------------------------------------------- the episode
const TAG = 'HOW EVERY ELEMENT WAS BORN  ·  EP. 15';
const SL = 42.26;
const LOOP_LEN = ANIM_END - SL;

export const Ep15Neon: React.FC = () => (
  <EpisodeFrame narration={N} tag={TAG} endFade={false}>
    <Scene st={0} en={5.73}>
      {(lt) => (
        <>
          <NeonSign t={lt} />
          <Caption text="Your neon signs glow with *giant-star leftovers.*" from={-0.9} to={3.18} y={430} size={96} now={lt} />
          <Caption text="*Neon.* So where does it come from?" from={3.18} to={5.33} y={430} size={92} now={lt} />
          <Pill text="Where does neon come from?" x={540} y={1490} color={NEON_HOT} from={-0.6} to={5.33} size={40} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={5.33} en={10.89}>
      {(lt) => (
        <>
          <GiantStarScene lt={lt} pill="over 8x the Sun's mass" seed={1502} pillY={1560} />
          <Caption text="Stars over 8 times the Sun's mass burn their helium into *carbon and oxygen.*" from={0.1} to={5.16} y={380} size={74} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={10.49} en={14.36}>
      {(lt) => (
        <>
          <OnionScene lt={lt} layers={LAYERS} labelFrom={[0.4, 0.6, 0.8]} hi={2} glow={0.4 + 1.1 * prog(lt, 0.6, 3.2)} open={1} labelX={760} />
          <Caption text="Then the core shrinks and heats past *half a billion degrees.*" from={0.1} to={3.47} y={400} size={80} now={lt} />
          <Pill text="core: over 500 million degrees" x={540} y={1490} color="#ffbf47" from={0.8} size={36} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={13.96} en={19.07}>
      {(lt) => (
        <>
          <CCFusion lt={lt} />
          <Caption text="Two carbon nuclei fuse into *neon.* Helium and oxygen make some too." from={0.1} to={4.71} y={400} size={80} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={18.67} en={21.6}>
      {(lt) => (
        <>
          <SupernovaScene lt={lt} layers={SN_LAYERS} colors={[NEON, NEON, NEON_HOT, '#ffffff', '#ffd27a']} boomAt={0.8} />
          <Caption text="When the star explodes, *neon is flung out.*" from={0.1} to={2.7} y={410} size={84} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={21.2} en={25.76}>
      {(lt) => (
        <>
          <RemnantScene lt={lt} hiColor={NEON} hiShare={0.18}>
            <Pill text="neon-rich clumps in Cassiopeia A" x={540} y={1490} color={NEON} from={0.6} size={36} now={lt} />
          </RemnantScene>
          <Caption text="Telescopes see *neon-rich clumps* in the wreckage of Cassiopeia A." from={0.1} to={4.16} y={400} size={80} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={25.36} en={29.74}>
      {(lt) => (
        <>
          <RankScene lt={lt} />
          <Caption text="Today, neon is the *fifth most common* element in the universe." from={0.1} to={3.98} y={400} size={80} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={29.34} en={37.81}>
      {(lt) => (
        <>
          <EarthEscape lt={lt} escapeFrom={3.85} />
          <Caption text="Yet on Earth it's rare: about *18 parts per million* of the air." from={0.1} to={3.85} y={400} size={80} now={lt} />
          <Caption text="It never bonds to rock, so most of it *escaped* as our planet formed." from={3.85} to={8.07} y={390} size={78} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={37.41} en={42.66}>
      {(lt) => (
        <>
          <ParisTubes lt={lt} />
          <Caption text="In *1910,* Georges Claude lit up Paris with glowing red neon tubes." from={0.1} to={4.85} y={390} size={78} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={SL} en={1e9}>
      {(lt) => (
        <>
          <NeonSign t={lt - LOOP_LEN} />
          <Caption text="So your neon signs glow with *giant-star leftovers.*" from={0.1} to={1e9} y={430} size={96} now={lt} />
          <NextRow lt={lt} from={0.6} z={78} name="platinum" color={PLAT} />
        </>
      )}
    </Scene>
  </EpisodeFrame>
);
