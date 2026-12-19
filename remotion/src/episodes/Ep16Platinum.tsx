// Episode 16: How Platinum Was Born. 3D, engagement rules incl. week 2 (40-50 s, a turn every 8-10 s).
// All times are ANIMATION time (lines.json bounds); EpisodeFrame maps them to the narrated video.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import narration from '../../../episodes/ep16-platinum/narration.json';
import {EpisodeFrame, Scene} from '../components/Episode';
import {Caption, Label, Pill} from '../components/Text';
import {NextRow} from '../components/Scenes';
import {Stage, toScreen, type Camera3D} from '../components/three/Stage';
import {Earth, Glow, StarField} from '../components/three/Bodies';
import {mulberry32, type Vec3} from '../lib/nucleus';
import {eio, prog, type NarrationMap} from '../lib/timeline';
import {FONT} from '../lib/style';
import {MergerScene} from './Ep11Uranium';
import {Meteorite} from './Ep12Lead';

const N = narration as unknown as NarrationMap;
export const EP16_TOTAL_FRAMES = Math.round(N.total * 30);
const ANIM_END = N.old[N.old.length - 1];

const PT = '#d9dde6';
const PT_HI = '#f4f7ff';
const NITRO = '#7fb2ff';
const MOLTEN = '#ff7a2a';

// ---------------------------------------------------------------- a catalytic converter: honeycomb coated with platinum
const CELLS: [number, number][] = (() => {
  const out: [number, number][] = [];
  const s = 0.16;
  for (let r = -9; r <= 9; r++) for (let q = -9; q <= 9; q++) {
    const y = Math.sqrt(3) * s * (q + r / 2);
    const z = 1.5 * s * r;
    if (y * y + z * z < 1.08 * 1.08) out.push([y, z]);
  }
  return out;
})();
const cellGeo = new THREE.CylinderGeometry(0.15, 0.15, 0.02, 6, 1, true);
const Converter: React.FC<{t: number}> = ({t}) => {
  const cam: Camera3D = {pos: [5.0, 1.8, 10.6 - 0.08 * t], target: [0.2, 0.6, 0], fov: 38};
  const puffs = useMemo(() => {
    const r = mulberry32(1601);
    return Array.from({length: 70}, () => ({ph: r(), y: (r() - 0.5) * 1.6, z: (r() - 0.5) * 1.6, s: 0.7 + 0.6 * r()}));
  }, []);
  const sparks = useMemo(() => {
    const r = mulberry32(1602);
    return Array.from({length: 14}, () => ({c: Math.floor(r() * CELLS.length), w: 1.5 + 2 * r(), ph: r() * 6.28}));
  }, []);
  return (
    <Stage cam={cam}>
      <StarField count={1200} radius={90} seed={1603} size={0.5} />
      <ambientLight intensity={0.45} />
      <directionalLight position={[5, 4, 6]} intensity={2.4} color="#ffffff" />
      <pointLight position={[3, -1, 3]} intensity={30} color="#9fd0ff" />
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[1.18, 1.18, 3.0, 64, 1, true]} />
        <meshStandardMaterial color="#8a919c" metalness={0.8} roughness={0.35} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[1.5, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[1.1, 1.1, 0.04, 64]} />
        <meshStandardMaterial color="#3a3f48" metalness={0.5} roughness={0.5} />
      </mesh>
      {CELLS.map(([y, z], i) => (
        <mesh key={i} geometry={cellGeo} position={[1.53, y, z]} rotation={[0, 0, Math.PI / 2]}>
          <meshStandardMaterial color={PT} metalness={0.7} roughness={0.25} emissive="#5a6070" emissiveIntensity={0.4} side={THREE.DoubleSide} />
        </mesh>
      ))}
      {sparks.map((s, i) => {
        const [y, z] = CELLS[s.c];
        const f = Math.pow(Math.max(0, Math.sin(t * s.w + s.ph)), 8);
        return <Glow key={i} pos={[1.6, y, z]} size={0.12 + 0.3 * f} color={PT_HI} opacity={f} depthTest={false} />;
      })}
      {puffs.map((p, i) => {
        const u = (t * 0.45 + p.ph) % 1;
        const x = -4.2 + 8.6 * u;
        if (x > -1.6 && x < 1.55) return null;
        const clean = x > 1.5;
        const fade = clean ? 1 - prog(x, 2.5, 4.4) : prog(x, -4.2, -3.2);
        return <Glow key={i} pos={[x, p.y * (clean ? 1.1 : 0.8), p.z]} size={(clean ? 0.22 : 0.4) * p.s} color={clean ? '#bfe6ff' : '#8a7f72'} opacity={(clean ? 0.6 : 0.45) * fade} />;
      })}
      <Glow pos={[1.6, 0, 0]} size={3.2} color={PT_HI} opacity={0.22} depthTest={false} />
    </Stage>
  );
};

