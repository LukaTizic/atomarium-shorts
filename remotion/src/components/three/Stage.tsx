import React from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {ThreeCanvas} from '@remotion/three';
import {H, W} from '../../lib/style';
import type {Vec3} from '../../lib/nucleus';

export type Camera3D = {pos: Vec3; target?: Vec3; fov?: number; roll?: number};

const Rig: React.FC<{cam: Camera3D}> = ({cam}) => {
  const {camera, gl} = useThree();
  gl.localClippingEnabled = true;
  const c = camera as THREE.PerspectiveCamera;
  c.position.set(...cam.pos);
  c.fov = cam.fov ?? 35;
  c.near = 0.05;
  c.far = 400;
  c.up.set(Math.sin(cam.roll ?? 0), Math.cos(cam.roll ?? 0), 0);
  c.lookAt(...(cam.target ?? [0, 0, 0]));
  c.updateProjectionMatrix();
  return null;
};

/** A full-frame 3D layer. The camera is set from props on every frame. */
export const Stage: React.FC<{cam: Camera3D; fog?: [string, number, number]; children: React.ReactNode}> = ({cam, fog, children}) => (
  <ThreeCanvas width={W} height={H} style={{position: 'absolute', left: 0, top: 0}}>
    <Rig cam={cam} />
    {fog ? <fog attach="fog" args={fog} /> : null}
    {children}
  </ThreeCanvas>
);

/** Project a world point to screen pixels for this camera (so HTML labels can follow 3D objects). */
export const toScreen = (p: Vec3, cam: Camera3D): {x: number; y: number; visible: boolean} => {
  const c = new THREE.PerspectiveCamera(cam.fov ?? 35, W / H, 0.05, 400);
  c.position.set(...cam.pos);
  c.up.set(Math.sin(cam.roll ?? 0), Math.cos(cam.roll ?? 0), 0);
  c.lookAt(...(cam.target ?? [0, 0, 0]));
  c.updateMatrixWorld();
  c.updateProjectionMatrix();
  const v = new THREE.Vector3(...p).project(c);
  return {x: (v.x * 0.5 + 0.5) * W, y: (-v.y * 0.5 + 0.5) * H, visible: v.z < 1};
};

/** Orbit position around a target: yaw/pitch in radians, distance. */
export const orbit = (target: Vec3, dist: number, yaw: number, pitch: number): Vec3 => [
  target[0] + dist * Math.sin(yaw) * Math.cos(pitch),
  target[1] + dist * Math.sin(pitch),
  target[2] + dist * Math.cos(yaw) * Math.cos(pitch),
];

/**
 * Orbit camera that keeps `center` at a chosen screen offset (sx, sy pixels from the frame centre;
 * positive sy = lower on screen), so subjects sit below the captions or beside a label column.
 */
export const frameAt = (center: Vec3, dist: number, yaw: number, pitch: number, sx: number, sy: number, fov = 36): Camera3D => {
  const pos = orbit(center, dist, yaw, pitch);
  const upp = (dist * Math.tan(((fov / 2) * Math.PI) / 180)) / (H / 2);
  const right: Vec3 = [Math.cos(yaw), 0, -Math.sin(yaw)];
  return {pos, target: [center[0] - right[0] * sx * upp, center[1] + sy * upp, center[2] - right[2] * sx * upp], fov};
};
