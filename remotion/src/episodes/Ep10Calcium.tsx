// Episode 10: How Calcium Was Born. 3D, engagement rules (WORKFLOW.md "Engagement rules"), built on components/Scenes.tsx.
// All times are ANIMATION time (lines.json bounds); EpisodeFrame maps them to the narrated video.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill} from 'remotion';
import narration from '../../../episodes/ep10-calcium/narration.json';
import {EpisodeFrame, Scene} from '../components/Episode';
import {Caption, Label, Pill} from '../components/Text';
import {Tile} from '../components/Tile';
import {NewWorldsScene, NextRow, OnionScene} from '../components/Scenes';
import {Stage, frameAt, toScreen, type Camera3D} from '../components/three/Stage';
import {Debris, Glow, StarField, type Layer} from '../components/three/Bodies';
import {Bone, Heart} from '../components/three/Tech';
import {glowTexture} from '../components/three/textures';
import {Balls, NucleusLights, type Ball} from '../components/Nucleus3D';
import {buildNucleus, mulberry32, type Vec3} from '../lib/nucleus';
import {eio, lerp, prog, type NarrationMap} from '../lib/timeline';
import {COLORS, FONT} from '../lib/style';

const N = narration as unknown as NarrationMap;
export const EP10_TOTAL_FRAMES = Math.round(N.total * 30);
const ANIM_END = N.old[N.old.length - 1];

const CA = '#f2ead8';
const CA_GLOW = '#ffe6a8';
const OXY = '#6fb8ff';
const URAN = '#8dff6a';

const LAYERS: Layer[] = [
  {r: 1.0, color: '#5b8cff', label: 'Hydrogen'},
  {r: 0.78, color: '#ffbf47', label: 'Helium'},
  {r: 0.6, color: '#d7dde8', label: 'Carbon'},
  {r: 0.44, color: OXY, label: 'Oxygen'},
  {r: 0.26, color: '#9fd0ff', label: 'Silicon'},
];

const rotY = (p: Vec3, a: number, tilt = 0.3): Vec3 => {
  const x = p[0] * Math.cos(a) + p[2] * Math.sin(a);
  const z = -p[0] * Math.sin(a) + p[2] * Math.cos(a);
  const y = p[1] * Math.cos(tilt) - z * Math.sin(tilt);
  return [x, y, p[1] * Math.sin(tilt) + z * Math.cos(tilt)];
};

// ---------------------------------------------------------------- bones (opening and closing shot: the loop)
const BONE_CAM: Camera3D = {pos: [0, 0.5, 10.5], target: [0, -1.2, 0], fov: 38};
const GLINTS = (() => {
  const r = mulberry32(1001);
  return Array.from({length: 22}, () => ({p: [(r() - 0.5) * 3.2, -1.2 + (r() - 0.5) * 2.0, (r() - 0.5) * 1.2] as Vec3, ph: r() * 6.28}));
})();
const BoneShot: React.FC<{t: number}> = ({t}) => (
  <>
    <AbsoluteFill style={{background: 'radial-gradient(ellipse 80% 55% at 50% 58%, rgba(255,230,170,0.24) 0%, rgba(255,230,170,0.08) 45%, rgba(255,230,170,0) 100%)'}} />
    <Stage cam={BONE_CAM}>
      <StarField count={1000} radius={90} seed={1002} size={0.45} opacity={0.8} />
      <ambientLight intensity={0.55} />
      <pointLight position={[4, 5, 7]} intensity={230} color="#fff6e8" />
      <pointLight position={[-5, -2, 3]} intensity={100} color={CA_GLOW} />
      <Bone pos={[0, -1.25, 0]} rot={[0.25, 0.35 + 0.14 * t, 0.95]} scale={0.78} color={CA} />
      {GLINTS.map((g, i) => (
        <Glow key={i} pos={g.p} size={0.22} color={CA_GLOW} opacity={0.35 + 0.35 * Math.sin(t * 2.2 + g.ph)} />
      ))}
      <Glow pos={[0, -1.25, -1.5]} size={6.5} color={CA_GLOW} opacity={0.25} />
    </Stage>
  </>
);

