// Episode 05: How Iron Was Born. First episode made fully in Remotion (3D).
// All times are ANIMATION time (lines.json bounds); EpisodeFrame maps them to the narrated video.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill} from 'remotion';
import narration from '../../../episodes/ep05-iron/narration.json';
import {EpisodeFrame, Scene} from '../components/Episode';
import {Caption, Label, Pill} from '../components/Text';
import {Tile} from '../components/Tile';
import {EndCard} from '../components/EndCard';
import {BindingEnergyChart, LightCurveChart, Panel} from '../components/Charts';
import {Stage, frameAt, orbit, toScreen, type Camera3D} from '../components/three/Stage';
import {BloodCell, Debris, DwarfGalaxy, Earth, Glow, GlowStar, OnionStar, Shock, StarField, type Layer} from '../components/three/Bodies';
import {Balls, NucleusLights, type Ball} from '../components/Nucleus3D';
import {buildNucleus, mulberry32, type Vec3} from '../lib/nucleus';
import {eback, eio, eo, lerp, prog, type NarrationMap} from '../lib/timeline';
import {COLORS, FONT} from '../lib/style';

const N = narration as unknown as NarrationMap;
export const EP05_TOTAL_FRAMES = Math.round(N.total * 30);

const IRON = '#d9875a';
const HYDROGEN = '#4fd8ff';
const STAR_COLS: [string, string, string] = ['#ffc070', '#fff1c8', '#ff8a3a'];

const LAYERS: Layer[] = [
  {r: 1.0, color: '#5b8cff', label: 'Hydrogen'},
  {r: 0.78, color: '#ffbf47', label: 'Helium'},
  {r: 0.6, color: '#d7dde8', label: 'Carbon'},
  {r: 0.46, color: '#6fb8ff', label: 'Oxygen'},
  {r: 0.33, color: '#c8a2ff', label: 'Silicon'},
  {r: 0.2, color: IRON, label: 'Iron'},
];
const BURN = ['10 million years', '1 million years', '1,000 years', 'about a year', 'about a day', 'iron core'];

const shake = (lt: number, t0: number, amp: number, decay = 5) => {
  if (lt < t0) return [0, 0] as const;
  const k = amp * Math.exp(-decay * (lt - t0));
  return [k * Math.sin(lt * 83), k * Math.cos(lt * 71)] as const;
};

// ---------------------------------------------------------------- blood (scenes A and N)
const CELLS = (() => {
  const r = mulberry32(77);
  return Array.from({length: 34}, () => ({
    p: [(r() - 0.5) * 8, (r() - 0.5) * 12, -30 + r() * 28] as Vec3,
    rot: [r() * 6.28, r() * 6.28, r() * 6.28] as Vec3,
    w: [(r() - 0.5) * 0.6, (r() - 0.5) * 0.6, (r() - 0.5) * 0.4] as Vec3,
    v: 0.8 + r() * 0.9,
    spark: r() < 0.35,
  }));
})();

const beat = (t: number) => {
  // heartbeat: a surge every 0.86 s (lub-dub), smooth
  const ph = (t % 0.86) / 0.86;
  return Math.exp(-Math.pow((ph - 0.08) / 0.05, 2)) + 0.6 * Math.exp(-Math.pow((ph - 0.28) / 0.05, 2));
};

const BloodField: React.FC<{lt: number; heart?: number}> = ({lt, heart = 0}) => {
  let surge = 0;
  for (let k = 0; k < 40; k++) surge += heart * 0.5 * prog(lt, k * 0.86, k * 0.86 + 0.25);
  const pulse = heart * beat(lt);
  const cam: Camera3D = {pos: [0, 0, 7 - lt * 0.35], target: [0, 0, -12], fov: 42};
  return (
    <>
      <AbsoluteFill style={{background: `radial-gradient(ellipse 80% 70% at 50% 55%, #8a1420 0%, #5a0a14 50%, #22030a 100%)`}} />
      <AbsoluteFill style={{background: '#ff3a3a', opacity: 0.12 * pulse, mixBlendMode: 'screen'}} />
      <Stage cam={cam} fog={['#6a0d18', 8, 34]}>
        <ambientLight intensity={0.55 + 0.4 * pulse} color="#ffb0a0" />
        <hemisphereLight args={['#ffc2b0', '#3a0008', 0.8]} />
        <pointLight position={[3, 4, 4 - lt * 0.35]} intensity={160} color="#ffd0c0" />
        <pointLight position={[-4, -3, -6]} intensity={90} color="#ff5040" />
        {CELLS.map((c, i) => {
          const z = c.p[2] + c.v * lt + surge * c.v;
          return (
            <React.Fragment key={i}>
              <BloodCell pos={[c.p[0], c.p[1], z]} rot={[c.rot[0] + c.w[0] * lt, c.rot[1] + c.w[1] * lt, c.rot[2] + c.w[2] * lt]} scale={0.72} />
              {c.spark ? <Glow pos={[c.p[0], c.p[1], z + 0.2]} size={0.9} color="#ffcf70" opacity={0.35 + 0.35 * Math.sin(lt * 3 + i)} /> : null}
            </React.Fragment>
          );
        })}
      </Stage>
    </>
  );
};

