// Flat explainer charts (SVG, no filters). Positions in frame pixels.
import React from 'react';
import {COLORS, FONT} from '../lib/style';
import {eio, prog} from '../lib/timeline';

const panel = {x: 90, y: 700, w: 900, h: 800};

export const Panel: React.FC<{a: number; title?: string; children: React.ReactNode}> = ({a, title, children}) => (
  <div style={{position: 'absolute', left: panel.x, top: panel.y, width: panel.w, height: panel.h, opacity: a}}>
    <div style={{position: 'absolute', inset: 0, borderRadius: 28, background: 'rgba(11,15,31,0.82)', border: '2px solid rgba(111,184,255,0.32)'}} />
    {title ? (
      <div style={{position: 'absolute', top: 30, width: '100%', textAlign: 'center', fontFamily: FONT.family, fontWeight: FONT.sb, fontSize: 27, letterSpacing: 2.5, color: '#aab8d4'}}>
        {title}
      </div>
    ) : null}
    {children}
  </div>
);

// Binding energy per nucleon (MeV), measured values.
const BE: [number, number][] = [
  [1, 0], [2, 1.11], [3, 2.57], [4, 7.07], [6, 5.33], [7, 5.61], [9, 6.46], [11, 6.93], [12, 7.68], [14, 7.48], [16, 7.98], [20, 8.03],
  [24, 8.26], [28, 8.45], [32, 8.49], [40, 8.55], [48, 8.67], [56, 8.79], [62, 8.79], [80, 8.71], [100, 8.6], [120, 8.5], [150, 8.3],
  [180, 8.1], [208, 7.87], [238, 7.57],
];

/** Binding energy curve: climbs to iron, then goes downhill. lt = scene time, starts drawing at t0. */
export const BindingEnergyChart: React.FC<{lt: number; t0: number}> = ({lt, t0}) => {
  const L = 110;
  const R = 850;
  const T = 120;
  const B = 640;
  const X = (A: number) => L + Math.sqrt((A - 1) / 237) * (R - L);
  const Y = (e: number) => B - (e / 9.4) * (B - T);
  const draw = eio(prog(lt, t0 + 0.2, t0 + 1.6));
  const pts = BE.map(([A, e]) => `${X(A).toFixed(1)},${Y(e).toFixed(1)}`).join(' ');
  const total = 1400;
  const marks: [string, number, number, string][] = [
    ['He', 4, 7.07, COLORS.amber], ['C', 12, 7.68, '#d7dde8'], ['O', 16, 7.98, COLORS.oxygen], ['Si', 28, 8.45, '#c8a2ff'], ['Fe', 56, 8.79, '#d9875a'],
  ];
  const fe = prog(lt, t0 + 1.4, t0 + 1.8);
  const right = prog(lt, t0 + 1.9, t0 + 2.3);
  return (
    <svg width={900} height={800} style={{position: 'absolute', left: 0, top: 0, fontFamily: FONT.family}}>
      <line x1={L} y1={B} x2={R + 20} y2={B} stroke="rgba(255,255,255,0.35)" strokeWidth={3} />
      <line x1={L} y1={B} x2={L} y2={T - 20} stroke="rgba(255,255,255,0.35)" strokeWidth={3} />
      <text x={L - 22} y={T + 60} fill="#aab8d4" fontSize={26} fontWeight={600} textAnchor="middle" transform={`rotate(-90 ${L - 52} ${T + 200})`}>
        how tightly packed
      </text>
      <text x={(L + R) / 2} y={B + 58} fill="#aab8d4" fontSize={26} fontWeight={600} textAnchor="middle">
        heavier nuclei  →
      </text>
      <polyline points={pts} fill="none" stroke="#ffd27a" strokeWidth={7} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={total} strokeDashoffset={total * (1 - draw)} />
      {marks.map(([s, A, e, c], i) => {
        const a = prog(lt, t0 + 0.4 + i * 0.22, t0 + 0.7 + i * 0.22);
        return (
          <g key={s} opacity={a}>
            <circle cx={X(A)} cy={Y(e)} r={s === 'Fe' ? 15 : 11} fill={c} stroke="#0b0f1f" strokeWidth={3} />
            <text x={X(A)} y={Y(e) + (s === 'He' ? 48 : 46)} fill={c} fontSize={30} fontWeight={800} textAnchor="middle">
              {s}
            </text>
          </g>
        );
      })}
      <g opacity={fe}>
        <circle cx={X(56)} cy={Y(8.79)} r={34} fill="none" stroke="#d9875a" strokeWidth={4} />
        <text x={X(56) + 4} y={Y(8.79) - 52} fill="#ffb27a" fontSize={34} fontWeight={800} textAnchor="middle">
          the peak
        </text>
      </g>
      <g opacity={right}>
        <text x={X(160)} y={Y(8.4) - 70} fill="#ff8f8f" fontSize={30} fontWeight={700} textAnchor="middle">
          past iron, fusion
        </text>
        <text x={X(160)} y={Y(8.4) - 32} fill="#ff8f8f" fontSize={30} fontWeight={700} textAnchor="middle">
          costs energy
        </text>
        <text x={X(14)} y={B - 70} fill="#8fffb0" fontSize={30} fontWeight={700} textAnchor="middle">
          fusion pays
        </text>
      </g>
    </svg>
  );
};