// ---------------------------------------------------------------- young molten Earth: iron and platinum sink to the core
const MoltenEarth: React.FC<{lt: number; meltAt: number; shellAt: number}> = ({lt, meltAt, shellAt}) => {
  const cam: Camera3D = {pos: [0, 0.3, 9.6 - 0.12 * lt], target: [0, 0.4, 0], fov: 38};
  const drops = useMemo(() => {
    const r = mulberry32(1610);
    return Array.from({length: 60}, () => {
      const u = r() * 2 - 1;
      const a = r() * Math.PI * 2;
      const s = Math.sqrt(1 - u * u);
      return {d: [s * Math.cos(a), u, s * Math.sin(a)] as Vec3, r0: 0.7 + 0.6 * r(), t0: r() * 2.6};
    });
  }, []);
  const melt = eio(prog(lt, meltAt, meltAt + 0.8));
  const reveal = eio(prog(lt, meltAt + 0.85, meltAt + 1.6));
  const core = eio(prog(lt, meltAt + 0.6, meltAt + 3.6));
  const shell = eio(prog(lt, shellAt, shellAt + 0.9));
  const R = 1.4;
  return (
    <>
      <Stage cam={cam}>
        <StarField count={1200} radius={90} seed={1611} size={0.5} />
        <ambientLight intensity={0.35} />
        <directionalLight position={[5, 3, 6]} intensity={2.2} color="#ffffff" />
        {melt < 0.99 ? <Earth radius={R} spin={0.6 + lt * 0.07} pos={[0, -0.6, 0]} /> : null}
        {melt > 0.01 ? (
          <group position={[0, -0.6, 0]}>
            <mesh>
              <sphereGeometry args={[R * 1.005, 96, 64]} />
              <meshStandardMaterial color={MOLTEN} emissive="#ff4a10" emissiveIntensity={0.9} transparent opacity={0.97 * melt - 0.52 * reveal} roughness={0.6} depthWrite={false} />
            </mesh>
            <mesh scale={0.08 + 0.47 * core}>
              <sphereGeometry args={[R, 64, 48]} />
              <meshStandardMaterial color={PT} metalness={0.85} roughness={0.2} emissive="#6a7080" emissiveIntensity={0.5} />
            </mesh>
            {drops.map((d, i) => {
              const age = lt - meltAt - 0.3 - d.t0;
              if (age < 0 || age > 1.6) return null;
              const rr = R * d.r0 * (1 - eio(age / 1.6)) + R * 0.5 * core * eio(age / 1.6);
              return <Glow key={i} pos={[d.d[0] * rr, d.d[1] * rr, d.d[2] * rr]} size={0.16} color={PT_HI} opacity={0.95} depthTest={false} />;
            })}
            <Glow size={R * 2.6} color={MOLTEN} opacity={0.35 * melt} />
            {shell > 0.01 ? (
              <mesh>
                <sphereGeometry args={[R * 1.04, 96, 64]} />
                <meshStandardMaterial color={PT} metalness={0.9} roughness={0.15} transparent opacity={0.55 * shell} depthWrite={false} />
              </mesh>
            ) : null}
          </group>
        ) : null}
      </Stage>
      <Pill text="platinum near the surface: almost none" x={540} y={1490} color={PT} from={0.6} to={meltAt - 0.1} size={34} now={lt} />
      <Label text="iron core" x={540} y={1300} color={PT_HI} from={meltAt + 2.2} to={shellAt} size={40} now={lt} />
      <Pill text="it sank with iron into the core" x={540} y={1490} color={MOLTEN} from={meltAt + 0.5} to={shellAt - 0.1} size={36} now={lt} />
      <Pill text="enough to coat Earth 4 m deep (not to scale)" x={540} y={1490} color={PT} from={shellAt + 0.2} size={32} now={lt} />
    </>
  );
};

