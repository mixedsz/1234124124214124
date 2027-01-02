import 'server-only';
import type { TebexCategory, TebexPackage } from '@/lib/tebex';
import { readBoxes } from '@/lib/description';
import { isVenym } from '@/lib/products';

/** What the homepage needs to know about a product, and nothing more */
export interface HomeProduct {
  id: number;
  name: string;
  image: string;
  price: number;
  before: number;
  currency: string;
  isNew: boolean;
  /** Can go straight into the cart, without anything to fill in first */
  simple: boolean;
  line: string;
  chips: string[];
  points: string[];
  color: string;
}

// Written from each product's own description. Products that aren't in here get their text from Tebex by themselves.
type Promo = Partial<Pick<HomeProduct, 'line' | 'chips' | 'points' | 'color'>>;
const PROMO: Record<number, Promo> = {
  7931343: { color: '#2fc4b8', line: 'The whole hospital rebuilt, inside and out', chips: ['4 floors', '50+ rooms', 'Script included'], points: ['Three operating theatres, one with a surgical robot', 'Run the MRI, CT and X-ray from the control desk', 'Ambulances drive straight into the garage', 'Rooftop helipad and working elevators'] },
  7931123: { line: 'A full EMS job your players do by hand', chips: ['14 hospitals', 'AI medic', 'EMS tablet'], points: ['Every wound has its own treatment', 'An AI medic comes when nobody is on duty', 'Stretcher you can raise, push and load', 'Tablet with dispatch, patient files, staff and money'] },
  7921653: { color: '#d99a4e', line: 'A 12-floor hotel your players live in', chips: ['180 doors', 'Rooftop pool', 'Hotel script'], points: ['Rent or buy an apartment at the desk or the door', 'Two glass elevators that really move', 'Rooftop with pool, bonfire, DJ area and bar', 'Price and edit a whole floor at once'] },
  7926689: { color: '#f5ab14', line: 'A gun store players actually visit', chips: ['5 lane range', 'Gun store job', 'Leaderboards'], points: ['Free practice, qualification and quick draw', 'Five ranks from trainee to boss', 'Craft weapons, attachments and ammo', 'Real weapon models on the walls and in the cases'] },
  7918459: { color: '#ef2b36', line: 'Gun store and range in black, white and red', chips: ['5 lane range', 'Gun store job', 'Pillbox Hill'], points: ['Five ranks from trainee to boss', 'Free practice, qualification and quick draw', 'Craft weapons, attachments and ammo', 'The best shooters make the top 10'] },
  7915509: { line: 'Build guns by hand, sell them to players', chips: ['25 guns', '10 levels', 'Gun factory MLO'], points: ['Cut the steel, press the rounds and run the 3D printer', 'Customers order from your card and pay a deposit', 'Every build and sale adds heat', 'Add guns from your own weapon pack with one button'] },
  7911253: { color: '#7a5cff', line: 'Pour, mix and ice it on a real 3D counter', chips: ['5 syrups', '4 strengths', 'No progress bar'], points: ['Hold the mouse to pour. Too fast and it foams over', 'A clean pour gives more sips', 'Sip it, pass it to a friend or throw it', 'Drink too much and you black out'] },
  7904757: { color: '#38a9ff', line: 'Record real songs with your own mic', chips: ['12 genres', 'Live charts', 'Studio MLO'], points: ['Rap or sing over any beat with your real voice', 'Mix the track live while it plays', 'Release songs, earn streams and fight for number one', 'Open a label and sign artists with real contracts'] },
  7903782: { line: 'No names, just a description and a deadline', chips: ['LB Phone app', 'Hitman ranks', 'Police tips'], points: ['Hitmen get the clothes, last car and part of the plate', 'A search area that updates as the target moves', 'Client and hitman never see each other’s names', 'Taking a contract can tip off the police'] },
  7901657: { line: 'Lace any drug on your server', chips: ['3 dose levels', 'Test strips', 'Antidotes'], points: ['Cook by hand: hold the heat in the green and stir on time', 'A cleaner cook makes a purer batch', 'Only an antidote or the doctor fixes a lethal dose', 'Test strips show if a bag is laced'] },
  7476013: { line: 'Reports with clips and a staff leaderboard', chips: ['Clip uploads', 'Staff of the Month', 'Priority levels'], points: ['Upload clips and watch them in game', 'Leaderboard for your admins', 'Staff of the Month', 'Priority levels for every report'] },
  7423861: { line: 'Run gangs from a menu and an LB Phone app', chips: ['LB Phone app', 'Gang ranks', 'Leaderboard'], points: ['Its own in-game menu', 'Admin menu for gangs', 'Discord logs', 'Exports for your other scripts'] },
  7931129: { line: 'They really lean on it, and they really roll', chips: ['5 crutch lengths', 'Rolling wheelchair', 'Timer'], points: ['Roll the wheelchair yourself with W, A, S and D', 'Get in a car straight from the wheelchair', 'Choose which jobs can give them out', 'Links up with the ambulance job by itself'] },
};

