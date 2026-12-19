// Episode covers (1080x1920 stills): just the element's name, big, and a 3D picture of the element's
// everyday object. Owner's request (19 Dec 2026): "just the name of the element and a picture next to it,
// nice and intriguing so people click". Everything important sits between y 360 and 1400 (profile grid crop).
import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {Stage, type Camera3D} from '../components/three/Stage';
import {Glow, StarField} from '../components/three/Bodies';
import {Chip, DNA, LiCell, Quartz, Water} from '../components/three/Tech';
import {FONT} from '../lib/style';

const CoverFrame: React.FC<{name: string; color: string; size?: number; children: React.ReactNode}> = ({name, color, size = 210, children}) => (
  <AbsoluteFill style={{backgroundColor: '#020309'}}>
    <Img src={staticFile('bg_space.jpg')} style={{position: 'absolute', width: 1080, height: 1920}} />
    <AbsoluteFill style={{background: `radial-gradient(ellipse 75% 45% at 50% 56%, ${color}55 0%, ${color}1c 45%, ${color}00 100%)`}} />
    {children}
    <div
      style={{
        position: 'absolute',
        top: 430,
        width: 1080,
        textAlign: 'center',
        fontFamily: FONT.family,
        fontWeight: FONT.xb,
        fontSize: size,
        letterSpacing: -4,
        lineHeight: 1,
        color: '#ffffff',
        textShadow: `0 0 40px ${color}cc, 0 0 110px ${color}88, 0 6px 0 rgba(0,0,0,0.35)`,
      }}
    >
      {name}
    </div>
  </AbsoluteFill>
);

const CAM: Camera3D = {pos: [0, 1.2, 9], target: [0, -0.9, 0], fov: 38};

export const CoverHydrogen: React.FC = () => (
  <CoverFrame name="Hydrogen" color="#4fd8ff" size={196}>
    <Stage cam={CAM}>
      <StarField count={900} radius={90} seed={61} size={0.45} opacity={0.7} />
      <ambientLight intensity={0.45} color="#cfe6ff" />
      <pointLight position={[4, 5, 8]} intensity={260} color="#ffffff" />
      <pointLight position={[-5, -3, 2]} intensity={120} color="#4fd8ff" />
      <Water pos={[0, -1.45, 0]} rot={[0.25, 0.55, 0.12]} scale={1.35} hGlow={0.55} />
      <Water pos={[-2.4, -3.4, -4]} rot={[1.2, 0.3, 0.8]} scale={0.8} />
      <Water pos={[2.5, -3.0, -5]} rot={[0.4, 2.1, 0.3]} scale={0.8} />
      <Glow pos={[0, -1.45, -1.5]} size={6} color="#4fd8ff" opacity={0.45} />
    </Stage>
  </CoverFrame>
);

export const CoverLithium: React.FC = () => (
  <CoverFrame name="Lithium" color="#c8a2ff">
    <Stage cam={CAM}>
      <StarField count={900} radius={90} seed={71} size={0.45} opacity={0.7} />
      <ambientLight intensity={0.5} />
      <pointLight position={[4, 5, 7]} intensity={240} color="#ffffff" />
      <pointLight position={[-4, -2, 3]} intensity={140} color="#c8a2ff" />
      <LiCell pos={[0, -1.5, 0]} rot={[0.12, 0.0, -0.28]} scale={0.8} t={1.3} />
      <Glow pos={[0, -1.5, -2]} size={7} color="#c8a2ff" opacity={0.5} />
    </Stage>
  </CoverFrame>
);

export const CoverSilicon: React.FC = () => (
  <CoverFrame name="Silicon" color="#9fd0ff">
    <Stage cam={{pos: [0, 4.0, 8.0], target: [0, -0.9, 0], fov: 38}}>
      <StarField count={900} radius={90} seed={801} size={0.45} opacity={0.7} />
      <ambientLight intensity={0.45} />
      <pointLight position={[4, 6, 5]} intensity={280} color="#ffffff" />
      <pointLight position={[-5, 2, -3]} intensity={140} color="#9fd0ff" />
      <Chip pos={[0, -1.55, 0.2]} rot={[0.15, 0.7, 0.05]} scale={0.95} glow={1} />
      <Quartz pos={[1.55, -1.3, -1.2]} rot={[0.1, 0.4, -0.25]} scale={0.5} />
    </Stage>
  </CoverFrame>
);

export const CoverPhosphorus: React.FC = () => (
  <CoverFrame name="Phosphorus" color="#ffa05a" size={170}>
    <Stage cam={{pos: [0, 0.6, 10], target: [0, -1.2, 0], fov: 38}}>
      <StarField count={900} radius={90} seed={901} size={0.45} opacity={0.7} />
      <ambientLight intensity={0.5} />
      <pointLight position={[4, 5, 7]} intensity={260} color="#ffffff" />
      <pointLight position={[-5, -2, 3]} intensity={140} color="#ffa05a" />
      <DNA pos={[0, -1.6, 0]} rot={[0.25, 0, 0.9]} scale={0.55} turns={2} spin={0.6} hi={0.6} />
      <Glow pos={[0, -1.6, -1.5]} size={7} color="#ffa05a" opacity={0.4} />
    </Stage>
  </CoverFrame>
);
