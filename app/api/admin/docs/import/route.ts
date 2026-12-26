import { NextRequest, NextResponse } from 'next/server';
import { requireOwner } from '@/lib/admin-auth';
import type { ImportPage } from '@/lib/docs/import';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const MAX_PAGES = 30;

// Reads a GitBook page and the pages under it, using the Markdown version GitBook publishes.
async function read(url: string): Promise<string | null> {
  const res = await fetch(url, { cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(10_000) }).catch(() => null);
  if (!res?.ok || !/text\/(markdown|plain)/.test(res.headers.get('content-type') ?? '')) return null;
  return (await res.text()).slice(0, 300_000);
}

export async function POST(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  const body = await req.json().catch(() => ({}));
  const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });
  if (body.mine !== true) return bad('Only import documentation you wrote or have permission to use.');

  let url: URL;
  try { url = new URL(String(body.url ?? '')); } catch { return bad('Paste the full link, starting with https://'); }
  if (url.protocol !== 'https:' || url.port || !url.hostname.endsWith('.gitbook.io')) {
    return bad('Links work for gitbook.io pages. For anything else, upload the Markdown files or paste the text.');
  }
  const root = url.pathname.replace(/\.md$/, '').replace(/\/+$/, '');
  if (!root) return bad('Open the page of one script first, then copy that link.');

  const main = await read(`${url.origin}${root}.md`);
  if (!main) return bad('That page could not be read. Check that it is public, or paste the text instead.', 502);

  // GitBook lists every page in llms.txt at the start of the space
  const space = root.split('/')[1];
  const index = (await read(`${url.origin}/${space}/llms.txt`)) ?? (await read(`${url.origin}/llms.txt`)) ?? '';
  const children = [...new Set([...index.matchAll(/\]\((https:\/\/[^)\s]+)\)/g)].flatMap(m => {
    try {
      const u = new URL(m[1]);
      const path = u.pathname.replace(/\.md$/, '').replace(/\/+$/, '');
      return u.origin === url.origin && path.startsWith(`${root}/`) ? [path] : [];
    } catch { return []; }
  }))].slice(0, MAX_PAGES);

  const texts = await Promise.all(children.map(p => read(`${url.origin}${p}.md`)));
  const pages: ImportPage[] = [{ url: `${url.origin}${root}`, text: main }];
  children.forEach((p, i) => { if (texts[i]) pages.push({ url: `${url.origin}${p}`, text: texts[i]! }); });
  return NextResponse.json({ pages, missed: children.length + 1 - pages.length });
}