// ---------------------------------------------------------------- meteorites shower the young Earth
const Shower: React.FC<{lt: number}> = ({lt}) => {
  const cam: Camera3D = {pos: [0, 0.3, 9.6], target: [0, 0.4, 0], fov: 38};
  const rocks = useMemo(() => {
    const r = mulberry32(1620);
    return Array.from({length: 9}, (_, i) => {
      const a = -0.4 + r() * 0.8 + (i % 2 ? Math.PI : 0) * 0.35;
      return {from: [-3.5 + 7 * r(), 3.4 + 1.2 * r(), 1.5 * r()] as Vec3, hit: [Math.sin(a) * 1.3, -0.6 + Math.cos(a) * 1.3 * 0.9, 0.5] as Vec3, t0: 0.1 + i * 0.32};
    });
  }, []);
  return (
    <>
      <Stage cam={cam}>
        <StarField count={1200} radius={90} seed={1621} size={0.5} />
        <ambientLight intensity={0.35} />
        <directionalLight position={[5, 3, 6]} intensity={2.2} color="#ffffff" />
        <mesh position={[0, -0.6, 0]} rotation={[0.3, lt * 0.06, 0]}>
          <sphereGeometry args={[1.4, 96, 64]} />
          <meshStandardMaterial color="#6a4a3a" roughness={0.8} emissive="#3a1206" emissiveIntensity={0.6} />
        </mesh>
        <Glow pos={[0, -0.6, -1]} size={4} color={MOLTEN} opacity={0.3} />
        {rocks.map((k, i) => {
          const u = prog(lt, k.t0, k.t0 + 0.6);
          const age = lt - k.t0 - 0.6;
          const p: Vec3 = [k.from[0] + (k.hit[0] - k.from[0]) * u, k.from[1] + (k.hit[1] - k.from[1]) * u, k.from[2] + (k.hit[2] - k.from[2]) * u];
          return (
            <React.Fragment key={i}>
              {u > 0 && u < 1 ? (
                <>
                  <Meteorite pos={p} rot={[lt * 2, lt * 3, 0]} scale={0.14} />
                  {Array.from({length: 8}, (_, j) => (
                    <Glow key={j} pos={[p[0] - (k.hit[0] - k.from[0]) * 0.03 * j, p[1] - (k.hit[1] - k.from[1]) * 0.03 * j, p[2]]} size={0.3 * (1 - j / 8)} color="#ffcf8a" opacity={0.8 * (1 - j / 8)} />
                  ))}
                </>
              ) : null}
              {age > 0 && age < 1.2 ? <Glow pos={k.hit} size={0.9 * (1 - age / 1.2) + 0.2} color={PT_HI} opacity={1 - age / 1.2} depthTest={false} /> : null}
            </React.Fragment>
          );
        })}
      </Stage>
      <Pill text="a late shower of meteorites" x={540} y={1490} color={PT} from={0.6} size={36} now={lt} />
    </>
  );
};

// ---------------------------------------------------------------- Isua rocks: a different tungsten fingerprint
const RockGeoScale: React.FC<{pos: Vec3; tint: string; rot: number}> = ({pos, tint, rot}) => (
  <group position={pos} rotation={[0.2, rot, 0]}>
    <Meteorite scale={0.45} />
    <mesh scale={0.47}>
      <sphereGeometry args={[1, 32, 24]} />
      <meshBasicMaterial color={tint} transparent opacity={0.08} />
    </mesh>
  </group>
);
const IsuaScene: React.FC<{lt: number}> = ({lt}) => {
  const cam: Camera3D = {pos: [0, 0.4, 9], target: [0, -0.6, 0], fov: 38};
  const a = toScreen([-1.0, -0.4, 0], cam);
  const b = toScreen([1.0, -0.4, 0], cam);
  const bars = eio(prog(lt, 2.0, 3.0));
  return (
    <>
      <Stage cam={cam}>
        <StarField count={1200} radius={90} seed={1630} size={0.5} />
        <ambientLight intensity={0.4} />
        <directionalLight position={[4, 5, 6]} intensity={2.4} color="#fff2e0" />
        <RockGeoScale pos={[-1.0, -0.4, 0]} tint="#9fd0ff" rot={lt * 0.3} />
        <RockGeoScale pos={[1.0, -0.4, 0]} tint="#ffd27a" rot={-lt * 0.3} />
      </Stage>
      <Label text="Isua, Greenland" x={a.x} y={a.y + 130} color="#9fd0ff" from={0.4} size={34} now={lt} />
      <Label text="3.8 billion years old" x={a.x} y={a.y + 172} color="#9fd0ff" from={0.6} size={28} now={lt} />
      <Label text="younger rocks" x={b.x} y={b.y + 130} color="#ffd27a" from={0.8} size={34} now={lt} />
      <div style={{position: 'absolute', left: 130, top: 1300, width: 820, fontFamily: FONT.family, fontWeight: FONT.xb, opacity: prog(lt, 1.6, 2.0)}}>
        <div style={{fontSize: 28, color: '#dfe6f5', marginBottom: 10}}>tungsten-182 (tiny excess)</div>
        {[['Isua', '#9fd0ff', 1], ['younger', '#ffd27a', 0.0]].map(([nm, c, v], i) => (
          <div key={i} style={{display: 'flex', alignItems: 'center', marginBottom: 10}}>
            <div style={{width: 160, fontSize: 28, color: c as string}}>{nm}</div>
            <div style={{height: 22, width: 8 + 420 * (v as number) * bars, background: c as string, borderRadius: 4}} />
          </div>
        ))}
      </div>
      <Pill text="+13 parts per million: before the meteorites" x={540} y={1490} color="#9fd0ff" from={3.0} size={30} now={lt} />
    </>
  );
};

