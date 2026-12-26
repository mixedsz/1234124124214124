import { NextRequest, NextResponse } from 'next/server';
import { requireOwner } from '@/lib/admin-auth';
import { askClaude, MAX_SOURCE } from '@/lib/docs/generate';
import { cleanDescription, describeRequest, DESCRIPTION_GUIDE } from '@/lib/docs/description';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

export async function GET(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  return NextResponse.json({ ai: !!process.env.ANTHROPIC_API_KEY });
}

// Writes a product description from the script's files. Nothing is saved here.
export async function POST(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  if (!process.env.ANTHROPIC_API_KEY) return NextResponse.json({ error: 'Writing here needs an ANTHROPIC_API_KEY in Vercel. Use the free steps instead.' }, { status: 503 });
  const b = await req.json().catch(() => null);
  if (!b || !Array.isArray(b.files) || b.files.length === 0) return NextResponse.json({ error: 'No script files received.' }, { status: 400 });
  try {
    const { prompt } = describeRequest({
      resource: String(b.resource ?? ''), facts: String(b.facts ?? ''), notes: '',
      tree: (Array.isArray(b.tree) ? b.tree : []).map(String),
      files: b.files.map((f: { path?: unknown; content?: unknown }) => ({ path: String(f?.path ?? ''), content: String(f?.content ?? '') })),
      product: String(b.product ?? ''), current: String(b.current ?? ''),
    }, MAX_SOURCE);
    const answer = await askClaude({ system: DESCRIPTION_GUIDE, prompt: `${prompt}\n\nReply with only the HTML.`, maxTokens: 8000 });
    return NextResponse.json({ html: cleanDescription(answer) });
  } catch (err) {
    console.error('[Product description]', err);
    return NextResponse.json({ error: (err as Error).message }, { status: 502 });
  }
}
