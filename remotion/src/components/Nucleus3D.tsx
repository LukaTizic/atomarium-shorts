import React, {useMemo} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {COLORS} from '../lib/style';
import {NUCLEON_R, type Vec3} from '../lib/nucleus';

export type Ball = {p: Vec3; proton: boolean; scale?: number; emissive?: number};

/**
 * Glossy proton/neutron balls. Positions are already in camera space (rotation is done in JS,
 * so HTML labels can be projected onto the same points). Must be inside <ThreeCanvas>.
 */
export const Balls: React.FC<{balls: Ball[]; glowColor?: string}> = ({balls, glowColor = '#ffffff'}) => {
  const geo = useMemo(() => new THREE.SphereGeometry(NUCLEON_R, 64, 48), []);
  const mats = useMemo(() => {
    const make = (color: string) =>
      new THREE.MeshPhysicalMaterial({
        color,
        roughness: 0.32,
        metalness: 0.05,
        clearcoat: 0.8,
        clearcoatRoughness: 0.18,
        sheen: 0.4,
        sheenColor: new THREE.Color('#ffffff'),
        emissive: new THREE.Color(glowColor),
        emissiveIntensity: 0,
      });
    return {p: make(COLORS.proton), n: make(COLORS.neutron)};
  }, [glowColor]);
  // one emissive level per frame for the whole nucleus (driven by the frame, so it renders deterministically)
  const em = balls[0]?.emissive ?? 0;
  mats.p.emissiveIntensity = em;
  mats.n.emissiveIntensity = em;
  return (
    <>
      {balls.map((b, i) => (
        <mesh key={i} geometry={geo} material={b.proton ? mats.p : mats.n} position={b.p} scale={b.scale ?? 1} />
      ))}
    </>
  );
};

/** Standard 3-point lighting for nuclei: warm key, blue rim, soft fill. */
export const NucleusLights: React.FC<{rim?: string; key?: string}> = ({rim = COLORS.oxygen, key: keyCol = '#ffe2c2'}) => (
  <>
    <ambientLight intensity={0.28} />
    <pointLight position={[6, 7, 10]} intensity={260} color={keyCol} />
    <pointLight position={[-7, -3, -4]} intensity={140} color={rim} />
    <pointLight position={[-6, 5, 8]} intensity={60} color="#ffffff" />
  </>
);

/** Sets the camera from props on every frame (ThreeCanvas only reads its camera prop once). */
export const CameraRig: React.FC<{x: number; y: number; z: number; fov: number}> = ({x, y, z, fov}) => {
  const {camera} = useThree();
  camera.position.set(x, y, z);
  (camera as THREE.PerspectiveCamera).fov = fov;
  camera.lookAt(x, y, 0);
  camera.updateProjectionMatrix();
  return null;
};
