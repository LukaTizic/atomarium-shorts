// Ep. 04 test shot: carbon-12 catches a helium-4 nucleus and becomes oxygen-16 (12C + 4He -> 16O + gamma).
// Timings are in seconds of the FINAL narrated video (episode 04 lines 7-8), so the shot drops in
// with the real voiceover: it starts at 19.51 s in videos/ep04-oxygen.mp4.
import React, {useMemo} from 'react';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {Balls, CameraRig, NucleusLights, type Ball} from '../components/Nucleus3D';
import {StarCore} from '../components/StarCore';
import {Caption, Label, Pill, SeriesTag} from '../components/Text';
import {project, worldYForScreen, type Cam} from '../lib/camera';
import {buildNucleus, contactDistance, norm, relax, rotate, unrotate, v3, type Vec3} from '../lib/nucleus';
import {COLORS, FONT} from '../lib/style';

const T = {cap1: 0.1, cap2: 3.03, heIn: 0.33, fuse: 2.06, oxLabel: 2.38, pillP: 3.14, pillN: 3.58, end: 7.0};
export const FUSION_FRAMES = Math.round(T.end * 30);

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const spinAt = (t: number) => 0.4 + 0.18 * t;
const TILT = 0.32;
const DIR_CAM = norm([-0.42, -0.86, 0.28]); // helium rises in from the lower left, slightly toward us

const useFusionGeometry = () =>
  useMemo(() => {
    const c12 = buildNucleus(6, 6, 52);
    const he4 = buildNucleus(2, 2, 41);
    const dirNuc = unrotate(DIR_CAM, spinAt(T.fuse), TILT);
    const dist = contactDistance(c12, he4, dirNuc);
    const heAtContact = he4.map((n) => ({...n, p: v3.add(n.p, v3.mul(dirNuc, dist))}));
    const merged = [...c12, ...heAtContact];
    const o16 = relax(merged.map((n) => n.p), 600, 0.012);
    return {c12, he4, dirNuc, dist, merged, o16};
  }, []);

