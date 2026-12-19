// Everyday objects for episodes and covers: a computer chip, a silicon wafer, a quartz crystal,
// a lithium-ion cell and a water molecule. Pure functions of their props (deterministic frames).
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {mulberry32, type Vec3} from '../../lib/nucleus';
import {Glow} from './Bodies';

const canvas = (w: number, h: number) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
};

let circuitTex: THREE.Texture | null = null;
/** Glowing circuit pattern for a chip's die (blue traces on near-black). */
export const circuitTexture = () => {
  if (circuitTex) return circuitTex;
  const c = canvas(512, 512);
  const g = c.getContext('2d')!;
  g.fillStyle = '#0a1224';
  g.fillRect(0, 0, 512, 512);
  const r = mulberry32(808);
  g.lineCap = 'round';
  for (let i = 0; i < 140; i++) {
    let x = Math.floor(r() * 32) * 16;
    let y = Math.floor(r() * 32) * 16;
    g.strokeStyle = r() < 0.75 ? 'rgba(90,190,255,0.85)' : 'rgba(255,200,110,0.85)';
    g.lineWidth = r() < 0.7 ? 2 : 4;
    g.beginPath();
    g.moveTo(x, y);
    for (let k = 0; k < 4; k++) {
      if (r() < 0.5) x += (r() < 0.5 ? -1 : 1) * 16 * (1 + Math.floor(r() * 4));
      else y += (r() < 0.5 ? -1 : 1) * 16 * (1 + Math.floor(r() * 4));
      g.lineTo(x, y);
    }
    g.stroke();
    g.fillStyle = g.strokeStyle;
    g.beginPath();
    g.arc(x, y, 4, 0, Math.PI * 2);
    g.fill();
  }
  for (let i = 0; i < 24; i++) {
    g.fillStyle = 'rgba(120,200,255,0.25)';
    g.fillRect(Math.floor(r() * 28) * 16, Math.floor(r() * 28) * 16, 48, 32);
  }
  circuitTex = new THREE.CanvasTexture(c);
  circuitTex.colorSpace = THREE.SRGBColorSpace;
  return circuitTex;
};

let waferTex: THREE.Texture | null = null;
/** A wafer covered in a grid of chips, with the rainbow sheen of real wafers. */
export const waferTexture = () => {
  if (waferTex) return waferTex;
  const c = canvas(1024, 1024);
  const g = c.getContext('2d')!;
  const grd = g.createLinearGradient(0, 0, 1024, 1024);
  ['#6f7fb8', '#9a7fd0', '#5fb0c8', '#a8c070', '#c89a70', '#7f8fd0'].forEach((col, i, a) => grd.addColorStop(i / (a.length - 1), col));
  g.fillStyle = grd;
  g.fillRect(0, 0, 1024, 1024);
  g.strokeStyle = 'rgba(10,15,30,0.55)';
  g.lineWidth = 3;
  for (let i = 0; i <= 1024; i += 64) {
    g.beginPath();
    g.moveTo(i, 0);
    g.lineTo(i, 1024);
    g.stroke();
    g.beginPath();
    g.moveTo(0, i);
    g.lineTo(1024, i);
    g.stroke();
  }
  waferTex = new THREE.CanvasTexture(c);
  waferTex.colorSpace = THREE.SRGBColorSpace;
  return waferTex;
};