// ---------------------------------------------------------------- scene B: stars exploding across space
const BURSTS: {p: Vec3; t: number; seed: number}[] = [
  {p: [-2.0, -1.4, -4], t: 0.25, seed: 3},
  {p: [2.2, -2.9, -1.5], t: 1.05, seed: 4},
  {p: [-0.2, -2.2, 2.2], t: 1.85, seed: 5},
];

const SpaceBursts: React.FC<{lt: number}> = ({lt}) => {
  const cam: Camera3D = {pos: [0.9 * prog(lt, 0, 3.6), 0.2, 15 - 1.6 * lt], target: [0, -1.4, 0], fov: 38};
  return (
    <Stage cam={cam}>
      <StarField count={1400} radius={90} seed={8} size={0.55} />
      {BURSTS.map((b, i) => {
        const age = lt - b.t;
        if (age < 0) return <GlowStar key={i} pos={b.p} radius={0.12} colors={['#cfe0ff', '#ffffff', '#9fbfff']} halo="#9fbfff" haloSize={5} />;
        return (
          <React.Fragment key={i}>
            <Glow pos={b.p} size={9 * Math.exp(-1.3 * age) + 1.2} color="#ffe2b0" opacity={Math.exp(-1.0 * age)} />
            <Shock age={age} center={b.p} speed={4.2} color="#ffd2a0" life={1.8} />
            <Debris age={age} center={b.p} count={220} speed={3.6} seed={b.seed} size={0.05} colors={[IRON, '#ffd27a', '#ff6a3a', '#ffffff']} fade={4} />
          </React.Fragment>
        );
      })}
    </Stage>
  );
};

// ---------------------------------------------------------------- scene C: a star 8x the Sun
const GiantStar: React.FC<{lt: number}> = ({lt}) => {
  const e = eio(prog(lt, 0, 4.2));
  const cam: Camera3D = {pos: [lerp(0.2, 0.9, e), 0.1, lerp(21, 12, e)], target: [0, 0.49, 0], fov: 36};
  const sunPos: Vec3 = [-1.9, -1.9, 1.5];
  const sun = toScreen(sunPos, cam);
  return (
    <>
      <Stage cam={cam}>
        <StarField count={1200} radius={90} seed={9} size={0.5} />
        <GlowStar radius={1.6} colors={STAR_COLS} rim="#ffb070" halo="#ff9a4a" haloSize={4.2} haloOpacity={1.0} intensity={1.1} spin={lt * 0.02} seed={11} />
        <GlowStar pos={sunPos} radius={0.16} colors={['#ffe08a', '#fff6cc', '#ffb030']} halo="#ffcf4a" haloSize={5} haloOpacity={0.9} seed={2} />
      </Stage>
      <Label text="Sun" x={sun.x} y={sun.y + 70} color="#ffd27a" from={0.6} size={36} now={lt} />
      <Pill text="more than 8x the Sun's mass" x={540} y={1490} color={COLORS.amber} from={1.2} size={38} now={lt} />
    </>
  );
};

