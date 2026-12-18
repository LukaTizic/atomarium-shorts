// Episode 08: How Silicon Was Born. 3D, engagement rules (WORKFLOW.md "Engagement rules"):
// "Your..." hook, search phrase from frame 0, 2 s outro with a small "Next" row, ending that loops to the opening shot.
// All times are ANIMATION time (lines.json bounds); EpisodeFrame maps them to the narrated video.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill} from 'remotion';
import narration from '../../../episodes/ep08-silicon/narration.json';
import {EpisodeFrame, Scene} from '../components/Episode';
import {Caption, Label, Pill} from '../components/Text';
import {Tile} from '../components/Tile';
import {Stage, frameAt, toScreen, type Camera3D} from '../components/three/Stage';
import {Debris, Earth, Glow, GlowStar, OnionStar, Shock, StarField, type Layer} from '../components/three/Bodies';
import {Chip, Quartz, Wafer} from '../components/three/Tech';
import {glowTexture} from '../components/three/textures';
import {Balls, NucleusLights, type Ball} from '../components/Nucleus3D';
import {buildNucleus, mulberry32, type Vec3} from '../lib/nucleus';
import {eback, eio, eo, lerp, prog, type NarrationMap} from '../lib/timeline';
import {COLORS, FONT} from '../lib/style';

const N = narration as unknown as NarrationMap;
export const EP08_TOTAL_FRAMES = Math.round(N.total * 30);
const ANIM_END = N.old[N.old.length - 1];

const SI = '#9fd0ff';
const SI_RED = '#ff7a5a';
const OXY = '#6fb8ff';
const HELIUM = '#ffbf47';
const PHOS = '#ffa05a';

const rotY = (p: Vec3, a: number, tilt = 0.3): Vec3 => {
  const x = p[0] * Math.cos(a) + p[2] * Math.sin(a);
  const z = -p[0] * Math.sin(a) + p[2] * Math.cos(a);
  const y = p[1] * Math.cos(tilt) - z * Math.sin(tilt);
  return [x, y, p[1] * Math.sin(tilt) + z * Math.cos(tilt)];
};

// ---------------------------------------------------------------- the chip (opening and closing shot: the loop)
const CHIP_CAM: Camera3D = {pos: [0, 5.2, 10.2], target: [0, -1.3, 0], fov: 38};
const ChipShot: React.FC<{t: number}> = ({t}) => (
  <>
    <AbsoluteFill style={{background: 'radial-gradient(ellipse 80% 55% at 50% 60%, rgba(90,190,255,0.32) 0%, rgba(90,190,255,0.1) 45%, rgba(90,190,255,0) 100%)'}} />
    <Stage cam={CHIP_CAM}>
      <StarField count={1000} radius={90} seed={801} size={0.45} opacity={0.8} />
      <ambientLight intensity={0.45} />
      <pointLight position={[4, 6, 5]} intensity={260} color="#ffffff" />
      <pointLight position={[-5, 2, -3]} intensity={120} color={SI} />
      <Chip pos={[0, -1.0, 0]} rot={[0.12, 0.6 + 0.12 * t, 0.05]} scale={1.0} glow={0.6 + 0.2 * Math.sin(t * 1.5)} />
    </Stage>
  </>
);

// ---------------------------------------------------------------- a star at least 8x the Sun
const GiantStar: React.FC<{lt: number}> = ({lt}) => {
  const e = eio(prog(lt, 0, 3.8));
  const cam: Camera3D = {pos: [lerp(0.2, 0.9, e), 0.1, lerp(21, 12, e)], target: [0, 0.49, 0], fov: 36};
  const sunPos: Vec3 = [-1.9, -1.9, 1.5];
  const sun = toScreen(sunPos, cam);
  return (
    <>
      <Stage cam={cam}>
        <StarField count={1200} radius={90} seed={802} size={0.5} />
        <GlowStar radius={1.6} colors={['#ffc070', '#fff1c8', '#ff8a3a']} rim="#ffb070" halo="#ff9a4a" haloSize={4.2} intensity={1.1} spin={lt * 0.02} seed={11} />
        <GlowStar pos={sunPos} radius={0.16} colors={['#ffe08a', '#fff6cc', '#ffb030']} halo="#ffcf4a" haloSize={5} seed={2} />
      </Stage>
      <Label text="Sun" x={sun.x} y={sun.y + 70} color="#ffd27a" from={0.6} size={36} now={lt} />
      <Pill text="at least 8x the Sun's mass" x={540} y={1490} color={COLORS.amber} from={1.2} size={38} now={lt} />
    </>
  );
};

