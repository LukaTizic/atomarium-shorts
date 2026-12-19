import React from 'react';
import {FONT, COLORS} from '../lib/style';

export const ELEM: Record<number, [string, string]> = {
  1: ['H', 'Hydrogen'], 2: ['He', 'Helium'], 3: ['Li', 'Lithium'], 4: ['Be', 'Beryllium'], 15: ['P', 'Phosphorus'], 20: ['Ca', 'Calcium'], 16: ['S', 'Sulfur'], 18: ['Ar', 'Argon'], 92: ['U', 'Uranium'], 6: ['C', 'Carbon'], 8: ['O', 'Oxygen'], 10: ['Ne', 'Neon'],
  12: ['Mg', 'Magnesium'], 14: ['Si', 'Silicon'], 26: ['Fe', 'Iron'], 27: ['Co', 'Cobalt'], 28: ['Ni', 'Nickel'],
  7: ['N', 'Nitrogen'], 11: ['Na', 'Sodium'], 42: ['Mo', 'Molybdenum'], 44: ['Ru', 'Ruthenium'], 78: ['Pt', 'Platinum'], 56: ['Ba', 'Barium'], 79: ['Au', 'Gold'], 82: ['Pb', 'Lead'], 83: ['Bi', 'Bismuth'], 84: ['Po', 'Polonium'], 43: ['Tc', 'Technetium'], 30: ['Zn', 'Zinc'],
  5: ['B', 'Boron'], 13: ['Al', 'Aluminum'], 25: ['Mn', 'Manganese'],
};

/** Periodic-table tile in the engine's style (engine/core.py tile()). (x, y) is the centre. */
export const Tile: React.FC<{
  z: number;
  x: number;
  y: number;
  w?: number;
  h?: number;
  color: string;
  alpha?: number;
  scale?: number;
  glow?: number;
  dashed?: boolean;
}> = ({z, x, y, w = 210, h = 250, color, alpha = 1, scale = 1, glow = 0.5, dashed = false}) => {
  if (alpha <= 0.002 || scale <= 0.01) return null;
  const [sym, name] = ELEM[z] ?? ['?', '?'];
  return (
    <div
      style={{
        position: 'absolute',
        left: x - w / 2,
        top: y - h / 2,
        width: w,
        height: h,
        scale: String(scale),
        opacity: alpha,
        borderRadius: w * 0.11,
        border: `${Math.max(3, w * 0.014)}px ${dashed ? 'dashed' : 'solid'} ${color}`,
        background: `linear-gradient(180deg, ${color}38 0%, ${color}08 100%), rgba(11,15,31,0.86)`,
        boxShadow: glow > 0 ? `0 0 ${w * 0.18}px ${color}${Math.round(glow * 160).toString(16).padStart(2, '0')}` : 'none',
        fontFamily: FONT.family,
        color: COLORS.white,
      }}
    >
      <div style={{position: 'absolute', left: w * 0.09, top: h * 0.05, fontWeight: FONT.sb, fontSize: h * 0.11, color}}>{z}</div>
      <div style={{position: 'absolute', width: '100%', top: h * 0.5 - h * 0.37, textAlign: 'center', fontWeight: FONT.xb, fontSize: h * 0.4}}>
        {sym}
      </div>
      <div
        style={{position: 'absolute', width: '100%', top: h * 0.36 + h * 0.5 - h * 0.085, textAlign: 'center', fontWeight: FONT.m, fontSize: h * 0.085, opacity: 0.78}}
      >
        {name}
      </div>
    </div>
  );
};