const plain = (s: string) => s.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&(#39|apos|rsquo);/g, "'").replace(/&quot;/g, '"').replace(/&nbsp;/g, ' ').replace(/[*_`#]+/g, '').replace(/\s+/g, ' ').trim();

/** First sentence and bullet points of a description, only when they are short enough to look right on a card */
function fromDescription(raw: string): Required<Pick<Promo, 'line' | 'points'>> {
  const lines = readBoxes(raw).text.replace(/<br\s*\/?>|<\/(?:p|li|div|h[1-6])>/gi, '\n').split('\n').map(plain).filter(Boolean);
  const points = lines.filter(l => /^[•\-–]/.test(l)).map(l => l.replace(/^[•\-–]\s*/, '')).map(l => { const [head, rest] = l.split(/:\s+/); return rest && rest.length <= 62 ? rest : head; })
    .filter(l => l.length >= 12 && l.length <= 62).slice(0, 4);
  const first = lines.find(l => !/^[•\-–]/.test(l) && l.length > 24 && !/https?:/.test(l)) ?? '';
  const sentence = first.split(/(?<=[.!?])\s/)[0].replace(/[.]$/, '');
  return { line: sentence.length <= 84 ? sentence : '', points };
}

const DAY = 86_400_000;
export function toHomeProduct(p: TebexPackage): HomeProduct {
  const promo = PROMO[p.id] ?? {}, own = PROMO[p.id] ? null : fromDescription(p.description ?? '');
  const age = p.created_at ? Date.now() - new Date(p.created_at).getTime() : Infinity;
  return {
    id: p.id, name: p.name, image: p.image ?? '', currency: p.currency,
    price: p.discount > 0 ? Math.max(0, p.base_price - p.discount) : p.total_price,
    before: p.base_price,
    isNew: age <= 7 * DAY && !(p.discount > 0),
    simple: p.type !== 'subscription' && !p.variables?.length,
    line: promo.line ?? (own && own.line.toLowerCase() !== p.name.toLowerCase() ? own.line : ''), chips: promo.chips ?? [], points: promo.points ?? own?.points ?? [],
    color: promo.color ?? '#3f7bff',
  };
}

export interface Plan { id: number; price: number; months: number }
/** `passes` is what people choose from: scripts only, and scripts with the MLOs. `plans` are the ones for scripts only. */
export interface HomePlus { plans: Plan[]; passes: { mlos: boolean; plans: Plan[] }[]; mlos: { id: number; name: string; image: string }[]; mloCount: number; mloTotal: number; count: number; total: number; pictures: string[] }

interface Payment { status?: string; packages?: { id?: number }[] }
/** How often each product is in the latest 100 payments. Only used to sort; no numbers or names leave the server. */
async function recentSales(): Promise<Map<number, number>> {
  const count = new Map<number, number>(), secret = process.env.TEBEX_SECRET_KEY;
  if (!secret) return count;
  try {
    const res = await fetch('https://plugin.tebex.io/payments?limit=100', { headers: { 'X-Tebex-Secret': secret }, next: { revalidate: 21_600 }, signal: AbortSignal.timeout(6000) });
    if (!res.ok) return count;
    const raw = await res.json();
    for (const pay of (Array.isArray(raw) ? raw : raw.data ?? []) as Payment[]) {
      if (/refund|chargeback/i.test(pay.status ?? '')) continue;
      for (const id of new Set((pay.packages ?? []).map(x => Number(x.id)))) count.set(id, (count.get(id) ?? 0) + 1);
    }
  } catch { /* Tebex is slow: the store's own order is used */ }
  return count;
}

export async function homeProducts(categories: TebexCategory[]) {
  const store = categories.filter(c => !isVenym(c.name));
  const all = [...new Map(store.flatMap(c => c.packages ?? []).map(p => [p.id, p])).values()];
  const time = (p: TebexPackage) => new Date(p.created_at ?? 0).getTime() || 0;
  const sales = await recentSales();
  // Subscriptions have their own page, where the price says it's per month
  const paid = all.filter(p => p.total_price > 0 && p.image && p.type !== 'subscription' && !/subscription/i.test(p.category?.name ?? ''));
  // Real sales first. Array.sort keeps the store's order for products that sold the same.
  const best = [...paid].sort((a, b) => (sales.get(b.id) ?? 0) - (sales.get(a.id) ?? 0)).slice(0, 6);
  const pick = (re: RegExp) => store.filter(c => re.test(c.name)).flatMap(c => c.packages ?? []).filter(p => p.image).slice(0, 6);
  const tabs = [
    { name: 'Best Sellers', items: best },
    { name: 'MLOs', items: pick(/^mlo/i) },
    { name: 'Scripts', items: pick(/^scripts$/i) },
    { name: 'Weapon Packs', items: pick(/weapon/i) },
    { name: 'Free', items: pick(/free/i) },
  ].filter(t => t.items.length > 0).map(t => ({ name: t.name, items: t.items.map(toHomeProduct) }));
  const drops = [...paid].sort((a, b) => time(b) - time(a) || b.id - a.id).slice(0, 5).map(toHomeProduct);
  // What a subscriber gets, counted from the Scripts category only
  const scripts = [...new Map(store.filter(c => /^scripts$/i.test(c.name)).flatMap(c => c.packages ?? []).filter(p => p.total_price > 0).map(p => [p.id, p])).values()];
  const plans = all.filter(p => p.total_price > 0 && (p.type === 'subscription' || /subscription/i.test(p.category?.name ?? '')))
    .map(p => ({ mlos: /\bmlos?\b/i.test(p.name), id: p.id, price: p.total_price, months: Number(p.name.match(/(\d+)\s*month/i)?.[1] ?? (/month/i.test(p.name) ? 1 : 0)) }))
    .filter(p => p.months > 0).sort((a, b) => a.months - b.months);
  const maps = [...new Map(store.filter(c => /^mlo/i.test(c.name)).flatMap(c => c.packages ?? []).filter(p => p.total_price > 0).map(p => [p.id, p])).values()];
  const passes = [false, true].map(mlos => ({ mlos, plans: plans.filter(p => p.mlos === mlos).map(({ id, price, months }) => ({ id, price, months })) })).filter(p => p.plans.length);
  const plus: HomePlus = { plans: passes[0]?.plans ?? [], passes, mlos: maps.filter(p => p.image).map(p => ({ id: p.id, name: p.name, image: p.image! })), mloCount: maps.length, mloTotal: maps.filter(m => !scripts.some(x => x.id === m.id)).reduce((n, p) => n + p.total_price, 0), count: scripts.length, total: scripts.reduce((n, p) => n + p.total_price, 0), pictures: [...drops.map(p => p.image), ...scripts.map(p => p.image ?? '')].filter((x, i, l) => x && l.indexOf(x) === i).slice(0, 22) };
  const hospital = [7931343, 7931123, 7931129].map(id => all.find(p => p.id === id));
  return { tabs, drops, plus, scripts: scripts.filter(p => p.image).map(p => ({ id: p.id, name: p.name, image: p.image! })), hospital: hospital.every(p => !!p) ? hospital.map(p => toHomeProduct(p!)) : [], names: all.map(p => ({ id: p.id, name: p.name })) };
}