// ---------------------------------------------------------------- the onion, then oxygen burning makes a silicon core
const LAYERS: Layer[] = [
  {r: 1.0, color: '#5b8cff', label: 'Hydrogen'},
  {r: 0.78, color: '#ffbf47', label: 'Helium'},
  {r: 0.6, color: '#d7dde8', label: 'Carbon'},
  {r: 0.45, color: OXY, label: 'Oxygen'},
  {r: 0.26, color: SI, label: 'Silicon'},
];
const Onion: React.FC<{lt: number; burn: number; tail?: boolean}> = ({lt, burn, tail = false}) => {
  const open = tail ? 1 : eio(prog(lt, 0.4, 2.2));
  const si = eio(prog(burn, 0.2, 2.8));
  const cam = frameAt([0, 0, 0], tail ? 11.5 - 0.2 * lt : lerp(14.3, 12.4, eio(prog(lt, 4.0, 7.5))), Math.PI / 4 - 0.05 + lt * 0.008, 0.07, -120, 120);
  const layers = LAYERS.map((L, i) => (i === 4 ? {...L, r: 0.26 * si + 0.0001} : L));
  const visible = si > 0.01 ? layers : layers.slice(0, 4);
  const hi = si > 0.01 ? 4 : burn > 0 ? 3 : -1;
  const named = [1.6, 2.0, 2.4, 2.8];
  const R = 1.6;
  const rows = visible.map((L, i) => {
    const inner = (visible[i + 1]?.r ?? 0) * R;
    const p = toScreen([(L.r * R + inner) / 2, 0, 0.001], cam);
    return {L, i, p};
  });
  return (
    <>
      <Stage cam={cam}>
        <StarField count={1200} radius={90} seed={803} size={0.5} />
        <ambientLight intensity={0.5} />
        <pointLight position={[5, 4, 6]} intensity={120} color="#fff0e0" />
        <OnionStar radius={R} layers={visible} open={open} spin={lt * 0.02} highlight={hi} glowCore={(burn > 0 ? 0.3 : 0) + 0.25 * si} />
      </Stage>
      <svg width={1080} height={1920} style={{position: 'absolute', left: 0, top: 0}}>
        {rows.map(({L, i, p}) => {
          const from = tail ? -1 : i < 4 ? named[i] : 0;
          const a = i < 4 ? prog(lt, from, from + 0.3) : si;
          const y = 780 + i * 120;
          return a > 0 ? <line key={i} x1={p.x} y1={p.y} x2={790} y2={y} stroke={L.color} strokeWidth={2.5} opacity={0.7 * a} /> : null;
        })}
      </svg>
      {rows.map(({L, i}) => {
        const from = tail ? -1 : i < 4 ? named[i] : 0;
        const a = i < 4 ? prog(lt, from, from + 0.3) : si;
        return (
          <div key={i} style={{position: 'absolute', left: 800, top: 780 + i * 120 - 30, opacity: a, fontFamily: FONT.family, fontWeight: FONT.xb, fontSize: hi === i ? 40 : 34, color: L.color, textShadow: '0 3px 0 rgba(0,0,0,0.5)'}}>
            {L.label}
          </div>
        );
      })}
    </>
  );
};

