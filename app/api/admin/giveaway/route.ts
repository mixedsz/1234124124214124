import { NextRequest, NextResponse } from 'next/server';
import { requireOwner } from '@/lib/admin-auth';
import { DiscordError } from '@/lib/discord';
import { giveawayAction, giveawayPanel, saveGiveaways } from '@/lib/giveaway';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const problem = (err: unknown) => {
  console.error('[Giveaway]', err);
  return NextResponse.json({ error: err instanceof DiscordError ? err.message : 'That did not work. Try again in a minute.' }, { status: 502 });
};

export async function GET(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  try { return NextResponse.json(await giveawayPanel()); } catch (err) { return problem(err); }
}

// Body: { action: 'save', on, channelId, scriptMin, scriptMax, mloMax } or { action: 'start' | 'end' | 'skip' | 'reroll', n }
export async function POST(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  const b = await req.json().catch(() => ({}));
  const bad = (error: string) => NextResponse.json({ error }, { status: 400 });
  try {
    if (b.action === 'save') {
      const prices = [b.scriptMin, b.scriptMax, b.mloMax];
      if (typeof b.on !== 'boolean' || !prices.every(x => typeof x === 'number' && x > 0 && x <= 1000) || b.scriptMin > b.scriptMax) return bad('Check the prices.');
      if (!/^\d{17,20}$/.test(b.channelId) && (b.on || b.channelId !== '')) return bad('Pick a channel first.');
      return NextResponse.json({ ok: true, warning: await saveGiveaways({ on: b.on, channelId: b.channelId, scriptMin: b.scriptMin, scriptMax: b.scriptMax, mloMax: b.mloMax }) });
    }
    if (!['start', 'end', 'skip', 'reroll'].includes(b.action)) return bad('Unknown action.');
    await giveawayAction(b.action, Number(b.n) || 0);
    return NextResponse.json({ ok: true });
  } catch (err) { return problem(err); }
}