// ---------------------------------------------------------------- the alpha ladder: Si-28 -> S-32 -> Ar-36 -> Ca-40
const NUC_CAM: Camera3D = {pos: [0, -0.2, 17], target: [0, -0.2, 0], fov: 32};
const LADDER: [number, number, string, number, string][] = [
  [14, 14, 'silicon-28', 14, '#9fd0ff'],
  [16, 16, 'sulfur-32', 16, '#ffe14a'],
  [18, 18, 'argon-36', 18, '#c79cff'],
  [20, 20, 'calcium-40', 20, CA_GLOW],
];
const Ladder: React.FC<{lt: number}> = ({lt}) => {
  const nuclei = useMemo(() => LADDER.map(([p, n], i) => buildNucleus(p, n, 40 + i)), []);
  const he = useMemo(() => buildNucleus(2, 2, 4), []);
  const hits = [1.2, 3.8, 5.6];
  const stage = hits.filter((h) => lt >= h).length;
  const spin = lt * 0.5;
  const balls: Ball[] = nuclei[stage].map((n) => {
    const q = rotY(n.p, spin, 0.3);
    return {p: [q[0], q[1] - 0.2, q[2]], proton: n.proton};
  });
  // the next helium nucleus flying in
  const next = hits[stage];
  if (next !== undefined) {
    const prev = stage === 0 ? 0 : hits[stage - 1] + 0.3;
    const u = eio(prog(lt, Math.max(prev, next - 1.1), next));
    const from: Vec3 = [stage % 2 ? -1.8 : 1.8, 1.9, 1];
    he.forEach((n) => {
      const q = rotY(n.p, spin * 2, 0.3);
      balls.push({p: [lerp(from[0], from[0] > 0 ? 2.0 : -2.0, u) + q[0], lerp(from[1], 0.6, u) + q[1] - 0.2, lerp(from[2], 0.4, u) + q[2]], proton: n.proton});
    });
  }
  const last = stage > 0 ? lt - hits[stage - 1] : -1;
  const col = LADDER[stage][4];
  const xs = [210, 420, 660, 870];
  return (
    <>
      <Stage cam={NUC_CAM}>
        <StarField count={1000} radius={90} seed={1003} size={0.5} />
        <NucleusLights rim={col} />
        <Balls balls={balls} />
        {last >= 0 && last < 0.8 ? <Glow pos={[1.2, 0.3, 0.8]} size={6 * (1 - last / 0.8)} color="#fff1c8" opacity={1 - last / 0.8} depthTest={false} /> : null}
        <Glow pos={[0, -0.2, -3]} size={10} color={col} opacity={0.28} />
      </Stage>
      <Label text={LADDER[stage][2]} x={540} y={1300} color={col} from={0} size={46} now={lt} />
      <Label text="+ helium-4" x={stage % 2 ? 230 : 850} y={760} color="#ffbf47" from={0.2} to={6.0} size={32} now={lt} />
      {LADDER.map(([, , , z, c], i) => (
        <Tile key={z} z={z} x={xs[i]} y={1470} w={112} h={132} color={c} alpha={i <= stage ? 1 : 0.25} glow={i === stage ? 0.7 : 0} scale={i === stage && last >= 0 ? 1 + 0.08 * Math.exp(-6 * last) : 1} />
      ))}
      {[0, 1, 2].map((i) => (
        <div key={i} style={{position: 'absolute', left: (xs[i] + xs[i + 1]) / 2 - 30, width: 60, top: 1440, textAlign: 'center', fontFamily: FONT.family, fontSize: 40, fontWeight: FONT.xb, color: '#dfe6f5', opacity: i < stage ? 1 : 0.35}}>
          →
        </div>
      ))}
    </>
  );
};

// ---------------------------------------------------------------- a spiral galaxy with a faint, distant flash
const useSpiral = (seed: number) =>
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
      const c = (rad < 1.2 ? c1 : c2).clone().multiplyScalar(0.35 + 0.5 * r());
      col.set([c.r, c.g, c.b], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return {geo: g, tex: glowTexture(1.6)};
  }, [seed]);