// ---------------------------------------------------------------- oxygen-16 + oxygen-16 -> silicon-28 + helium-4
const NUC_CAM: Camera3D = {pos: [0, -0.2, 20], target: [0, -0.2, 0], fov: 32};
const OxygenFusion: React.FC<{lt: number}> = ({lt}) => {
  const o16 = useMemo(() => buildNucleus(8, 8, 16), []);
  const si28 = useMemo(() => buildNucleus(14, 14, 28), []);
  const he4 = useMemo(() => buildNucleus(2, 2, 4), []);
  const meet = 2.3;
  const u = eio(prog(lt, 0.2, meet));
  const spin = lt * 0.6;
  let balls: Ball[];
  if (lt < meet) {
    const a = o16.map((n) => {
      const q = rotY(n.p, spin, 0.3);
      return {p: [q[0] + lerp(-2.0, -1.0, u), q[1] - 0.2, q[2]] as Vec3, proton: n.proton};
    });
    const b = o16.map((n) => {
      const q = rotY(n.p, -spin + 1, 0.3);
      return {p: [q[0] + lerp(2.0, 1.0, u), q[1] - 0.2, q[2]] as Vec3, proton: n.proton};
    });
    balls = [...a, ...b];
  } else {
    const fly = eo(prog(lt, meet + 0.1, meet + 2.4));
    const s = si28.map((n) => {
      const q = rotY(n.p, spin, 0.3);
      return {p: [q[0] - 0.4 * fly, q[1] - 0.2 - 0.3 * fly, q[2]] as Vec3, proton: n.proton};
    });
    const h = he4.map((n) => {
      const q = rotY(n.p, spin * 2, 0.3);
      return {p: [q[0] + lerp(1.4, 3.2, fly), q[1] + lerp(0.3, 2.6, fly), q[2] + 1.5 * fly] as Vec3, proton: n.proton};
    });
    balls = [...s, ...h];
  }
  const fage = lt - meet;
  const stage = lt < meet ? 0 : 1;
  const xs = [190, 400, 680, 890];
  return (
    <>
      <Stage cam={NUC_CAM}>
        <StarField count={1000} radius={90} seed={804} size={0.5} />
        <NucleusLights rim={stage ? SI : OXY} />
        <Balls balls={balls} />
        {fage > 0 && fage < 0.9 ? <Glow pos={[0, -0.2, 1]} size={9 * (1 - fage / 0.9)} color="#fff1c8" opacity={1 - fage / 0.9} depthTest={false} /> : null}
        <Glow pos={[0, -0.2, -3]} size={10} color={stage ? SI : OXY} opacity={0.28} />
      </Stage>
      <Label text="oxygen-16" x={330} y={1290} color={OXY} from={0.2} to={meet} size={36} now={lt} />
      <Label text="oxygen-16" x={750} y={1290} color={OXY} from={0.2} to={meet} size={36} now={lt} />
      <Label text="silicon-28" x={480} y={1300} color={SI} from={meet + 0.3} size={44} now={lt} />
      <Label text="helium-4" x={880} y={760} color={HELIUM} from={meet + 1.0} size={34} now={lt} />
      {[
        [8, OXY],
        [8, OXY],
        [14, SI],
        [2, HELIUM],
      ].map(([z, c], i) => (
        <Tile key={i} z={z as number} x={xs[i]} y={1470} w={110} h={130} color={c as string} alpha={i < 2 ? 1 : stage ? 1 : 0.25} glow={i >= 2 && stage ? 0.7 : 0.2} />
      ))}
      {['+', '→', '+'].map((sym, i) => (
        <div key={i} style={{position: 'absolute', left: [295, 540, 785][i] - 30, width: 60, top: 1440, textAlign: 'center', fontFamily: FONT.family, fontSize: 44, fontWeight: FONT.xb, color: '#dfe6f5', opacity: i === 0 ? 1 : prog(lt, meet, meet + 0.3)}}>
          {sym}
        </div>
      ))}
    </>
  );
};