/** A computer chip: dark package, glowing die, gold pins on four sides. */
export const Chip: React.FC<{pos?: Vec3; rot?: Vec3; scale?: number; glow?: number}> = ({pos = [0, 0, 0], rot = [0, 0, 0], scale = 1, glow = 0.6}) => {
  const mats = useMemo(
    () => ({
      body: new THREE.MeshPhysicalMaterial({color: '#161b28', roughness: 0.45, metalness: 0.3, clearcoat: 0.6}),
      die: new THREE.MeshStandardMaterial({map: circuitTexture(), emissive: new THREE.Color('#ffffff'), emissiveMap: circuitTexture(), emissiveIntensity: 0.8, roughness: 0.3, metalness: 0.2}),
      pin: new THREE.MeshPhysicalMaterial({color: '#e8c46a', roughness: 0.25, metalness: 1, clearcoat: 0.5}),
    }),
    [],
  );
  (mats.die as THREE.MeshStandardMaterial).emissiveIntensity = 0.4 + 0.8 * glow;
  const pins = useMemo(() => {
    const out: {p: Vec3; s: Vec3}[] = [];
    for (let k = 0; k < 10; k++) {
      const u = -0.9 + (k / 9) * 1.8;
      out.push({p: [u, -0.04, 1.2], s: [0.09, 0.05, 0.3]}, {p: [u, -0.04, -1.2], s: [0.09, 0.05, 0.3]}, {p: [1.2, -0.04, u], s: [0.3, 0.05, 0.09]}, {p: [-1.2, -0.04, u], s: [0.3, 0.05, 0.09]});
    }
    return out;
  }, []);
  return (
    <group position={pos} rotation={rot} scale={scale}>
      <mesh material={mats.body}>
        <boxGeometry args={[2.2, 0.22, 2.2]} />
      </mesh>
      <mesh material={mats.die} position={[0, 0.125, 0]}>
        <boxGeometry args={[1.5, 0.03, 1.5]} />
      </mesh>
      {pins.map((p, i) => (
        <mesh key={i} material={mats.pin} position={p.p} scale={p.s}>
          <boxGeometry args={[1, 1, 1]} />
        </mesh>
      ))}
      <Glow pos={[0, 0.4, 0]} size={3.2} color="#5abfff" opacity={0.35 * glow} />
    </group>
  );
};

/** A silicon wafer: a thin disc covered with chips. */
export const Wafer: React.FC<{pos?: Vec3; rot?: Vec3; scale?: number}> = ({pos = [0, 0, 0], rot = [0, 0, 0], scale = 1}) => {
  const mat = useMemo(() => new THREE.MeshPhysicalMaterial({map: waferTexture(), roughness: 0.15, metalness: 0.6, clearcoat: 1, iridescence: 0.8}), []);
  const edge = useMemo(() => new THREE.MeshPhysicalMaterial({color: '#9aa3b8', roughness: 0.2, metalness: 0.9}), []);
  return (
    <group position={pos} rotation={rot} scale={scale}>
      <mesh material={edge}>
        <cylinderGeometry args={[1.6, 1.6, 0.05, 96]} />
      </mesh>
      <mesh material={mat} position={[0, 0.027, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1.58, 96]} />
      </mesh>
    </group>
  );
};

/** A quartz crystal: hexagonal prism with a pointed tip. */
export const Quartz: React.FC<{pos?: Vec3; rot?: Vec3; scale?: number; color?: string}> = ({pos = [0, 0, 0], rot = [0, 0, 0], scale = 1, color = '#e6f2ff'}) => {
  const mat = useMemo(() => new THREE.MeshPhysicalMaterial({color, roughness: 0.08, metalness: 0.1, clearcoat: 1, transparent: true, opacity: 0.85, flatShading: true, emissive: new THREE.Color(color), emissiveIntensity: 0.15}), [color]);
  return (
    <group position={pos} rotation={rot} scale={scale}>
      <mesh material={mat}>
        <cylinderGeometry args={[0.45, 0.45, 1.8, 6]} />
      </mesh>
      <mesh material={mat} position={[0, 1.25, 0]}>
        <coneGeometry args={[0.45, 0.7, 6]} />
      </mesh>
    </group>
  );
};