/**
 * SN 1987A's light: after the peak it fades in a straight line on a log scale,
 * the 77-day half-life of cobalt-56. Shape follows the measured curve; dots appear over time.
 */
export const LightCurveChart: React.FC<{lt: number; t0: number}> = ({lt, t0}) => {
  const L = 120;
  const R = 840;
  const T = 130;
  const B = 620;
  const X = (d: number) => L + (d / 720) * (R - L);
  // log10 brightness relative to the peak (illustrative units): rise to ~day 85, then cobalt decay
  const lum = (d: number) => {
    if (d < 85) return -1.15 + 1.15 * Math.pow(d / 85, 0.8);
    if (d < 125) return -((d - 85) / 40) * 0.25;
    return -0.25 - ((d - 125) * Math.log10(2)) / 77.2;
  };
  const Y = (v: number) => T + ((0.2 - v) / 3.0) * (B - T);
  const days = Array.from({length: 42}, (_, i) => 10 + i * 17);
  const show = prog(lt, t0 + 0.3, t0 + 2.6);
  const line = prog(lt, t0 + 2.3, t0 + 3.0);
  const jitter = (i: number) => (((i * 7919) % 13) - 6) * 0.004;
  return (
    <svg width={900} height={800} style={{position: 'absolute', left: 0, top: 0, fontFamily: FONT.family}}>
      <line x1={L} y1={B} x2={R + 20} y2={B} stroke="rgba(255,255,255,0.35)" strokeWidth={3} />
      <line x1={L} y1={B} x2={L} y2={T - 20} stroke="rgba(255,255,255,0.35)" strokeWidth={3} />
      <text x={L - 46} y={(T + B) / 2} fill="#aab8d4" fontSize={26} fontWeight={600} textAnchor="middle" transform={`rotate(-90 ${L - 46} ${(T + B) / 2})`}>
        brightness (log scale)
      </text>
      <text x={(L + R) / 2} y={B + 58} fill="#aab8d4" fontSize={26} fontWeight={600} textAnchor="middle">
        days after the explosion
      </text>
      {[0, 200, 400, 600].map((d) => (
        <text key={d} x={X(d)} y={B + 30} fill="#6f7b99" fontSize={22} textAnchor="middle">
          {d}
        </text>
      ))}
      <line
        x1={X(125)}
        y1={Y(lum(125))}
        x2={X(125) + (X(720) - X(125)) * line}
        y2={Y(lum(125 + (720 - 125) * line))}
        stroke="#ffbf47"
        strokeWidth={5}
        strokeDasharray="14 10"
      />
      {days.map((d, i) => {
        const a = prog(show * 720, d - 20, d);
        return <circle key={d} cx={X(d)} cy={Y(lum(d) + jitter(i))} r={9} fill="#ffffff" opacity={a} />;
      })}
      <g opacity={prog(lt, t0 + 2.8, t0 + 3.2)}>
        <text x={X(530)} y={T + 40} fill="#ffbf47" fontSize={32} fontWeight={800} textAnchor="middle">
          cobalt-56 decay
        </text>
        <text x={X(530)} y={T + 78} fill="#ffbf47" fontSize={26} fontWeight={600} textAnchor="middle">
          half-life 77 days
        </text>
      </g>
    </svg>
  );
};
