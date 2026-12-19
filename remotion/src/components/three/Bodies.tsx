// Reusable 3D bodies for Atomarium episodes. Everything is a pure function of props
// (no useFrame, no randomness at render time), so frames render the same every time.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {mulberry32, type Vec3} from '../../lib/nucleus';
import {earthTexture, glowTexture, starSurfaceTexture} from './textures';

const additive = {transparent: true, blending: THREE.AdditiveBlending, depthWrite: false} as const;

/** Camera-facing soft glow. */
export const Glow: React.FC<{pos?: Vec3; size: number; color: string; opacity?: number; falloff?: number; depthTest?: boolean}> = ({
  pos = [0, 0, 0],
  size,
  color,
  opacity = 1,
  falloff = 2.2,
  depthTest = true,
}) => {
  const tex = useMemo(() => glowTexture(falloff), [falloff]);
  if (opacity <= 0.002 || size <= 0) return null;
  return (
    <sprite position={pos} scale={[size, size, 1]}>
      <spriteMaterial map={tex} color={color} opacity={opacity} depthTest={depthTest} {...additive} />
    </sprite>
  );
};

const STAR_VS = `
#include <clipping_planes_pars_vertex>
varying vec2 vUv; varying vec3 vN; varying vec3 vV;
void main(){
  vUv = uv;
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  vN = normalize(normalMatrix * normal);
  vV = normalize(-mvPosition.xyz);
  gl_Position = projectionMatrix * mvPosition;
  #include <clipping_planes_vertex>
}`;
const STAR_FS = `
#include <clipping_planes_pars_fragment>
uniform sampler2D map; uniform vec3 tint; uniform vec3 rimColor; uniform float intensity; uniform float uOffset;
varying vec2 vUv; varying vec3 vN; varying vec3 vV;
void main(){
  #include <clipping_planes_fragment>
  float mu = clamp(dot(vN, vV), 0.0, 1.0);
  float limb = 0.55 + 0.45 * pow(mu, 0.45);
  vec3 c = texture2D(map, vec2(vUv.x + uOffset, vUv.y)).rgb * tint * limb * intensity;
  c += rimColor * pow(1.0 - mu, 2.5) * 0.7;
  gl_FragColor = vec4(c, 1.0);
}`;

/** Glowing star: textured surface with limb darkening, rim light and a halo. */
export const GlowStar: React.FC<{
  pos?: Vec3;
  radius: number;
  colors: [string, string, string]; // base, hot, cool
  rim?: string;
  halo?: string;
  haloSize?: number;
  haloOpacity?: number;
  intensity?: number;
  spin?: number;
  seed?: number;
  clip?: THREE.Plane[];
  opacity?: number;
}> = ({pos = [0, 0, 0], radius, colors, rim = '#ffffff', halo, haloSize = 3.2, haloOpacity = 0.9, intensity = 1, spin = 0, seed = 1, clip, opacity = 1}) => {
  const tex = useMemo(() => starSurfaceTexture(seed, ...colors), [seed, colors]);
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          map: {value: tex},
          tint: {value: new THREE.Color(1, 1, 1)},
          rimColor: {value: new THREE.Color(rim)},
          intensity: {value: intensity},
          uOffset: {value: 0},
        },
        vertexShader: STAR_VS,
        fragmentShader: STAR_FS,
        clipping: true,
        side: THREE.DoubleSide,
      }),
    [tex, rim],
  );
  mat.uniforms.intensity.value = intensity * opacity;
  mat.uniforms.uOffset.value = spin;
  mat.clippingPlanes = clip ?? null;
  mat.clipIntersection = true;
  if (opacity <= 0.002 || radius <= 0) return null;
  return (
    <group position={pos}>
      <mesh material={mat}>
        <sphereGeometry args={[radius, 96, 64]} />
      </mesh>
      {halo ? <Glow size={radius * haloSize} color={halo} opacity={haloOpacity * opacity} /> : null}
    </group>
  );
};

