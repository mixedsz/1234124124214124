import { NextRequest, NextResponse } from 'next/server';
import { requireOwner } from '@/lib/admin-auth';
import { generateDoc } from '@/lib/docs/generate';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

export async function POST(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json({ error: 'AI writing needs an ANTHROPIC_API_KEY in Vercel. You can use the basic version without one.' }, { status: 503 });
  }
  const body = await req.json().catch(() => null);
  if (!body || !Array.isArray(body.files) || body.files.length === 0) return NextResponse.json({ error: 'No script files received.' }, { status: 400 });
  try {
    return NextResponse.json(await generateDoc({
      resource: String(body.resource ?? ''),
      facts: String(body.facts ?? ''),
      tree: (Array.isArray(body.tree) ? body.tree : []).map(String),
      files: body.files.map((f: { path?: unknown; content?: unknown }) => ({ path: String(f?.path ?? ''), content: String(f?.content ?? '') })),
      notes: String(body.notes ?? ''),
    }));
  } catch (err) {
    console.error('[Docs generate]', err);
    return NextResponse.json({ error: (err as Error).message }, { status: 502 });
  }
}
