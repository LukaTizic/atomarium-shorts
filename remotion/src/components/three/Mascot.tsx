// The Atomarium mascot: a friendly atom (glossy nucleus body with a face, three electron orbits around it).
// Built for carousel covers now and as the on-screen narrator of the long YouTube videos later:
// `mouth` (0 closed .. 1 open) can follow the narration, `blink` (0 open .. 1 shut), `t` spins the electrons.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Glow} from './Bodies';
import type {Vec3} from '../../lib/nucleus';

export const MASCOT = {body: '#5cc8ff', bodyDeep: '#1f6dff', orbit: '#ffbf47', cheek: '#ff7aa8'};

export const AtomMascot: React.FC<{pos?: Vec3; scale?: number; t?: number; mouth?: number; blink?: number; look?: [number, number]; tilt?: number}> = ({
  pos = [0, 0, 0],
  scale = 1,
  t = 0,
  mouth = 0,
  blink = 0,
  look = [0, 0],
  tilt = 0,
}) => {
  const mats = useMemo(
    () => ({
      body: new THREE.MeshPhysicalMaterial({color: MASCOT.body, emissive: MASCOT.bodyDeep, emissiveIntensity: 0.35, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.15, sheen: 0.4}),
      white: new THREE.MeshPhysicalMaterial({color: '#ffffff', roughness: 0.2, clearcoat: 1}),
      pupil: new THREE.MeshStandardMaterial({color: '#0b1430', roughness: 0.3}),
      shine: new THREE.MeshBasicMaterial({color: '#ffffff'}),
      mouth: new THREE.MeshStandardMaterial({color: '#0b1430', roughness: 0.5}),
      tongue: new THREE.MeshStandardMaterial({color: '#ff6a8a', roughness: 0.6}),
      ring: new THREE.MeshBasicMaterial({color: MASCOT.orbit, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false}),
      electron: new THREE.MeshBasicMaterial({color: '#fff1c8'}),
    }),
    [],
  );
  // classic atom-symbol orbits: three ellipses 60 degrees apart, wide enough to pass outside the face
  const orbits: {z: number; ph: number; speed: number}[] = [
    {z: 0, ph: 0.0, speed: 1.0},
    {z: Math.PI / 3, ph: 3.5, speed: 0.85},
    {z: (2 * Math.PI) / 3, ph: 5.9, speed: 1.15},
  ];
  const TILT = 0.85;
  const eyeY = 0.16;
  const eyeX = 0.34;
  const eyeOpen = Math.max(0.08, 1 - blink);
  return (
    <group position={pos} scale={scale} rotation={[0, 0, tilt]}>
      {/* soft glow behind */}
      <Glow pos={[0, 0, -0.6]} size={3.4} color={MASCOT.body} opacity={0.32} />
      {/* body */}
      <mesh material={mats.body}>
        <sphereGeometry args={[1, 64, 48]} />
      </mesh>
      {/* eyes */}
      {[-1, 1].map((sx) => (
        <group key={sx} position={[sx * eyeX, eyeY, 0.86]} scale={[1, eyeOpen, 1]}>
          <mesh material={mats.white} scale={[0.24, 0.29, 0.16]}>
            <sphereGeometry args={[1, 32, 24]} />
          </mesh>
          <mesh material={mats.pupil} position={[0.02 * sx + look[0] * 0.06, -0.02 + look[1] * 0.06, 0.12]} scale={[0.14, 0.17, 0.08]}>
            <sphereGeometry args={[1, 32, 24]} />
          </mesh>
          <mesh material={mats.shine} position={[0.06 + look[0] * 0.06, 0.07 + look[1] * 0.06, 0.19]} scale={0.045}>
            <sphereGeometry args={[1, 16, 12]} />
          </mesh>
        </group>
      ))}
      {/* cheeks */}
      <Glow pos={[-0.56, -0.12, 0.84]} size={0.42} color={MASCOT.cheek} opacity={0.55} depthTest={false} />
      <Glow pos={[0.56, -0.12, 0.84]} size={0.42} color={MASCOT.cheek} opacity={0.55} depthTest={false} />
      {/* mouth: a smile that opens into a rounded "o" as `mouth` rises */}
      {mouth < 0.15 ? (
        <mesh material={mats.mouth} position={[0, -0.16, 0.96]} rotation={[0.18, 0, Math.PI]}>
          <torusGeometry args={[0.18, 0.04, 14, 40, Math.PI]} />
        </mesh>
      ) : (
        <group position={[0, -0.23, 0.94]} rotation={[0.2, 0, 0]}>
          <mesh material={mats.mouth} scale={[0.16, 0.05 + 0.13 * mouth, 0.06]}>
            <sphereGeometry args={[1, 24, 16]} />
          </mesh>
          <mesh material={mats.tongue} position={[0, -0.04 * mouth, 0.03]} scale={[0.09, 0.04 * mouth, 0.04]}>
            <sphereGeometry args={[1, 16, 12]} />
          </mesh>
        </group>
      )}
      {/* electron orbits */}
      {orbits.map((o, k) => {
        const a = o.ph + t * o.speed * 1.6;
        return (
          <group key={k} rotation={[0, 0, o.z]}>
            <group rotation={[TILT, 0, 0]}>
              <mesh material={mats.ring}>
                <torusGeometry args={[1.62, 0.018, 10, 160]} />
              </mesh>
              <group position={[Math.cos(a) * 1.62, Math.sin(a) * 1.62, 0]}>
                <mesh material={mats.electron} scale={0.085}>
                  <sphereGeometry args={[1, 16, 12]} />
                </mesh>
                <Glow size={0.55} color={MASCOT.orbit} opacity={0.9} />
              </group>
            </group>
          </group>
        );
      })}
    </group>
  );
};
