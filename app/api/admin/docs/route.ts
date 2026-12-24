import { NextRequest, NextResponse } from 'next/server';
import { requireOwner } from '@/lib/admin-auth';
import { readAllDocs, viewAllDocs, writeAllDocs } from '@/lib/docs/store';
import { toMarkdown } from '@/lib/docs/import';
import { githubReady, removeDocFromGitHub, saveDocToGitHub } from '@/lib/github';
import { BUILT_IN_DOCS, cleanContent, toId } from '@/lib/docs/types';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  return NextResponse.json({ docs: await viewAllDocs(), builtIn: BUILT_IN_DOCS, ai: !!process.env.ANTHROPIC_API_KEY });
}

// The website's own copy is already saved by now, so a GitHub problem is reported, not fatal
async function copyToGitHub(work: () => Promise<void>): Promise<'saved' | 'off' | string> {
  if (!githubReady()) return 'off';
  try { await work(); return 'saved'; } catch (err) { console.error('[Docs GitHub]', err); return (err as Error).message; }
}

// Body: { action: 'save' | 'publish' | 'unpublish' | 'delete', slug, content?, isNew? }
export async function POST(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  const body = await req.json().catch(() => ({}));
  const slug = toId(String(body.slug ?? ''));
  if (!slug) return NextResponse.json({ error: 'The page needs a web address, like flake_garage.' }, { status: 400 });

  try {
    const docs = await readAllDocs();
    const existing = docs.find(d => d.slug === slug);
    const now = new Date().toISOString();

    if (body.action === 'save' || body.action === 'publish') {
      if (BUILT_IN_DOCS.includes(slug) || (body.isNew && existing)) {
        return NextResponse.json({ error: `/docs/${slug} is already used by another page. Pick a different address.` }, { status: 409 });
      }
      const content = cleanContent(body.content);
      if (body.action === 'publish' && content.sections.length === 0) return NextResponse.json({ error: 'Add at least one section before publishing.' }, { status: 400 });
      const publish = body.action === 'publish';
      const record = {
        slug,
        draft: content,
        published: publish ? content : existing?.published ?? null,
        updatedAt: now,
        publishedAt: publish ? now : existing?.publishedAt ?? null,
      };
      await writeAllDocs(existing ? docs.map(d => (d.slug === slug ? record : d)) : [...docs, record]);
      const github = publish ? await copyToGitHub(() => saveDocToGitHub(slug, toMarkdown(content))) : 'off';
      return NextResponse.json({ doc: record, github });
    }

    if (!existing) return NextResponse.json({ error: 'Page not found.' }, { status: 404 });
    if (body.action === 'unpublish') {
      const record = { ...existing, published: null, publishedAt: null, updatedAt: now };
      await writeAllDocs(docs.map(d => (d.slug === slug ? record : d)));
      return NextResponse.json({ doc: record, github: await copyToGitHub(() => removeDocFromGitHub(slug)) });
    }
    if (body.action === 'delete') {
      await writeAllDocs(docs.filter(d => d.slug !== slug));
      await copyToGitHub(() => removeDocFromGitHub(slug));
      return NextResponse.json({ ok: true });
    }
    return NextResponse.json({ error: 'Unknown action.' }, { status: 400 });
  } catch (err) {
    console.error('[Docs admin]', err);
    return NextResponse.json({ error: 'Could not reach storage, so nothing was saved. Try again.' }, { status: 502 });
  }
}
