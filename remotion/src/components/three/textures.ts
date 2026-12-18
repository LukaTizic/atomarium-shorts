// Procedural textures drawn on a 2D canvas (deterministic, no downloads).
import * as THREE from 'three';
import {mulberry32} from '../../lib/nucleus';

const cache = new Map<string, THREE.Texture>();

const canvas = (w: number, h: number) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
};

/** Soft round glow (white centre fading out). Tint it with the material colour. */
export const glowTexture = (falloff = 2.2): THREE.Texture => {
  const key = `glow-${falloff}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const c = canvas(256, 256);
  const g = c.getContext('2d')!;
  const img = g.createImageData(256, 256);
  for (let y = 0; y < 256; y++) {
    for (let x = 0; x < 256; x++) {
      const d = Math.hypot(x - 127.5, y - 127.5) / 128;
      const a = d >= 1 ? 0 : Math.pow(1 - d, falloff);
      const i = (y * 256 + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = 255;
      img.data[i + 3] = Math.round(a * 255);
    }
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  cache.set(key, t);
  return t;
};

/** Star surface: hot granulation blobs on a base colour (equirectangular). */
export const starSurfaceTexture = (seed: number, base: string, hot: string, cool: string): THREE.Texture => {
  const key = `star-${seed}-${base}-${hot}-${cool}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const W = 1024;
  const H = 512;
  const c = canvas(W, H);
  const g = c.getContext('2d')!;
  g.fillStyle = base;
  g.fillRect(0, 0, W, H);
  const r = mulberry32(seed);
  const clear = (hex: string) => {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},0)`;
  };
  const blob = (x: number, y: number, rad: number, col: string, a: number) => {
    for (const dx of [-W, 0, W]) {
      const gr = g.createRadialGradient(x + dx, y, 0, x + dx, y, rad);
      gr.addColorStop(0, col);
      gr.addColorStop(1, clear(col)); // fade to the same colour, not to black (black leaves dark rims)
      g.globalAlpha = a;
      g.fillStyle = gr;
      g.fillRect(x + dx - rad, y - rad, rad * 2, rad * 2);
    }
  };
  for (let i = 0; i < 60; i++) blob(r() * W, r() * H, 50 + r() * 120, hot, 0.22);
  for (let i = 0; i < 1600; i++) {
    const isHot = r() < 0.7;
    blob(r() * W, r() * H, 4 + r() * 12, isHot ? hot : cool, isHot ? 0.28 + r() * 0.3 : 0.08 + r() * 0.1);
  }
  g.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  cache.set(key, t);
  return t;
};

/** Earth: oceans, continents and a few cloud streaks (stylised, equirectangular). */
export const earthTexture = (seed = 3): THREE.Texture => {
  const key = `earth-${seed}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const W = 1024;
  const H = 512;
  const c = canvas(W, H);
  const g = c.getContext('2d')!;
  const ocean = g.createLinearGradient(0, 0, 0, H);
  ocean.addColorStop(0, '#1d4f9e');
  ocean.addColorStop(0.5, '#2a6fd6');
  ocean.addColorStop(1, '#1d4f9e');
  g.fillStyle = ocean;
  g.fillRect(0, 0, W, H);
  const r = mulberry32(seed);
  const land = ['#3f9d4f', '#5fbf6a', '#8a9a4a', '#b59a5a'];
  for (let k = 0; k < 9; k++) {
    const cx = r() * W;
    const cy = H * (0.2 + r() * 0.6);
    for (let i = 0; i < 70; i++) {
      const x = cx + (r() - 0.5) * 220;
      const y = cy + (r() - 0.5) * 140;
      const rad = 10 + r() * 34;
      g.fillStyle = land[Math.floor(r() * land.length)];
      g.globalAlpha = 0.85;
      g.beginPath();
      g.arc(((x % W) + W) % W, y, rad, 0, Math.PI * 2);
      g.fill();
    }
  }
  g.fillStyle = '#ffffff';
  for (const [y0, y1] of [[0, 26], [H - 26, H]]) {
    g.globalAlpha = 0.85;
    g.fillRect(0, y0, W, y1 - y0);
  }
  for (let i = 0; i < 60; i++) {
    g.globalAlpha = 0.25 + r() * 0.25;
    g.beginPath();
    g.ellipse(r() * W, r() * H, 30 + r() * 90, 4 + r() * 8, (r() - 0.5) * 0.4, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  cache.set(key, t);
  return t;
};