// ---------------------------------------------------------------- scene D: the onion
const Onion: React.FC<{lt: number}> = ({lt}) => {
  const open = eio(prog(lt, 0.5, 2.4));
  const fe = eio(prog(lt, 9.4, 10.4));
  const push = eio(prog(lt, 9.0, 12.0));
  const cam = frameAt([0, 0, 0], lerp(14.3, 12.2, push), Math.PI / 4 - 0.05 + lt * 0.008, 0.07, -120, 120);
  const layers = LAYERS.map((L, i) => (i === 5 ? {...L, r: 0.2 * fe + 0.0001} : L));
  const visible = fe > 0.01 ? layers : layers.slice(0, 5);
  const named = [3.65, 4.1, 4.55, 5.0, 5.45];
  const times = [6.0, 6.3, 6.6, 6.9, 7.2];
  const hiIdx = (() => {
    if (lt > 9.4) return 5;
    if (lt > 8.2 && lt < 9.4) return 4;
    for (let i = 4; i >= 0; i--) if (lt >= named[i] && lt < 6.0) return i;
    return -1;
  })();
  // ring mid-points on the cut face (plane z = 0, x > 0), projected for leader lines
  const R = 1.6;
  const rows = visible.map((L, i) => {
    const inner = (visible[i + 1]?.r ?? 0) * R;
    const mid = (L.r * R + inner) / 2;
    const p = toScreen([mid, 0, 0.001], cam);
    return {L, i, p};
  });
  return (
    <>
      <Stage cam={cam}>
        <StarField count={1200} radius={90} seed={10} size={0.5} />
        <ambientLight intensity={0.5} />
        <pointLight position={[5, 4, 6]} intensity={120} color="#fff0e0" />
        <pointLight position={[2, -3, 5]} intensity={60} color="#ffd0a0" />
        <OnionStar radius={R} layers={visible} open={open} spin={lt * 0.02} highlight={hiIdx} glowCore={0.35 * fe} />
      </Stage>
      <svg width={1080} height={1920} style={{position: 'absolute', left: 0, top: 0}}>
        {rows.map(({L, i, p}) => {
          const a = i < 5 ? prog(lt, i < 5 ? named[i] - 0.15 : 9.6, (i < 5 ? named[i] : 9.6) + 0.15) : prog(lt, 9.8, 10.1);
          const y = 760 + i * 112;
          return a > 0 ? <line key={i} x1={p.x} y1={p.y} x2={820} y2={y} stroke={L.color} strokeWidth={2.5} opacity={0.7 * a} /> : null;
        })}
      </svg>
      {rows.map(({L, i}) => {
        const from = i < 5 ? named[i] - 0.15 : 9.8;
        const y = 760 + i * 112;
        const hot = hiIdx === i;
        return (
          <React.Fragment key={i}>
            <div
              style={{
                position: 'absolute',
                left: 830,
                top: y - 40,
                width: 240,
                opacity: prog(lt, from, from + 0.3),
                fontFamily: FONT.family,
                textShadow: '0 3px 0 rgba(0,0,0,0.5)',
              }}
            >
              <div style={{fontWeight: FONT.xb, fontSize: hot ? 38 : 34, color: L.color}}>{L.label}</div>
              <div style={{fontWeight: FONT.m, fontSize: 25, color: '#dfe6f5', opacity: i === 5 ? 1 : prog(lt, times[i], times[i] + 0.3)}}>
                {BURN[i]}
              </div>
            </div>
          </React.Fragment>
        );
      })}
    </>
  );
};

