// Episode 14: How Beryllium Was Born. 3D, engagement rules incl. week 2 (40-50 s, a turn every 8-10 s).
// All times are ANIMATION time (lines.json bounds); EpisodeFrame maps them to the narrated video.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import narration from '../../../episodes/ep14-beryllium/narration.json';
import {EpisodeFrame, Scene} from '../components/Episode';
import {Caption, Label, Pill} from '../components/Text';
import {NextRow} from '../components/Scenes';
import {Stage, toScreen, type Camera3D} from '../components/three/Stage';
import {Earth, Glow, GlowStar, StarField} from '../components/three/Bodies';
import {glowTexture} from '../components/three/textures';
import {Balls, NucleusLights, type Ball} from '../components/Nucleus3D';
import {buildNucleus, mulberry32, rotate, type Vec3} from '../lib/nucleus';
import {eio, prog, type NarrationMap} from '../lib/timeline';
import {FONT} from '../lib/style';

const N = narration as unknown as NarrationMap;
const gemGeo = (() => {
  const w = 0.75, h = 1.0, c = 0.22;
  const sh = new THREE.Shape();
  sh.moveTo(-w + c, -h); sh.lineTo(w - c, -h); sh.lineTo(w, -h + c); sh.lineTo(w, h - c); sh.lineTo(w - c, h); sh.lineTo(-w + c, h); sh.lineTo(-w, h - c); sh.lineTo(-w, -h + c); sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, {depth: 0.3, bevelEnabled: true, bevelThickness: 0.28, bevelSize: 0.2, bevelSegments: 2, curveSegments: 1});
  g.center();
  return g;
})();
const gemEdges = new THREE.EdgesGeometry(gemGeo, 15);
export const EP14_TOTAL_FRAMES = Math.round(N.total * 30);
const ANIM_END = N.old[N.old.length - 1];

const BE = '#b8ff8a';
const EMERALD = '#1fd47a';
const CR = '#9fd0ff';
const NEON = '#ff6a4a';

// ---------------------------------------------------------------- opening shot: an emerald (beryl) crystal turning, sparkling
const Emerald: React.FC<{t: number}> = ({t}) => {
  const cam: Camera3D = {pos: [0, 0.6, 8.6 - 0.1 * t], target: [0, 0.35, 0], fov: 38};
  const sparks = useMemo(() => {
    const r = mulberry32(1401);
    return Array.from({length: 14}, () => ({a: r() * Math.PI * 2, y: (r() - 0.5) * 2.0, w: 1.5 + 2 * r(), ph: r() * 6.28}));
  }, []);
  const spin = 0.35 * t;
  return (
    <Stage cam={cam}>
      <StarField count={1200} radius={90} seed={1402} size={0.5} />
      <ambientLight intensity={0.4} />
      <directionalLight position={[4, 5, 6]} intensity={2.6} color="#ffffff" />
      <pointLight position={[-3, -1, 3]} intensity={40} color="#7dffc0" />
      <group position={[0, -0.35, 0]} rotation={[0.45 + 0.1 * Math.sin(t * 0.5), spin, 0.15]} scale={0.62}>
        <mesh geometry={gemGeo}>
          <meshPhysicalMaterial color={EMERALD} roughness={0.05} metalness={0.1} clearcoat={1} clearcoatRoughness={0.03} transparent opacity={0.9} emissive="#0b7a40" emissiveIntensity={0.55} flatShading />
        </mesh>
        <lineSegments geometry={gemEdges}>
          <lineBasicMaterial color="#d8ffe8" transparent opacity={0.55} />
        </lineSegments>
      </group>
      {sparks.map((s, i) => {
        const a = s.a + spin;
        const f = Math.pow(Math.max(0, Math.sin(t * s.w + s.ph)), 10);
        return <Glow key={i} pos={[0.5 * Math.cos(a), -0.35 + s.y * 0.32, 0.32 * Math.sin(a)]} size={0.2 + 0.4 * f} color="#e8fff2" opacity={f} depthTest={false} />;
      })}
      <Glow pos={[0, -0.35, -1]} size={3.6} color={EMERALD} opacity={0.45} />
    </Stage>
  );
};

