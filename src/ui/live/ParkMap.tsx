import { useEffect, useState } from 'react';
import { ENTRANCE, FOOD_COURT, RIDES, ZONES } from '../../data/park';
import type { RideState } from '../../engine/sim';
import { unit } from '../../engine/rng';

const STATUS_FILL = { green: '#2fbf71', yellow: '#f2b632', red: '#ef4b4b', black: '#2a2f2b' } as const;

const TREES = Array.from({ length: 420 }, (_, i) => ({
  x: -420 + unit(1, i) * 1980,
  y: -220 + unit(2, i) * 1100,
  r: 8 + unit(3, i) * 12,
})).filter((t) => !(t.x > 90 && t.x < 990 && t.y > 30 && t.y < 580) || unit(4, t.x | 0) < 0.08);

const WIDE = '-413 -223 2037 1146';
const TIGHT = '20 10 960 600';

function useWide() {
  const q = '(min-width: 1181px)';
  const [wide, setWide] = useState(() => window.matchMedia(q).matches);
  useEffect(() => {
    const m = window.matchMedia(q);
    const on = () => setWide(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  return wide;
}

/** Schematic only: positions traced from the official 2022 zone map (jtp.id), not a survey. */
export function ParkMap({ rides }: { rides: RideState[] }) {
  const byId = new Map(rides.map((r) => [r.id, r]));
  const wide = useWide();
  return (
    <svg className="parkmap" viewBox={wide ? WIDE : TIGHT} preserveAspectRatio={wide ? 'xMidYMid slice' : 'xMidYMid meet'} role="img" aria-label="Skema Jatim Park 1 dengan status antrean wahana">
      <defs>
        <radialGradient id="ground" cx="40%" cy="40%" r="55%">
          <stop offset="0" stopColor="#3f6b35" />
          <stop offset="0.6" stopColor="#24431f" />
          <stop offset="1" stopColor="#0f1d0e" />
        </radialGradient>
        <linearGradient id="plaza" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c9c2a8" stopOpacity="0.9" />
          <stop offset="1" stopColor="#9d977f" stopOpacity="0.9" />
        </linearGradient>
        <linearGradient id="water" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#5fd0e6" />
          <stop offset="1" stopColor="#1f7fa8" />
        </linearGradient>
        <filter id="lift" x="-20%" y="-20%" width="140%" height="160%">
          <feDropShadow dx="0" dy="6" stdDeviation="5" floodColor="#000" floodOpacity="0.45" />
        </filter>
        <pattern id="stripe" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="3" height="6" fill="#3a403b" />
        </pattern>
      </defs>
      <rect x="-500" y="-300" width="2200" height="1300" fill="url(#ground)" />
      {TREES.map((t, i) => (
        <g key={i} opacity="0.9">
          <circle cx={t.x} cy={t.y + 3} r={t.r} fill="#0a140a" opacity="0.5" />
          <circle cx={t.x} cy={t.y} r={t.r} fill={i % 3 ? '#2f5a2a' : '#3b6d31'} />
        </g>
      ))}
      {/* Zone grounds */}
      <path d="M120 360 C 150 300, 300 300, 380 340 S 420 520, 300 540 S 100 470, 120 360 Z" fill="#4c7a3f" opacity="0.85" filter="url(#lift)" />
      <path d="M220 70 C 380 20, 560 30, 640 80 S 700 260, 600 280 S 330 300, 250 240 S 150 120, 220 70 Z" fill="#567f44" opacity="0.85" filter="url(#lift)" />
      <path d="M660 60 C 800 30, 950 90, 960 200 S 900 330, 780 330 S 640 260, 640 170 S 600 80, 660 60 Z" fill="#5a7d3e" opacity="0.85" filter="url(#lift)" />
      {/* Paths */}
      <g fill="none" stroke="#d8d1b6" strokeLinecap="round" opacity="0.75">
        <path d="M420 470 C 430 400, 480 340, 560 310 S 760 250, 880 230" strokeWidth="9" />
        <path d="M420 470 C 360 430, 300 400, 220 440" strokeWidth="7" />
        <path d="M560 310 C 520 250, 420 230, 330 120" strokeWidth="7" />
        <path d="M600 280 C 650 200, 700 140, 760 100" strokeWidth="6" />
      </g>
      <path d="M455 480 C 600 560, 800 560, 905 500" fill="none" stroke="#c6f432" strokeWidth="2.5" strokeDasharray="8 8" opacity="0.8" />
      <text x="680" y="560" className="map-note">shuttle → Museum Tubuh</text>
      {/* Waterboom pool */}
      <path d="M480 150 C 520 110, 610 120, 620 170 S 560 230, 500 215 S 450 180, 480 150 Z" fill="url(#water)" filter="url(#lift)" />
      {/* Plaza + entrance */}
      <ellipse cx={ENTRANCE.x} cy={ENTRANCE.y + 25} rx="95" ry="38" fill="url(#plaza)" filter="url(#lift)" />
      <text x={ENTRANCE.x} y={ENTRANCE.y + 70} className="map-label" textAnchor="middle">
        Gerbang
      </text>
      <g filter="url(#lift)">
        <rect x={FOOD_COURT.x - 42} y={FOOD_COURT.y - 18} width="84" height="36" rx="8" fill="#e9e1c4" />
        <text x={FOOD_COURT.x} y={FOOD_COURT.y + 5} textAnchor="middle" className="map-building">
          Food Court
        </text>
      </g>
      {/* Zone labels */}
      <text x="140" y="345" className="map-zone">{ZONES.C.name}</text>
      <text x="250" y="72" className="map-zone">{ZONES.B.name}</text>
      <text x="745" y="318" className="map-zone">{ZONES.A.name}</text>
      {/* Ride pins */}
      {RIDES.map((r) => {
        const st = byId.get(r.id);
        if (!st) return null;
        const fill = STATUS_FILL[st.status];
        const label = st.status === 'black' ? 'Tutup' : `${st.wait} mnt`;
        const w = 76;
        return (
          <g key={r.id} transform={`translate(${r.x} ${r.y})`} data-testid={`pin-${r.id}`} data-status={st.status} filter="url(#lift)">
            {r.kind === 'indoor' && <rect x="-26" y="-6" width="52" height="30" rx="5" fill="#d9d3bd" />}
            <circle r="16" fill={st.status === 'black' ? 'url(#stripe)' : fill} opacity="0.35">
              {st.status === 'red' && <animate attributeName="r" values="14;22;14" dur="1.6s" repeatCount="indefinite" />}
            </circle>
            <circle r="7" fill={fill} stroke="#fff" strokeWidth="2" />
            {r.approx && <circle r="20" fill="none" stroke="#fff" strokeDasharray="3 4" opacity="0.6" />}
            <g transform="translate(0 -42)">
              <rect x={-w / 2} y="-15" width={w} height="28" rx="14" fill={st.status === 'black' ? '#1b1f1c' : '#fff'} stroke={fill} strokeWidth="2" />
              <text textAnchor="middle" y="5" className={st.status === 'black' ? 'map-pill map-pill-dark' : 'map-pill'}>
                {label}
              </text>
            </g>
            <text textAnchor="middle" y="44" className="map-label">
              {r.name}
              {r.approx ? '*' : ''}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