export const FusionO16: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const g = useFusionGeometry();

  const since = t - T.fuse;
  const fused = since >= 0;
  const shake = fused ? Math.exp(-6 * since) : 0;
  const cam: Cam = {
    z: interpolate(t, [0, T.end], [19.5, 17.2], {...clamp, easing: Easing.bezier(0.45, 0, 0.55, 1)}),
    fov: 30,
    x: 0.06 * shake * Math.sin(t * 90),
    y: 0.06 * shake * Math.cos(t * 77),
  };
  const yOff = worldYForScreen(1080, {z: cam.z, fov: cam.fov});
  const spin = spinAt(t);
  const toCam = (p: Vec3): Vec3 => v3.add(rotate(p, spin, TILT), [0, yOff, 0]);

  // nucleon positions in nucleus space
  const balls: Ball[] = [];
  let heCentre: Vec3 | null = null;
  const heTrail: Vec3[] = [];
  if (!fused) {
    for (const n of g.c12) balls.push({p: toCam(n.p), proton: n.proton});
    const heAt = (tt: number): Vec3 => {
      const e = Math.pow(interpolate(tt, [T.heIn, T.fuse], [0, 1], clamp), 1.25);
      const d = g.dist + 6.0 * (1 - e);
      const side = norm([g.dirNuc[1], -g.dirNuc[0], 0]);
      return v3.add(v3.mul(g.dirNuc, d), v3.mul(side, 0.7 * Math.sin(Math.PI * e)));
    };
    const off = heAt(t);
    for (const n of g.he4) balls.push({p: toCam(v3.add(n.p, off)), proton: n.proton});
    heCentre = toCam(off);
    for (let k = 1; k <= 12; k++) heTrail.push(toCam(heAt(t - k * 0.035)));
  } else {
    const u = interpolate(since, [0, 0.75], [0, 1], {...clamp, easing: Easing.bezier(0.34, 1.56, 0.64, 1)});
    const pulse = 1 + 0.14 * Math.exp(-9 * since);
    g.merged.forEach((n, i) => {
      const p = v3.add(v3.mul(n.p, 1 - u), v3.mul(g.o16[i], u));
      balls.push({p: toCam(v3.mul(p, pulse)), proton: n.proton, emissive: 0.9 * Math.exp(-5 * since)});
    });
  }

  const centre = project(toCam([0, 0, 0]), cam);
  const contactWorld = toCam(v3.mul(g.dirNuc, g.dist * 0.55));
  const contact = project(contactWorld, cam);
  const nucR = 1.35 * centre.scale;

  const flash = fused ? Math.exp(-4.5 * since) : 0;
  const ring = fused ? interpolate(since, [0, 0.8], [0, 1], clamp) : 0;
  const glowCol = fused ? COLORS.oxygen : '#ff9a4a';
  const glowA = fused ? 0.55 + 0.35 * Math.exp(-3 * since) : 0.35;

  // gamma ray leaves the new nucleus toward the upper right
  const gDir = norm([0.82, -0.57, 0]);
  const gHead = fused ? Math.min(1400, 2600 * since) : 0;
  const gTail = Math.max(0, gHead - 380);

  const he = heCentre ? project(heCentre, cam) : null;
  const trail = heTrail.map((p) => project(p, cam));

  return (
    <AbsoluteFill style={{fontFamily: FONT.family}}>
      <StarCore tint={0} />
      {/* glow behind the nucleus */}
      <div
        style={{
          position: 'absolute',
          left: centre.x - nucR * 2.4,
          top: centre.y - nucR * 2.4,
          width: nucR * 4.8,
          height: nucR * 4.8,
          borderRadius: '50%',
          background: `radial-gradient(circle, ${glowCol} 0%, ${glowCol}55 30%, transparent 66%)`,
          opacity: glowA,
          mixBlendMode: 'screen',
        }}
      />
      {/* helium trail */}
      {trail.map((p, k) => (
        <div
          key={k}
          style={{
            position: 'absolute',
            left: p.x - (34 - k * 2.2),
            top: p.y - (34 - k * 2.2),
            width: 2 * (34 - k * 2.2),
            height: 2 * (34 - k * 2.2),
            borderRadius: '50%',
            background: 'radial-gradient(circle, #ffd27a 0%, #ffbf4766 45%, transparent 70%)',
            opacity: (1 - k / 12) * 0.55 * interpolate(t, [T.heIn, T.heIn + 0.3], [0, 1], clamp),
            mixBlendMode: 'screen',
          }}
        />
      ))}
      <ThreeCanvas width={1080} height={1920} camera={{position: [cam.x ?? 0, cam.y ?? 0, cam.z], fov: cam.fov}}>
        <CameraRig x={cam.x ?? 0} y={cam.y ?? 0} z={cam.z} fov={cam.fov} />
        <NucleusLights rim={fused ? COLORS.oxygen : '#ff8a4a'} />
        <Balls balls={balls} glowColor={fused ? '#9fd0ff' : '#ffffff'} />
      </ThreeCanvas>
      {/* fusion flash, shock ring, gamma ray */}
      {fused ? (
        <>
          <div
            style={{
              position: 'absolute',
              left: contact.x - 520,
              top: contact.y - 520,
              width: 1040,
              height: 1040,
              borderRadius: '50%',
              background: 'radial-gradient(circle, #ffffff 0%, #cfe6ff 18%, #6fb8ff44 40%, transparent 65%)',
              opacity: flash,
              mixBlendMode: 'screen',
            }}
          />
          <div
            style={{
              position: 'absolute',
              left: contact.x - 560 * ring,
              top: contact.y - 560 * ring,
              width: 1120 * ring,
              height: 1120 * ring,
              borderRadius: '50%',
              border: `${10 * (1 - ring) + 2}px solid #cfe6ff`,
              boxShadow: '0 0 40px #6fb8ff',
              opacity: 0.7 * (1 - ring),
            }}
          />
          {/* gamma ray: a glowing streak (plain CSS, no SVG filter, so every frame renders the same) */}
          <div
            style={{
              position: 'absolute',
              left: contact.x + gDir[0] * gTail,
              top: contact.y + gDir[1] * gTail - 5,
              width: Math.max(1, gHead - gTail),
              height: 10,
              borderRadius: 5,
              transformOrigin: '0px 5px',
              rotate: `${(Math.atan2(gDir[1], gDir[0]) * 180) / Math.PI}deg`,
              background: 'linear-gradient(90deg, rgba(255,211,77,0) 0%, #ffd34d 55%, #fffbe8 100%)',
              boxShadow: '0 0 22px 6px rgba(255,211,77,0.55)',
              opacity: interpolate(since, [0.5, 0.75], [1, 0], clamp),
            }}
          />
        </>
      ) : null}
      {/* labels that follow the 3D objects */}
      <Label text="carbon-12" x={centre.x} y={centre.y + nucR + 70} color={COLORS.white} from={0.2} to={1.7} size={46} />
      {he ? <Label text="helium-4" x={he.x} y={he.y - 0.95 * he.scale - 30} color={COLORS.amber} from={0.6} to={1.95} size={38} /> : null}
      <Label text="gamma ray" x={830} y={760} color={COLORS.gold} from={T.fuse + 0.12} to={T.fuse + 1.1} size={34} />
      <Label text="oxygen-16" x={centre.x} y={centre.y + nucR + 70} color={COLORS.oxygen} from={T.oxLabel} size={52} />
      <Pill text="8 protons" x={320} y={1490} color={COLORS.proton} from={T.pillP} />
      <Pill text="8 neutrons" x={760} y={1490} color={COLORS.neutron} from={T.pillN} />
      <SeriesTag text="HOW EVERY ELEMENT WAS BORN  ·  EP. 04" />
      <Caption text="Then carbon catches one more *helium* nucleus." from={T.cap1} to={T.cap2} />
      <Caption text="Eight protons, eight neutrons. That's *oxygen.*" from={T.cap2} to={T.end + 1} />
    </AbsoluteFill>
  );
};
