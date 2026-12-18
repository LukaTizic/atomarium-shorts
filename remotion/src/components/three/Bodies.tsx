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
export const OnionStar: React.FC<{
  radius: number;
  layers: Layer[]; // outermost first, r as a fraction of radius
  open: number;
  spin?: number;
  highlight?: number; // index of a layer to brighten, -1 for none
  glowCore?: number;
  squeeze?: number[]; // per-layer scale (collapse)
}> = ({radius, layers, open, spin = 0, highlight = -1, glowCore = 0, squeeze}) => {
  const th = open * Math.PI * 0.5;
  const planes = useMemo(() => [new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0), new THREE.Plane(new THREE.Vector3(1, 0, 0), 0)], []);
  planes[1].normal.set(Math.cos(th), 0, -Math.sin(th));
  const clip = open > 0.001 ? planes : undefined;
  return (
    <group>
      <GlowStar radius={radius * (squeeze?.[0] ?? 1)} colors={['#ffc070', '#fff1c8', '#ff8a3a']} rim="#ffb070" halo="#ff9a4a" haloSize={3.4} haloOpacity={0.75} spin={spin} seed={11} clip={clip} />
      {open > 0.001
        ? layers.map((L, i) => {
            const s = squeeze?.[i] ?? 1;
            const inner = (layers[i + 1]?.r ?? 0) * radius * (squeeze?.[i + 1] ?? 1);
            const outer = L.r * radius * s;
            const hot = i === highlight ? 1 : 0;
            const col = new THREE.Color(L.color).multiplyScalar(0.8 + 0.5 * hot);
            return (
              <React.Fragment key={i}>
                {i > 0 ? (
                  <mesh scale={outer}>
                    <sphereGeometry args={[1, 80, 56]} />
                    <meshStandardMaterial color={L.color} emissive={L.color} emissiveIntensity={0.35 + 0.6 * hot} roughness={0.5} side={THREE.DoubleSide} clippingPlanes={clip} clipIntersection />
                  </mesh>
                ) : null}
                <mesh rotation={[0, Math.PI / 2, 0]}>
                  <ringGeometry args={[inner, outer, 128, 1, Math.PI / 2, Math.PI]} />
                  <meshBasicMaterial color={col} side={THREE.DoubleSide} />
                </mesh>
                <mesh rotation={[0, th - Math.PI / 2, 0]}>
                  <ringGeometry args={[inner, outer, 128, 1, -Math.PI / 2, Math.PI]} />
                  <meshBasicMaterial color={col} side={THREE.DoubleSide} />
                </mesh>
              </React.Fragment>
            );
          })
        : null}
      {glowCore > 0 ? <Glow size={radius * 1.4 * glowCore} color="#ffb070" opacity={0.9 * glowCore} depthTest={false} /> : null}
    </group>
  );
};