const GalaxyFlash: React.FC<{lt: number; flashAt: number; dist?: number; children?: React.ReactNode; spot?: Vec3}> = ({lt, flashAt, dist = 15, children, spot = [1.5, 0.05, 0.9]}) => {
  const {geo, tex} = useSpiral(1004);
  const cam = frameAt([0, 0, 0], dist - 0.25 * lt, 0.4 + 0.03 * lt, 0.62, 0, 150, 38);
  const age = lt - flashAt;
  const p = toScreen(spot, cam);
  return (
    <>
      <Stage cam={cam}>
        <StarField count={1200} radius={90} seed={1005} size={0.5} />
        <points geometry={geo} rotation={[0, lt * 0.03, 0]}>
          <pointsMaterial map={tex} size={0.09} sizeAttenuation vertexColors transparent blending={THREE.AdditiveBlending} depthWrite={false} />
        </points>
        <Glow size={2.6} color="#ffe6c0" opacity={0.45} />
        {age > 0 ? (
          <>
            <Glow pos={spot} size={2.6 * Math.exp(-0.5 * age) + 0.9} color={CA_GLOW} opacity={Math.max(0.6, Math.min(1, Math.exp(-0.35 * age) * 1.2))} depthTest={false} />
            <Debris age={age * 0.5} center={spot} count={260} speed={1.2} seed={1006} size={0.03} colors={[CA_GLOW, '#ffffff', '#ffd27a']} fade={6} />
          </>
        ) : null}
      </Stage>
      {age > 0.2 ? <Label text="calcium-rich supernova" x={Math.min(820, Math.max(260, p.x))} y={Math.min(1330, p.y + 80)} color={CA_GLOW} from={flashAt + 0.3} size={32} now={lt} /> : null}
      {children}
    </>
  );
};

// ---------------------------------------------------------------- heartbeat and muscles
const HeartShot: React.FC<{lt: number}> = ({lt}) => {
  const ph = (lt % 0.9) / 0.9;
  const beat = Math.exp(-Math.pow((ph - 0.1) / 0.06, 2)) + 0.6 * Math.exp(-Math.pow((ph - 0.32) / 0.06, 2));
  const cam: Camera3D = {pos: [0, 0.4, 9], target: [0, -1.0, 0], fov: 38};
  const ions = useMemo(() => {
    const r = mulberry32(1007);
    return Array.from({length: 24}, () => ({a: r() * 6.28, rr: 1.6 + 0.6 * r(), y: (r() - 0.5) * 2, sp: 0.6 + 0.6 * r()}));
  }, []);
  return (
    <>
      <Stage cam={cam}>
        <StarField count={1000} radius={90} seed={1008} size={0.5} />
        <ambientLight intensity={0.5} />
        <pointLight position={[4, 5, 6]} intensity={230} color="#ffffff" />
        <pointLight position={[-4, -2, 3]} intensity={110} color="#ff5060" />
        <Heart pos={[0, -1.0, 0]} rot={[0.1, 0.3 * Math.sin(lt * 0.6), 0]} scale={0.95} beat={beat} />
        {ions.map((s, i) => {
          const a = s.a + lt * s.sp;
          return <Glow key={i} pos={[Math.cos(a) * s.rr, -1.0 + s.y, Math.sin(a) * s.rr]} size={0.26} color={CA_GLOW} opacity={0.8} />;
        })}
        <Glow pos={[0, -1.0, -1.5]} size={6} color="#ff5060" opacity={0.2 + 0.25 * beat} />
      </Stage>
      <Pill text="calcium ions trigger every heartbeat" x={540} y={1490} color={CA_GLOW} from={0.5} size={34} now={lt} />
    </>
  );
};

// ---------------------------------------------------------------- the episode
const TAG = 'HOW EVERY ELEMENT WAS BORN  ·  EP. 10';
const SL = 55.44;
const LOOP_LEN = ANIM_END - SL;

