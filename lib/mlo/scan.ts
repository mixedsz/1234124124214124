// Runs in the browser: opens an MLO zip and works out where in the city it stands.
// Only the small placement files (.ymap, .ytyp) and the readme are read, so big zips are quick. Nothing is uploaded.
import { inflateSync, strFromU8 } from 'fflate';

export interface Spot { x: number; y: number; z: number }
export interface FoundSpot extends Spot { file: string; interior: boolean }
export interface MloScan { name: string; text: string; spots: FoundSpot[]; protectedFiles: number; maps: number }

// ── Zip ───────────────────────────────────────────────────────────────────────

interface Entry { path: string; method: number; packed: number; size: number; at: number }
const slice = async (file: Blob, from: number, to: number) => new Uint8Array(await file.slice(from, to).arrayBuffer());
const view = (b: Uint8Array) => new DataView(b.buffer, b.byteOffset, b.byteLength);

async function entries(file: Blob): Promise<Entry[]> {
  const start = Math.max(0, file.size - 66_000);
  const tail = await slice(file, start, file.size);
  const t = view(tail);
  let end = tail.length - 22;
  while (end >= 0 && t.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) throw new Error('That zip file could not be opened. Zip the map again and retry.');
  const size = t.getUint32(end + 12, true);
  const offset = t.getUint32(end + 16, true);
  if (offset === 0xffffffff) throw new Error('That zip is bigger than 4 GB. Zip only the stream folder and try again.');
  const dir = await slice(file, offset, offset + size);
  const d = view(dir);
  const out: Entry[] = [];
  for (let p = 0; p + 46 <= dir.length && d.getUint32(p, true) === 0x02014b50;) {
    const name = d.getUint16(p + 28, true);
    out.push({ path: strFromU8(dir.subarray(p + 46, p + 46 + name)).replace(/\\/g, '/'), method: d.getUint16(p + 10, true), packed: d.getUint32(p + 20, true), size: d.getUint32(p + 24, true), at: d.getUint32(p + 42, true) });
    p += 46 + name + d.getUint16(p + 30, true) + d.getUint16(p + 32, true);
  }
  return out;
}

async function unpack(file: Blob, e: Entry): Promise<Uint8Array> {
  const head = view(await slice(file, e.at, e.at + 30));
  const from = e.at + 30 + head.getUint16(26, true) + head.getUint16(28, true);
  const data = await slice(file, from, from + e.packed);
  if (e.method === 0) return data;
  if (e.method !== 8) throw new Error('That zip uses a packing method I can\'t read. Make it with the normal Windows zip option.');
  return inflateSync(data, { out: new Uint8Array(e.size) });
}

// ── GTA map files ─────────────────────────────────────────────────────────────

/** GTA stores type names as this number. Capitals matter. */
function joaat(text: string): number {
  let h = 0;
  for (const c of text) { h = (h + c.charCodeAt(0)) >>> 0; h = (h + (h << 10)) >>> 0; h = (h ^ (h >>> 6)) >>> 0; }
  h = (h + (h << 3)) >>> 0; h = (h ^ (h >>> 11)) >>> 0;
  return (h + (h << 15)) >>> 0;
}
const INTERIOR = joaat('CMloInstanceDef');
const ENTITY = joaat('CEntityDef');
const INTERIOR_SIZE = 160;
const ENTITY_SIZE = 128;

const isProtected = (b: Uint8Array) => b.length > 4 && strFromU8(b.subarray(0, 4)) === 'FXAP';
/** A usable place: not 0,0,0, not a broken number, and not -999 deep, which is how a map hides GTA's own interior. */
const real = (s: Spot) => [s.x, s.y, s.z].every(Number.isFinite) && Math.abs(s.x) < 16_000 && Math.abs(s.y) < 16_000 && s.z > -400 && s.z < 3_000 && (Math.abs(s.x) > 1 || Math.abs(s.y) > 1);

interface Placed { interiors: Spot[]; entities: Spot[] }

/** The packed format CodeWalker and Sollumz save: a header, then data blocks with a type each. */
function readResource(bytes: Uint8Array): Placed {
  const raw = inflateSync(bytes.subarray(16));
  const d = view(raw);
  const at = (p: number) => d.getUint32(p, true) & 0xfffffff; // addresses start at 0x50000000
  const out: Placed = { interiors: [], entities: [] };
  const blocks = at(0x30);
  const count = d.getUint16(0x4c, true);
  for (let i = 0; i < count; i++) {
    const b = blocks + i * 16;
    const type = d.getUint32(b, true);
    const length = d.getUint32(b + 4, true);
    const data = at(b + 8);
    const size = type === INTERIOR ? INTERIOR_SIZE : type === ENTITY ? ENTITY_SIZE : 0;
    for (let p = data; size && p + size <= Math.min(data + length, raw.length); p += size) {
      const spot = { x: d.getFloat32(p + 0x20, true), y: d.getFloat32(p + 0x24, true), z: d.getFloat32(p + 0x28, true) };
      if (real(spot)) (type === INTERIOR ? out.interiors : out.entities).push(spot);
    }
  }
  return out;
}