let cellTex: THREE.Texture | null = null;
/** The printed wrap of an 18650-style cell: purple, "Li-ion", a lightning bolt, a + mark. */
export const cellWrapTexture = () => {
  if (cellTex) return cellTex;
  const c = canvas(1024, 512);
  const g = c.getContext('2d')!;
  const grd = g.createLinearGradient(0, 0, 0, 512);
  grd.addColorStop(0, '#6a3fd8');
  grd.addColorStop(0.5, '#8b5cf0');
  grd.addColorStop(1, '#5a32c0');
  g.fillStyle = grd;
  g.fillRect(0, 0, 1024, 512);
  g.fillStyle = 'rgba(255,255,255,0.9)';
  g.fillRect(0, 40, 1024, 10);
  g.fillRect(0, 462, 1024, 10);
  // front panel (u around 0.25-0.75 faces the camera with the default cylinder UVs)
  g.save();
  g.translate(745, 256);
  g.rotate(-Math.PI / 2);
  g.fillStyle = '#ffffff';
  g.font = '800 120px Inter Display, Inter, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('Li-ion', 0, -20);
  g.font = '600 46px Inter Display, Inter, sans-serif';
  g.fillStyle = 'rgba(255,255,255,0.85)';
  g.fillText('3.7 V', 0, 75);
  g.restore();
  // lightning bolt
  g.fillStyle = '#ffd34d';
  g.beginPath();
  g.moveTo(585, 175);
  g.lineTo(545, 270);
  g.lineTo(580, 270);
  g.lineTo(552, 350);
  g.lineTo(620, 245);
  g.lineTo(585, 245);
  g.lineTo(610, 175);
  g.closePath();
  g.fill();
  g.font = '800 90px Inter Display, Inter, sans-serif';
  g.fillStyle = '#ffffff';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('+', 900, 256);
  cellTex = new THREE.CanvasTexture(c);
  cellTex.colorSpace = THREE.SRGBColorSpace;
  return cellTex;
};

/** A cylindrical lithium-ion cell (18650 style): printed metal can, steel caps, + terminal, glowing ions around it. */
export const LiCell: React.FC<{pos?: Vec3; rot?: Vec3; scale?: number; t?: number; color?: string}> = ({pos = [0, 0, 0], rot = [0, 0, 0], scale = 1, t = 0, color = '#c8a2ff'}) => {
  const mats = useMemo(
    () => ({
      wrap: new THREE.MeshPhysicalMaterial({map: cellWrapTexture(), roughness: 0.3, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.12}),
      steel: new THREE.MeshPhysicalMaterial({color: '#e6ebf3', roughness: 0.3, metalness: 0.55, clearcoat: 0.6, emissive: new THREE.Color('#3a3f55'), emissiveIntensity: 0.4}),
      ring: new THREE.MeshStandardMaterial({color: '#1a1530', roughness: 0.6}),
    }),
    [],
  );
  const ions = useMemo(() => {
    const r = mulberry32(95);
    return Array.from({length: 28}, () => ({a: r() * 6.28, y: (r() - 0.5) * 2.8, rr: 1.05 + 0.35 * r(), sp: 0.5 + 0.6 * r()}));
  }, []);
  return (
    <group position={pos} rotation={rot} scale={scale}>
      <mesh material={mats.wrap} rotation={[0, Math.PI / 2, 0]}>
        <cylinderGeometry args={[0.8, 0.8, 3.0, 96, 1, true]} />
      </mesh>
      <mesh material={mats.steel} position={[0, 1.53, 0]}>
        <cylinderGeometry args={[0.8, 0.8, 0.06, 96]} />
      </mesh>
      <mesh material={mats.ring} position={[0, 1.57, 0]}>
        <cylinderGeometry args={[0.62, 0.62, 0.03, 96]} />
      </mesh>
      <mesh material={mats.steel} position={[0, 1.62, 0]}>
        <cylinderGeometry args={[0.32, 0.36, 0.12, 64]} />
      </mesh>
      <mesh material={mats.steel} position={[0, -1.53, 0]}>
        <cylinderGeometry args={[0.8, 0.8, 0.06, 96]} />
      </mesh>
      {ions.map((s, i) => {
        const a = s.a + t * s.sp;
        return <Glow key={i} pos={[Math.cos(a) * s.rr, s.y, Math.sin(a) * s.rr]} size={0.28} color={color} opacity={0.85} />;
      })}
    </group>
  );
};

