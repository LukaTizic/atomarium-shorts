// Episode 09: How Phosphorus Was Born. 3D, engagement rules (WORKFLOW.md "Engagement rules").
// First episode built on components/Scenes.tsx (shared giant star, onion, supernova, remnant, new worlds, next row).
// All times are ANIMATION time (lines.json bounds); EpisodeFrame maps them to the narrated video.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill} from 'remotion';
import narration from '../../../episodes/ep09-phosphorus/narration.json';
import {EpisodeFrame, Scene} from '../components/Episode';
import {Caption, Label, Pill} from '../components/Text';
import {Tile} from '../components/Tile';
import {GiantStarScene, NewWorldsScene, NextRow, OnionScene, RemnantScene, SupernovaScene} from '../components/Scenes';
import {Stage, frameAt, toScreen, type Camera3D} from '../components/three/Stage';
import {Glow, StarField, type Layer} from '../components/three/Bodies';
import {ATP, Bone, DNA} from '../components/three/Tech';
import {glowTexture} from '../components/three/textures';
import {Balls, NucleusLights, type Ball} from '../components/Nucleus3D';
import {buildNucleus, mulberry32, type Vec3} from '../lib/nucleus';
import {eback, eio, lerp, prog, type NarrationMap} from '../lib/timeline';
import {COLORS, FONT} from '../lib/style';

const N = narration as unknown as NarrationMap;
export const EP09_TOTAL_FRAMES = Math.round(N.total * 30);
const ANIM_END = N.old[N.old.length - 1];

const PHOS = '#ffa05a';
const SI = '#9fd0ff';
const CA = '#f2ead8';
const NEUT = '#bcc6da';

const LAYERS: Layer[] = [
  {r: 1.0, color: '#5b8cff', label: 'Hydrogen'},
  {r: 0.78, color: '#ffbf47', label: 'Helium'},
  {r: 0.6, color: PHOS, label: 'Carbon + neon'},
  {r: 0.42, color: '#6fb8ff', label: 'Oxygen'},
  {r: 0.24, color: SI, label: 'Silicon'},
];

const rotY = (p: Vec3, a: number, tilt = 0.3): Vec3 => {
  const x = p[0] * Math.cos(a) + p[2] * Math.sin(a);
  const z = -p[0] * Math.sin(a) + p[2] * Math.cos(a);
  const y = p[1] * Math.cos(tilt) - z * Math.sin(tilt);
  return [x, y, p[1] * Math.sin(tilt) + z * Math.cos(tilt)];
};

// ---------------------------------------------------------------- DNA (opening and closing shot: the loop)
const DNA_CAM: Camera3D = {pos: [0, 0.4, 11.5], target: [0, -1.4, 0], fov: 38};
const DNAShot: React.FC<{t: number; hi?: number; close?: number}> = ({t, hi = 0, close = 0}) => {
  const cam: Camera3D = close > 0 ? {pos: [lerp(0, 0.4, close), lerp(0.4, 0.0, close), lerp(11.5, 9.0, close)], target: [0, -1.6, 0], fov: 38} : DNA_CAM;
  return (
    <>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 80% 55% at 50% 58%, rgba(255,160,90,0.26) 0%, rgba(255,160,90,0.08) 45%, rgba(255,160,90,0) 100%)'}} />
      <Stage cam={cam}>
        <StarField count={1000} radius={90} seed={901} size={0.45} opacity={0.8} />
        <ambientLight intensity={0.5} />
        <pointLight position={[4, 5, 7]} intensity={240} color="#ffffff" />
        <pointLight position={[-5, -2, 3]} intensity={120} color={PHOS} />
        <DNA pos={[0, -1.7, 0]} rot={[0.25, 0, 0.95]} scale={0.5} turns={2} spin={0.35 * t} hi={hi} />
        <Glow pos={[0, -1.7, -1.5]} size={7} color={PHOS} opacity={0.22 + 0.25 * hi} />
      </Stage>
    </>
  );
};