function readXml(text: string): Placed {
  const out: Placed = { interiors: [], entities: [] };
  for (const [, type, body] of text.matchAll(/<Item type="(CMloInstanceDef|CEntityDef)">([\s\S]*?)(?=<Item type="|<\/entities>)/g)) {
    const m = body.match(/<position\s+x="([^"]+)"\s+y="([^"]+)"\s+z="([^"]+)"/);
    const spot = m && { x: Number(m[1]), y: Number(m[2]), z: Number(m[3]) };
    if (spot && real(spot)) (type === 'CMloInstanceDef' ? out.interiors : out.entities).push(spot);
  }
  return out;
}

export function readYmap(bytes: Uint8Array): Placed {
  const start = strFromU8(bytes.subarray(0, 4), true);
  try {
    if (start === 'RSC7') return readResource(bytes);
    const text = strFromU8(bytes);
    if (text.includes('<CMapData')) return readXml(text);
  } catch { /* damaged: treated as empty */ }
  return { interiors: [], entities: [] };
}

// ── The zip as a whole ────────────────────────────────────────────────────────

const base = (path: string) => path.split('/').pop()!;
const tidy = (n: number) => Math.round(n * 100) / 100;
const near = (a: Spot, b: Spot, r: number) => Math.hypot(a.x - b.x, a.y - b.y) < r && Math.abs(a.z - b.z) < Math.max(r, 30);

/** GTA's own map pieces ship along with many MLOs (a hole in a wall, cars parked outside). They cover whole blocks, so they only count when nothing else does. */
const GAME_FILE = /(^|_)(strm|long|critical|occl|lod|lodlights|distlodlights)(_|\d|$)|^(hei_|bkr_|lr_|bh1_|ch\d|cs\d|dt1_|fwy_|hw1_|id\d|kt1_|po1_|sc1_|sm_|sp1_|ss1_|vb_|ap1_)/i;

function middle(spots: Spot[]): Spot {
  const mid = (k: keyof Spot) => { const v = spots.map(s => s[k]).sort((a, b) => a - b); return v[v.length >> 1]; };
  return { x: mid('x'), y: mid('y'), z: mid('z') };
}

const words = (name: string) => name.replace(/\.zip$|\s*\(\d+\)/gi, '').replace(/[_-]+/g, ' ').replace(/\b(mlo|map|stream|fivem|v?\d+(\.\d+)*)\b/gi, ' ').replace(/\s+/g, ' ').trim().replace(/\b\w/g, c => c.toUpperCase());

function about(files: { path: string; text: string }[], zipName: string): { name: string; text: string } {
  const readme = (files.find(f => /readme/i.test(base(f.path)))?.text ?? '').replace(/<[^>]+>/g, '').replace(/!\[[^\]]*\](\([^)]*\))?/g, '');
  const manifest = files.filter(f => /(fxmanifest|__resource)\.lua$/i.test(f.path)).map(f => f.text);
  const map = manifest.find(t => /this_is_a_map/.test(t)) ?? manifest[0] ?? '';
  const heading = readme.match(/^#\s+(.+)$/m)?.[1].replace(/[*_`]/g, '').trim() ?? '';
  const [title, ...rest] = heading.split(/\s*[,:|]\s*|\s+[-–—]\s+/);
  const paragraph = readme.split(/\r?\n\s*\r?\n/).map(p => p.trim()).find(p => p.length > 30 && !/^[#>\-*|`\d!]/.test(p)) ?? '';
  const described = map.match(/^\s*description\s*\(?\s*(["'])(.+?)\1/m)?.[2] ?? '';
  const text = (paragraph || rest.join(', ') || described).replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[*_`]/g, '').replace(/\s+/g, ' ').trim();
  return { name: (title || words(zipName)).slice(0, 80), text: text.slice(0, 600) };
}

export async function scanMlo(file: File): Promise<MloScan> {
  const maps: { path: string; bytes: Uint8Array }[] = [];
  const texts: { path: string; text: string }[] = [];
  let protectedFiles = 0;
  const open = async (zip: Blob, prefix: string, depth: number) => {
    for (const e of await entries(zip)) {
      const name = base(e.path);
      if (/(^|\/)__MACOSX\//.test(e.path)) continue;
      if (/\.ymap(\.xml)?$/i.test(name) && e.size < 40_000_000) maps.push({ path: prefix + e.path, bytes: await unpack(zip, e) });
      else if (/^(readme(\.\w+)?|fxmanifest\.lua|__resource\.lua)$/i.test(name) && e.size < 200_000) texts.push({ path: prefix + e.path, text: strFromU8(await unpack(zip, e)) });
      else if (/\.zip$/i.test(name) && depth < 2 && e.size < 800_000_000) await open(new Blob([(await unpack(zip, e)) as BlobPart]), `${prefix}${e.path}/`, depth + 1);
    }
  };
  if (/\.ymap(\.xml)?$/i.test(file.name)) maps.push({ path: file.name, bytes: new Uint8Array(await file.arrayBuffer()) });
  else if (/\.zip$/i.test(file.name)) await open(file, '', 0);
  else throw new Error(/\.(rar|7z)$/i.test(file.name) ? 'I can only open .zip files. Zip the folder with Windows and try again.' : 'Use the .zip of your map, or its .ymap file.');

  const interiors: FoundSpot[] = [];
  const outside: FoundSpot[] = [];
  const blocks: FoundSpot[] = [];
  for (const { path, bytes } of maps) {
    if (isProtected(bytes)) { protectedFiles++; continue; }
    const name = base(path);
    const placed = readYmap(bytes);
    const add = (list: FoundSpot[], s: Spot, interior: boolean, r: number) => { if (!list.some(o => near(o, s, r))) list.push({ x: tidy(s.x), y: tidy(s.y), z: tidy(s.z), file: name, interior }); };
    for (const s of placed.interiors) add(interiors, s, true, 40); // rooms of one building are one pin
    if (placed.entities.length) add(GAME_FILE.test(name) ? blocks : outside, middle(placed.entities), false, 60);
  }
  // Interiors are exact. Loose props only count when the zip has no interior
  const spots = interiors.length ? interiors : outside.length ? outside : blocks;
  return { ...about(texts, file.name), spots: spots.slice(0, 20), protectedFiles, maps: maps.length };
}
