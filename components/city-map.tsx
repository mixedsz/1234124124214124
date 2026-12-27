'use client';

import { ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { Maximize, Minus, Plus } from 'lucide-react';
import { loadCity, points, type City } from '@/lib/mlo/city';

export interface Pin { key: string; x: number; y: number; label: string }

const LAND = '#1b1f27', WATER = '#0b1220', SHORE = '#2b3a55';
// [colour, width in metres, thinnest on screen, shows from this zoom]
const ROADS: [string, number, number, number][] = [['#8093b3', 14, 1.6, 0], ['#5b6579', 9, 0.9, 0.05], ['#424a5a', 6, 0.7, 0.13], ['#3a3f49', 5, 0.7, 0.09]];
const HOME = { x0: -3700, x1: 4600, y0: -3900, y1: 7700 };
const MAX = 3;
const CELL = 1200;

interface Cell { box: [number, number, number, number]; roads: (Path2D | null)[] }
interface Drawn { land: Path2D; river: Path2D; rail: Path2D; cells: Cell[]; names: { text: string; x: number; y: number; angle: number; length: number }[]; labels: City['labels'] }

function prepare(city: City): Drawn {
  const trace = (path: Path2D, line: [number, number][]) => line.forEach(([x, y], i) => (i ? path.lineTo(x, -y) : path.moveTo(x, -y)));
  const land = new Path2D(), river = new Path2D(), rail = new Path2D();
  for (const l of city.land) { trace(land, points(l)); land.closePath(); }
  for (const l of city.river) trace(river, points(l));
  for (const l of city.rail) trace(rail, points(l));
  const cells = new Map<string, Cell>();
  const names: Drawn['names'] = [];
  city.roads.forEach((lines, kind) => {
    for (const [street, steps] of lines) {
      const line = points(steps);
      const key = `${Math.floor(line[0][0] / CELL)},${Math.floor(line[0][1] / CELL)}`;
      let cell = cells.get(key);
      if (!cell) cells.set(key, (cell = { box: [Infinity, Infinity, -Infinity, -Infinity], roads: [null, null, null, null] }));
      trace((cell.roads[kind] ??= new Path2D()), line);
      for (const [x, y] of line) cell.box = [Math.min(cell.box[0], x), Math.min(cell.box[1], y), Math.max(cell.box[2], x), Math.max(cell.box[3], y)];
      if (!street) continue;
      let best = 0, at = 0;
      for (let i = 1; i < line.length; i++) { const d = Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]); if (d > best) { best = d; at = i; } }
      if (best < 40) continue;
      const [a, b] = [line[at - 1], line[at]];
      let angle = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
      if (angle > Math.PI / 2) angle -= Math.PI; else if (angle < -Math.PI / 2) angle += Math.PI;
      names.push({ text: city.streets[street - 1], x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, angle, length: best });
    }
  });
  names.sort((a, b) => b.length - a.length);
  return { land, river, rail, cells: [...cells.values()], names, labels: city.labels };
}

interface View { x: number; y: number; zoom: number } // the middle of the screen, and pixels per metre

/**
 * The GTA city with pins. Drag to move, scroll or pinch to zoom.
 * `focus` moves the map when it changes (`above` puts that place so many pixels above the middle). With `onPick`, a click on empty map gives back the coordinates.
 */
