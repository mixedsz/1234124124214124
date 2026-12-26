import { ReactNode } from 'react';

// Small illustrations for the top of the holiday popup, one per holiday.
const W = 360, H = 140;
const dots = (n: number, seed: number) => Array.from({ length: n }, (_, i) => {
  const x = Math.sin(i * 91.7 + seed) * 9999, y = Math.sin(i * 47.3 + seed) * 7777;
  return [(x - Math.floor(x)) * W, (y - Math.floor(y)) * H, 0.8 + ((i * 7) % 5) * 0.3] as const;
});

const Stars = ({ n = 30, seed = 1, fill = '#fff' }: { n?: number; seed?: number; fill?: string }) => (
  <g fill={fill}>{dots(n, seed).map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} opacity={0.3 + (i % 4) * 0.18} />)}</g>
);

const Tree = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x="-4" y="0" width="8" height="10" fill="#78350f" />
    <path d="M0-70 L20-40 H11 L28-18 H17 L34 2 H-34 L-17-18 H-28 L-11-40 H-20Z" fill="#15803d" />
    <path d="M0-70 L20-40 H11 L6-44 L-2-39 L-11-40 H-20Z M-28-18 L-21-27 L-12-21 L0-27 L12-20 L22-26 L28-18 H17 L8-15 L-6-17 L-17-18Z" fill="#f0f9ff" opacity=".92" />
    {[[-8, -31, '#facc15'], [9, -30, '#ef4444'], [-16, -8, '#60a5fa'], [2, -10, '#ef4444'], [18, -7, '#facc15']].map(([cx, cy, c], i) => <circle key={i} className="hl-bulb" style={{ animationDelay: `${i * -0.5}s` }} cx={cx} cy={cy} r="2.6" fill={c as string} />)}
    <path d="M0-80 l2.6 5.4 6 .8-4.3 4.2 1 6L0-66.5l-5.3 2.9 1-6-4.3-4.2 6-.8z" fill="#fde047" />
  </g>
);