/** A water molecule (H2O): red oxygen, two pale cyan hydrogens. */
export const Water: React.FC<{pos?: Vec3; rot?: Vec3; scale?: number; hGlow?: number}> = ({pos = [0, 0, 0], rot = [0, 0, 0], scale = 1, hGlow = 0.2}) => {
  const mats = useMemo(
    () => ({
      o: new THREE.MeshPhysicalMaterial({color: '#ff6b5c', roughness: 0.28, clearcoat: 0.9, clearcoatRoughness: 0.15}),
      h: new THREE.MeshPhysicalMaterial({color: '#bdefff', roughness: 0.28, clearcoat: 0.9, clearcoatRoughness: 0.15, emissive: new THREE.Color('#4fd8ff'), emissiveIntensity: 0.2}),
    }),
    [],
  );
  (mats.h as THREE.MeshPhysicalMaterial).emissiveIntensity = hGlow;
  return (
    <group position={pos} rotation={rot} scale={scale}>
      <mesh material={mats.o}>
        <sphereGeometry args={[0.5, 64, 48]} />
      </mesh>
      {([[0.617, -0.477, 0], [-0.617, -0.477, 0]] as Vec3[]).map((h, i) => (
        <mesh key={i} material={mats.h} position={h}>
          <sphereGeometry args={[0.34, 48, 32]} />
        </mesh>
      ))}
    </group>
  );
};

/** DNA double helix: phosphate-sugar backbones (phosphates in `pColor`) and base-pair rungs. Axis along Y. */
export const DNA: React.FC<{pos?: Vec3; rot?: Vec3; scale?: number; turns?: number; spin?: number; pColor?: string; hi?: number}> = ({pos = [0, 0, 0], rot = [0, 0, 0], scale = 1, turns = 2, spin = 0, pColor = '#ffa05a', hi = 0}) => {
  const n = Math.round(turns * 10);
  const mats = useMemo(
    () => ({
      p: new THREE.MeshPhysicalMaterial({color: pColor, roughness: 0.3, clearcoat: 0.8, emissive: new THREE.Color(pColor), emissiveIntensity: 0.2}),
      s: new THREE.MeshPhysicalMaterial({color: '#e8ecf4', roughness: 0.35, clearcoat: 0.6}),
      bases: ['#5ab0ff', '#7fe08a', '#ff6b7a', '#ffd25a'].map((c) => new THREE.MeshStandardMaterial({color: c, roughness: 0.45})),
    }),
    [pColor],
  );
  (mats.p as THREE.MeshPhysicalMaterial).emissiveIntensity = 0.2 + 0.9 * hi;
  const R = 0.9;
  const dy = 0.34;
  const items: React.ReactNode[] = [];
  for (let i = 0; i < n; i++) {
    const a = i * ((Math.PI * 2) / 10) + spin;
    const y = (i - (n - 1) / 2) * dy;
    const A: Vec3 = [R * Math.cos(a), y, R * Math.sin(a)];
    const B: Vec3 = [R * Math.cos(a + Math.PI), y, R * Math.sin(a + Math.PI)];
    const mid: Vec3 = [0, y, 0];
    items.push(<mesh key={`pa${i}`} material={i % 2 ? mats.s : mats.p} position={A} scale={i % 2 ? 0.15 : 0.19}><sphereGeometry args={[1, 24, 16]} /></mesh>);
    items.push(<mesh key={`pb${i}`} material={i % 2 ? mats.p : mats.s} position={B} scale={i % 2 ? 0.19 : 0.15}><sphereGeometry args={[1, 24, 16]} /></mesh>);
    // two half-rungs (a base pair), each a thin cylinder pointing at the axis
    [A, B].forEach((P, k) => {
      const c: Vec3 = [(P[0] + mid[0]) / 2, y, (P[2] + mid[2]) / 2];
      const ang = Math.atan2(P[2], P[0]);
      items.push(
        <mesh key={`r${i}${k}`} material={mats.bases[(i + k * 2) % 4]} position={c} rotation={[0, -ang, Math.PI / 2]}>
          <cylinderGeometry args={[0.07, 0.07, R * 0.95, 12]} />
        </mesh>,
      );
    });
  }
  return (
    <group position={pos} rotation={rot} scale={scale}>
      {items}
    </group>
  );
};

