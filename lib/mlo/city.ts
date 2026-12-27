// The city map: coastline, roads and street names, drawn for this website from public road and terrain data.
export interface City {
  land: number[][]; river: number[][]; rail: number[][];
  roads: [street: number, line: number[]][][];                 // freeways, streets, back roads, dirt roads
  streets: string[];
  labels: [name: string, x: number, y: number, from: number, to: number][];
}
type Zones = [name: string, boxes: [number, number, number, number][]][];

const once = <T,>(url: string) => { let p: Promise<T> | null = null; return () => (p ??= fetch(url).then(r => { if (!r.ok) throw new Error('The map could not be loaded.'); return r.json() as Promise<T>; }).catch(e => { p = null; throw e; })); };
export const loadCity = once<City>('/map/los-santos.json');
const loadZones = once<Zones>('/map/zones.json');

/** Lines are saved as steps from the point before. */
export function points(steps: number[]): [number, number][] {
  const out: [number, number][] = [];
  let x = 0, y = 0;
  for (let i = 0; i < steps.length; i += 2) out.push([(x += steps[i]), (y += steps[i + 1])]);
  return out;
}

function toLine(px: number, py: number, line: [number, number][]): number {
  let best = Infinity;
  for (let i = 1; i < line.length; i++) {
    const [ax, ay] = line[i - 1], [bx, by] = line[i];
    const dx = bx - ax, dy = by - ay;
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
    best = Math.min(best, Math.hypot(px - ax - t * dx, py - ay - t * dy));
  }
  return best;
}

/** "Adam's Apple Blvd, Pillbox Hill" */
export async function placeName(x: number, y: number): Promise<string> {
  const [city, zones] = await Promise.all([loadCity(), loadZones()]);
  let street = '', distance = 150;
  for (const [i, line] of city.roads.flat()) {
    if (!i) continue;
    const p = points(line);
    if (Math.hypot(p[0][0] - x, p[0][1] - y) > 4000) continue;
    const d = toLine(x, y, p);
    if (d < distance) { distance = d; street = city.streets[i - 1]; }
  }
  let area = '', size = Infinity;
  for (const [name, boxes] of zones) for (const [x0, y0, x1, y1] of boxes) {
    const s = (x1 - x0) * (y1 - y0);
    if (x >= x0 && x <= x1 && y >= y0 && y <= y1 && s < size) { size = s; area = name; }
  }
  return [street, area].filter(Boolean).join(', ');
}