const Gift = ({ x, y, c, r, s = 1 }: { x: number; y: number; c: string; r: string; s?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x="-14" y="-18" width="28" height="20" rx="2" fill={c} /><rect x="-16" y="-23" width="32" height="7" rx="2" fill={c} /><rect x="-16" y="-17" width="32" height="2" fill="#000" opacity=".15" />
    <rect x="-3" y="-23" width="6" height="25" fill={r} /><path d="M0-23c-4-9-13-9-12-3 0 3 7 3 12 3zm0 0c4-9 13-9 12-3 0 3-7 3-12 3z" fill="none" stroke={r} strokeWidth="2.5" />
  </g>
);

const Firework = ({ x, y, r, c, delay = 0 }: { x: number; y: number; r: number; c: string; delay?: number }) => (
  <g className="hl-bulb" style={{ animationDelay: `${delay}s` }} stroke={c} strokeWidth="2" strokeLinecap="round">
    {Array.from({ length: 14 }, (_, i) => {
      const a = (i / 14) * Math.PI * 2, k = i % 2 ? 1 : 0.72;
      const p = (d: number) => [(x + Math.cos(a) * r * d * k).toFixed(1), (y + Math.sin(a) * r * d * k).toFixed(1)];
      const [x1, y1] = p(0.35), [x2, y2] = p(0.85), [cx, cy] = p(1);
      return <g key={i}><line x1={x1} y1={y1} x2={x2} y2={y2} /><circle cx={cx} cy={cy} r="1.2" fill={c} stroke="none" /></g>;
    })}
  </g>
);

const Pumpkin = ({ x, y, s = 1, face = true }: { x: number; y: number; s?: number; face?: boolean }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-2-33c0-6 3-8 7-9l1 4c-3 1-4 3-4 6z" fill="#4d7c0f" />
    <ellipse cx="-13" cy="-15" rx="13" ry="16" fill="#ea580c" /><ellipse cx="13" cy="-15" rx="13" ry="16" fill="#ea580c" /><ellipse cx="0" cy="-15" rx="12" ry="18" fill="#f97316" />
    {face && <g fill="#fde047" className="hl-bulb"><path d="M-13-19l5-8 5 8z M3-19l5-8 5 8z M-15-11 L-9-8 L-5-11 L0-7 L5-11 L9-8 L15-11 C12-1-12-1-15-11Z" /></g>}
  </g>
);

const Bat = ({ x, y, s }: { x: number; y: number; s: number }) => (
  <path transform={`translate(${x} ${y}) scale(${s})`} fill="#0b0712" d="M-11-3c3-1.5 6-1.5 8.5.5L-2-5.5l1 1.5h2l1-1.5.5 3C5-4.5 8-4.5 11-3c-1.5 1-2.5 3-2.5 5.5C7 1.5 5 1.7 4 3.5c-1-.8-2.5 0-4 3-1.5-3-3-3.8-4-3C-5 1.7-7 1.5-8.5 2.5-8.5 0-9.5-2-11-3z" />
);

const HEART = 'M0 9S-11 1.7-11-4.5C-11-8.5-8-11-5-11c2.2 0 4 1.3 5 3 1-1.7 2.8-3 5-3 3 0 6 2.5 6 6.5C11 1.7 0 9 0 9z';
const Heart = ({ x, y, s, c, o = 1 }: { x: number; y: number; s: number; c: string; o?: number }) => <path transform={`translate(${x} ${y}) scale(${s})`} d={HEART} fill={c} opacity={o} />;

const Leaf = ({ x, y, s, a, c }: { x: number; y: number; s: number; a: number; c: string }) => (
  <g transform={`translate(${x} ${y}) rotate(${a}) scale(${s})`}><path d="M0-12C7-7 8 3 0 10-8 3-7-7 0-12z" fill={c} /><path d="M0-9V15M0-3l4-3M0 2l5-3M0-3l-4-3M0 2l-5-3" stroke="#00000040" strokeWidth="1.2" fill="none" /></g>
);

const Egg = ({ x, y, s, a, c, d }: { x: number; y: number; s: number; a: number; c: string; d: string }) => (
  <g transform={`translate(${x} ${y}) rotate(${a}) scale(${s})`}>
    <path d="M0-22c9 0 15 13 15 23a15 15 0 0 1-30 0c0-10 6-23 15-23z" fill={c} />
    <path d="M-14-4l5 4 5-4 4 4 5-4 4 4 5-4" stroke={d} strokeWidth="2.5" fill="none" strokeLinejoin="round" /><g fill={d}><circle cx="-7" cy="7" r="2" /><circle cx="0" cy="9" r="2" /><circle cx="7" cy="7" r="2" /><circle cx="0" cy="-13" r="2" /></g>
  </g>
);

const Clover = ({ x, y, s, a = 0, c = '#22c55e' }: { x: number; y: number; s: number; a?: number; c?: string }) => (
  <g transform={`translate(${x} ${y}) rotate(${a}) scale(${s})`} fill={c}><path d="M0 0c1 8 3 13 6 17" stroke={c} strokeWidth="2" fill="none" />{[0, 90, 180, 270].map(r => <path key={r} transform={`rotate(${r}) translate(0 -7) scale(.62)`} d={HEART} />)}</g>
);

const Tag = ({ x, y, a, c, s = 1 }: { x: number; y: number; a: number; c: string; s?: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${a}) scale(${s})`}><path d="M-22-14H12L26 0 12 14h-34a3 3 0 0 1-3-3v-22a3 3 0 0 1 3-3z" fill={c} /><circle cx="14" cy="0" r="3.5" fill="#0a0a0a" /><path d="M-13 7L3-7" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" /><circle cx="-11" cy="-5" r="3" fill="none" stroke="#fff" strokeWidth="2" /><circle cx="1" cy="5" r="3" fill="none" stroke="#fff" strokeWidth="2" /></g>
);

const SCENES: Record<string, { sky: [string, string]; art: ReactNode }> = {
  christmas: {
    sky: ['#0b1f4d', '#1e4e8c'],
    art: <><Stars n={46} seed={3} /><path d="M246 16a17 17 0 1 0 17 25 15 15 0 0 1-17-25z" fill="#fef9c3" /><path d="M0 104C60 82 120 88 180 102S300 88 360 98V140H0z" fill="#bfdbfe" /><Tree x={62} y={108} s={0.95} /><Tree x={118} y={106} s={0.62} /><Tree x={306} y={108} s={0.82} /><path d="M0 116C80 102 140 114 210 118S310 108 360 116V140H0z" fill="#f0f9ff" /><Gift x={186} y={124} c="#dc2626" r="#fde047" s={1.15} /><Gift x={224} y={126} c="#16a34a" r="#fecaca" s={0.9} /><Gift x={154} y={128} c="#2563eb" r="#e0f2fe" s={0.8} /></>,
  },
  newyear: {
    sky: ['#0a0a23', '#312e81'],
    art: <><Stars n={26} seed={5} /><Firework x={84} y={48} r={36} c="#fde047" /><Firework x={184} y={36} r={27} c="#60a5fa" delay={-0.8} /><Firework x={278} y={52} r={40} c="#f472b6" delay={-1.6} /><path d="M0 140V110h22V96h20v18h18V88h8v-9h4v9h10v24h20v-14h26v20h20V92h22v18h18V82h12v-8h4v8h12v30h24v-16h22v18h18V90h24v22h22v-10h34v38z" fill="#05050f" /><g fill="#fde68a">{[28, 34, 64, 74, 118, 128, 160, 170, 200, 208, 250, 262, 296, 306, 340].map((x, i) => <rect key={x} x={x} y={106 + (i % 3) * 9} width="3" height="4" opacity=".8" />)}</g></>,
  },
  valentines: {
    sky: ['#831843', '#e11d48'],
    art: <><circle cx="180" cy="70" r="62" fill="#fb7185" opacity=".25" /><Heart x={180} y={74} s={4.4} c="#fda4af" /><Heart x={180} y={73} s={3.7} c="#e11d48" /><path d="M156 58c2-9 9-13 15-12" stroke="#fff" strokeWidth="4" strokeLinecap="round" fill="none" opacity=".7" /><Heart x={62} y={44} s={1.5} c="#fecdd3" o={0.9} /><Heart x={98} y={98} s={1.1} c="#fda4af" o={0.8} /><Heart x={36} y={100} s={0.8} c="#fff" o={0.6} /><Heart x={286} y={40} s={1.2} c="#fecdd3" o={0.8} /><Heart x={316} y={92} s={1.8} c="#fda4af" o={0.9} /><Heart x={258} y={104} s={0.8} c="#fff" o={0.6} /></>,
  },
  stpatricks: {
    sky: ['#064e3b', '#059669'],
    art: <>{['#ef4444', '#f97316', '#facc15', '#22c55e', '#3b82f6', '#8b5cf6'].map((c, i) => <circle key={c} cx="150" cy="142" r={112 - i * 8} fill="none" stroke={c} strokeWidth="8" opacity=".85" />)}<path d="M0 118C70 104 130 116 200 114S310 106 360 114V140H0z" fill="#166534" /><g transform="translate(262 128)"><ellipse cx="0" cy="-34" rx="27" ry="13" fill="#facc15" /><g fill="#fde047"><circle cx="-14" cy="-40" r="7" /><circle cx="2" cy="-44" r="8" /><circle cx="16" cy="-39" r="7" /></g><path d="M-32-32H32c4 18-6 36-20 38h-24C-26 4-36-14-32-32z" fill="#0a0a0a" /><rect x="-35" y="-36" width="70" height="8" rx="4" fill="#262626" /></g><Clover x={40} y={96} s={1.5} a={-12} /><Clover x={330} y={52} s={1.2} a={16} c="#4ade80" /><Clover x={316} y={114} s={0.9} /></>,
  },
  easter: {
    sky: ['#7dd3fc', '#fbcfe8'],
    art: <><circle cx="306" cy="32" r="16" fill="#fef08a" /><g fill="#fff" opacity=".85"><ellipse cx="78" cy="34" rx="26" ry="9" /><ellipse cx="92" cy="27" rx="15" ry="9" /><ellipse cx="220" cy="26" rx="20" ry="7" /></g><path d="M0 104C70 84 130 96 190 104S310 90 360 100V140H0z" fill="#4ade80" /><Egg x={118} y={112} s={1.35} a={-10} c="#f472b6" d="#fef08a" /><Egg x={166} y={114} s={1.55} a={4} c="#60a5fa" d="#fff" /><Egg x={214} y={114} s={1.3} a={12} c="#fde047" d="#f472b6" /><Egg x={52} y={122} s={0.9} a={-18} c="#a78bfa" d="#fef08a" /><Egg x={300} y={120} s={1} a={16} c="#fb923c" d="#fff" /><path transform="scale(1.06 1)" d="M0 126l6-12 6 12 7-14 7 14 7-11 7 11 7-14 7 14 7-10 7 10 7-13 7 13 7-11 7 11 7-14 7 14 7-10 7 10 7-13 7 13 7-11 7 11 7-14 7 14 7-10 7 10 7-13 7 13 7-11 7 11 7-14 7 14 7-10 7 10 7-13 7 13 7-11 7 11 7-14 7 14 7-10 7 10 7-13 7 13 7-11 7 11 7-14 7 14 7-10 7 10V140H0z" fill="#16a34a" /></>,
  },
  july4: {
    sky: ['#0b1640', '#1e3a8a'],
    art: <><Stars n={24} seed={8} /><Firework x={70} y={74} r={38} c="#f87171" /><Firework x={180} y={66} r={44} c="#f8fafc" delay={-0.8} /><Firework x={292} y={76} r={38} c="#60a5fa" delay={-1.6} /><path d="M0 4Q180 30 360 4" stroke="#e5e7eb" strokeWidth="1.5" fill="none" />{Array.from({ length: 12 }, (_, i) => { const x = 14 + i * 30, y = 4 + (1 - ((x - 180) / 180) ** 2) * 13; return <path key={i} d={`M${x} ${y}h22l-11 20z`} fill={['#ef4444', '#f8fafc', '#3b82f6'][i % 3]} />; })}<path d="M0 126C90 112 200 130 360 118V140H0z" fill="#060b20" /></>,
  },
  halloween: {
    sky: ['#1e0b36', '#7c2d12'],
    art: <><Stars n={22} seed={4} fill="#fdba74" /><circle cx="252" cy="56" r="36" fill="#fed7aa" /><circle cx="262" cy="46" r="6" fill="#fdba74" /><circle cx="240" cy="66" r="4" fill="#fdba74" /><Bat x={250} y={52} s={1.5} /><Bat x={196} y={30} s={0.9} /><Bat x={306} y={26} s={1.1} /><Bat x={40} y={28} s={0.9} /><g fill="#0b0712"><path d="M64 122V74l-6 2 26-28 14 14V44l9-14 9 14v30l14-8 18 20-6-1v37z" /><path d="M0 118C70 106 150 122 220 118S310 110 360 116V140H0z" /></g><g fill="#fbbf24" className="hl-bulb"><path d="M78 82h9v12h-9z M104 56h6v10h-6z M118 84h9v12h-9z" /></g><Pumpkin x={196} y={134} s={1.05} /><Pumpkin x={326} y={136} s={0.85} /></>,
  },
  thanksgiving: {
    sky: ['#7c2d12', '#f59e0b'],
    art: <><circle cx="180" cy="92" r="46" fill="#fde68a" opacity=".9" /><path d="M0 98C70 80 140 94 200 98S310 84 360 94V140H0z" fill="#b45309" /><path d="M0 116C90 104 170 118 230 116S320 108 360 114V140H0z" fill="#78350f" /><Pumpkin x={156} y={130} s={1.25} face={false} /><Pumpkin x={208} y={132} s={0.95} face={false} /><Leaf x={46} y={44} s={1.5} a={-28} c="#dc2626" /><Leaf x={96} y={78} s={1.1} a={34} c="#facc15" /><Leaf x={294} y={40} s={1.6} a={24} c="#ea580c" /><Leaf x={330} y={92} s={1.2} a={-40} c="#facc15" /><Leaf x={256} y={74} s={0.9} a={60} c="#dc2626" /><Leaf x={60} y={124} s={1} a={80} c="#ea580c" /></>,
  },
  blackfriday: {
    sky: ['#050505', '#1e293b'],
    art: <>{Array.from({ length: 18 }, (_, i) => <path key={i} d="M180 78 L172-90 L188-90Z" transform={`rotate(${i * 20} 180 78)`} fill="#3b82f6" opacity=".13" />)}<Tag x={176} y={74} a={-14} c="#2563eb" s={2} /><Tag x={76} y={56} a={18} c="#facc15" s={1.05} /><Tag x={284} y={50} a={-26} c="#ef4444" s={1.15} /><Tag x={300} y={108} a={10} c="#2563eb" s={0.8} /><Tag x={60} y={110} a={-12} c="#ef4444" s={0.85} /></>,
  },
};

export function HolidayScene({ id, className }: { id: string; className?: string }) {
  const scene = SCENES[id] ?? SCENES.newyear;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice" className={className} aria-hidden="true">
      <defs><linearGradient id={`sky-${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={scene.sky[0]} /><stop offset="1" stopColor={scene.sky[1]} /></linearGradient></defs>
      <rect width={W} height={H} fill={`url(#sky-${id})`} />
      {scene.art}
    </svg>
  );
}
