import React from 'react';
import {prog, eback} from '../lib/timeline';
import {COLORS, FONT, W} from '../lib/style';
import {Tile} from './Tile';

const line = (text: string, y: number, size: number, weight: number, color: string, a: number, glow = false) => (
  <div
    style={{
      position: 'absolute',
      top: y - size * 0.86,
      width: W,
      textAlign: 'center',
      fontFamily: FONT.family,
      fontWeight: weight,
      fontSize: size,
      color,
      opacity: a,
      textShadow: `0 3px 0 rgba(0,0,0,0.45)${glow ? `, 0 0 26px ${color}88` : ''}`,
    }}
  >
    {text}
  </div>
);

/** Same ending as engine/core.py: "Next:" tile, follow line, handle, website (y 1140-1340). */
export const EndCard: React.FC<{lt: number; z: number; color: string; children?: React.ReactNode}> = ({lt, z, color, children}) => {
  const ta = prog(lt, 0.2, 0.5);
  return (
    <>
      {children}
      <Tile z={z} x={540} y={900} w={300} h={350} color={color} alpha={ta} scale={eback(prog(lt, 0.2, 0.7))} glow={0.45 + 0.15 * Math.sin(lt * 4)} />
      {line("Follow so you don't miss it.", 1185, 46, FONT.sb, COLORS.white, prog(lt, 0.7, 1.1))}
      {line('@atomariumhq', 1262, 52, FONT.xb, COLORS.green, prog(lt, 1.0, 1.4), true)}
      {line('atomariumhq.com', 1330, 38, FONT.m, '#aab8d4', prog(lt, 1.3, 1.7))}
    </>
  );
};
