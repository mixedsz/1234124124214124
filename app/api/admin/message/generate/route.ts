import { NextRequest, NextResponse } from 'next/server';
import { requireOwner } from '@/lib/admin-auth';
import { askClaude } from '@/lib/docs/generate';
import { cleanMessage, COPY_GUIDE, COPY_SCHEMA, emojiNames, readCopy, type Emoji } from '@/lib/message';

export const dynamic = 'force-dynamic';
export const maxDuration = 120;

// Rebuilds a Discord message from a screenshot. Body: { image: base64 WebP, emojis }. Nothing is sent to Discord here.
export async function POST(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  if (!process.env.ANTHROPIC_API_KEY) return NextResponse.json({ error: 'Reading screenshots here needs an ANTHROPIC_API_KEY in Vercel. Use the free steps instead.' }, { status: 503 });
  const b = await req.json().catch(() => null);
  if (typeof b?.image !== 'string' || !b.image.startsWith('UklGR') || b.image.length > 4_000_000) return NextResponse.json({ error: 'That picture could not be read. Try another screenshot.' }, { status: 400 });
  const emojis: Emoji[] = (Array.isArray(b.emojis) ? b.emojis : []).map((e: Emoji) => ({ id: '', name: String(e?.name ?? '').slice(0, 32), animated: false }));
  try {
    const answer = await askClaude({
      system: COPY_GUIDE, maxTokens: 8000, schema: COPY_SCHEMA,
      prompt: [
        { type: 'image', source: { type: 'base64', media_type: 'image/webp', data: b.image } },
        { type: 'text', text: `${emojiNames(emojis)}\n\nRebuild the message in this screenshot.` },
      ],
    });
    const { draft, pictures } = readCopy(answer);
    return NextResponse.json({ draft: cleanMessage(draft), pictures });
  } catch (err) {
    console.error('[Embed copy]', err);
    return NextResponse.json({ error: (err as Error).message }, { status: 502 });
  }
}