/** Starfield with real depth: points scattered in a big shell, so camera moves give parallax. */
export const StarField: React.FC<{count?: number; radius?: number; seed?: number; opacity?: number; size?: number}> = ({
  count = 1600,
  radius = 120,
  seed = 5,
  opacity = 1,
  size = 0.9,
}) => {
  const {geo, tex} = useMemo(() => {
    const r = mulberry32(seed);
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const tint = [new THREE.Color('#ffffff'), new THREE.Color('#cfe0ff'), new THREE.Color('#ffe2c0'), new THREE.Color('#9fbfff')];
    for (let i = 0; i < count; i++) {
      const u = r() * 2 - 1;
      const th = r() * Math.PI * 2;
      const d = radius * (0.25 + 0.75 * Math.cbrt(r()));
      const s = Math.sqrt(1 - u * u);
      pos.set([d * s * Math.cos(th), d * u, d * s * Math.sin(th)], i * 3);
      const c = tint[Math.floor(r() * tint.length)].clone().multiplyScalar(0.45 + 0.55 * r());
      col.set([c.r, c.g, c.b], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return {geo: g, tex: glowTexture(1.6)};
  }, [count, radius, seed]);
  return (
    <points geometry={geo}>
      <pointsMaterial map={tex} size={size} sizeAttenuation vertexColors opacity={opacity} {...additive} />
    </points>
  );
};

/** Glowing sparks flying out from a centre (supernova debris). Positions are a pure function of `age`. */
export const Debris: React.FC<{
  age: number;
  count?: number;
  speed?: number;
  seed?: number;
  colors?: string[];
  size?: number;
  fade?: number;
  center?: Vec3;
  towardCamera?: Vec3;
}> = ({age, count = 700, speed = 9, seed = 9, colors = ['#ffd27a', '#ff8a4a', '#6fb8ff', '#ffffff'], size = 0.07, fade = 6, center = [0, 0, 0], towardCamera}) => {
  const data = useMemo(() => {
    const r = mulberry32(seed);
    return Array.from({length: count}, () => {
      let d: Vec3 = [r() * 2 - 1, r() * 2 - 1, r() * 2 - 1];
      const l = Math.hypot(...d) || 1;
      d = [d[0] / l, d[1] / l, d[2] / l];
      if (towardCamera && r() < 0.25) {
        const k = 0.5 + 0.3 * r();
        d = [d[0] * (1 - k) + towardCamera[0] * k, d[1] * (1 - k) + towardCamera[1] * k, d[2] * (1 - k) + towardCamera[2] * k];
        const l2 = Math.hypot(...d) || 1;
        d = [d[0] / l2, d[1] / l2, d[2] / l2];
      }
      return {d, v: speed * (0.3 + 0.7 * r()), c: new THREE.Color(colors[Math.floor(r() * colors.length)]).multiplyScalar(0.6 + 0.4 * r())};
    });
  }, [count, speed, seed, colors, towardCamera]);
  const {geo, tex} = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    const col = new Float32Array(count * 3);
    data.forEach((p, i) => col.set([p.c.r, p.c.g, p.c.b], i * 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return {geo: g, tex: glowTexture(1.5)};
  }, [count, data]);
  if (age <= 0) return null;
  const k = 1.3;
  const f = (1 - Math.exp(-k * age)) / k;
  const pos = geo.getAttribute('position') as THREE.BufferAttribute;
  data.forEach((p, i) => pos.setXYZ(i, center[0] + p.d[0] * p.v * f, center[1] + p.d[1] * p.v * f, center[2] + p.d[2] * p.v * f));
  pos.needsUpdate = true;
  geo.computeBoundingSphere();
  return (
    <points geometry={geo}>
      <pointsMaterial map={tex} size={size * 3.2} sizeAttenuation vertexColors opacity={Math.max(0, 1 - age / fade)} {...additive} />
    </points>
  );
};

/** Expanding shock shell. */
export const Shock: React.FC<{age: number; speed?: number; color?: string; center?: Vec3; life?: number}> = ({age, speed = 6, color = '#cfe6ff', center = [0, 0, 0], life = 1.6}) => {
  if (age <= 0 || age > life) return null;
  const u = age / life;
  const rad = speed * (1 - Math.exp(-2.2 * age)) / 2.2 + 0.2;
  return (
    <group position={center}>
      <mesh scale={rad}>
        <sphereGeometry args={[1, 64, 48]} />
        <meshBasicMaterial color={color} opacity={0.22 * (1 - u)} side={THREE.BackSide} {...additive} />
      </mesh>
      <Glow size={rad * 3.2} color={color} opacity={0.8 * (1 - u)} />
    </group>
  );
};

/** Biconcave red blood cell (Evans-Fung shape), axis along Y. */
export const useBloodCellGeometry = () =>
  useMemo(() => {
    // Profile from the bottom centre, out to the rim, back over the top to the top centre.
    // LatheGeometry needs this bottom-to-top order for its faces to point outward
    // (top-to-bottom draws the cell inside-out: it looks like an empty bowl when it turns).
    const pts: THREE.Vector2[] = [];
    const N = 48;
    const h = (x: number) => 0.5 * Math.sqrt(Math.max(0, 1 - x * x)) * (0.207 + 2.003 * x * x - 1.123 * x * x * x * x);
    for (let i = 0; i <= N; i++) {
      const x = Math.sin((i / N) * Math.PI * 0.5);
      pts.push(new THREE.Vector2(Math.max(1e-4, x), -h(x)));
    }
    for (let i = N - 1; i >= 0; i--) {
      const x = Math.sin((i / N) * Math.PI * 0.5);
      pts.push(new THREE.Vector2(Math.max(1e-4, x), h(x)));
    }
    const g = new THREE.LatheGeometry(pts, 72);
    g.computeVertexNormals();
    return g;
  }, []);

export const BloodCell: React.FC<{pos: Vec3; rot: Vec3; scale?: number; color?: string}> = ({pos, rot, scale = 1, color = '#c81e2c'}) => {
  const geo = useBloodCellGeometry();
  return (
    <mesh geometry={geo} position={pos} rotation={rot} scale={scale}>
      <meshPhysicalMaterial color={color} roughness={0.38} clearcoat={0.6} clearcoatRoughness={0.25} sheen={1} sheenRoughness={0.4} sheenColor="#ff9a8a" emissive="#4a0610" />
    </mesh>
  );
};

/** Planet Earth with an optional cut-away wedge showing mantle, outer core and inner core. */
export const Earth: React.FC<{radius: number; spin: number; open?: number; pos?: Vec3}> = ({radius, spin, open = 0, pos = [0, 0, 0]}) => {
  const tex = useMemo(() => earthTexture(3), []);
  const th = open * Math.PI * 0.5;
  const planes = useMemo(() => [new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0), new THREE.Plane(new THREE.Vector3(1, 0, 0), 0)], []);
  planes[0].normal.set(-1, 0, 0);
  planes[0].constant = pos[0];
  planes[1].normal.set(Math.cos(th), 0, -Math.sin(th));
  planes[1].constant = -(Math.cos(th) * pos[0] - Math.sin(th) * pos[2]);
  const clip = open > 0.001 ? planes : null;
  const layers: [number, number, string, string][] = [
    [1.0, 0.546, '#d9673a', 'mantle'],
    [0.546, 0.19, '#ffb347', 'outer core'],
    [0.19, 0.0, '#fff1b8', 'inner core'],
  ];
  return (
    <group position={pos}>
      <mesh rotation={[0.41, spin, 0]}>
        <sphereGeometry args={[radius, 96, 64]} />
        <meshStandardMaterial map={tex} roughness={0.7} metalness={0} clippingPlanes={clip} clipIntersection side={THREE.DoubleSide} />
      </mesh>
      {open > 0.001 ? (
        <>
          {layers.map(([ro, ri, col], i) => (
            <React.Fragment key={i}>
              <mesh rotation={[0, Math.PI / 2, 0]}>
                <ringGeometry args={[ri * radius, ro * radius, 96, 1, Math.PI / 2, Math.PI]} />
                <meshBasicMaterial color={col} side={THREE.DoubleSide} />
              </mesh>
              <mesh rotation={[0, th - Math.PI / 2, 0]}>
                <ringGeometry args={[ri * radius, ro * radius, 96, 1, -Math.PI / 2, Math.PI]} />
                <meshBasicMaterial color={col} side={THREE.DoubleSide} />
              </mesh>
            </React.Fragment>
          ))}
          <Glow size={radius * 1.1} color="#ffcf70" opacity={0.55 * open} depthTest={false} />
        </>
      ) : null}
    </group>
  );
};

/** Irregular dwarf galaxy as a cloud of points (for the Large Magellanic Cloud). */
export const DwarfGalaxy: React.FC<{seed?: number; count?: number; size?: number; opacity?: number}> = ({seed = 31, count = 4000, size = 0.07, opacity = 1}) => {
  const {geo, tex} = useMemo(() => {
    const r = mulberry32(seed);
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const gauss = () => (r() + r() + r() + r() - 2) / 2;
    const tints = ['#cfe0ff', '#ffffff', '#ffd9b0', '#9fbfff', '#ff9fc0'];
    for (let i = 0; i < count; i++) {
      let x;
      let y;
      if (i % 3 === 0) {
        x = gauss() * 2.6;
        y = gauss() * 0.45 + x * 0.12; // the bar
      } else {
        const a = r() * Math.PI * 2;
        const d = Math.pow(r(), 0.7) * 3.2;
        x = Math.cos(a) * d * 1.1 + 0.4;
        y = Math.sin(a) * d * 0.75 + 0.3;
      }
      const z = gauss() * 0.35;
      pos.set([x, y, z], i * 3);
      const c = new THREE.Color(tints[Math.floor(r() * tints.length)]).multiplyScalar(0.35 + 0.65 * r());
      col.set([c.r, c.g, c.b], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return {geo: g, tex: glowTexture(1.4)};
  }, [seed, count]);
  return (
    <points geometry={geo}>
      <pointsMaterial map={tex} size={size} sizeAttenuation vertexColors opacity={opacity} {...additive} />
    </points>
  );
};

export type Layer = {r: number; color: string; label: string};

/**
 * A massive star cut open like an onion. `open` 0..1 swings the cut open (a quarter wedge facing
 * the camera's +x/+z side). `glowCore` lights the centre. Shells are hollow; the cut faces are rings.
 */
// ---------------------------------------------------------------- onion star (cutaway of a massive star's burning shells)
// Upgraded 19 Dec 2026 (owner: "more detailed, much better"): the cut faces and inner shells are shaded with moving plasma
// noise, each layer is hotter toward its inner edge, boundaries glow, the core is white-hot, and sparks drift outward.
const hexRGB = (hex: string): [number, number, number] => {
  const c = new THREE.Color(hex);
  const out = {r: 0, g: 0, b: 0};
  c.getRGB(out as THREE.RGB, THREE.SRGBColorSpace);
  return [out.r, out.g, out.b];
};
const ONION_NOISE = `
float oh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float on(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(oh(i), oh(i + vec2(1.0, 0.0)), u.x), mix(oh(i + vec2(0.0, 1.0)), oh(i + vec2(1.0, 1.0)), u.x), u.y); }
float ofbm(vec2 p){ float v = 0.0, a = 0.5; for (int k = 0; k < 5; k++) { v += a * on(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; } return v; }
`;
const ONION_FACE_VS = `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const ONION_FACE_FS = `
uniform float uRad[8]; uniform vec3 uCol[8]; uniform int uN; uniform int uHi; uniform float uT; uniform float uCore; uniform float uSeed;
varying vec2 vP;
${ONION_NOISE}
void main(){
  float r = length(vP);
  if (r > uRad[0]) discard;
  int idx = 0; float outer = uRad[0]; float inner = 0.0;
  for (int i = 0; i < 8; i++) {
    if (i >= uN) break;
    if (r < uRad[i]) { idx = i; outer = uRad[i]; inner = (i + 1 < uN) ? uRad[i + 1] : 0.0; }
  }
  vec3 col = uCol[0];
  for (int i = 0; i < 8; i++) { if (i == idx) col = uCol[i]; }
  float t = clamp((r - inner) / max(outer - inner, 1e-4), 0.0, 1.0);
  // turbulent convection, swirling slowly around the centre
  float ang = atan(vP.y, vP.x);
  vec2 q = vec2(ang * 2.2 + uT * 0.05 * (1.0 + float(idx)), r * 9.0 - uT * 0.25) + uSeed;
  float n = ofbm(q * 1.6);
  float n2 = ofbm(q * 3.4 + vec2(uT * 0.2, 0.0));
  vec3 c = col * (0.72 + 0.5 * (1.0 - t)) * (0.8 + 0.42 * n);
  c += col * 0.35 * smoothstep(0.58, 0.85, n2);
  if (idx == uHi) c *= 1.3 + 0.12 * sin(uT * 4.0);
  // glowing boundary at the top of each layer, softer shadow just below it
  float w = 0.011;
  c *= 1.0 - 0.25 * exp(-pow((outer - r - 2.2 * w) / (1.6 * w), 2.0));
  c = mix(c, vec3(1.0, 0.97, 0.88), 0.6 * exp(-pow((r - outer) / w, 2.0)));
  // white-hot core
  float core = exp(-pow(r / (0.16 * uRad[0]), 2.0));
  c += vec3(1.0, 0.9, 0.7) * core * (0.35 + 0.9 * uCore);
  gl_FragColor = vec4(c, 1.0);
}`;
const ONION_SHELL_VS = `
#include <clipping_planes_pars_vertex>
varying vec2 vUv; varying vec3 vN; varying vec3 vV;
void main(){
  vUv = uv; vN = normalize(normalMatrix * normal);
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); vV = normalize(-mvPosition.xyz);
  gl_Position = projectionMatrix * mvPosition;
  #include <clipping_planes_vertex>
}`;
const ONION_SHELL_FS = `
#include <clipping_planes_pars_fragment>
uniform vec3 uCol; uniform float uT; uniform float uHot; uniform float uSeed;
varying vec2 vUv; varying vec3 vN; varying vec3 vV;
${ONION_NOISE}
void main(){
  #include <clipping_planes_fragment>
  vec2 q = vec2(vUv.x * 18.0 + uT * 0.06, vUv.y * 9.0 - uT * 0.08) + uSeed;
  float n = ofbm(q);
  float cell = smoothstep(0.45, 0.8, ofbm(q * 2.2 + 3.0));
  float mu = abs(dot(vN, vV));
  vec3 c = uCol * (0.55 + 0.35 * n + 0.25 * cell) * (0.75 + 0.35 * mu);
  c *= 1.0 + 0.35 * uHot;
  gl_FragColor = vec4(c, 1.0);
}`;

const OnionFace: React.FC<{rot: Vec3; start: number; rad: number[]; cols: [number, number, number][]; hi: number; t: number; core: number; seed: number}> = ({rot, start, rad, cols, hi, t, core, seed}) => {
  const geo = useMemo(() => new THREE.CircleGeometry(1, 160, start, Math.PI), [start]);
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uRad: {value: new Array(8).fill(0)},
          uCol: {value: Array.from({length: 8}, () => new THREE.Vector3())},
          uN: {value: 0},
          uHi: {value: -1},
          uT: {value: 0},
          uCore: {value: 0},
          uSeed: {value: seed},
        },
        vertexShader: ONION_FACE_VS,
        fragmentShader: ONION_FACE_FS,
        side: THREE.DoubleSide,
      }),
    [seed],
  );
  const R = rad[0];
  mat.uniforms.uN.value = Math.min(8, rad.length);
  for (let i = 0; i < 8; i++) {
    mat.uniforms.uRad.value[i] = i < rad.length ? rad[i] / R : 0;
    const c = cols[i] ?? [0, 0, 0];
    (mat.uniforms.uCol.value[i] as THREE.Vector3).set(c[0], c[1], c[2]);
  }
  mat.uniforms.uHi.value = hi;
  mat.uniforms.uT.value = t;
  mat.uniforms.uCore.value = core;
  return <mesh geometry={geo} material={mat} rotation={rot} scale={R} />;
};

const OnionShell: React.FC<{r: number; color: [number, number, number]; hot: number; t: number; seed: number; clip?: THREE.Plane[]}> = ({r, color, hot, t, seed, clip}) => {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {uCol: {value: new THREE.Vector3()}, uT: {value: 0}, uHot: {value: 0}, uSeed: {value: seed}},
        vertexShader: ONION_SHELL_VS,
        fragmentShader: ONION_SHELL_FS,
        side: THREE.DoubleSide,
        clipping: true,
      }),
    [seed],
  );
  mat.uniforms.uCol.value.set(color[0], color[1], color[2]);
  mat.uniforms.uT.value = t;
  mat.uniforms.uHot.value = hot;
  mat.clippingPlanes = clip ?? null;
  mat.clipIntersection = true;
  return (
    <mesh scale={r} material={mat}>
      <sphereGeometry args={[1, 96, 64]} />
    </mesh>
  );
};

// sparks drifting outward from the core inside the open wedge
const OnionSparks: React.FC<{radius: number; th: number; t: number; amount: number}> = ({radius, th, t, amount}) => {
  const seeds = useMemo(() => {
    const r = mulberry32(3117);
    return Array.from({length: 70}, () => ({a: r(), y: r() * 2 - 1, ph: r(), sp: 0.06 + 0.08 * r(), s: 0.5 + r()}));
  }, []);
  if (amount <= 0.01) return null;
  return (
    <>
      {seeds.map((p, i) => {
        const u = (p.ph + t * p.sp) % 1;
        const rr = radius * (0.08 + 0.88 * u);
        const az = Math.PI / 2 - p.a * th; // between the two cut planes
        const el = p.y * 0.9;
        const pos: Vec3 = [rr * Math.cos(el) * Math.sin(az), rr * Math.sin(el), rr * Math.cos(el) * Math.cos(az)];
        const fade = Math.sin(Math.PI * u);
        return <Glow key={i} pos={pos} size={radius * 0.05 * p.s} color={u < 0.4 ? '#fff4d6' : '#ffc070'} opacity={0.85 * fade * amount} depthTest={false} />;
      })}
    </>
  );
};

export const OnionStar: React.FC<{
  radius: number;
  layers: Layer[]; // outermost first, r as a fraction of radius
  open: number;
  spin?: number;
  highlight?: number; // index of a layer to brighten, -1 for none
  glowCore?: number;
  squeeze?: number[]; // per-layer scale (collapse)
  t?: number; // animation time in seconds (defaults to spin / 0.02, which is how the scenes drive it)
  sparks?: number; // 0..1, sparks drifting out of the core in the open wedge
}> = ({radius, layers, open, spin = 0, highlight = -1, glowCore = 0, squeeze, t, sparks = 1}) => {
  const time = t ?? spin / 0.02;
  const th = open * Math.PI * 0.5;
  const planes = useMemo(() => [new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0), new THREE.Plane(new THREE.Vector3(1, 0, 0), 0)], []);
  planes[1].normal.set(Math.cos(th), 0, -Math.sin(th));
  const clip = open > 0.001 ? planes : undefined;
  const rad = layers.map((L, i) => L.r * radius * (squeeze?.[i] ?? 1));
  const cols = layers.map((L) => hexRGB(L.color));
  return (
    <group>
      <GlowStar radius={radius * (squeeze?.[0] ?? 1)} colors={['#ffc070', '#fff1c8', '#ff8a3a']} rim="#ffb070" halo="#ff9a4a" haloSize={3.4} haloOpacity={0.75} spin={spin} seed={11} clip={clip} />
      {open > 0.001 ? (
        <>
          {layers.map((L, i) => (i > 0 ? <OnionShell key={i} r={rad[i]} color={cols[i]} hot={i === highlight ? 1 : 0} t={time} seed={i * 7.3} clip={clip} /> : null))}
          <OnionFace rot={[0, Math.PI / 2, 0]} start={Math.PI / 2} rad={rad} cols={cols} hi={highlight} t={time} core={glowCore} seed={1.3} />
          <OnionFace rot={[0, th - Math.PI / 2, 0]} start={-Math.PI / 2} rad={rad} cols={cols} hi={highlight} t={time} core={glowCore} seed={5.1} />
          <OnionSparks radius={rad[0]} th={th} t={time} amount={sparks * Math.min(1, open * 2)} />
        </>
      ) : null}
      {glowCore > 0 ? <Glow size={radius * 1.4 * glowCore} color="#ffb070" opacity={0.9 * glowCore} depthTest={false} /> : null}
      <Glow size={radius * 0.35} color="#fff6e0" opacity={open > 0.001 ? 0.55 + 0.35 * glowCore : 0} depthTest={false} />
    </group>
  );
};
