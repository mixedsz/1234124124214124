// Which group, short name and icon each script gets in the Discord scripts channel. No secrets here:
// the admin panel uses this too. Scripts that aren't in KNOWN are sorted by the words in their name.
import type { IconName } from '@/lib/shop-icons';

export const GROUPS = [
  { key: 'drugs', title: 'Drugs', noun: 'script' },
  { key: 'crime', title: 'Gangs and robbery', noun: 'script' },
  { key: 'weapons', title: 'Weapons', noun: 'item' },
  { key: 'police', title: 'Police, EMS and death', noun: 'script' },
  { key: 'city', title: 'Shops and city life', noun: 'script' },
  { key: 'tools', title: 'Server tools', noun: 'script' },
  { key: 'bundles', title: 'Bundles and more', noun: 'item' },
] as const;
export type GroupKey = (typeof GROUPS)[number]['key'];
export const isGroup = (v: unknown): v is GroupKey => GROUPS.some(g => g.key === v);

// The store is split over messages, so each can have a channel of its own
export const POSTS = [
  { key: 'scripts', title: 'Scripts', one: 'script', section: '', menu: 'Click here to pick a script', hint: 'Click this menu to view or buy' },
  { key: 'mlos', title: 'MLOs', one: 'MLO', section: 'MLOs', menu: 'Click here to pick an MLO', hint: 'Click this menu to view or buy' },
  { key: 'free', title: 'Free scripts', one: 'free script', section: 'Free scripts', menu: 'Click here to pick a free script', hint: 'Click this menu to get it free' },
] as const;
export type PostKey = (typeof POSTS)[number]['key'];
export const isPost = (v: unknown): v is PostKey => POSTS.some(p => p.key === v);
export const postInfo = (key: PostKey) => POSTS.find(p => p.key === key)!;

export const NAME_MAX = 32;

/** The normal message under the scripts. {tickets} becomes a link to the ticket channel. */
export const NOTE_MAX = 1500;
export const DEFAULT_NOTE = `**How to view and buy a script**
1. Click the menu under any category above and pick a script.
2. You will see its picture, price and details. Only you can see this.
3. Press **Buy** to check out securely on our website.

**Prefer not to use the website?**
Create a ticket {tickets} with the name of the product you would like to purchase, and our team will help you from there.

Thank you for choosing Flake Development.`;
export const DEFAULT_NOTES: Record<PostKey, string> = {
  scripts: DEFAULT_NOTE,
  mlos: DEFAULT_NOTE.replace('buy a script', 'buy an MLO').replace('under any category above and pick a script', 'above and pick an MLO'),
  free: `**How to get a free script**
1. Click the menu above and pick a script.
2. You will see its picture and details. Only you can see this.
3. Press **Get it free** and check out on our website. You don't pay anything.

**Need help?**
Create a ticket {tickets} and our team will help you from there.

Thank you for choosing Flake Development.`,
};
export const fillNote = (note: string, tickets?: string) =>
  note.replace(/ ?\{tickets\}/g, tickets ? ` in <#${tickets}>` : '').trim();

/** What the owner changed in the admin panel. */
export interface ShopEdit { name?: string; group?: GroupKey; show?: boolean; post?: PostKey }
export type ShopEdits = Record<string, ShopEdit>;

export interface Spot { name: string; group: GroupKey; icon: IconName; show: boolean; post: PostKey }