export function CityMap({ pins, active, onPin, onPick, focus, children, className = '' }: {
  pins: Pin[]; active?: string; onPin?: (key: string) => void; onPick?: (x: number, y: number) => void;
  focus?: { x: number; y: number; zoom?: number; key: string; above?: number } | null; children?: ReactNode; className?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const cursor = useRef<HTMLSpanElement>(null);
  const drawn = useRef<Drawn | null>(null);
  const view = useRef<View | null>(null);
  const least = useRef(0.05);
  const frame = useRef(0);
  const motion = useRef(0);
  const latest = useRef({ pins, onPick });
  latest.current = { pins, onPick };
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');

  const draw = useCallback(() => {
    frame.current = 0;
    const c = canvas.current, v = view.current, el = box.current;
    if (!c || !v || !el) return;
    const w = el.clientWidth, h = el.clientHeight, r = Math.min(2, window.devicePixelRatio || 1);
    if (c.width !== Math.round(w * r) || c.height !== Math.round(h * r)) { c.width = Math.round(w * r); c.height = Math.round(h * r); }
    const g = c.getContext('2d')!;
    const k = v.zoom;
    const world = () => g.setTransform(k * r, 0, 0, k * r, (w / 2 - v.x * k) * r, (h / 2 + v.y * k) * r);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = WATER; g.fillRect(0, 0, c.width, c.height);
    const d = drawn.current;
    if (d) {
      world();
      g.lineCap = 'round'; g.lineJoin = 'round';
      g.strokeStyle = SHORE; g.lineWidth = Math.max(26, 2.5 / k); g.globalAlpha = 0.35; g.stroke(d.land); g.globalAlpha = 1;
      g.fillStyle = LAND; g.fill(d.land, 'evenodd');
      g.strokeStyle = WATER; g.lineWidth = 26; g.stroke(d.river);
      const seen = d.cells.filter(({ box: b }) => (b[2] - v.x) * k > -w / 2 - 20 && (b[0] - v.x) * k < w / 2 + 20 && (b[3] - v.y) * k > -h / 2 - 20 && (b[1] - v.y) * k < h / 2 + 20);
      if (k > 0.12) { g.strokeStyle = '#4a4440'; g.lineWidth = Math.max(3, 1 / k); g.setLineDash([14, 10]); g.stroke(d.rail); g.setLineDash([]); }
      for (const i of [3, 2, 1, 0]) {
        const [colour, metres, thin, from] = ROADS[i];
        if (k < from) continue;
        g.strokeStyle = colour; g.lineWidth = Math.max(metres, thin / k);
        for (const cell of seen) if (cell.roads[i]) g.stroke(cell.roads[i]!);
      }
      // Names, biggest first, never on top of each other
      g.setTransform(r, 0, 0, r, 0, 0);
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
      const taken: [number, number, number, number][] = [];
      const free = (x: number, y: number, tw: number, th: number) => {
        if (x < -tw || y < -th || x > w + tw || y > h + th) return false;
        if (taken.some(t => Math.abs(t[0] - x) < (t[2] + tw) / 2 && Math.abs(t[1] - y) < (t[3] + th) / 2)) return false;
        taken.push([x, y, tw, th]); return true;
      };
      for (const [name, x, y, from, to] of d.labels) {
        if (k < from || k > to) continue;
        const big = to < 9;
        g.font = `${big ? 700 : 600} ${big ? 15 : 12}px Inter, system-ui, sans-serif`;
        const sx = w / 2 + (x - v.x) * k, sy = h / 2 - (y - v.y) * k;
        if (!free(sx, sy, g.measureText(name).width + 14, 22)) continue;
        g.strokeStyle = 'rgba(11,18,32,.85)'; g.lineWidth = 4; g.strokeText(name, sx, sy);
        g.fillStyle = big ? '#ffffff' : '#c6d0e2'; g.fillText(name, sx, sy);
      }
      if (k > 0.55) {
        g.font = '500 11px Inter, system-ui, sans-serif';
        for (const n of d.names) {
          const sx = w / 2 + (n.x - v.x) * k, sy = h / 2 - (n.y - v.y) * k;
          if (sx < 0 || sy < 0 || sx > w || sy > h) continue;
          const tw = g.measureText(n.text).width;
          if (tw > n.length * k * 1.15) continue;
          if (!free(sx, sy, Math.abs(Math.cos(n.angle)) * tw + 60, Math.abs(Math.sin(n.angle)) * tw + 40)) continue;
          g.save(); g.translate(sx, sy); g.rotate(n.angle);
          g.strokeStyle = 'rgba(11,18,32,.9)'; g.lineWidth = 3.5; g.strokeText(n.text, 0, 0);
          g.fillStyle = '#aab6cc'; g.fillText(n.text, 0, 0); g.restore();
        }
      }
    }
    for (const node of layer.current?.children ?? []) {
      const { x, y } = (node as HTMLElement).dataset;
      (node as HTMLElement).style.transform = `translate(${w / 2 + (Number(x) - v.x) * k}px, ${h / 2 - (Number(y) - v.y) * k}px)`;
    }
  }, []);
  const redraw = useCallback(() => { if (!frame.current) frame.current = requestAnimationFrame(draw); }, [draw]);

  const limit = useCallback((v: View): View => {
    const el = box.current!, zoom = Math.max(least.current, Math.min(MAX, v.zoom));
    // The city can't leave the screen: centred when all of it fits, with some sea around it when it doesn't
    const keep = (at: number, from: number, to: number, seen: number) => {
      const span = to - from, room = Math.max(0, span - seen) / 2 + 0.4 * seen * Math.max(0, 1 - seen / span), mid = (from + to) / 2;
      return Math.max(mid - room, Math.min(mid + room, at));
    };
    return { zoom, x: keep(v.x, HOME.x0, HOME.x1, el.clientWidth / zoom), y: keep(v.y, HOME.y0, HOME.y1, el.clientHeight / zoom) };
  }, []);
  const home = useCallback((): View => {
    const el = box.current!;
    const all = latest.current.pins;
    // Everything with a pin in it, with room around it. The whole city when the pins are far apart
    const xs = all.map(p => p.x), ys = all.map(p => p.y);
    const fit = all.length ? Math.min(el.clientWidth / (Math.max(...xs) - Math.min(...xs) + 1400), el.clientHeight / (Math.max(...ys) - Math.min(...ys) + 1400)) : least.current;
    return limit({ x: all.length ? (Math.max(...xs) + Math.min(...xs)) / 2 : 450, y: all.length ? (Math.max(...ys) + Math.min(...ys)) / 2 : 1900, zoom: Math.min(fit, 0.35) });
  }, [limit]);

  const fly = useCallback((to: View) => {
    cancelAnimationFrame(motion.current);
    const from = view.current ?? to, end = limit(to);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { view.current = end; redraw(); return; }
    const start = performance.now(), time = 650;
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / time), e = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
      view.current = { x: from.x + (end.x - from.x) * e, y: from.y + (end.y - from.y) * e, zoom: from.zoom * (end.zoom / from.zoom) ** e };
      draw();
      if (t < 1) motion.current = requestAnimationFrame(step);
    };
    motion.current = requestAnimationFrame(step);
  }, [draw, limit, redraw]);

  const zoomBy = useCallback((factor: number, px?: number, py?: number) => {
    const v = view.current, el = box.current;
    if (!v || !el) return;
    cancelAnimationFrame(motion.current);
    const dx = (px ?? el.clientWidth / 2) - el.clientWidth / 2, dy = (py ?? el.clientHeight / 2) - el.clientHeight / 2;
    const zoom = Math.max(least.current, Math.min(MAX, v.zoom * factor));
    // The spot under the mouse stays under the mouse
    view.current = limit({ zoom, x: v.x + dx / v.zoom - dx / zoom, y: v.y - dy / v.zoom + dy / zoom });
    redraw();
  }, [limit, redraw]);

  useEffect(() => {
    const el = box.current!;
    let alive = true;
    const size = () => {
      if (!el.clientWidth) return;
      least.current = Math.min(el.clientWidth / (HOME.x1 - HOME.x0), el.clientHeight / (HOME.y1 - HOME.y0)) * 0.95;
      view.current ??= home();
      view.current = limit(view.current);
      redraw();
    };
    const watch = new ResizeObserver(size);
    watch.observe(el); size();
    loadCity().then(city => { if (!alive) return; drawn.current = prepare(city); setState('ready'); redraw(); }).catch(() => alive && setState('error'));
    document.fonts?.ready.then(redraw);

    const pointers = new Map<number, { x: number; y: number }>();
    let moved = 0;
    const at = (e: PointerEvent | WheelEvent) => { const b = el.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };
    const onMap = (e: Event) => e.target === canvas.current || (layer.current?.contains(e.target as Node) ?? false);
    const down = (e: PointerEvent) => {
      if (e.target !== canvas.current || e.button !== 0) return;
      cancelAnimationFrame(motion.current);
      if (!pointers.size) moved = 0;
      pointers.set(e.pointerId, at(e)); canvas.current!.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      const p = at(e), v = view.current, old = pointers.get(e.pointerId);
      if (!v) return;
      if (cursor.current && onMap(e)) cursor.current.textContent = `${(v.x + (p.x - el.clientWidth / 2) / v.zoom).toFixed(0)}, ${(v.y - (p.y - el.clientHeight / 2) / v.zoom).toFixed(0)}`;
      if (!old) return;
      const other = [...pointers].find(([id]) => id !== e.pointerId)?.[1];
      moved += Math.hypot(p.x - old.x, p.y - old.y);
      if (other) {
        const before = Math.hypot(old.x - other.x, old.y - other.y), after = Math.hypot(p.x - other.x, p.y - other.y);
        if (before > 10) zoomBy(after / before, (p.x + other.x) / 2, (p.y + other.y) / 2);
        moved += 10;
      }
      const share = other ? 0.5 : 1;
      view.current = limit({ ...view.current!, x: view.current!.x - ((p.x - old.x) * share) / view.current!.zoom, y: view.current!.y + ((p.y - old.y) * share) / view.current!.zoom });
      pointers.set(e.pointerId, p); redraw();
    };
    const up = (e: PointerEvent) => {
      if (!pointers.delete(e.pointerId) || pointers.size || e.type !== 'pointerup' || moved > 5) return;
      const p = at(e), v = view.current!;
      latest.current.onPick?.(v.x + (p.x - el.clientWidth / 2) / v.zoom, v.y - (p.y - el.clientHeight / 2) / v.zoom);
    };
    const wheel = (e: WheelEvent) => {
      if (!onMap(e)) return;
      e.preventDefault();
      const p = at(e);
      zoomBy(Math.exp(-Math.max(-160, Math.min(160, e.deltaY * (e.deltaMode === 1 ? 30 : 1))) * (e.ctrlKey ? 0.01 : 0.0022)), p.x, p.y);
    };
    const key = (e: KeyboardEvent) => {
      if (e.target !== canvas.current) return;
      const v = view.current!, s = 90 / v.zoom;
      const step: Record<string, [number, number]> = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, s], ArrowDown: [0, -s] };
      if (step[e.key]) { view.current = limit({ ...v, x: v.x + step[e.key][0], y: v.y + step[e.key][1] }); redraw(); }
      else if (e.key === '+' || e.key === '=') zoomBy(1.5); else if (e.key === '-') zoomBy(1 / 1.5); else return;
      e.preventDefault();
    };
    el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', wheel, { passive: false }); el.addEventListener('keydown', key);
    return () => {
      alive = false; watch.disconnect(); cancelAnimationFrame(frame.current); cancelAnimationFrame(motion.current); frame.current = 0;
      el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up);
      el.removeEventListener('wheel', wheel); el.removeEventListener('keydown', key);
    };
  }, [home, limit, redraw, zoomBy]);

  useEffect(() => { redraw(); }, [pins, active, redraw]);
  const focusKey = focus?.key;
  useEffect(() => {
    if (!focus || !view.current) return;
    const zoom = focus.zoom ?? Math.max(0.6, view.current.zoom);
    fly({ x: focus.x, y: focus.y - (focus.above ?? 0) / zoom, zoom });
    // Only when another place is asked for
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusKey]);

  const round = 'w-9 h-9 flex items-center justify-center text-neutral-300 hover:text-white hover:bg-neutral-700/60 transition';
  return (
    <div ref={box} translate="no" className={`relative overflow-hidden bg-[#0b1220] select-none ${className}`}>
      <canvas ref={canvas} tabIndex={0} role="application" aria-label="Map of Los Santos and Blaine County. Use the arrow keys to move and plus or minus to zoom."
        className={`absolute inset-0 w-full h-full touch-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-blue-500 ${onPick ? 'cursor-crosshair' : 'cursor-grab active:cursor-grabbing'}`} />
      <div ref={layer} className="absolute inset-0 pointer-events-none overflow-hidden">
        {pins.map(p => (
          <div key={p.key} data-x={p.x} data-y={p.y} className={`absolute left-0 top-0 ${p.key === active ? 'z-10' : ''}`} style={{ transform: 'translate(-200px, -200px)' }}>
            <button type="button" onClick={() => onPin?.(p.key)} aria-label={p.label} aria-pressed={p.key === active}
              className={`group absolute -translate-x-1/2 -translate-y-full focus:outline-none ${onPin ? 'pointer-events-auto' : ''}`}>
              <svg viewBox="0 0 32 40" className={`drop-shadow-[0_3px_5px_rgba(0,0,0,.6)] origin-bottom transition-transform duration-200 group-hover:scale-115 group-focus-visible:scale-115 ${p.key === active ? 'w-10 h-[50px]' : 'w-8 h-10'}`} aria-hidden="true">
                <path d="M16 1.5C8 1.5 1.5 7.9 1.5 15.8 1.5 26 16 38.5 16 38.5S30.5 26 30.5 15.8C30.5 7.9 24 1.5 16 1.5Z" fill={p.key === active ? '#ffffff' : '#2563eb'} stroke={p.key === active ? '#2563eb' : '#ffffff'} strokeWidth="2.2" />
                <path d="M10 21v-7.5l6-4 6 4V21h-4v-4.5h-4V21Z" fill={p.key === active ? '#2563eb' : '#ffffff'} />
              </svg>
              <span className={`absolute left-1/2 -translate-x-1/2 bottom-full mb-1 px-2 py-1 rounded-md bg-neutral-900 border border-neutral-700 text-white text-xs font-semibold whitespace-nowrap pointer-events-none transition-opacity ${p.key === active ? 'opacity-0' : 'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100'}`}>{p.label}</span>
            </button>
          </div>
        ))}
      </div>
      {state === 'loading' && <p className="absolute inset-0 flex items-center justify-center text-sm text-neutral-400 pointer-events-none">Loading the map…</p>}
      {state === 'error' && <p role="alert" className="absolute inset-0 flex items-center justify-center text-sm text-neutral-300 pointer-events-none">The map could not be loaded. Refresh the page to try again.</p>}
      <div className="absolute right-3 top-3 flex flex-col rounded-lg overflow-hidden bg-neutral-900/90 border border-neutral-700">
        <button type="button" aria-label="Zoom in" onClick={() => { const v = view.current; if (v) fly({ ...v, zoom: v.zoom * 1.8 }); }} className={round}><Plus className="w-4 h-4" /></button>
        <button type="button" aria-label="Zoom out" onClick={() => { const v = view.current; if (v) fly({ ...v, zoom: v.zoom / 1.8 }); }} className={round}><Minus className="w-4 h-4" /></button>
        <button type="button" aria-label="Show all locations" onClick={() => fly(home())} className={round}><Maximize className="w-4 h-4" /></button>
      </div>
      <span ref={cursor} aria-hidden="true" className="hidden md:block absolute right-3 bottom-3 px-2 py-1 rounded-md bg-neutral-900/80 text-xs text-neutral-400 tabular-nums pointer-events-none empty:hidden" />
      {children}
    </div>
  );
}
