// Project 3D points (camera space) to screen pixels, so HTML labels can follow 3D objects.
import {H, W} from './style';
import type {Vec3} from './nucleus';

export type Cam = {z: number; fov: number; x?: number; y?: number};

export const project = (p: Vec3, cam: Cam): {x: number; y: number; scale: number} => {
  const depth = cam.z - p[2];
  const t = Math.tan(((cam.fov / 2) * Math.PI) / 180);
  const pxPerUnit = H / 2 / (depth * t);
  return {
    x: W / 2 + (p[0] - (cam.x ?? 0)) * pxPerUnit,
    y: H / 2 - (p[1] - (cam.y ?? 0)) * pxPerUnit,
    scale: pxPerUnit,
  };
};

/** World y that lands on screen pixel row `py` at depth 0 (to place a subject below the captions). */
export const worldYForScreen = (py: number, cam: Cam) => {
  const t = Math.tan(((cam.fov / 2) * Math.PI) / 180);
  return -((py - H / 2) / (H / 2)) * cam.z * t;
};