// In the order they are shown
const SCRIPTS: [id: number, name: string, group: GroupKey, icon: IconName][] = [
  [7901657, 'Drug Lacing System', 'drugs', 'flask'],
  [7897688, 'Weed Plug System', 'drugs', 'leaf'],
  [7901102, 'Whippet System', 'drugs', 'bottle'],
  [6831671, 'Drug Selling', 'drugs', 'cash'],
  [7091186, 'Drug Smuggling', 'drugs', 'plane'],
  [7469321, 'Heroin System', 'drugs', 'vaccine'],
  [6831506, 'Plugs', 'drugs', 'plug'],
  [7454052, 'Addiction Creator', 'drugs', 'pill'],
  [7412744, 'Vaping & Smoking', 'drugs', 'smoking'],

  [7903782, 'Murder For Hire', 'crime', 'target'],
  [7423861, 'Gang System + Phone', 'crime', 'users-group'],
  [6855746, 'Black Markets', 'crime', 'spy'],
  [7077068, 'House Robbery', 'crime', 'home'],
  [7395682, 'Car Looting', 'crime', 'car'],
  [7469298, 'Clutching', 'crime', 'hand-grab'],

  [6855755, 'Weapon Pack V1', 'weapons', 'package'],
  [7077060, 'Weapon Pack V2', 'weapons', 'package'],
  [7105530, 'Weapon Pack V3', 'weapons', 'package'],
  [7489221, 'Weapon Pack V4', 'weapons', 'package'],
  [7451961, 'One Hand Weapons', 'weapons', 'gift'],
  [6855740, 'Gun Repair', 'weapons', 'tool'],
  [7121056, 'Ammunition Job', 'weapons', 'briefcase'],
  [6874528, 'Crosshair', 'weapons', 'focus-centered'],

  [6855747, 'Wanted / Raid', 'police', 'alert-triangle'],
  [7087373, 'Gulag', 'police', 'fence'],
  [7089135, 'Bodybag & Bury', 'police', 'grave'],
  [7072839, 'AI EMS', 'police', 'ambulance'],
  [6855751, 'Physical Therapy', 'police', 'stretching'],

  [7904757, 'Forex & Stocks', 'city', 'adjustments'],
  [7121054, 'Shops Creator', 'city', 'building-store'],
  [6855743, 'Black Diamond Shop', 'city', 'diamond'],
  [7449043, 'Cooking System', 'city', 'chef-hat'],
  [6855783, 'Wearables', 'city', 'shirt'],
  [7175096, 'Bus Stops', 'city', 'bus'],

  [7476013, 'Reports', 'tools', 'flag'],
  [7445804, 'Admin-Plus Essentials', 'tools', 'shield'],
  [6855736, 'Tebex Packages', 'tools', 'shopping-cart'],
  [6855728, 'Assets Wipe', 'tools', 'eraser'],
  [7121057, 'Scoreboard', 'tools', 'list-numbers'],
  [7091187, 'Map Guides', 'tools', 'map'],
  [7104784, 'WC Loading Screen', 'tools', 'loader'],
  [7084570, 'Free Loading Screen', 'tools', 'gift'],
];
const KNOWN = new Map(SCRIPTS.map(([id, ...rest]) => [id, rest]));
export const knownOrder: Record<number, number> = Object.fromEntries(SCRIPTS.map(([id], i) => [id, i]));

// A second "Clutching Script" at another price. Left out until the owner ticks it.
const HIDDEN = new Set([7077097]);

const RULES: [RegExp, GroupKey, IconName][] = [
  [/\b(weed|plug|strain|joint|blunt)/i, 'drugs', 'leaf'],
  [/\b(vap|smok|cigar)/i, 'drugs', 'smoking'],
  [/\b(heroin|meth|coke|cocaine|crack|fentanyl)/i, 'drugs', 'vaccine'],
  [/\b(drug|addict|pill|lean|lab\b|dealer)/i, 'drugs', 'pill'],
  [/\b(admin|report|staff|anti-?cheat|ban)\b/i, 'tools', 'shield'],
  [/\b(loading|hud|ui|notif|menu)\b/i, 'tools', 'loader'],
  [/\b(scoreboard|leaderboard)/i, 'tools', 'list-numbers'],
  [/\b(map|location|blip)/i, 'tools', 'map'],
  [/\b(tebex|wipe|essentials|creator tool|discord|log)/i, 'tools', 'code'],
  [/\b(gang|mafia|turf|war)\b/i, 'crime', 'users-group'],
  [/\b(fraud|scam|launder|counterfeit|carding)/i, 'crime', 'credit-card'],
  [/\b(rob|heist|burglar|loot)/i, 'crime', 'door'],
  [/\b(murder|hitman|kidnap|hostage)/i, 'crime', 'target'],
  [/\b(body|grave|death|funeral|morgue)/i, 'police', 'grave'],
  [/\b(jail|prison|gulag|police|cop|wanted|raid)/i, 'police', 'alert-triangle'],
  [/\b(weapon|gun|ammo|ammunition|knife|crosshair)/i, 'weapons', 'swords'],
  [/\b(fight|clutch)/i, 'crime', 'swords'],
  [/\b(ems|ambulance|medic|hospital|doctor|therapy)/i, 'police', 'ambulance'],
  [/\b(shop|store|market)/i, 'city', 'building-store'],
  [/\b(cook|food|restaurant|eats)/i, 'city', 'chef-hat'],
  [/\b(car|vehicle|garage|dealership|bus|taxi)/i, 'city', 'car'],
  [/\b(phone|app)\b/i, 'city', 'phone'],
  [/\b(fish)/i, 'city', 'fish'],
  [/\b(music|dj|radio)/i, 'city', 'music'],
  [/\b(house|housing|property|apartment)/i, 'city', 'home'],
  [/\b(game|casino|arcade)/i, 'city', 'device-gamepad-2'],
  [/\b(job|work|business)/i, 'city', 'briefcase'],
];