// ---------------------------------------------------------------- collapse and supernova
const Supernova: React.FC<{lt: number}> = ({lt}) => {
  const boom = lt - 1.3;
  const pull = eo(prog(lt, 1.3, 4.3));
  const cam = frameAt([0, 0, 0], 11.5 + 9 * pull, Math.PI / 4 - 0.02 + lt * 0.01, 0.16, -120 * (1 - pull), 120);
  return (
    <Stage cam={cam}>
      <StarField count={1200} radius={90} seed={805} size={0.5} />
      <ambientLight intensity={0.5} />
      <pointLight position={[5, 4, 6]} intensity={120} color="#fff0e0" />
      {boom < 0 ? (
        <>
          <OnionStar radius={1.6} layers={LAYERS} open={1} spin={lt * 0.02} highlight={4} glowCore={0.4 + 0.6 * prog(lt, 0.3, 1.3)} squeeze={[1, 1, 1, 1, 1 - 0.7 * prog(lt, 0.2, 1.2)]} />
          <Glow size={1.6 + 2.5 * prog(lt, 0.8, 1.3)} color="#ffffff" opacity={prog(lt, 0.6, 1.3)} depthTest={false} />
        </>
      ) : (
        <>
          <Glow size={22 * Math.exp(-1.2 * boom) + 2} color="#fff1d0" opacity={Math.min(1, Math.exp(-0.9 * boom) * 1.2)} depthTest={false} />
          <Shock age={boom} speed={9} color="#ffd9a0" life={2.4} />
          <Debris age={boom} count={900} speed={11} seed={806} size={0.08} towardCamera={[0.55, 0.1, 0.83]} colors={[SI, SI, '#ffffff', OXY, '#ffd27a']} fade={9} />
        </>
      )}
    </Stage>
  );
};

// ---------------------------------------------------------------- an exploding white dwarf
const WhiteDwarfBoom: React.FC<{lt: number}> = ({lt}) => {
  const wd: Vec3 = [0.6, -0.9, 0.5];
  const boom = lt - 0.7;
  const cam: Camera3D = {pos: [0.2, 1.0, 15 - 0.4 * lt], target: [0, 0.2, 0], fov: 36};
  const w = toScreen(wd, cam);
  return (
    <>
      <Stage cam={cam}>
        <StarField count={1200} radius={90} seed={807} size={0.5} />
        {boom < 0 ? (
          <GlowStar pos={wd} radius={0.1} colors={['#e6f0ff', '#ffffff', '#9cc4ff']} halo="#9cc4ff" haloSize={7} seed={15} />
        ) : (
          <>
            <Glow pos={wd} size={16 * Math.exp(-1.1 * boom) + 1.5} color="#e8f2ff" opacity={Math.min(1, 1.2 * Math.exp(-0.8 * boom))} depthTest={false} />
            <Shock age={boom} center={wd} speed={6} color="#cfe6ff" life={2} />
            <Debris age={boom} center={wd} count={600} speed={7} seed={808} size={0.06} colors={[SI, '#ffd27a', '#ffffff', '#cfe6ff']} fade={6} towardCamera={[0, 0.1, 1]} />
          </>
        )}
      </Stage>
      <Label text="white dwarf" x={w.x} y={w.y + 80} color="#cfe6ff" from={0.1} to={0.8} size={34} now={lt} />
    </>
  );
};