// ---------------------------------------------------------------- scene F: collapse and explosion
const Collapse: React.FC<{lt: number}> = ({lt}) => {
  const fall = eio(prog(lt, 0.8, 1.6));
  const fallOuter = eio(prog(lt, 1.0, 3.6));
  const boom = lt - 3.9;
  const [sx, sy] = shake(lt, 0.9, 0.07, 2.5);
  const [bx, by] = shake(lt, 3.9, 0.35, 3);
  const pull = eo(prog(lt, 3.9, 7.4));
  const base = frameAt([0, 0, 0], lerp(12.2, 11.2, prog(lt, 0, 3.9)) + 9 * pull, Math.PI / 4 - 0.02 + lt * 0.01, 0.16, -120 * (1 - pull), 120);
  const cam: Camera3D = {...base, pos: [base.pos[0] + sx + bx, base.pos[1] + sy + by, base.pos[2]]};
  const squeeze = [1, 1 - 0.06 * fallOuter, 1 - 0.14 * fallOuter, 1 - 0.22 * fallOuter, 1 - 0.32 * fallOuter, 1 - 0.85 * fall];
  return (
    <>
      <Stage cam={cam}>
        <StarField count={1200} radius={90} seed={10} size={0.5} />
        <ambientLight intensity={0.5} />
        <pointLight position={[5, 4, 6]} intensity={120} color="#fff0e0" />
        {boom < 0 ? (
          <>
            <OnionStar radius={1.6} layers={LAYERS} open={1} spin={lt * 0.02} highlight={5} glowCore={0.35 + 0.5 * fall} squeeze={squeeze} />
            <Glow size={1.6 + 2.5 * prog(lt, 3.3, 3.9)} color="#ffffff" opacity={prog(lt, 3.0, 3.9)} depthTest={false} />
          </>
        ) : (
          <>
            <Glow size={22 * Math.exp(-1.2 * boom) + 2} color="#fff1d0" opacity={Math.min(1, Math.exp(-0.9 * boom) * 1.2)} depthTest={false} />
            <Shock age={boom} speed={9} color="#ffd9a0" life={2.4} />
            <Debris age={boom} count={900} speed={11} seed={21} size={0.08} towardCamera={[0.55, 0.1, 0.83]} colors={[IRON, '#ffd27a', '#ff6a3a', '#6fb8ff', '#ffffff', '#c8a2ff']} fade={9} />
            <Glow size={0.9} color="#cfe6ff" opacity={prog(boom, 0.6, 1.2)} />
          </>
        )}
      </Stage>
      <Pill text="core collapse: under 1 second" x={540} y={1490} color="#ff8f8f" from={1.1} to={3.8} size={38} now={lt} />
      <Label text="neutron star" x={toScreen([0, 0, 0], cam).x} y={toScreen([0, 0, 0], cam).y + 70} color="#cfe6ff" from={5.0} to={7.3} size={32} now={lt} />
    </>
  );
};

// ---------------------------------------------------------------- scenes G and H: nickel-56 and its decay
const useNickel = () =>
  useMemo(() => {
    const ni = buildNucleus(28, 28, 61);
    const r = mulberry32(62);
    const from = ni.map(() => {
      const a = r() * Math.PI * 2;
      const u = r() * 2 - 1;
      const d = 7 + r() * 5;
      const s = Math.sqrt(1 - u * u);
      return [d * s * Math.cos(a), d * u, d * s * Math.sin(a)] as Vec3;
    });
    const delay = ni.map(() => r() * 0.9);
    const protons = ni.map((n, i) => (n.proton ? i : -1)).filter((i) => i >= 0);
    // the two protons that turn into neutrons: nickel -> cobalt -> iron
    const flips = [protons[3], protons[17]];
    return {ni, from, delay, flips};
  }, []);

const rot = (p: Vec3, a: number, tilt = 0.35): Vec3 => {
  const x = p[0] * Math.cos(a) + p[2] * Math.sin(a);
  const z = -p[0] * Math.sin(a) + p[2] * Math.cos(a);
  const y = p[1] * Math.cos(tilt) - z * Math.sin(tilt);
  return [x, y, p[1] * Math.sin(tilt) + z * Math.cos(tilt)];
};

const NUC_Y = -0.9;