/** "Advanced Boat Heist Script (ESX)" becomes "Boat Heist" */
function shortName(name: string): string {
  const short = name
    .replace(/\([^)]*\)|\[[^\]]*\]/g, ' ')
    .replace(/\bwith discord presence\b/i, ' ')
    .replace(/^\s*(advanced|flake('s)?|complete)\b/i, ' ')
    .replace(/\bscripts?\s*$/i, ' ')
    .replace(/\s+/g, ' ').trim() || name.trim();
  return short.length <= NAME_MAX ? short : `${short.slice(0, NAME_MAX - 1).trim()}…`;
}

export function placeOf(pkg: { id: number; name: string; price: number; category: string }, edit: ShopEdit = {}): Spot {
  const bundle = /bundle|server base|open.?source|subscription|recurring/i.test(pkg.category) || /open source/i.test(pkg.name);
  // "Gun Plug Script With MLO" is a script, so the store's own category decides first
  const mlo = !bundle && (/\bmlos?\b/i.test(pkg.category) || (/\bmlos?\b/i.test(pkg.name) && !/\b(script|system)s?\b/i.test(pkg.name)));
  // A product number can be reused for another script, so the short name must still fit the real name
  const saved = KNOWN.get(pkg.id);
  const real = pkg.name.toLowerCase();
  const known = saved?.[0].toLowerCase().split(/[^a-z0-9]+/).every(word => real.includes(word)) ? saved : undefined;
  const rule = RULES.find(([re]) => re.test(pkg.name));
  const [name, group, icon]: [string, GroupKey, IconName] =
    mlo ? [shortName(pkg.name), 'city', 'home']
    : known ? known
    : bundle ? [shortName(pkg.name), 'bundles', 'stack-2']
    : /weapon/i.test(pkg.category) ? [shortName(pkg.name), 'weapons', 'package']
    : [shortName(pkg.name), rule?.[1] ?? 'city', pkg.price === 0 ? 'gift' : rule?.[2] ?? 'box'];
  return {
    name: edit.name?.trim().slice(0, NAME_MAX) || name,
    group: edit.group ?? group,
    icon,
    show: edit.show ?? (!bundle && !HIDDEN.has(pkg.id)),
    post: edit.post ?? (mlo ? 'mlos' : !bundle && pkg.price === 0 ? 'free' : 'scripts'),
  };
}

export function cleanEdits(input: unknown): ShopEdits {
  const out: ShopEdits = {};
  for (const [id, raw] of Object.entries((input ?? {}) as Record<string, ShopEdit>).slice(0, 500)) {
    if (!/^\d{1,12}$/.test(id) || !raw || typeof raw !== 'object') continue;
    const name = typeof raw.name === 'string' ? raw.name.replace(/\s+/g, ' ').trim().slice(0, NAME_MAX) : '';
    const edit: ShopEdit = { ...(name && { name }), ...(isGroup(raw.group) && { group: raw.group }), ...(typeof raw.show === 'boolean' && { show: raw.show }), ...(isPost(raw.post) && { post: raw.post }) };
    if (Object.keys(edit).length) out[id] = edit;
  }
  return out;
}
