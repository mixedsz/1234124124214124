import 'server-only';
import { unstable_cache } from 'next/cache';

// Which trailer belongs to which script, found by the name in the video's title.

export const CHANNEL_ID = 'UChl49qE7X_bOhdZmO6Hv4EA';
export interface Video { id: string; title: string }

// YouTube's feed only has the newest 15, so the older ones are written down here (newest first)
const OLDER: [string, string][] = [
  ['0mVl52pNXaw', 'Pillbox Hill Medical Center'], ['4EtmMW13UME', 'Department of Justice Courthouse MLO + Script'], ['A-7p2i4rkrY', 'Complete Ambulance Job'],
  ['j42wkCN2SQY', 'Ironyard Guns MLO'], ['9KPYeg5qIoc', 'The Altamere Hotel & Apartment MLO + Script'], ['kIt1w-_bjKU', 'RedLine Arms MLO'],
  ['aVY-MncrOYw', 'NightGold Recording Studio'], ['zKC_XAFOxpg', 'Advanced Gun plug Script With 3D Printer & Custom MLO'],
  ['lARncjZYwr0', 'Realistic Lean System'], ['qm-C_OLMNvA', 'Realistic Fraud System'], ['Vfcw9ZNadmU', 'Forex Trading & Stocks Script'],
  ['ufdnRGW_DgM', 'Murder For Hire / Contracts Script'], ['ahWnzJyhocE', 'Weed Plug & Breakdown Advanced System'], ['-P3MuLx1eYA', 'Drug Lacing System with Cooking'],
  ['h2fxUaTxlVo', 'Advanced Whippet System'], ['Lma0KuvtY80', 'Advanced Gang System with LB Phone APP & War System'], ['qgzyEXw0kx0', 'Weapon Pack V4'],
  ['8VyDMKzCvUQ', 'Physical Therapy (Reworked)'], ['wlLdQCs-qiY', 'Advanced Weapon Clutching Script'], ['2PNm68YfBIc', 'Body Bag & Bury Script'],
  ['aBqJcFKjAiM', 'Drug Selling Script'], ['-C9TFnx2Di4', 'Drug Addiction Creator / Useable Drugs With Effect'], ['VGows1jG8to', 'Black Markets'],
  ['YRv9en1Ia9M', 'One Hand Weapons / Weapon Draw'], ['gJJAZv6IUhA', 'Cooking System / Player Owned Foods Script'], ['L6B3dFMQpDM', 'Shops / Shops Creator'],
  ['_gxLNb1EdUg', 'Car Looting / Car Robbery Script'], ['yiI25bPqlx4', 'Vaping / Smoking Script'], ['V6fG3OZ0G7U', 'Black Diamond Shop'],
  ['tYrULFvuJ-Q', 'Weapon Pack V3'], ['95S6JOKeYEI', 'Windy City RP Loading Screen'], ['-w9X6mkUW-s', 'Locations / Map Guide'],
  ['Vc1JnGDgPMY', 'Drug Smuggling'], ['b6ejEcAZEyE', 'Flake Plugs V1.2'], ['PfJr_pyOlvE', 'Gulag Script'], ['MTWEUO77qYM', 'FREE Loading Screen'],
  ['xgg4n7cIIMY', 'Weapon Pack V2'], ['0TtdKxzkllY', 'Ammunition Job Script'], ['x5HS0iSLJvE', 'Ai EMS Script'], ['GVIgwcShFXA', 'Crosshair Script'],
  ['Zolwhtx1VAg', 'Weapon Pack V1'], ['VlEGZp1hKhE', 'Wanted/Raid Script'], ['NM_uJjir--k', 'Asset Wipe Script'], ['3OqVxb2R5B4', 'Gun Repair Script'],
  ['GAcnY6tS-Ig', 'Tebex / Packages'], ['Pvq8nilJApw', 'Bus Stops'], ['3ZvkfGE0bHo', 'House Robbery'],
];

const decode = (s: string) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
const newest = unstable_cache(async (): Promise<Video[]> => {
  const res = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${CHANNEL_ID}`, { cache: 'no-store', signal: AbortSignal.timeout(4000) });
  if (!res.ok) throw new Error(`YouTube feed: HTTP ${res.status}`);
  return [...(await res.text()).matchAll(/<entry>[\s\S]*?<yt:videoId>([\w-]{11})<\/yt:videoId>[\s\S]*?<title>([^<]*)<\/title>/g)].map(m => ({ id: m[1], title: decode(m[2]) }));
}, ['youtube-newest'], { revalidate: 300 });

/** The channel's videos, newest first. Still answers when YouTube doesn't. */
export async function channelVideos(): Promise<Video[]> {
  const feed = await newest().catch(err => { console.error('[YouTube]', err); return []; });
  return [...feed, ...OLDER.map(([id, title]) => ({ id, title }))];
}

export interface Upload extends Video { short: boolean }
/** What is in the feed right now, newest first, without remembering an older answer. */
export async function uploads(): Promise<Upload[]> {
  const res = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${CHANNEL_ID}`, { cache: 'no-store', signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`YouTube feed: HTTP ${res.status}`);
  return [...(await res.text()).matchAll(/<entry>[\s\S]*?<\/entry>/g)].flatMap(([e]) => {
    const id = e.match(/<yt:videoId>([\w-]{11})</)?.[1], title = e.match(/<title>([^<]*)</)?.[1];
    return id && title ? [{ id, title: decode(title), short: /youtube\.com\/shorts\//.test(e) }] : [];
  });
}

const words = (s: string) => s.toLowerCase().replace(/\bwc\b/g, 'windy city').match(/[a-z0-9]+/g) ?? [];
const stem = (w: string) => (w.length > 3 ? w.replace(/s$/, '') : w);

/** The video for a script's short name, or null when no title fits. Never a guess: every word has to be in the title. */
export function videoFor(name: string, videos: Video[]): string | null {
  const joined = words(name).join('');
  const wanted = words(name).map(stem);
  if (joined.length < 4) return null;
  const exact = videos.find(v => words(v.title).join('').includes(joined));
  return (exact ?? videos.find(v => { const has = new Set(words(v.title).map(stem)); return wanted.every(w => has.has(w)); }))?.id ?? null;
}

const FILLER = new Set(['fivem', 'script', 'system', 'mlo', 'map', 'interior', 'esx', 'qb', 'qbcore', 'qbox', 'qbx', 'ox', 'standalone', 'new', 'best', 'free', 'update', 'updated', 'showcase', 'trailer', 'preview', 'realistic', 'advanced', 'custom', 'flake', 'development', 'gta', 'rp', 'roleplay', 'server', 'the', 'a', 'an', 'and', 'or', 'for', 'with', 'of', 'in', 'to', 'your', 'you', 'on', 'by']);
/** True when the title is mostly this name, so "Shops" isn't taken for a video about the Black Diamond Shop. */
export function fitsTitle(name: string, title: string): boolean {
  const mine = new Set(words(name).map(stem));
  const all = [...new Set(words(title).map(stem))].filter(w => mine.has(w) || !FILLER.has(w));
  const own = all.filter(w => mine.has(w) && !FILLER.has(w)).length;
  return own > 0 && own * 2 > all.filter(w => !FILLER.has(w)).length;
}