const NickelScene: React.FC<{lt: number; mode: 'forge' | 'decay'}> = ({lt, mode}) => {
  const g = useNickel();
  const T = mode === 'forge' ? lt : lt + 4.6;
  const cam: Camera3D = {pos: [0, NUC_Y + 0.5, 23 - 0.2 * T], target: [0, NUC_Y + 0.5, 0], fov: 30};
  const flipAt = [4.6 + 0.7, 4.6 + 1.95];
  const balls: Ball[] = g.ni.map((n, i) => {
    const u = eback(prog(T, 0.25 + g.delay[i], 1.55 + g.delay[i]));
    const p: Vec3 = [lerp(g.from[i][0], n.p[0], u), lerp(g.from[i][1], n.p[1], u), lerp(g.from[i][2], n.p[2], u)];
    const q = rot(p, 0.3 + T * 0.32);
    const flipped = g.flips.findIndex((f) => f === i);
    const proton = flipped >= 0 && T >= flipAt[flipped] ? false : n.proton;
    return {p: [q[0], q[1] + NUC_Y, q[2]], proton, emissive: 0};
  });
  const stage = T < flipAt[0] ? 0 : T < flipAt[1] ? 1 : 2;
  const names = ['nickel-56', 'cobalt-56', 'iron-56'];
  const cols = [COLORS.neutron, '#7fa8ff', IRON];
  const centre = toScreen([0, NUC_Y, 0], cam);
  return (
    <>
      <Stage cam={cam}>
        <StarField count={1200} radius={90} seed={12} size={0.5} />
        <Debris age={6 + T * 0.6} count={500} speed={14} seed={22} size={0.06} colors={[IRON, '#ffd27a', '#ff6a3a', '#ffffff']} fade={40} />
        <NucleusLights rim={stage === 2 ? IRON : COLORS.oxygen} />
        <Balls balls={balls} glowColor="#ffffff" />
        {g.flips.map((f, k) => {
          const age = T - flipAt[k];
          if (age < 0 || age > 0.9) return null;
          const p = balls[f].p;
          const out: Vec3 = [p[0] + 9 * age, p[1] + 6 * age, p[2] + 3 * age];
          return (
            <React.Fragment key={k}>
              <Glow pos={p} size={4 * (1 - age)} color="#ffffff" opacity={1 - age} depthTest={false} />
              <Glow pos={out} size={0.9} color="#9fe8ff" opacity={1 - age} depthTest={false} />
            </React.Fragment>
          );
        })}
        <Glow pos={[0, NUC_Y, -2]} size={9} color={stage === 2 ? IRON : '#9fbfff'} opacity={0.35 * prog(T, 1.2, 2.0)} />
      </Stage>
      {mode === 'forge' ? <Label text={names[stage]} x={centre.x} y={centre.y + 330} color={cols[stage]} from={1.8} size={50} now={lt} /> : null}
      {mode === 'forge' ? (
        <>
          <Pill text="28 protons" x={320} y={1490} color={COLORS.proton} from={2.6} now={lt} />
          <Pill text="28 neutrons" x={760} y={1490} color={COLORS.neutron} from={3.1} now={lt} />
        </>
      ) : (
        <DecayRow lt={lt} stage={stage} />
      )}
    </>
  );
};

const DecayRow: React.FC<{lt: number; stage: number}> = ({lt, stage}) => {
  const tiles: [number, string][] = [
    [28, COLORS.neutron],
    [27, '#7fa8ff'],
    [26, IRON],
  ];
  const xs = [250, 540, 830];
  const arrows = ['6 days', '77 days'];
  return (
    <>
      {tiles.map(([z, c], i) => (
        <Tile key={z} z={z} x={xs[i]} y={1470} w={130} h={156} color={c} alpha={i <= stage ? 1 : 0.28} glow={i === stage ? 0.7 : 0} scale={i === stage ? 1 + 0.08 * Math.exp(-6 * Math.max(0, lt - (i === 1 ? 0.7 : i === 2 ? 1.95 : 0))) : 1} />
      ))}
      {arrows.map((s, i) => (
        <div key={s} style={{position: 'absolute', left: xs[i] + 80, width: 130, top: 1436, textAlign: 'center', fontFamily: FONT.family, opacity: prog(lt, 0.2 + i * 0.4, 0.5 + i * 0.4)}}>
          <div style={{fontSize: 40, fontWeight: FONT.xb, color: '#dfe6f5', lineHeight: 1}}>→</div>
          <div style={{fontSize: 24, fontWeight: FONT.sb, color: COLORS.amber}}>{s}</div>
        </div>
      ))}
    </>
  );
};

