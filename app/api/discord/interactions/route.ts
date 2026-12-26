import { after, NextRequest, NextResponse } from 'next/server';
import {
  discord, DiscordUser, removeReviewMessage, reviewModal, setupReviews, signatureIsValid, submitReview, sweepChannel,
} from '@/lib/discord';
import { OWNER_DISCORD_ID } from '@/lib/admin-auth';
import { lookUpCustomer } from '@/lib/lookup';
import { deleteReview } from '@/lib/reviews';
import { shopCard, syncShopSoon } from '@/lib/shop';
import { extractVideoId, writeShowcaseVideo } from '@/lib/showcase-video';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

interface Field { custom_id?: string; value?: string; values?: string[]; component?: Field; components?: Field[] }
interface Interaction {
  type: number;
  token: string;
  application_id: string;
  user?: DiscordUser;
  member?: { user: DiscordUser; permissions: string };
  data?: { name?: string; custom_id?: string; values?: string[]; components?: Field[]; options?: { name: string; value: string }[] };
}

const EPHEMERAL = 64;
const say = (content: string) => NextResponse.json({ type: 4, data: { content, flags: EPHEMERAL } });

function readFields(components: Field[] = [], out: Record<string, string> = {}): Record<string, string> {
  for (const c of components) {
    if (c.custom_id) out[c.custom_id] = c.values?.[0] ?? c.value ?? '';
    if (c.component) readFields([c.component], out);
    if (c.components) readFields(c.components, out);
  }
  return out;
}

// Discord wants an answer within 3 seconds, so reply "thinking..." and finish afterwards.
function later(i: Interaction, work: () => Promise<string | { content?: string; embeds?: unknown[] }>) {
  after(async () => {
    const answer = await work().catch(err => {
      console.error('[Discord interaction]', err);
      return '❌ Something went wrong and nothing was saved. Please try again in a moment.';
    });
    await discord('PATCH', `/webhooks/${i.application_id}/${i.token}/messages/@original`, {
      ...(typeof answer === 'string' ? { content: answer } : answer),
      allowed_mentions: { parse: [] },
    })
      .catch(err => console.error('[Discord reply]', err));
    await sweepChannel().catch(err => console.error('[Discord sweep]', err));
  });
  return NextResponse.json({ type: 5, data: { flags: EPHEMERAL } });
}

/** Shows a script privately. Usually ready at once; when the store is slow, Discord shows "thinking..." first. */
async function showScript(i: Interaction, id: number, next: boolean) {
  after(syncShopSoon);
  const card = shopCard(id, next);
  card.catch(() => {}); // handled below, whichever way it goes
  const quick = await Promise.race([card.catch(() => null), new Promise<null>(done => setTimeout(done, 1800, null))]);
  if (quick) return NextResponse.json({ type: next ? 7 : 4, data: quick });
  after(async () => {
    const data = await card.catch(err => {
      console.error('[Discord shop]', err);
      return { flags: 1 << 15, components: [{ type: 10, content: "The store didn't answer. Try again in a moment, or see everything at https://flakedev.com/scripts" }] };
    });
    await discord('PATCH', `/webhooks/${i.application_id}/${i.token}/messages/@original`, data).catch(err => console.error('[Discord shop reply]', err));
  });
  return NextResponse.json(next ? { type: 6 } : { type: 5, data: { flags: EPHEMERAL } });
}

export async function POST(req: NextRequest) {
  const raw = await req.text();
  if (!(await signatureIsValid(req.headers.get('x-signature-ed25519'), req.headers.get('x-signature-timestamp'), raw))) {
    return new NextResponse('Invalid request signature', { status: 401 });
  }
  const i: Interaction = JSON.parse(raw);

  if (i.type === 1) return NextResponse.json({ type: 1 });

  const user = i.member?.user ?? i.user;
  if (!user) return say('❌ Something went wrong. Please try again.');

  if (i.type === 3 && i.data?.custom_id === 'leave_review') return NextResponse.json(reviewModal);

  if (i.type === 3) {
    const [kind, id] = (i.data?.custom_id ?? '').split(':');
    if (kind === 'shop_pick') return showScript(i, Number(i.data?.values?.[0]), false);
    if (kind === 'shop_next') return showScript(i, Number(id), true);
  }

  if (i.type === 5 && i.data?.custom_id === 'review_modal') {
    const f = readFields(i.data.components);
    const rating = Number(f.rating);
    const content = (f.review ?? '').trim().slice(0, 1000);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) return say('❌ Please pick a rating from 1 to 5 stars.');
    if (!content) return say('❌ Please write a few words in your review.');
    return later(i, () => submitReview(user, rating, content));
  }

  if (i.type === 2) {
    if (i.data?.name === 'review') return NextResponse.json(reviewModal);

    if (i.data?.name === 'lookup') {
      // Customer details are for the owner alone, not for other server admins
      if (user.id !== OWNER_DISCORD_ID) return say('❌ Only the owner can look up customers.');
      const customer = String(i.data.options?.[0]?.value ?? '').trim();
      return later(i, async () => {
        try { return await lookUpCustomer(customer); }
        catch (err) { return `❌ ${(err as Error).message}`; }
      });
    }

    // Everything else is for server administrators only
    if ((BigInt(i.member?.permissions ?? '0') & 8n) === 0n) return say('❌ Only server administrators can use this.');
    const option = (name: string) => String(i.data?.options?.find(o => o.name === name)?.value ?? '').trim();

    if (i.data?.name === 'setup') {
      const channel = option('review_channel');
      return later(i, async () => (await setupReviews(channel, option('results_channel') || channel, true)) ?? `✅ Done! The review embed is in <#${channel}>.`);
    }
    if (i.data?.name === 'deletereview') {
      const id = option('id');
      return later(i, async () => {
        if (!(await deleteReview(id))) return `❌ No review found with the ID \`${id}\`.`;
        await removeReviewMessage(id);
        return '✅ Review deleted from the website and Discord.';
      });
    }
    if (i.data?.name === 'updatevideo') {
      const videoId = extractVideoId(option('url'));
      if (!videoId) return say("❌ That doesn't look like a YouTube link.");
      return later(i, async () => {
        await writeShowcaseVideo({ videoId, title: '', updatedAt: new Date().toISOString() });
        return '✅ The showcase video on the website is updated.';
      });
    }
  }
  return say('❌ I don\'t know that action.');
}
