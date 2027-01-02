import { del, head, put } from '@vercel/blob';
import { randomBytes } from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { requireOwner } from '@/lib/admin-auth';
import { discord, DiscordError, findGuild, botConfig } from '@/lib/discord';
import { checkGitHub, githubReady } from '@/lib/github';
import { createCoupon, deleteCoupon, listCoupons, tebexAdmin } from '@/lib/tebex-admin';
import { getPackages } from '@/lib/tebex';
import { getVenymPackages, isVenym } from '@/lib/products';
import { licenseDays, licenseName } from '@/lib/venym-length';
import { movedAt } from '@/lib/store';
import { keyOf, run as database } from '@/lib/database';
import { venym, venymReady, type VenymState } from '@/lib/venym';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

interface Check { name: string; group: 'Flake' | 'Venym'; status: 'ok' | 'fail' | 'off'; detail: string }

async function storage(): Promise<string> {
  const text = randomBytes(12).toString('hex');
  if (await movedAt()) {
    const [, back] = await database<[string, string, number]>(['SET', keyOf('check'), text, 'EX', 60], ['GET', keyOf('check')], ['DEL', keyOf('check')]);
    if (back !== text) throw new Error('A test was saved in the database but did not read back correctly.');
    return 'Saved a test in your database, read it back and deleted it. Docs, reviews, products and settings save here.';
  }
  const pathname = `check/${text}.json`;
  const { url } = await put(pathname, text, { access: 'public', addRandomSuffix: false, contentType: 'application/json' });
  try {
    const back = await (await fetch(url, { cache: 'no-store' })).text();
    if (back !== text) throw new Error('A test file was saved but did not read back correctly.');
    if (!(await head(url).catch(() => null))) throw new Error('A test file was saved but is missing from the list.');
  } finally {
    await del(url).catch(() => {});
  }
  return 'Saved a test file, read it back and deleted it. Docs, reviews, products and settings save here.';
}

async function coupons(): Promise<string> {
  const code = `TEST${randomBytes(4).toString('hex').toUpperCase()}`;
  const coupon = await createCoupon({ code, type: 'percentage', value: 1, uses: 1, expires: new Date(Date.now() + 86_400_000), note: 'Automatic test, safe to delete' });
  try {
    await deleteCoupon(coupon.id);
  } catch (err) {
    throw new Error(`Created the test code ${code}, but could not delete it (${(err as Error).message}). Delete it in Tebex.`);
  }
  if ((await listCoupons()).some(c => c.code === code)) throw new Error(`The test code ${code} is still in Tebex. Delete it there.`);
  return 'Created a real 1% test code in Tebex, confirmed it was there, then deleted it.';
}

async function bot(): Promise<string> {
  const [app, config] = await Promise.all([
    discord<{ name: string; interactions_endpoint_url: string | null }>('GET', '/applications/@me'),
    botConfig(),
  ]);
  const { guild } = await findGuild();
  if (!guild) throw new Error(`${app.name} isn't in any Discord server. Add it in the Discord bot tab.`);
  if (!config || !app.interactions_endpoint_url) throw new Error(`${app.name} is in ${guild.name}, but not turned on yet. Do that in the Discord bot tab.`);
  await discord('GET', `/channels/${config.channelId}/messages/${config.promptMessageId}`).catch(err => {
    if (err instanceof DiscordError && err.status === 404) throw new Error('The review embed is gone from its channel. Repost it in the Discord bot tab.');
    throw err;
  });
  return `${app.name} is connected in ${guild.name} and the review embed is in place.`;
}

/** Opens real pages the way a visitor does. */
async function pages(origin: string, list: string[]): Promise<string> {
  const bad = (await Promise.all(list.map(async path => {
    const res = await fetch(origin + path, { cache: 'no-store', redirect: 'manual', signal: AbortSignal.timeout(20_000) }).catch(() => null);
    return res?.status === 200 ? null : `${path} (${res ? `error ${res.status}` : 'no answer'})`;
  }))).filter(Boolean);
  if (bad.length) throw new Error(`These pages don't open: ${bad.join(', ')}.`);
  return `Opened ${list.length} pages: ${list.join(', ')}.`;
}