// ---------------------------------------------------------------- scene I: an exploding white dwarf
const WhiteDwarf: React.FC<{lt: number}> = ({lt}) => {
  const giant: Vec3 = [-1.5, -1.0, -0.5];
  const wd: Vec3 = [1.55, -0.8, 0.6];
  const boom = lt - 1.75;
  const [bx, by] = shake(lt, 1.75, 0.25, 3);
  const cam: Camera3D = {pos: [0.2 + bx, 1.2 + by, 17.5 - 0.4 * lt], target: [0, 0.45, 0], fov: 36};
  const stream = useMemo(() => Array.from({length: 70}, (_, i) => i / 70), []);
  const w = toScreen(wd, cam);
  return (
    <>
      <Stage cam={cam}>
        <StarField count={1200} radius={90} seed={13} size={0.5} />
        <GlowStar pos={giant} radius={0.95} colors={['#ff9a5a', '#ffd0a0', '#d0451e']} rim="#ff8040" halo="#ff7a3a" haloSize={3} haloOpacity={0.6} spin={lt * 0.03} seed={14} />
        {boom < 0 ? (
          <>
            <GlowStar pos={wd} radius={0.1} colors={['#e6f0ff', '#ffffff', '#9cc4ff']} halo="#9cc4ff" haloSize={7} seed={15} />
            {stream.map((u0, i) => {
              const u = (u0 + lt * 0.35) % 1;
              const a = u * Math.PI * 1.2;
              const x = lerp(giant[0] + 1.05, wd[0], u) + Math.sin(a) * 0.15;
              const y = lerp(giant[1] + 0.25, wd[1], u) + Math.sin(u * Math.PI) * 0.35;
              const z = lerp(giant[2], wd[2], u);
              return <Glow key={i} pos={[x, y, z]} size={0.35 * (1 - 0.5 * u)} color="#ffb070" opacity={0.6} />;
            })}
            {Array.from({length: 48}, (_, i) => {
              const a = (i / 48) * Math.PI * 2 + lt * 2.2;
              return <Glow key={`d${i}`} pos={[wd[0] + Math.cos(a) * 0.42, wd[1] + Math.sin(a) * 0.1, wd[2] + Math.sin(a) * 0.42]} size={0.22} color="#ffd2a0" opacity={0.7} />;
            })}
          </>
        ) : (
          <>
            <Glow pos={wd} size={16 * Math.exp(-1.1 * boom) + 1.5} color="#e8f2ff" opacity={Math.min(1, 1.2 * Math.exp(-0.8 * boom))} depthTest={false} />
            <Shock age={boom} center={wd} speed={6} color="#cfe6ff" life={2} />
            <Debris age={boom} center={wd} count={600} speed={7} seed={31} size={0.06} colors={[IRON, '#ffd27a', '#ffffff', '#cfe6ff']} fade={6} towardCamera={[0, 0.1, 1]} />
          </>
        )}
      </Stage>
      <Label text="white dwarf" x={w.x} y={w.y + 80} color="#cfe6ff" from={0.3} to={1.75} size={34} now={lt} />
      <Pill text="exploding white dwarfs: about half of all iron" x={540} y={1490} color={COLORS.amber} from={2.0} size={34} now={lt} />
    </>
  );
};

// ---------------------------------------------------------------- scene J: SN 1987A in the Large Magellanic Cloud
const Galaxy1987: React.FC<{lt: number}> = ({lt}) => {
  const cam = frameAt([0.3, 0.2, 0], 9.8 - 0.4 * lt, 0.25 + 0.05 * lt, 0.55, 0, 110, 38);
  const sn: Vec3 = [1.0, 0.55, 0.4];
  const age = lt - 2.6;
  const p = toScreen(sn, cam);
  return (
    <>
      <Stage cam={cam}>
        <StarField count={1200} radius={90} seed={14} size={0.5} />
        <DwarfGalaxy count={6500} size={0.07} />
        <Glow pos={[0.3, 0.2, 0]} size={6} color="#cfe0ff" opacity={0.3} />
        <Glow pos={[0.0, 0.05, 0]} size={3.2} color="#ffffff" opacity={0.25} />
        {age > 0 ? <Glow pos={sn} size={5 * Math.exp(-1.2 * age) + 1.1} color="#fff1d0" opacity={Math.min(1, Math.exp(-0.4 * age) * 1.1)} depthTest={false} /> : null}
      </Stage>
      <Label text="SN 1987A" x={p.x} y={p.y + 80} color={COLORS.amber} from={2.9} size={38} now={lt} />
      <Pill text="Large Magellanic Cloud, our neighbour galaxy" x={540} y={1490} color="#9fbfff" from={1.9} size={32} now={lt} />
    </>
  );
};