// ---------------------------------------------------------------- stars burn beryllium
const StarBurn: React.FC<{lt: number}> = ({lt}) => {
  const cam: Camera3D = {pos: [0, 0.2, 11 - 0.2 * lt], target: [0, -0.3, 0], fov: 36};
  const atoms = useMemo(() => {
    const r = mulberry32(1410);
    return Array.from({length: 16}, (_, i) => ({a: r() * Math.PI * 2, y: (r() - 0.5) * 2.4, t0: 0.4 + i * 0.16}));
  }, []);
  return (
    <>
      <Stage cam={cam}>
        <StarField count={1200} radius={90} seed={1411} size={0.5} />
        <GlowStar radius={1.3} colors={['#ffc070', '#fff1c8', '#ff8a3a']} rim="#ffb070" halo="#ff9a4a" haloSize={3.6} intensity={1.0} spin={lt * 0.03} seed={14} />
        {atoms.map((a, i) => {
          const age = lt - a.t0;
          if (age < 0 || age > 1.6) return null;
          const u = eio(Math.min(1, age / 1.2));
          const rr = 3.4 - 2.1 * u;
          const burn = prog(age, 1.2, 1.6);
          return (
            <React.Fragment key={i}>
              {burn < 0.05 ? <Glow pos={[rr * Math.cos(a.a), a.y * (1 - 0.6 * u), rr * Math.sin(a.a) * 0.5 + 1.2]} size={0.3} color={BE} opacity={0.95} depthTest={false} /> : null}
              {burn > 0 ? <Glow pos={[1.3 * Math.cos(a.a), a.y * 0.4, 1.3 * Math.sin(a.a) * 0.5 + 1.2]} size={0.9 * (1 - burn)} color="#fff1c8" opacity={1 - burn} depthTest={false} /> : null}
            </React.Fragment>
          );
        })}
      </Stage>
      <Pill text="stars destroy beryllium at a few million degrees" x={540} y={1490} color="#ffbf47" from={0.8} size={32} now={lt} />
    </>
  );
};