export const Ep10Calcium: React.FC = () => (
  <EpisodeFrame narration={N} tag={TAG} endFade={false}>
    <Scene st={0} en={4.96}>
      {(lt) => (
        <>
          <BoneShot t={lt} />
          <Caption text="Your bones were forged in *dying stars.*" from={-0.9} to={2.54} y={430} size={96} now={lt} />
          <Caption text="So where does *calcium* come from?" from={2.54} to={4.56} y={430} size={92} now={lt} />
          <Pill text="Where does calcium come from?" x={540} y={1490} color={CA_GLOW} from={-0.6} to={4.56} size={40} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={4.56} en={12.9}>
      {(lt) => (
        <>
          <OnionScene lt={lt} layers={LAYERS} labelFrom={[0.8, 1.0, 1.2, 1.4, 1.6]} hi={lt > 1.6 ? 3 : -1} glow={0.3 + 1.0 * prog(lt, 2.0, 7.5)} />
          <AbsoluteFill style={{background: `radial-gradient(circle at 38% 57%, rgba(255,240,200,${0.5 * prog(lt, 4.4, 6.0) * (1 - prog(lt, 7.4, 8.3))}) 0%, rgba(255,240,200,0) 45%)`}} />
          <Caption text="When a massive star explodes, a *shock wave* rips through its oxygen layer." from={0.1} to={4.42} y={390} size={74} now={lt} />
          <Caption text="For a few seconds, it's hot enough to *build heavier atoms.*" from={4.42} to={7.94} y={400} size={80} now={lt} />
          <Pill text="shock wave hits the oxygen layer" x={540} y={1490} color={OXY} from={1.8} to={4.4} size={36} now={lt} />
          <Pill text="billions of degrees, for seconds" x={540} y={1490} color={CA_GLOW} from={4.6} size={36} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={12.5} en={21.55}>
      {(lt) => (
        <>
          <Ladder lt={lt} />
          <Caption text="Silicon grabs *helium nuclei,* one after another." from={0.1} to={3.35} y={410} size={84} now={lt} />
          <Caption text="Silicon, sulfur, argon, then *calcium-40:* 20 protons, 20 neutrons." from={3.35} to={8.65} y={390} size={74} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={21.15} en={30.01}>
      {(lt) => (
        <>
          <GalaxyFlash lt={lt} flashAt={2.0}>
            <Pill text="up to half of all calcium (estimate)" x={540} y={1490} color={CA_GLOW} from={2.4} size={34} now={lt} />
          </GalaxyFlash>
          <Caption text="But there's a *twist.*" from={0.05} to={1.43} y={430} size={100} now={lt} />
          <Caption text="Up to *half* the calcium in the universe may come from rare, faint explosions." from={1.43} to={6.15} y={390} size={74} now={lt} />
          <Caption text="They're called *calcium-rich supernovae.*" from={6.15} to={8.46} y={420} size={86} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={29.61} en={43.47}>
      {(lt) => (
        <>
          <GalaxyFlash lt={lt} flashAt={3.6} dist={13} spot={[1.3, 0.05, 1.0]}>
            <Pill text="SN 2019ehk, galaxy Messier 100" x={540} y={1420} color={CA_GLOW} from={2.0} size={34} now={lt} />
            <Pill text="seen 10 hours after it exploded" x={540} y={1500} color="#cfe0ff" from={6.8} to={10.0} size={34} now={lt} />
            <Pill text="richest calcium glow ever recorded" x={540} y={1500} color={CA_GLOW} from={10.1} size={32} now={lt} />
          </GalaxyFlash>
          <Caption text="How do we know?" from={0.05} to={1.26} y={430} size={100} now={lt} />
          <Caption text="In *2019,* an amateur astronomer spotted one in the galaxy Messier 100." from={1.26} to={6.71} y={390} size={74} now={lt} />
          <Caption text="Telescopes caught it just *ten hours* after it exploded." from={6.71} to={10.0} y={400} size={80} now={lt} />
          <Caption text="Its light was *richer in calcium* than any explosion seen before." from={10.0} to={13.46} y={400} size={80} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={43.07} en={47.3}>
      {(lt) => (
        <>
          <NewWorldsScene lt={lt} spark={CA_GLOW} />
          <Caption text="That calcium drifted into new clouds, new stars and *the Earth.*" from={0.1} to={3.83} y={400} size={80} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={46.9} en={52.8}>
      {(lt) => (
        <>
          <BoneShot t={1 + lt * 0.4} />
          <Caption text="Today, just over *a kilo* of it is in you." from={0.1} to={2.61} y={420} size={88} now={lt} />
          <Caption text="Ninety-nine percent is in your *bones and teeth.*" from={2.61} to={5.5} y={410} size={84} now={lt} />
          <Pill text="just over 1 kg of calcium in an adult" x={540} y={1420} color={CA_GLOW} from={0.4} size={34} now={lt} />
          <Pill text="99% in bones and teeth" x={540} y={1500} color={CA} from={2.8} size={34} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={52.4} en={55.84}>
      {(lt) => (
        <>
          <HeartShot lt={lt} />
          <Caption text="The rest helps your *heart beat* and your muscles move." from={0.1} to={3.04} y={400} size={80} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={SL} en={1e9}>
      {(lt) => (
        <>
          <BoneShot t={lt - LOOP_LEN} />
          <Caption text="So your bones were forged in *dying stars.*" from={0.1} to={99} y={430} size={90} now={lt} />
          <NextRow lt={lt} from={0.6} z={92} name="uranium" color={URAN} />
        </>
      )}
    </Scene>
  </EpisodeFrame>
);

void COLORS;