// ---------------------------------------------------------------- Cassiopeia A in X-rays
const CasA: React.FC<{lt: number}> = ({lt}) => {
  const {geo, tex} = useMemo(() => {
    const r = mulberry32(809);
    const n = 5200;
    const pos = new Float32Array(n * 3);
    const col = new Float32Array(n * 3);
    const cSi = new THREE.Color(SI_RED);
    const cS = new THREE.Color('#ffd25a');
    const cFe = new THREE.Color('#b47cff');
    const cBlue = new THREE.Color('#6fb8ff');
    for (let i = 0; i < n; i++) {
      let d: Vec3 = [r() * 2 - 1, r() * 2 - 1, r() * 2 - 1];
      const l = Math.hypot(...d) || 1;
      d = [d[0] / l, d[1] / l, d[2] / l];
      let rad = 1.7 + 0.5 * r();
      let c = r() < 0.55 ? cSi : r() < 0.5 ? cS : cFe;
      if (i < 900) {
        // the silicon jet, upper left
        const k = r();
        d = [-0.93 + 0.12 * (r() - 0.5), 0.3 + 0.16 * (r() - 0.5), 0.1 * (r() - 0.5)];
        rad = 1.8 + 1.3 * k;
        c = cSi;
      } else if (i > n - 600) {
        rad = 2.35 + 0.1 * r();
        c = cBlue;
      }
      pos.set([d[0] * rad, d[1] * rad, d[2] * rad], i * 3);
      const k2 = 0.55 + 0.45 * r();
      col.set([c.r * k2, c.g * k2, c.b * k2], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return {geo: g, tex: glowTexture(1.6)};
  }, []);
  const cam = frameAt([0, 0, 0], 17 - 0.3 * lt, 0.2 + 0.04 * lt, 0.1, 0, 140);
  const grow = 1 + 0.03 * lt;
  const a = prog(lt, 0.2, 1.2);
  const tip = toScreen([-0.93 * 3.1 * grow, 0.3 * 3.1 * grow, 0], cam);
  return (
    <>
      <Stage cam={cam}>
        <StarField count={1400} radius={90} seed={810} size={0.5} />
        <group scale={grow}>
          <points geometry={geo}>
            <pointsMaterial map={tex} size={0.2} sizeAttenuation vertexColors transparent opacity={a} blending={THREE.AdditiveBlending} depthWrite={false} />
          </points>
        </group>
        <Glow size={6} color={SI_RED} opacity={0.22 * a} />
      </Stage>
      <Label text="silicon jet" x={Math.max(150, tip.x + 40)} y={tip.y - 70} color={SI_RED} from={6.0} size={38} now={lt} />
      <Pill text="Cassiopeia A, seen in X-rays" x={540} y={1420} color={SI_RED} from={1.4} size={34} now={lt} />
      <Pill text="NASA's Chandra X-ray Observatory" x={540} y={1500} color="#cfe0ff" from={2.2} size={32} now={lt} />
    </>
  );
};

// ---------------------------------------------------------------- new clouds, stars and planets
const NewWorlds: React.FC<{lt: number}> = ({lt}) => {
  const cam: Camera3D = {pos: [0, 2.4 - 0.2 * lt, 11.5 - 0.5 * lt], target: [0, -0.3, 0], fov: 38};
  const dust = useMemo(() => {
    const r = mulberry32(811);
    return Array.from({length: 480}, () => ({rad: 0.7 + 4.0 * Math.sqrt(r()), a: r() * Math.PI * 2, y: (r() - 0.5) * 0.18, si: r() < 0.25, s: 0.06 + 0.12 * r()}));
  }, []);
  const planets: [number, number, string, number][] = [
    [1.6, 1.4, '#c9b8a0', 0.11],
    [2.6, 0.9, '#e0b070', 0.15],
    [3.5, 0.65, '#3d8bff', 0.17],
  ];
  return (
    <Stage cam={cam}>
      <StarField count={1200} radius={90} seed={812} size={0.5} />
      <GlowStar pos={[0, -0.8, 0]} radius={0.35} colors={['#ffe08a', '#fff6cc', '#ffb030']} halo="#ffcf4a" haloSize={6} seed={2} spin={lt * 0.05} />
      {dust.map((d, i) => {
        const a = d.a + lt * (0.9 / Math.pow(d.rad, 1.5));
        return <Glow key={i} pos={[Math.cos(a) * d.rad, -0.8 + d.y, Math.sin(a) * d.rad]} size={d.si ? d.s * 1.5 : d.s} color={d.si ? SI : '#ffd8a8'} opacity={0.8 * (1 - 0.5 * prog(lt, 1.5, 3.4))} />;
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

// ---------------------------------------------------------------- Earth's crust
const Crust: React.FC<{lt: number}> = ({lt}) => {
  const cam = frameAt([0, 0, 0], 13 - 0.25 * lt, 0.5, 0.2, 0, 110);
  return (
    <>
      <Stage cam={cam}>
        <StarField count={1200} radius={90} seed={813} size={0.5} />
        <ambientLight intensity={0.35} />
        <directionalLight position={[5, 3, 6]} intensity={2.2} color="#ffffff" />
        <Earth radius={1.6} spin={0.4 + lt * 0.1} pos={[0, 0, 0]} />
        <Glow pos={[0, 0, -1]} size={5.5} color="#6fb8ff" opacity={0.25} />
      </Stage>
      <Tile z={14} x={540} y={1420} w={120} h={142} color={SI} alpha={prog(lt, 0.8, 1.1)} scale={eback(prog(lt, 0.8, 1.3))} glow={0.6} />
      <Pill text="about 28% of Earth's crust" x={540} y={1300} color={SI} from={1.2} size={36} now={lt} />
    </>
  );
};

// ---------------------------------------------------------------- sand -> quartz
const Sand: React.FC<{lt: number}> = ({lt}) => {
  const zoom = eio(prog(lt, 0.2, 2.0));
  const cam: Camera3D = {pos: [0, lerp(6.5, 3.6, zoom), lerp(11, 7.6, zoom)], target: [0, -0.9, 0], fov: 38};
  const grains = useMemo(() => {
    const r = mulberry32(814);
    const geo = new THREE.IcosahedronGeometry(0.075, 0);
    const mat = new THREE.MeshStandardMaterial({color: '#d9c49a', roughness: 0.9, flatShading: true});
    const n = 900;
    const mesh = new THREE.InstancedMesh(geo, mat, n);
    const m = new THREE.Matrix4();
    for (let i = 0; i < n; i++) {
      const s = 0.6 + 0.8 * r();
      m.compose(new THREE.Vector3((r() - 0.5) * 9, -1.6 + 0.15 * r(), (r() - 0.5) * 7), new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * 6, r() * 6, r() * 6)), new THREE.Vector3(s, s * (0.6 + 0.4 * r()), s));
      mesh.setMatrixAt(i, m);
    }
    return mesh;
  }, []);
  const q = eback(prog(lt, 1.0, 1.8));
  return (
    <>
      <Stage cam={cam}>
        <StarField count={800} radius={90} seed={815} size={0.45} opacity={0.5} />
        <ambientLight intensity={0.6} />
        <directionalLight position={[3, 6, 4]} intensity={2.4} color="#fff3e0" />
        <pointLight position={[-3, 1, 2]} intensity={60} color={SI} />
        <primitive object={grains} />
        {q > 0.01 ? <Quartz pos={[0, -0.9, 0.6]} rot={[0.15, lt * 0.5, 0.2]} scale={0.8 * q} color="#cfe8ff" /> : null}
        <Glow pos={[0, -0.2, 0.2]} size={3.5} color={SI} opacity={0.35 * q} />
      </Stage>
      <Pill text="quartz: silicon + oxygen" x={540} y={1490} color={SI} from={1.2} size={38} now={lt} />
    </>
  );
};

// ---------------------------------------------------------------- melt, purify, grow a crystal
const Ingot: React.FC<{lt: number}> = ({lt}) => {
  const cam = frameAt([0, 0.4, 0], 12.5, 0.4 + lt * 0.08, 0.18, 0, 130);
  const h = 3.0 * eio(prog(lt, 0.5, 3.6));
  const mat = useMemo(() => new THREE.MeshPhysicalMaterial({color: '#b8c2d6', roughness: 0.22, metalness: 0.8, clearcoat: 0.8}), []);
  return (
    <>
      <Stage cam={cam}>
        <StarField count={1000} radius={90} seed={816} size={0.5} />
        <ambientLight intensity={0.5} />
        <pointLight position={[4, 5, 6]} intensity={220} color="#ffffff" />
        <pointLight position={[0, -1.2, 0]} intensity={120} color="#ff9a4a" />
        <mesh position={[0, -1.35, 0]}>
          <cylinderGeometry args={[1.3, 1.1, 0.5, 64, 1, true]} />
          <meshStandardMaterial color="#5a6070" metalness={0.6} roughness={0.5} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, -1.15, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[1.25, 64]} />
          <meshBasicMaterial color="#ffb060" />
        </mesh>
        <Glow pos={[0, -1.1, 0]} size={4} color="#ff9a4a" opacity={0.7} />
        {h > 0.02 ? (
          <mesh material={mat} position={[0, -1.1 + h / 2, 0]}>
            <cylinderGeometry args={[0.62, 0.62, h, 64]} />
          </mesh>
        ) : null}
        <mesh position={[0, -1.1 + h + 0.6, 0]}>
          <cylinderGeometry args={[0.04, 0.04, 1.2, 12]} />
          <meshStandardMaterial color="#c8cfdc" metalness={0.9} roughness={0.2} />
        </mesh>
      </Stage>
      <Label text="molten silicon" x={540} y={1430} color="#ffb070" from={0.3} to={3.8} size={36} now={lt} />
      <Pill text="one huge, pure crystal" x={540} y={1500} color={SI} from={1.8} size={36} now={lt} />
    </>
  );
};

// ---------------------------------------------------------------- sliced into wafers, then chips
const WaferShot: React.FC<{lt: number}> = ({lt}) => {
  const cam: Camera3D = {pos: [0, 4.6 - 1.4 * eio(prog(lt, 1.2, 3.2)), 7.5 - 2.0 * eio(prog(lt, 1.2, 3.2))], target: [0, -0.9, 0], fov: 38};
  const chip = eback(prog(lt, 1.4, 2.2));
  return (
    <>
      <Stage cam={cam}>
        <StarField count={1000} radius={90} seed={817} size={0.5} />
        <ambientLight intensity={0.5} />
        <pointLight position={[3, 6, 4]} intensity={260} color="#ffffff" />
        <pointLight position={[-4, 2, -2]} intensity={120} color={SI} />
        <Wafer pos={[0, -1.3, 0]} rot={[0.05, lt * 0.15, 0]} scale={1.15} />
        {chip > 0.01 ? <Chip pos={[0.2, -0.75 + 0.3 * chip, 0.8]} rot={[0.2, 0.6, 0.05]} scale={0.45 * chip} glow={0.8} /> : null}
      </Stage>
      <Pill text="silicon wafer" x={540} y={1490} color={SI} from={0.2} to={1.8} size={36} now={lt} />
      <Pill text="one wafer, hundreds of chips" x={540} y={1490} color={SI} from={2.0} size={36} now={lt} />
    </>
  );
};

// ---------------------------------------------------------------- 2 s outro: small "Next" row (engagement rule 1)
const NextRow: React.FC<{lt: number; from: number}> = ({lt, from}) => {
  const a = prog(lt, from, from + 0.4);
  if (a <= 0) return null;
  return (
    <>
      <div style={{position: 'absolute', left: 206, top: 1392, width: 668, height: 152, borderRadius: 30, background: 'rgba(11,15,31,0.78)', border: `2px solid ${PHOS}66`, opacity: a}} />
      <Tile z={15} x={288} y={1468} w={110} h={130} color={PHOS} alpha={a} scale={0.9 + 0.1 * eback(prog(lt, from, from + 0.5))} glow={0.5} />
      <div style={{position: 'absolute', left: 370, top: 1418, opacity: a, fontFamily: FONT.family, textShadow: '0 3px 0 rgba(0,0,0,0.5)'}}>
        <div style={{fontSize: 50, fontWeight: FONT.xb, color: COLORS.white, lineHeight: 1.05}}>
          Next: <span style={{color: PHOS}}>phosphorus</span>
        </div>
        <div style={{fontSize: 32, fontWeight: FONT.xb, color: COLORS.green, marginTop: 6}}>@atomariumhq</div>
      </div>
    </>
  );
};

// ---------------------------------------------------------------- the episode
const TAG = 'HOW EVERY ELEMENT WAS BORN  ·  EP. 08';
const SL = 60.0;
const LOOP_LEN = ANIM_END - SL;

export const Ep08Silicon: React.FC = () => (
  <EpisodeFrame narration={N} tag={TAG} endFade={false}>
    <Scene st={0} en={4.85}>
      {(lt) => (
        <>
          <ChipShot t={lt} />
          <Caption text="Your phone's chip began in a *dying star.*" from={-0.9} to={2.53} y={430} size={96} now={lt} />
          <Caption text="So where does *silicon* come from?" from={2.53} to={4.45} y={430} size={92} now={lt} />
          <Pill text="Where does silicon come from?" x={540} y={1490} color={SI} from={-0.6} to={4.45} size={40} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={4.45} en={8.29}>
      {(lt) => (
        <>
          <GiantStar lt={lt} />
          <Caption text="It starts in a star at least *eight times* heavier than the Sun." from={0.1} to={3.44} y={400} size={80} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={7.89} en={16.18}>
      {(lt) => (
        <>
          <Onion lt={lt} burn={lt - 4.52} />
          <Caption text="For millions of years, its core fuses lighter elements, *layer by layer.*" from={0.1} to={4.52} y={390} size={74} now={lt} />
          <Caption text="In its final years, the core starts *burning oxygen.*" from={4.52} to={7.89} y={410} size={84} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={15.78} en={22.76}>
      {(lt) => (
        <>
          <OxygenFusion lt={lt} />
          <Caption text="Two *oxygen* nuclei smash together." from={0.1} to={2.47} y={420} size={92} now={lt} />
          <Caption text="They fuse into *silicon-28,* and throw off a helium nucleus." from={2.47} to={6.58} y={400} size={80} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={22.36} en={25.6}>
      {(lt) => (
        <>
          <Onion lt={lt} burn={9} tail />
          <Caption text="This stage lasts only *months to a few years.*" from={0.1} to={2.84} y={410} size={84} now={lt} />
          <Pill text="oxygen burning: months to years" x={540} y={1490} color={COLORS.amber} from={0.3} size={36} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={25.2} en={29.93}>
      {(lt) => (
        <>
          <Supernova lt={lt} />
          <Caption text="Then the core collapses, and a *supernova* blasts the silicon into space." from={0.1} to={4.33} y={390} size={74} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={29.53} en={32.31}>
      {(lt) => (
        <>
          <WhiteDwarfBoom lt={lt} />
          <Caption text="Exploding *white dwarfs* add some more." from={0.1} to={2.38} y={420} size={90} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={31.91} en={42.14}>
      {(lt) => (
        <>
          <CasA lt={lt} />
          <Caption text="How do we know?" from={0.05} to={1.26} y={430} size={100} now={lt} />
          <Caption text="X-ray telescopes map silicon in the *wreckage* of exploded stars." from={1.26} to={5.72} y={400} size={80} now={lt} />
          <Caption text="In Cassiopeia A, a *jet of silicon* is still racing outward." from={5.72} to={9.83} y={400} size={80} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={41.74} en={46.15}>
      {(lt) => (
        <>
          <NewWorlds lt={lt} />
          <Caption text="That silicon mixed into new clouds, new stars and *new planets.*" from={0.1} to={4.01} y={400} size={80} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={45.75} en={50.36}>
      {(lt) => (
        <>
          <Crust lt={lt} />
          <Caption text="On Earth, it's more than *a quarter* of the crust, locked in rock and sand." from={0.1} to={4.21} y={390} size={74} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={49.96} en={53.49}>
      {(lt) => (
        <>
          <Sand lt={lt} />
          <Caption text="Sand is mostly *quartz:* silicon and oxygen." from={0.1} to={3.13} y={420} size={88} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={53.09} en={57.34}>
      {(lt) => (
        <>
          <Ingot lt={lt} />
          <Caption text="We melt it, purify it, and grow giant *perfect crystals.*" from={0.1} to={3.85} y={400} size={80} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={56.94} en={60.4}>
      {(lt) => (
        <>
          <WaferShot lt={lt} />
          <Caption text="Sliced thin, they become the *chips* that run your phone." from={0.1} to={3.06} y={400} size={80} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={SL} en={1e9}>
      {(lt) => (
        <>
          <ChipShot t={lt - LOOP_LEN} />
          <Caption text="That's how your phone's chip began in a *dying star.*" from={0.1} to={99} y={420} size={86} now={lt} />
          <NextRow lt={lt} from={0.6} />
        </>
      )}
    </Scene>
  </EpisodeFrame>
);
