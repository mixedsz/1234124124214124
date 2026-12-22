import { del, list, put } from '@vercel/blob';
import { randomBytes } from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { requireOwner } from '@/lib/admin-auth';
import { discord, DiscordError, findGuild, readBotConfig } from '@/lib/discord';
import { checkGitHub, githubReady } from '@/lib/github';
import { createCoupon, deleteCoupon, listCoupons, tebexAdmin } from '@/lib/tebex-admin';
import { getPackages } from '@/lib/tebex';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

interface Check { name: string; status: 'ok' | 'fail' | 'off'; detail: string }

async function storage(): Promise<string> {
  const text = randomBytes(12).toString('hex');
  const pathname = `check/${text}.json`;
  const { url } = await put(pathname, text, { access: 'public', addRandomSuffix: false, contentType: 'application/json' });
  try {
    const back = await (await fetch(url, { cache: 'no-store' })).text();
    if (back !== text) throw new Error('A test file was saved but did not read back correctly.');
    if (!(await list({ prefix: pathname })).blobs.length) throw new Error('A test file was saved but is missing from the list.');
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
    readBotConfig(),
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

// Really tries each connection. Only touches temporary test data, which it removes again.
export async function POST(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  const run = async (name: string, work: () => Promise<string>): Promise<Check> => {
    try { return { name, status: 'ok', detail: await work() }; }
    catch (err) { return { name, status: 'fail', detail: (err as Error).message }; }
  };
  const checks = await Promise.all([
    run('Saving on your website', storage),
    run('Products from Tebex', async () => {
      const n = (await getPackages()).length;
      if (!n) throw new Error('No products came back. Check NEXT_PUBLIC_TEBEX_PUBLIC_TOKEN in Vercel.');
      return `Loaded ${n} products.`;
    }),
    run('Discount codes in Tebex', coupons),
    run('Gift cards in Tebex', async () => {
      await tebexAdmin('GET', '/gift-cards?paginated=true&page=1');
      return 'Connected. A test card is not created, because gift cards are real money.';
    }),
    run('Discord bot', bot),
    githubReady()
      ? run('Copies of docs on GitHub', checkGitHub)
      : Promise.resolve<Check>({ name: 'Copies of docs on GitHub', status: 'off', detail: 'Optional. Add GITHUB_TOKEN in Vercel to keep a copy of every published page in your repo.' }),
  ]);
  return NextResponse.json({ checks });
}