// ---------------------------------------------------------------- the episode
const TAG = 'HOW EVERY ELEMENT WAS BORN  ·  EP. 16';
const SL = 38.57;
const LOOP_LEN = ANIM_END - SL;

export const Ep16Platinum: React.FC = () => (
  <EpisodeFrame narration={N} tag={TAG} endFade={false}>
    <Scene st={0} en={5.64}>
      {(lt) => (
        <>
          <Converter t={lt} />
          <Caption text="Your car cleans its exhaust with *star-crash metal.*" from={-0.9} to={3.01} y={430} size={96} now={lt} />
          <Caption text="*Platinum.* So where does it come from?" from={3.01} to={5.24} y={430} size={92} now={lt} />
          <Pill text="Where does platinum come from?" x={540} y={1530} color={PT} from={-0.6} to={5.24} size={38} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={5.24} en={13.67}>
      {(lt) => (
        <>
          <MergerScene lt={lt} />
          <Caption text="Like gold and uranium, it needs a *flood of neutrons.*" from={0.1} to={3.41} y={400} size={82} now={lt} />
          <Caption text="Most likely from *neutron stars colliding* and flinging out neutron-rich matter." from={3.41} to={8.03} y={380} size={74} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={13.27} en={25.72}>
      {(lt) => (
        <>
          <MoltenEarth lt={lt} meltAt={3.29} shellAt={7.82} />
          <Caption text="*But here's the twist:* Earth's surface should have almost none." from={0.1} to={3.29} y={400} size={82} now={lt} />
          <Caption text="When young Earth melted, iron sank to the core and *dragged platinum down* with it." from={3.29} to={7.82} y={380} size={74} now={lt} />
          <Caption text="The core holds enough precious metal to *coat the planet 4 meters deep.*" from={7.82} to={12.05} y={390} size={78} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={25.32} en={29.7}>
      {(lt) => (
        <>
          <Shower lt={lt} />
          <Caption text="So the platinum we mine likely *arrived later, on meteorites.*" from={0.1} to={3.98} y={400} size={80} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={29.3} en={35.47}>
      {(lt) => (
        <>
          <IsuaScene lt={lt} />
          <Caption text="How do we know? Greenland rocks older than that bombardment carry a *different tungsten fingerprint.*" from={0.1} to={5.77} y={370} size={70} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={35.07} en={38.97}>
      {(lt) => (
        <>
          <Converter t={lt - 9} />
          <Caption text="Today, about *40 percent* of platinum goes into cars." from={0.1} to={3.5} y={410} size={84} now={lt} />
          <Pill text="mostly catalytic converters" x={540} y={1530} color={PT} from={0.6} size={36} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={SL} en={1e9}>
      {(lt) => (
        <>
          <Converter t={lt - LOOP_LEN} />
          <Caption text="So your car cleans its exhaust with *star-crash metal.*" from={0.1} to={1e9} y={430} size={96} now={lt} />
          <NextRow lt={lt} from={0.6} z={7} name="nitrogen" color={NITRO} />
        </>
      )}
    </Scene>
  </EpisodeFrame>
);