// ---------------------------------------------------------------- interstellar gas and a cosmic ray hitting carbon-12
const useNebula = (seed: number) =>
  useMemo(() => {
    const r = mulberry32(seed);
    const n = 1600;
    const pos = new Float32Array(n * 3);
    const col = new Float32Array(n * 3);
    const cs = [new THREE.Color('#6a7cff'), new THREE.Color('#c86aff'), new THREE.Color('#ff7aa8')];
    for (let i = 0; i < n; i++) {
      const g = () => (r() + r() + r() - 1.5) / 1.5;
      pos.set([g() * 9, g() * 4, -4 + g() * 4], i * 3);
      const c = cs[i % 3].clone().multiplyScalar(0.05 + 0.12 * r());
      col.set([c.r, c.g, c.b], i * 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return {geo, tex: glowTexture(1.4)};
  }, [seed]);

const HIT = 5.0;
const Spallation: React.FC<{lt: number}> = ({lt}) => {
  const {geo, tex} = useNebula(1420);
  const c12 = useMemo(() => buildNucleus(6, 6, 1421), []);
  const be9 = useMemo(() => buildNucleus(4, 5, 1422), []);
  const cam: Camera3D = {pos: [0, 0.3, 15 - 0.4 * prog(lt, 2.0, HIT)], target: [0, -0.2, 0], fov: 34};
  const age = lt - HIT;
  const spin = lt * 0.5;
  const balls: Ball[] = [];
  if (age < 0) {
    c12.forEach((n) => balls.push({p: rotate(n.p, spin, 0.3), proton: n.proton}));
  } else {
    const fly = 1 - Math.exp(-1.6 * age);
    be9.forEach((n) => {
      const q = rotate(n.p, spin, 0.3);
      balls.push({p: [q[0] - 0.8 * fly, q[1] - 0.3 * fly, q[2]], proton: n.proton});
    });
    const frag: [Vec3, boolean][] = [[[2.6, 1.6, 0.5], true], [[3.0, -1.2, 0.3], false], [[1.2, 2.6, -0.4], true]];
    frag.forEach(([d, p]) => balls.push({p: [d[0] * 2.2 * fly, d[1] * 2.2 * fly, d[2] * 2.2 * fly], proton: p}));
  }
  // the cosmic ray: a proton streaking in from the left
  const u = prog(lt, HIT - 1.0, HIT);
  const ray: Vec3 = [-14 + 13.2 * u, 3.2 - 3.0 * u, 0.6];
  const streaks = Array.from({length: 4}, (_, k) => {
    const ph = ((lt * 0.7 + k * 0.27) % 1);
    return {p: [-12 + 24 * ph, 4.5 - 2.2 * k + 1.5 * ph, -3] as Vec3, a: Math.sin(ph * Math.PI)};
  });
  const sp = toScreen([-0.8, -0.3, 0], cam);
  const cs = toScreen([0, 0, 0], cam);
  return (
    <>
      <Stage cam={cam}>
        <StarField count={1300} radius={90} seed={1423} size={0.5} />
        <points geometry={geo}>
          <pointsMaterial map={tex} size={0.9} sizeAttenuation vertexColors transparent blending={THREE.AdditiveBlending} depthWrite={false} />
        </points>
        {streaks.map((s, k) => (
          <React.Fragment key={k}>
            {Array.from({length: 10}, (_, j) => (
              <Glow key={j} pos={[s.p[0] - j * 0.25, s.p[1] - j * 0.06, s.p[2]]} size={0.25 * (1 - j / 10)} color={CR} opacity={0.6 * s.a * (1 - j / 10)} />
            ))}
          </React.Fragment>
        ))}
        <NucleusLights rim={age > 0 ? BE : CR} />
        <Balls balls={balls} />
        {u > 0 && u < 1 ? (
          <>
            <mesh position={ray}>
              <sphereGeometry args={[0.2, 32, 24]} />
              <meshBasicMaterial color="#ffffff" />
            </mesh>
            {Array.from({length: 12}, (_, j) => (
              <Glow key={j} pos={[ray[0] - j * 0.45, ray[1] + j * 0.1, ray[2]]} size={0.9 * (1 - j / 12)} color={CR} opacity={1 - j / 12} depthTest={false} />
            ))}
          </>
        ) : null}
        {age > 0 && age < 0.6 ? <Glow size={7 * (1 - age / 0.6)} color="#ffffff" opacity={1 - age / 0.6} depthTest={false} /> : null}
        {age > 0.3 ? <Glow pos={[-0.8, -0.3, -0.5]} size={3.2} color={BE} opacity={0.45} /> : null}
      </Stage>
      <Label text="carbon-12" x={cs.x} y={cs.y + 210} color="#dfe6f5" from={2.6} to={HIT} size={40} now={lt} />
      <Label text="cosmic ray" x={360} y={560 + 180} color={CR} from={HIT - 0.9} to={HIT + 0.2} size={36} now={lt} />
      <Label text="beryllium-9" x={sp.x} y={sp.y + 200} color={BE} from={HIT + 0.5} size={46} now={lt} />
      <Pill text="interstellar gas" x={540} y={1490} color="#c8a8ff" from={0.4} to={2.4} size={36} now={lt} />
      <Pill text="cosmic rays: mostly protons, near light speed" x={540} y={1490} color={CR} from={2.6} to={HIT + 2.4} size={32} now={lt} />
      <Pill text="spallation: chipped out of bigger atoms" x={540} y={1490} color={BE} from={HIT + 2.6} size={34} now={lt} />
    </>
  );
};

// ---------------------------------------------------------------- how we know: cosmic rays are a million times richer in it
const RichScene: React.FC<{lt: number}> = ({lt}) => {
  const cam: Camera3D = {pos: [0, 0.4, 10], target: [0, 0.6, 0], fov: 38};
  const rays = useMemo(() => {
    const r = mulberry32(1430);
    return Array.from({length: 14}, () => ({x: (r() - 0.5) * 7, ph: r(), z: (r() - 0.5) * 2}));
  }, []);
  const bar = eio(prog(lt, 2.0, 3.2));
  return (
    <>
      <Stage cam={cam}>
        <StarField count={1200} radius={90} seed={1431} size={0.5} />
        <ambientLight intensity={0.35} />
        <directionalLight position={[5, 3, 6]} intensity={2.2} color="#ffffff" />
        <Earth radius={1.0} spin={0.6 + lt * 0.08} pos={[0, -1.9, 0]} />
        <Glow pos={[0, -1.9, -1]} size={3.6} color="#6fb8ff" opacity={0.3} />
        {rays.map((r, i) => {
          const u = (lt * 0.6 + r.ph) % 1;
          const p: Vec3 = [r.x * (1 - u) + 0, 5 - 6.2 * u, r.z];
          const be = u > 0.45;
          return (
            <React.Fragment key={i}>
              {Array.from({length: 8}, (_, j) => (
                <Glow key={j} pos={[p[0] + j * r.x * 0.03, p[1] + j * 0.22, p[2]]} size={0.28 * (1 - j / 8)} color={CR} opacity={0.8 * (1 - j / 8) * (1 - prog(u, 0.85, 1))} />
              ))}
              {be ? <Glow pos={[p[0] + 0.15, p[1] + 0.3, p[2]]} size={0.22} color={BE} opacity={0.9 * (1 - prog(u, 0.85, 1))} depthTest={false} /> : null}
            </React.Fragment>
          );
        })}
      </Stage>
      <div style={{position: 'absolute', left: 120, top: 1110, width: 840, fontFamily: FONT.family, fontWeight: FONT.xb, opacity: prog(lt, 1.6, 2.0)}}>
        <div style={{fontSize: 30, color: '#dfe6f5', marginBottom: 8}}>beryllium (and lithium, boron), relative share</div>
        <div style={{display: 'flex', alignItems: 'center', marginBottom: 14}}>
          <div style={{width: 230, fontSize: 30, color: '#ffd27a'}}>solar system</div>
          <div style={{height: 26, width: 6, background: '#ffd27a', borderRadius: 4}} />
        </div>
        <div style={{display: 'flex', alignItems: 'center'}}>
          <div style={{width: 230, fontSize: 30, color: CR}}>cosmic rays</div>
          <div style={{height: 26, width: 6 + 580 * bar, background: `linear-gradient(90deg, ${CR}, ${BE})`, borderRadius: 4, boxShadow: `0 0 18px ${BE}88`}} />
        </div>
      </div>
      <Label text="about 1,000,000x" x={760} y={1300} color={BE} from={3.2} size={44} now={lt} />
      <Pill text="made in flight, on the way here" x={540} y={1490} color={BE} from={6.2} size={36} now={lt} />
    </>
  );
};

// ---------------------------------------------------------------- beryllium-10 in the air, snowed into the ice
const IceScene: React.FC<{lt: number}> = ({lt}) => {
  const cam: Camera3D = {pos: [0, 0.3, 10.5 - 0.15 * lt], target: [0, 0.2, 0], fov: 38};
  const flakes = useMemo(() => {
    const r = mulberry32(1440);
    return Array.from({length: 40}, () => ({x: (r() - 0.5) * 6, ph: r(), w: 0.6 + r(), be: r() < 0.35}));
  }, []);
  const specks = useMemo(() => {
    const r = mulberry32(1441);
    return Array.from({length: 40}, () => ({y: -3.4 + 2.8 * r(), a: r() * Math.PI * 2, rr: 0.2 + 0.4 * r()}));
  }, []);
  const snow = prog(lt, 4.4, 5.0);
  return (
    <>
      <Stage cam={cam}>
        <StarField count={700} radius={90} seed={1442} size={0.4} />
        <ambientLight intensity={0.55} />
        <directionalLight position={[3, 5, 6]} intensity={2.0} color="#ffffff" />
        {[0, 1, 2].map((k) => {
          const ph = ((lt * 0.5 + k * 0.33) % 1);
          const x0 = -3 + k * 3;
          return Array.from({length: 7}, (_, j) => {
            const a = (j - 3) * 0.22;
            const d = 3.2 * ph;
            return <Glow key={`${k}-${j}`} pos={[x0 + Math.sin(a) * d, 4.2 - Math.cos(a) * d, -1]} size={0.18} color={j === 3 ? BE : CR} opacity={0.85 * (1 - ph)} depthTest={false} />;
          });
        })}
        {flakes.map((f, i) => {
          const u = (lt * 0.25 * f.w + f.ph) % 1;
          const y = 2.6 - 4.6 * u;
          if (y < -0.6 && Math.abs(f.x) < 0.8) return null;
          return <Glow key={i} pos={[f.x + 0.2 * Math.sin(lt * f.w + i), y, 0.8]} size={f.be ? 0.2 : 0.14} color={f.be ? BE : '#eef6ff'} opacity={(f.be ? 0.95 : 0.6) * (0.3 + 0.7 * snow)} />;
        })}
        <mesh position={[0, -2.0, 0]}>
          <cylinderGeometry args={[0.75, 0.75, 3.0, 64]} />
          <meshPhysicalMaterial color="#dff1ff" transparent opacity={0.55} roughness={0.15} />
        </mesh>
        {Array.from({length: 9}, (_, k) => (
          <mesh key={k} position={[0, -3.35 + k * 0.33, 0]}>
            <cylinderGeometry args={[0.76, 0.76, 0.02, 64]} />
            <meshBasicMaterial color="#9fc8ee" transparent opacity={0.5} />
          </mesh>
        ))}
        {specks.map((s, i) => (
          <Glow key={i} pos={[s.rr * Math.cos(s.a), s.y, s.rr * Math.sin(s.a) + 0.5]} size={0.12} color={BE} opacity={0.9 * prog(lt, 4.6 + i * 0.02, 5.0 + i * 0.02)} depthTest={false} />
        ))}
        <Glow pos={[0, -3.4, -0.5]} size={5} color="#cfe6ff" opacity={0.25} />
      </Stage>
      <Label text="beryllium-10" x={820} y={700} color={BE} from={1.2} size={36} now={lt} />
      <Label text="ice core layers" x={820} y={1250} color="#cfe6ff" from={4.8} size={34} now={lt} />
      <Pill text="cosmic rays split nitrogen and oxygen in the air" x={540} y={1490} color={CR} from={0.8} to={4.5} size={30} now={lt} />
      <Pill text="a record of the Sun's activity in the ice" x={540} y={1490} color={BE} from={4.9} size={34} now={lt} />
    </>
  );
};

// ---------------------------------------------------------------- Webb's 18 gold-coated beryllium mirror segments
const HEX: [number, number][] = (() => {
  const out: [number, number][] = [];
  for (let q = -2; q <= 2; q++) for (let r = -2; r <= 2; r++) {
    const s = -q - r;
    const d = Math.max(Math.abs(q), Math.abs(r), Math.abs(s));
    if (d >= 1 && d <= 2) out.push([q, r]);
  }
  return out;
})();
const WebbScene: React.FC<{lt: number}> = ({lt}) => {
  const cam: Camera3D = {pos: [1.2 * Math.sin(lt * 0.15), 0.4, 19 - 0.3 * lt], target: [0, 0.6, 0], fov: 38};
  const R = 0.62;
  return (
    <>
      <Stage cam={cam}>
        <StarField count={1300} radius={90} seed={1450} size={0.5} />
        <ambientLight intensity={0.35} />
        <directionalLight position={[3, 4, 7]} intensity={3.0} color="#fff6e0" />
        <pointLight position={[-4, -2, 5]} intensity={40} color="#9fd0ff" />
        <group position={[0, -0.4, 0]} rotation={[0.25, -0.35 + 0.08 * lt, 0]}>
          {HEX.map(([q, r], i) => {
            const x = Math.sqrt(3) * R * (q + r / 2);
            const y = 1.5 * R * r;
            const pop = prog(lt, 0.2 + i * 0.05, 0.5 + i * 0.05);
            return (
              <mesh key={i} position={[x, y, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[pop, 1, pop]}>
                <cylinderGeometry args={[R * 0.95, R * 0.95, 0.08, 6]} />
                <meshStandardMaterial color="#e0ac40" metalness={0.55} roughness={0.28} emissive="#4a3000" emissiveIntensity={0.5} />
              </mesh>
            );
          })}
        </group>
        <Glow pos={[0, -0.4, -1]} size={6} color="#ffd27a" opacity={0.25} />
      </Stage>
      <Label text="James Webb Space Telescope" x={540} y={1405} color="#ffd27a" from={0.6} size={36} now={lt} />
      <Pill text="18 beryllium segments, coated in gold" x={540} y={1490} color="#ffd27a" from={1.0} size={34} now={lt} />
    </>
  );
};

// ---------------------------------------------------------------- the episode
const TAG = 'HOW EVERY ELEMENT WAS BORN  ·  EP. 14';
const SL = 40.67;
const LOOP_LEN = ANIM_END - SL;

export const Ep14Beryllium: React.FC = () => (
  <EpisodeFrame narration={N} tag={TAG} endFade={false}>
    <Scene st={0} en={5.75}>
      {(lt) => (
        <>
          <Emerald t={lt} />
          <Caption text="Your emeralds contain atoms *smashed out in space.*" from={-0.9} to={3.06} y={430} size={96} now={lt} />
          <Caption text="*Beryllium.* So where does it come from?" from={3.06} to={5.35} y={430} size={92} now={lt} />
          <Pill text="Where does beryllium come from?" x={540} y={1560} color={BE} from={-0.6} to={5.35} size={38} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={5.35} en={9.01}>
      {(lt) => (
        <>
          <StarBurn lt={lt} />
          <Caption text="The Big Bang made almost none. And *stars burn it up.*" from={0.1} to={3.26} y={400} size={82} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={8.61} en={20.56}>
      {(lt) => (
        <>
          <Spallation lt={lt} />
          <Caption text="Instead, it's made *between the stars.*" from={0.1} to={2.46} y={430} size={92} now={lt} />
          <Caption text="*Cosmic rays,* atoms flying at nearly the speed of light, slam into carbon and oxygen." from={2.46} to={8.05} y={380} size={72} now={lt} />
          <Caption text="The impact chips off fragments. Some of them are *beryllium.*" from={8.05} to={11.55} y={400} size={80} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={20.16} en={28.4}>
      {(lt) => (
        <>
          <RichScene lt={lt} />
          <Caption text="How do we know? Cosmic rays reaching Earth are about *a million times richer* in it than the solar system." from={0.1} to={6.1} y={370} size={68} now={lt} />
          <Caption text="They made it *on the way here.*" from={6.1} to={7.84} y={430} size={96} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={28.0} en={37.14}>
      {(lt) => (
        <>
          <IceScene lt={lt} />
          <Caption text="And it's happening *above you right now.* Cosmic rays make beryllium-10 in our air." from={0.1} to={4.72} y={380} size={74} now={lt} />
          <Caption text="Snow carries it into the ice, where it *records the Sun's activity.*" from={4.72} to={8.74} y={390} size={78} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={36.74} en={41.07}>
      {(lt) => (
        <>
          <WebbScene lt={lt} />
          <Caption text="It's light and strong, so the *Webb telescope's mirrors* are made of it." from={0.1} to={3.93} y={390} size={78} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={SL} en={1e9}>
      {(lt) => (
        <>
          <Emerald t={lt - LOOP_LEN} />
          <Caption text="So your emeralds contain atoms *smashed out in space.*" from={0.1} to={1e9} y={430} size={96} now={lt} />
          <NextRow lt={lt} from={0.6} z={10} name="neon" color={NEON} />
        </>
      )}
    </Scene>
  </EpisodeFrame>
);