// ---------------------------------------------------------------- scene L: dust becomes new worlds
const NewWorlds: React.FC<{lt: number}> = ({lt}) => {
  const cam: Camera3D = {pos: [0, 2.4 - 0.2 * lt, 11.5 - 0.5 * lt], target: [0, -0.2, 0], fov: 38};
  const dust = useMemo(() => {
    const r = mulberry32(41);
    return Array.from({length: 520}, () => ({rad: 0.6 + 4.2 * Math.sqrt(r()), a: r() * Math.PI * 2, y: (r() - 0.5) * 0.18, c: [IRON, '#ffd27a', '#c8a2ff', '#6fb8ff', '#ffffff'][Math.floor(r() * 5)], s: 0.06 + 0.12 * r()}));
  }, []);
  const planets: [number, number, string, number][] = [
    [1.6, 1.4, '#c9b8a0', 0.11],
    [2.6, 0.9, '#e0b070', 0.15],
    [3.5, 0.65, '#3d8bff', 0.17],
  ];
  return (
    <Stage cam={cam}>
      <StarField count={1200} radius={90} seed={15} size={0.5} />
      <GlowStar pos={[0, -0.8, 0]} radius={0.35} colors={['#ffe08a', '#fff6cc', '#ffb030']} halo="#ffcf4a" haloSize={6} seed={2} spin={lt * 0.05} />
      {dust.map((d, i) => {
        const a = d.a + lt * (0.9 / Math.pow(d.rad, 1.5));
        return <Glow key={i} pos={[Math.cos(a) * d.rad, -0.8 + d.y, Math.sin(a) * d.rad]} size={d.s} color={d.c} opacity={0.8 * (1 - 0.5 * prog(lt, 1.5, 3.4))} />;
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

// ---------------------------------------------------------------- scene M: Earth, cut open
const EarthCore: React.FC<{lt: number}> = ({lt}) => {
  const open = eio(prog(lt, 0.4, 1.7));
  const cam = frameAt([0, 0, 0], 11 - 0.25 * lt, Math.PI / 4, 0.28, 0, 110);
  const core = toScreen([0.1, 0.0, 0.1], cam);
  return (
    <>
      <Stage cam={cam}>
        <StarField count={1200} radius={90} seed={16} size={0.5} />
        <ambientLight intensity={0.35} />
        <directionalLight position={[5, 3, 6]} intensity={2.2} color="#ffffff" />
        <Earth radius={1.4} spin={0.6 + lt * 0.08} open={open} pos={[0, 0, 0]} />
        <Glow pos={[0, 0, -1]} size={5} color="#6fb8ff" opacity={0.25} />
      </Stage>
      <svg width={1080} height={1920} style={{position: 'absolute', left: 0, top: 0}}>
        <line x1={core.x} y1={core.y} x2={820} y2={760} stroke="#ffcf70" strokeWidth={3} opacity={prog(lt, 1.6, 1.9)} />
      </svg>
      <Label text="iron core" x={880} y={735} color="#ffcf70" from={1.6} size={40} now={lt} />
      <Pill text="iron: about 1/3 of Earth's mass" x={540} y={1490} color={IRON} from={0.9} size={38} now={lt} />
    </>
  );
};

// ---------------------------------------------------------------- the episode
const TAG = 'HOW EVERY ELEMENT WAS BORN  ·  EP. 05';

export const Ep05Iron: React.FC = () => (
  <EpisodeFrame narration={N} tag={TAG}>
    <Scene st={0} en={3.0}>
      {(lt) => (
        <>
          <BloodField lt={lt} />
          <Caption text="Your blood is red because of *iron.*" from={-0.3} to={2.4} y={430} size={96} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={2.4} en={6.0}>
      {(lt) => (
        <>
          <SpaceBursts lt={lt} />
          <Caption text="And nearly all of it was made by *exploding stars.*" from={0} to={3.6} y={410} size={84} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={5.6} en={9.8}>
      {(lt) => (
        <>
          <GiantStar lt={lt} />
          <Caption text="It starts in a star more than *eight times* heavier than our Sun." from={0.1} to={4.2} y={400} size={80} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={9.4} en={21.4}>
      {(lt) => (
        <>
          <Onion lt={lt} />
          <Caption text="Its core fuses light elements into heavier ones, *layer by layer.*" from={0.1} to={3.6} y={400} size={78} now={lt} />
          <Caption text="Hydrogen, helium, carbon, oxygen, silicon. Each stage burns *faster* than the last." from={3.6} to={8.2} y={390} size={72} now={lt} />
          <Caption text="Silicon lasts about *a day,* and leaves a core of *iron.*" from={8.2} to={12.0} y={410} size={82} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={21.0} en={25.0}>
      {(lt) => (
        <>
          <Panel a={prog(lt, 0.1, 0.5)} title="HOW TIGHTLY A NUCLEUS IS PACKED">
            <BindingEnergyChart lt={lt} t0={0.2} />
          </Panel>
          <Caption text="But iron is a *dead end.* Fusing it gives no energy back." from={0.1} to={4.0} y={410} size={80} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={24.6} en={32.0}>
      {(lt) => (
        <>
          <Collapse lt={lt} />
          <Caption text="With nothing holding it up, the core *collapses* in less than a second." from={0.1} to={3.8} y={400} size={78} now={lt} />
          <Caption text="It rebounds, and a *shock wave* tears the star apart." from={3.8} to={7.4} y={410} size={84} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={31.6} en={36.6}>
      {(lt) => (
        <>
          <NickelScene lt={lt} mode="forge" />
          <Caption text="In that blast, fresh *nickel-56* is forged: 28 protons, 28 neutrons." from={0.1} to={5.0} y={400} size={78} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={36.2} en={40.2}>
      {(lt) => (
        <>
          <NickelScene lt={lt} mode="decay" />
          <Caption text="Within months, it decays into cobalt, then into *iron-56.*" from={0.1} to={4.0} y={410} size={82} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={39.8} en={43.2}>
      {(lt) => (
        <>
          <WhiteDwarf lt={lt} />
          <Caption text="Exploding *white dwarfs* make about as much again." from={0.1} to={3.4} y={410} size={84} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={42.8} en={48.5}>
      {(lt) => (
        <>
          <Galaxy1987 lt={lt} />
          <Caption text="How do we know?" from={0.05} to={1.5} y={430} size={100} now={lt} />
          <Caption text="In *1987,* a star exploded in a galaxy right next to ours." from={1.5} to={5.7} y={410} size={82} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={48.1} en={52.7}>
      {(lt) => (
        <>
          <Panel a={prog(lt, 0.1, 0.5)} title="SN 1987A: HOW ITS LIGHT FADED">
            <LightCurveChart lt={lt} t0={0.2} />
          </Panel>
          <Caption text="For two years, its glow faded at exactly the pace *cobalt* decays into iron." from={0.1} to={4.6} y={390} size={74} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={52.3} en={55.7}>
      {(lt) => (
        <>
          <NewWorlds lt={lt} />
          <Caption text="That iron spread through space and built *new worlds.*" from={0.1} to={3.4} y={410} size={84} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={55.3} en={59.6}>
      {(lt) => (
        <>
          <EarthCore lt={lt} />
          <Caption text="Today it's about *a third* of Earth's mass, most of it in the core." from={0.1} to={4.3} y={400} size={78} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={59.2} en={66.6}>
      {(lt) => (
        <>
          <BloodField lt={lt} heart={prog(lt, 3.6, 4.2)} />
          <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 62%, rgba(255,150,70,0.55) 0%, rgba(255,90,40,0.18) 30%, transparent 60%)', opacity: 0.8 * eio(prog(lt, 4.2, 6.2)), mixBlendMode: 'screen'}} />
          <Tile z={26} x={540} y={1110} w={240} h={285} color={IRON} alpha={prog(lt, 0.6, 1.0) * (1 - prog(lt, 3.6, 4.0))} scale={eback(prog(lt, 0.6, 1.1))} glow={0.6} />
          <Pill text="about 4 grams of iron in your body" x={540} y={1490} color={IRON} from={1.0} to={3.9} size={36} now={lt} />
          <Caption text="And about *four grams* are in you, most of it carrying oxygen in your blood." from={0.1} to={3.8} y={390} size={74} now={lt} />
          <Caption text="So every heartbeat moves the *ashes of a dead star.*" from={3.8} to={7.4} y={410} size={84} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={66.2} en={1e9}>
      {(lt) => (
        <>
          <Caption text="Next: *hydrogen*" from={0} to={99} y={430} size={104} now={lt} />
          <EndCard lt={lt} z={1} color={HYDROGEN} />
        </>
      )}
    </Scene>
  </EpisodeFrame>
);