async function venymProducts(): Promise<string> {
  const list = await getVenymPackages();
  if (!list.length) throw new Error('No Venym packages found. Make a Tebex category with "Venym" in its name and put packages in it.');
  const unclear = list.filter(p => licenseDays(p.name) === null);
  if (unclear.length) throw new Error(`Not for sale, because the name has no clear length: ${unclear.map(p => p.name).join(', ')}. Use a name like "Venym | 1 Month".`);
  const again = list.filter(p => p.type === 'subscription');
  if (again.length) throw new Error(`${again.map(p => p.name).join(', ')} charges people again and again, but a key does not renew by itself. In Tebex, set Recurring Payment to "Only charge the customer once".`);
  const plans = list.map(p => ({ days: licenseDays(p.name)!, price: p.total_price, text: `${licenseName(licenseDays(p.name)!)} ${p.total_price} ${p.currency}` })).sort((a, b) => (a.days || Infinity) - (b.days || Infinity));
  const odd = plans.findIndex((p, i) => i > 0 && p.price <= plans[i - 1].price);
  if (odd > 0) throw new Error(`The prices look mixed up: ${plans[odd].text} is not more than ${plans[odd - 1].text}. Change it in Tebex, unless you want that.`);
  return `For sale: ${plans.map(p => p.text).join(', ')}.`;
}

// Really tries each connection. Only touches temporary test data, which it removes again.
export async function POST(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  const tester = (group: Check['group']) => async (name: string, work: () => Promise<string>): Promise<Check> => {
    try { return { name, group, status: 'ok', detail: await work() }; }
    catch (err) { return { name, group, status: 'fail', detail: (err as Error).message }; }
  };
  const run = tester('Flake'), runVenym = tester('Venym');
  // Preview websites are behind a Vercel login, so only the live one can open its own pages
  const live = !process.env.VERCEL_ENV || process.env.VERCEL_ENV === 'production';
  const origin = process.env.VERCEL_ENV ? 'https://flakedev.com' : req.nextUrl.origin;
  const skipped = (group: Check['group']): Check => ({ name: 'Pages open', group, status: 'off', detail: 'Only checked on your live website, not on a preview.' });
  const bot$ = venymReady() ? venym<VenymState>('state') : Promise.reject(new Error('The website is not connected to the bot. Add NEXT_PUBLIC_VENYM_URL and VENYM_KEY in Vercel.'));
  bot$.catch(() => {}); // both checks below report it
  const checks = await Promise.all([
    live ? run('Pages open', () => pages(origin, ['/', '/scripts', '/docs', '/cart', '/support'])) : skipped('Flake'),
    run('Saving on your website', storage),
    run('Products from Tebex', async () => {
      const n = (await getPackages()).filter(p => !isVenym(p.category?.name)).length;
      if (!n) throw new Error('No products came back. Check NEXT_PUBLIC_TEBEX_PUBLIC_TOKEN in Vercel.');
      return `Loaded ${n} products.`;
    }),
    run('Discount codes in Tebex', coupons),
    run('Gift cards in Tebex', async () => {
      await tebexAdmin('GET', '/gift-cards?paginated=true&page=1');
      return 'Connected. A test card is not created, because gift cards are real money.';
    }),
    run('Reviews bot in Discord', bot),
    githubReady()
      ? run('Copies of docs on GitHub', checkGitHub)
      : Promise.resolve<Check>({ name: 'Copies of docs on GitHub', group: 'Flake', status: 'off', detail: 'Optional. Add GITHUB_TOKEN in Vercel to keep a copy of every published page in your repo.' }),
    live ? runVenym('Pages open', () => pages(origin, ['/venym', '/venym/pricing', '/venym/guide', '/venym/docs', '/venym/key'])) : skipped('Venym'),
    runVenym('Bot and panel on your VPS', async () => {
      const { bot: b, servers } = await bot$;
      if (b.state !== 'online') throw new Error(b.message ?? `The VPS answers, but the bot is ${b.state}. Open Venym keys to start it.`);
      return `Online${servers ? ` in ${servers.length} server${servers.length === 1 ? '' : 's'}` : ''}.`;
    }),
    runVenym('Licenses on Tebex', venymProducts),
    runVenym('Keys for buyers', async () => {
      const s = await bot$;
      if (!s.orders) throw new Error('The bot on your VPS is too old to make keys for orders. Install the newest venym.zip.');
      if (s.bot.state !== 'online' || !s.licenses) throw new Error('The bot has to be online to make keys.');
      await tebexAdmin('GET', '/payments?limit=1').catch(err => { throw new Error(`The website can't look up orders in Tebex: ${(err as Error).message}`); });
      return 'Orders can be looked up in Tebex and the bot can make keys. No test key is made.';
    }),
  ]);
  return NextResponse.json({ checks });
}