// ---------------------------------------------------------------- silicon swallows a neutron, then becomes phosphorus
const NUC_CAM: Camera3D = {pos: [0, -0.2, 16], target: [0, -0.2, 0], fov: 32};
const Capture: React.FC<{lt: number}> = ({lt}) => {
  const si = useMemo(() => buildNucleus(14, 16, 30), []);
  const hit = 1.5;
  const decay = 3.6;
  const flip = useMemo(() => si.findIndex((n) => !n.proton), [si]);
  const spin = lt * 0.5;
  const balls: Ball[] = si.map((n, i) => {
    const q = rotY(n.p, spin, 0.3);
    return {p: [q[0], q[1] - 0.2, q[2]], proton: i === flip && lt >= decay ? true : n.proton};
  });
  const u = eio(prog(lt, 0.1, hit));
  if (lt < hit) balls.push({p: [lerp(3.3, 1.9, u), lerp(1.6, 0.4, u) - 0.2, lerp(1, 0.6, u)], proton: false});
  else {
    const q = rotY([1.5, 0.4, 0.3], spin, 0.3);
    balls.push({p: [q[0], q[1] - 0.2, q[2]], proton: false});
  }
  const hage = lt - hit;
  const dage = lt - decay;
  const name = lt < hit ? 'silicon-30' : lt < decay ? 'silicon-31' : 'phosphorus-31';
  const col = lt < decay ? SI : PHOS;
  const eP: Vec3 = dage > 0 ? [balls[flip].p[0] + 5 * dage, balls[flip].p[1] + 3.5 * dage, balls[flip].p[2] + 2 * dage] : [0, 0, 0];
  const eS = toScreen(eP, NUC_CAM);
  return (
    <>
      <Stage cam={NUC_CAM}>
        <StarField count={1000} radius={90} seed={910} size={0.5} />
        <NucleusLights rim={col} />
        <Balls balls={balls} />
        {lt < hit ? <Glow pos={balls[balls.length - 1].p} size={1.6} color="#cfe0ff" opacity={0.6} /> : null}
        {hage > 0 && hage < 0.8 ? <Glow pos={[1.4, 0.2, 0.6]} size={5 * (1 - hage / 0.8)} color="#fff1c8" opacity={1 - hage / 0.8} depthTest={false} /> : null}
        {dage > 0 && dage < 0.8 ? <Glow pos={balls[flip].p} size={3.5 * (1 - dage / 0.8)} color="#ffffff" opacity={1 - dage / 0.8} depthTest={false} /> : null}
        {dage > 0 && dage < 1.6 ? <Glow pos={eP} size={0.8} color="#7fe8ff" opacity={1 - dage / 1.6} depthTest={false} /> : null}
        <Glow pos={[0, -0.2, -3]} size={10} color={col} opacity={0.28} />
      </Stage>
      <Label text="neutron" x={850} y={800} color={NEUT} from={0.1} to={hit} size={34} now={lt} />
      <Label text="electron" x={Math.min(960, eS.x)} y={eS.y - 50} color="#7fe8ff" from={decay + 0.2} to={decay + 1.5} size={32} now={lt} />
      <Label text={name} x={540} y={1300} color={col} from={0.1} size={44} now={lt} />
      <Tile z={14} x={380} y={1470} w={120} h={142} color={SI} alpha={1} glow={lt < decay ? 0.6 : 0.1} />
      <div style={{position: 'absolute', left: 480, width: 120, top: 1430, textAlign: 'center', fontFamily: FONT.family, fontSize: 44, fontWeight: FONT.xb, color: '#dfe6f5'}}>→</div>
      <Tile z={15} x={700} y={1470} w={120} h={142} color={PHOS} alpha={lt >= decay ? 1 : 0.25} glow={lt >= decay ? 0.7 : 0} scale={lt >= decay ? 1 + 0.08 * Math.exp(-6 * dage) : 1} />
    </>
  );
};