/** A cartoon bone: a shaft with two knobs at each end. Axis along Y. */
export const Bone: React.FC<{pos?: Vec3; rot?: Vec3; scale?: number; color?: string}> = ({pos = [0, 0, 0], rot = [0, 0, 0], scale = 1, color = '#f2ead8'}) => {
  const mat = useMemo(() => new THREE.MeshPhysicalMaterial({color, roughness: 0.55, clearcoat: 0.3, sheen: 0.4}), [color]);
  return (
    <group position={pos} rotation={rot} scale={scale}>
      <mesh material={mat}>
        <cylinderGeometry args={[0.28, 0.28, 2.6, 48]} />
      </mesh>
      {[1.35, -1.35].map((y) =>
        [-0.28, 0.28].map((x) => (
          <mesh key={`${y}${x}`} material={mat} position={[x, y, 0]}>
            <sphereGeometry args={[0.42, 48, 32]} />
          </mesh>
        )),
      )}
    </group>
  );
};

/** ATP: an adenosine cluster with a tail of three phosphate groups (orange), the last one glowing. */
export const ATP: React.FC<{pos?: Vec3; rot?: Vec3; scale?: number; spark?: number; pColor?: string}> = ({pos = [0, 0, 0], rot = [0, 0, 0], scale = 1, spark = 0, pColor = '#ffa05a'}) => {
  const mats = useMemo(
    () => ({
      ad: new THREE.MeshPhysicalMaterial({color: '#6fa8ff', roughness: 0.35, clearcoat: 0.6}),
      p: new THREE.MeshPhysicalMaterial({color: pColor, roughness: 0.3, clearcoat: 0.8, emissive: new THREE.Color(pColor), emissiveIntensity: 0.25}),
      o: new THREE.MeshPhysicalMaterial({color: '#ff6b5c', roughness: 0.35, clearcoat: 0.6}),
    }),
    [pColor],
  );
  const ad: Vec3[] = [[-1.9, 0.1, 0], [-1.5, 0.5, 0.2], [-1.4, -0.3, -0.1], [-2.3, -0.2, 0.15], [-1.0, 0.1, 0]];
  const ps: Vec3[] = [[-0.1, 0, 0], [0.9, 0, 0], [1.9, 0, 0]];
  return (
    <group position={pos} rotation={rot} scale={scale}>
      {ad.map((p, i) => (
        <mesh key={`a${i}`} material={mats.ad} position={p} scale={0.36}><sphereGeometry args={[1, 32, 24]} /></mesh>
      ))}
      {ps.map((p, i) => (
        <React.Fragment key={`p${i}`}>
          <mesh material={mats.p} position={p} scale={0.36}><sphereGeometry args={[1, 32, 24]} /></mesh>
          {[[0, 0.42, 0], [0, -0.42, 0], [0, 0, 0.42]].map((o, k) => (
            <mesh key={k} material={mats.o} position={[p[0] + o[0], p[1] + o[1], p[2] + o[2]]} scale={0.2}><sphereGeometry args={[1, 24, 16]} /></mesh>
          ))}
        </React.Fragment>
      ))}
      <Glow pos={[2.4, 0, 0.3]} size={1.2 + 2.2 * spark} color="#ffe08a" opacity={0.3 + 0.7 * spark} />
    </group>
  );
};

/** A glossy cartoon heart; `beat` 0..1 swells it. */
export const Heart: React.FC<{pos?: Vec3; rot?: Vec3; scale?: number; beat?: number}> = ({pos = [0, 0, 0], rot = [0, 0, 0], scale = 1, beat = 0}) => {
  const mat = useMemo(() => new THREE.MeshPhysicalMaterial({color: '#e0304a', roughness: 0.3, clearcoat: 0.9, clearcoatRoughness: 0.15, emissive: new THREE.Color('#ff3050'), emissiveIntensity: 0.1}), []);
  (mat as THREE.MeshPhysicalMaterial).emissiveIntensity = 0.1 + 0.5 * beat;
  const s = scale * (1 + 0.08 * beat);
  return (
    <group position={pos} rotation={rot} scale={s}>
      <mesh material={mat} position={[-0.42, 0.25, 0]}>
        <sphereGeometry args={[0.58, 48, 32]} />
      </mesh>
      <mesh material={mat} position={[0.42, 0.25, 0]}>
        <sphereGeometry args={[0.58, 48, 32]} />
      </mesh>
      <mesh material={mat} position={[0, -0.55, 0]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[0.98, 1.45, 48]} />
      </mesh>
    </group>
  );
};
