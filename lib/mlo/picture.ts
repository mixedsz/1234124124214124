import 'server-only';
import { readFile } from 'fs/promises';
import { join } from 'path';
import { points, type City } from './city';
import type { MloSpot } from './types';

// A piece of the city map with pins, as a picture the bot can put on a banner.

let city: Promise<City> | null = null;
const loadCity = () => (city ??= readFile(join(process.cwd(), 'public/map/los-santos.json'), 'utf8').then(t => JSON.parse(t) as City).catch(err => { city = null; throw err; }));
const ROADS: [string, number, number][] = [['#8093b3', 14, 2.4], ['#5b6579', 9, 1.6], ['#424a5a', 6, 1.2], ['#3a3f49', 5, 1.1]]; // colour, metres wide, thinnest in the picture

/** Drawn inside `shape`, the slanted right side of the banner, which starts around `x`. */
export async function mapPicture(spots: MloSpot[], w: number, h: number, x: number, width: number, shape: string): Promise<string> {
  const { land, river, roads } = await loadCity();
  const xs = spots.map(s => s.x), ys = spots.map(s => s.y);
  const cy = (Math.max(...ys) + Math.min(...ys)) / 2;
  // Zooms out until every pin stands clear of the slanted edge. Too far apart: only the first one
  const edge = (y: number) => 880 - (160 * y) / h, room = 52;
  let k = 0.3, middle: number | null = null;
  for (; k > 0.05 && middle === null; k *= 0.95) {
    const at = spots.map(s => ({ x: (s.x - xs[0]) * k, y: h / 2 + 24 - (s.y - cy) * k }));
    const from = Math.max(...at.map(p => edge(p.y - 88) + room - p.x)), to = Math.min(...at.map(p => w - room - p.x));
    if (from <= to && at.every(p => p.y > 100 && p.y < h - 14)) { middle = (from + to) / 2; break; }
  }
  const all = middle !== null, y0 = all ? cy : ys[0];
  if (middle === null) { k = 0.3; middle = x + width / 2; }
  const left = middle;
  const px = (at: number) => left + (at - xs[0]) * k, py = (at: number) => h / 2 + 24 - (at - y0) * k;
  const path = (steps: number[]) => {
    const line = points(steps).map(([a, b]) => [px(a), py(b)]);
    if (line.every(p => p[0] < x - 60) || line.every(p => p[0] > w + 60) || line.every(p => p[1] < -60) || line.every(p => p[1] > h + 60)) return '';
    return `M${line.map(p => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('L')}`;
  };
  const line = (d: string, colour: string, size: number) => (d ? `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${size.toFixed(1)}" stroke-linecap="round" stroke-linejoin="round"/>` : '');
  const pin = (s: MloSpot) => `<g transform="translate(${px(s.x).toFixed(1)} ${py(s.y).toFixed(1)}) scale(2.3) translate(-16 -38.5)"><path d="M16 1.5C8 1.5 1.5 7.9 1.5 15.8 1.5 26 16 38.5 16 38.5S30.5 26 30.5 15.8C30.5 7.9 24 1.5 16 1.5Z" fill="#1f66ff" stroke="#fff" stroke-width="2.2"/><path d="M10 21v-7.5l6-4 6 4V21h-4v-4.5h-4V21Z" fill="#fff"/></g>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs><clipPath id="c"><path d="${shape}"/></clipPath></defs><g clip-path="url(#c)">
<rect width="${w}" height="${h}" fill="#0b1220"/><path d="${land.map(l => path(l)).filter(Boolean).map(d => `${d}Z`).join('')}" fill="#1b1f27" fill-rule="evenodd"/>
${line(river.map(path).join(''), '#0b1220', 26 * k)}${[3, 2, 1, 0].map(i => line(roads[i].map(([, l]) => path(l)).join(''), ROADS[i][0], Math.max(ROADS[i][2], ROADS[i][1] * k))).join('')}
${(all ? [...spots] : spots.slice(0, 1)).sort((a, b) => b.y - a.y).map(pin).join('')}</g></svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
}