// ---------------------------------------------------------------- rare: millions of hydrogen atoms for each phosphorus
const Rare: React.FC<{lt: number}> = ({lt}) => {
  const {geo, tex} = useMemo(() => {
    const r = mulberry32(911);
    const n = 6000;
    const pos = new Float32Array(n * 3);
    const col = new Float32Array(n * 3);
    const c = new THREE.Color('#4fd8ff');
    for (let i = 0; i < n; i++) {
      pos.set([(r() - 0.5) * 16, (r() - 0.5) * 22, -14 + r() * 16], i * 3);
      const k = 0.35 + 0.5 * r();
      col.set([c.r * k, c.g * k, c.b * k], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return {geo: g, tex: glowTexture(1.6)};
  }, []);
  const cam: Camera3D = {pos: [0, 0, 10 - 1.2 * eio(prog(lt, 0.2, 4.4))], target: [0, -1.0, 0], fov: 40};
  const pPos: Vec3 = [0.3, -1.1, 3.2];
  const p = toScreen(pPos, cam);
  return (
    <>
      <Stage cam={cam}>
        <points geometry={geo}>
          <pointsMaterial map={tex} size={0.16} sizeAttenuation vertexColors transparent blending={THREE.AdditiveBlending} depthWrite={false} />
        </points>
        <Glow pos={pPos} size={1.2 + 0.2 * Math.sin(lt * 4)} color={PHOS} opacity={prog(lt, 0.8, 1.3)} depthTest={false} />
      </Stage>
      <Label text="1 phosphorus" x={p.x} y={p.y + 80} color={PHOS} from={1.0} size={38} now={lt} />
      <Pill text="hydrogen: about 3.5 million to 1" x={540} y={1490} color="#4fd8ff" from={1.6} size={36} now={lt} />
    </>
  );
};

// ---------------------------------------------------------------- bones and teeth
const BoneShot: React.FC<{lt: number}> = ({lt}) => {
  const cam = frameAt([0, 0, 0], 9.5, 0.3 + lt * 0.1, 0.12, 0, 110);
  return (
    <>
      <Stage cam={cam}>
        <StarField count={1000} radius={90} seed={912} size={0.5} />
        <ambientLight intensity={0.55} />
        <pointLight position={[4, 5, 6]} intensity={220} color="#fff6e8" />
        <pointLight position={[-4, -2, 3]} intensity={90} color={PHOS} />
        <Bone rot={[0.2, 0.3 + lt * 0.2, 0.9]} scale={0.82} color={CA} />
        <Glow pos={[0, 0, -1.5]} size={6} color={PHOS} opacity={0.22} />
      </Stage>
      <Pill text="about 750 g of phosphorus in an adult" x={540} y={1420} color={PHOS} from={0.4} size={34} now={lt} />
      <Pill text="about 85% in bones and teeth" x={540} y={1500} color={CA} from={3.4} size={34} now={lt} />
    </>
  );
};

// ---------------------------------------------------------------- ATP
const ATPShot: React.FC<{lt: number}> = ({lt}) => {
  const cam: Camera3D = {pos: [0, 0.8, 11 - 0.3 * lt], target: [0, -0.9, 0], fov: 38};
  const spark = Math.pow(0.5 + 0.5 * Math.sin(lt * 4), 3);
  return (
    <>
      <Stage cam={cam}>
        <StarField count={1000} radius={90} seed={913} size={0.5} />
        <ambientLight intensity={0.5} />
        <pointLight position={[4, 5, 6]} intensity={220} color="#ffffff" />
        <pointLight position={[-4, -2, 3]} intensity={90} color={PHOS} />
        <ATP pos={[0.15, -0.9, 0]} rot={[0.3, 0.3 + lt * 0.15, -0.1]} scale={0.8} spark={spark} />
      </Stage>
      <Label text="adenosine" x={300} y={1290} color="#6fa8ff" from={0.5} size={34} now={lt} />
      <Label text="3 phosphates" x={760} y={1290} color={PHOS} from={0.9} size={34} now={lt} />
      <Pill text="ATP: the energy molecule in every cell" x={540} y={1490} color={PHOS} from={1.4} size={34} now={lt} />
    </>
  );
};

// ---------------------------------------------------------------- the episode
const TAG = 'HOW EVERY ELEMENT WAS BORN  ·  EP. 09';
const SL = 56.99;
const LOOP_LEN = ANIM_END - SL;

export const Ep09Phosphorus: React.FC = () => (
  <EpisodeFrame narration={N} tag={TAG} endFade={false}>
    <Scene st={0} en={5.29}>
      {(lt) => (
        <>
          <DNAShot t={lt} />
          <Caption text="Your DNA is held together by *star ash.*" from={-0.9} to={2.75} y={430} size={96} now={lt} />
          <Caption text="So where does *phosphorus* come from?" from={2.75} to={4.89} y={430} size={90} now={lt} />
          <Pill text="Where does phosphorus come from?" x={540} y={1490} color={PHOS} from={-0.6} to={4.89} size={40} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={4.89} en={9.15}>
      {(lt) => (
        <>
          <GiantStarScene lt={lt} />
          <Caption text="It's made inside stars at least *eight times* heavier than the Sun." from={0.1} to={3.86} y={400} size={78} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={8.75} en={15.1}>
      {(lt) => (
        <>
          <OnionScene lt={lt} layers={LAYERS} labelFrom={[1.2, 1.5, 1.8, 2.4, 2.7]} hi={lt > 1.8 ? 2 : -1} glow={0.3} labelX={750} />
          <Caption text="Near the end, shells around the core burn *carbon and neon.*" from={0.1} to={3.63} y={400} size={80} now={lt} />
          <Caption text="Those shells are full of *free neutrons.*" from={3.63} to={5.95} y={420} size={88} now={lt} />
          <Pill text="free neutrons" x={540} y={1490} color={NEUT} from={3.8} size={38} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={14.7} en={21.78}>
      {(lt) => (
        <>
          <Capture lt={lt} />
          <Caption text="A *silicon* nucleus swallows one." from={0.1} to={2.24} y={420} size={92} now={lt} />
          <Caption text="Then a neutron turns into a proton, and silicon becomes *phosphorus.*" from={2.24} to={6.68} y={390} size={74} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={21.38} en={25.45}>
      {(lt) => (
        <>
          <SupernovaScene lt={lt} layers={LAYERS} colors={[PHOS, PHOS, SI, '#ffffff', '#ffd27a']} boomAt={1.0} />
          <Caption text="When the star *explodes,* the phosphorus is thrown into space." from={0.1} to={3.67} y={400} size={80} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={25.05} en={30.26}>
      {(lt) => (
        <>
          <Rare lt={lt} />
          <Caption text="But it's *rare.* In the solar system, hydrogen outnumbers it millions to one." from={0.1} to={4.81} y={390} size={74} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={29.86} en={40.34}>
      {(lt) => (
        <>
          <RemnantScene lt={lt} hiColor={PHOS} hiShare={0.16}>
            <Pill text="Cassiopeia A" x={540} y={1420} color={PHOS} from={1.4} size={36} now={lt} />
            <Pill text="up to 100x more phosphorus than average" x={540} y={1500} color={PHOS} from={5.6} size={32} now={lt} />
          </RemnantScene>
          <Caption text="How do we know?" from={0.05} to={1.26} y={430} size={100} now={lt} />
          <Caption text="In *2013,* astronomers studied the wreckage of Cassiopeia A." from={1.26} to={5.44} y={400} size={80} now={lt} />
          <Caption text="Its debris is up to *a hundred times* richer in phosphorus than our galaxy." from={5.44} to={10.08} y={390} size={74} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={39.94} en={44.47}>
      {(lt) => (
        <>
          <NewWorldsScene lt={lt} spark={PHOS} />
          <Caption text="That phosphorus drifted into the cloud that made *the Sun and the Earth.*" from={0.1} to={4.13} y={390} size={74} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={44.07} en={49.98}>
      {(lt) => (
        <>
          <BoneShot lt={lt} />
          <Caption text="Today, about *three quarters of a kilo* of it is in you." from={0.1} to={3.23} y={400} size={80} now={lt} />
          <Caption text="Most of it is in your *bones and teeth.*" from={3.23} to={5.51} y={420} size={88} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={49.58} en={53.43}>
      {(lt) => (
        <>
          <DNAShot t={lt + 3} hi={0.5 + 0.5 * Math.sin(lt * 3)} close={eio(prog(lt, 0, 2.5))} />
          <Caption text="Every strand of your DNA has a backbone of *phosphate.*" from={0.1} to={3.45} y={400} size={80} now={lt} />
          <Pill text="phosphate backbone" x={540} y={1490} color={PHOS} from={0.8} size={38} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={53.03} en={57.39}>
      {(lt) => (
        <>
          <ATPShot lt={lt} />
          <Caption text="And every cell runs on it: *ATP,* your body's energy molecule." from={0.1} to={3.96} y={400} size={80} now={lt} />
        </>
      )}
    </Scene>
    <Scene st={SL} en={1e9}>
      {(lt) => (
        <>
          <DNAShot t={lt - LOOP_LEN} />
          <Caption text="So your DNA is held together by *star ash.*" from={0.1} to={99} y={430} size={90} now={lt} />
          <NextRow lt={lt} from={0.6} z={20} name="calcium" color={CA} />
        </>
      )}
    </Scene>
  </EpisodeFrame>
);
