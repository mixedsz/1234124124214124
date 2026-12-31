'use client';

import { useEffect, useRef, useState } from 'react';

const STATS = [
  { end: 15, suffix: 'K', label: 'Sales' },
  { end: 20, suffix: 'K', label: 'Servers using Flake Scripts*' },
  { end: 65, suffix: 'K', label: 'Players enjoying Flake Scripts*' },
];

function useCountUp(target: number, duration: number, active: boolean) {
  const [value, setValue] = useState(target);
  const raf = useRef<number | null>(null);
  const start = useRef<number | null>(null);

  useEffect(() => {
    if (!active) return;
    start.current = null;

    function step(ts: number) {
      if (start.current === null) start.current = ts;
      const elapsed = ts - start.current;
      const progress = Math.min(elapsed / duration, 1);
      // ease-out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(eased * target));
      if (progress < 1) raf.current = requestAnimationFrame(step);
    }

    raf.current = requestAnimationFrame(step);
    return () => { if (raf.current) cancelAnimationFrame(raf.current); };
  }, [active, target, duration]);

  return value;
}

function StatItem({ stat, active }: { stat: typeof STATS[0]; active: boolean }) {
  const value = useCountUp(stat.end, 1200, active);
  return <div><b>{value}{stat.suffix}</b><span>{stat.label}</span></div>;
}

export function AchievementsSection() {
  const ref = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) { setActive(true); observer.disconnect(); } },
      { threshold: 0.3 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className="nums">
      {STATS.map(stat => (
        <StatItem key={stat.label} stat={stat} active={active} />
      ))}
    </div>
  );
}
