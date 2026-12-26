import 'server-only';
import { unstable_cache } from 'next/cache';

// Product page views, read from Vercel Web Analytics (the counts <SiteAnalytics /> collects).
const API = 'https://api.vercel.com';

export interface PageViews { id: number; views: number; visitors: number }

/** A problem the owner can fix, shown on the Overview page as it is. */
export class ViewsProblem extends Error {}

async function ask(path: string): Promise<{ status: number; data: any }> {
  const res = await fetch(`${API}${path}`, { headers: { Authorization: `Bearer ${process.env.ANALYTICS_TOKEN}` }, cache: 'no-store', signal: AbortSignal.timeout(10_000) })
    .catch(() => { throw new ViewsProblem('Vercel took too long to answer. Refresh in a minute.'); });
  return { status: res.status, data: await res.json().catch(() => null) };
}

async function load(days: number): Promise<PageViews[]> {
  const project = process.env.VERCEL_PROJECT_ID;
  if (!project) throw new ViewsProblem('Turn on "Automatically expose System Environment Variables" in Vercel (Settings, Environment Variables), then redeploy.');

  // The project can belong to a team or to the personal account, and Vercel wants to know which
  let team = '';
  const own = await ask(`/v9/projects/${project}`);
  if (own.status === 401 || (own.status === 403 && own.data?.error?.invalidToken)) throw new ViewsProblem('Vercel did not accept ANALYTICS_TOKEN. It may have expired. Make a new one, update it in Vercel and redeploy.');
  if (own.status !== 200) {
    const teams: { id: string }[] = (await ask('/v2/teams?limit=50')).data?.teams ?? [];
    const found = await Promise.all(teams.map(async t => ((await ask(`/v9/projects/${project}?teamId=${t.id}`)).status === 200 ? t.id : '')));
    team = found.find(Boolean) ?? '';
    if (!team) throw new ViewsProblem('ANALYTICS_TOKEN can\'t see this project. Make a token with the Full Account scope.');
  }

  const now = Date.now();
  const query = new URLSearchParams({
    projectId: project, by: 'requestPath', limit: '100', filter: "startswith(requestPath, '/product/')",
    since: String(now - days * 86_400_000), until: String(now), ...(team && { teamId: team }),
  });
  const { status, data } = await ask(`/v1/query/web-analytics/visits/aggregate?${query}`);
  if (status !== 200) {
    console.error('[Product views]', status, data);
    throw new ViewsProblem(status === 404 || status === 402 ? 'Vercel has no visit counts for this project yet. Turn on Web Analytics in Vercel, then give it a day.' : `Vercel could not give the visit counts (HTTP ${status}). Try again later.`);
  }
  const sums = new Map<number, PageViews>();
  for (const row of (data?.data ?? []) as { requestPath?: string; pageviews?: number; visitors?: number }[]) {
    const id = Number(row.requestPath?.match(/^\/product\/(\d+)\/?$/)?.[1]);
    if (!id) continue;
    const sum = sums.get(id) ?? { id, views: 0, visitors: 0 };
    sums.set(id, { id, views: sum.views + (row.pageviews ?? 0), visitors: sum.visitors + (row.visitors ?? 0) });
  }
  return [...sums.values()].sort((a, b) => b.views - a.views);
}

/** Most viewed first. Null until ANALYTICS_TOKEN is set. Kept for 10 minutes; problems are never kept. */
export async function productViews(days = 7): Promise<PageViews[] | null> {
  if (!process.env.ANALYTICS_TOKEN) return null;
  return unstable_cache(() => load(days), ['product-views', String(days)], { revalidate: 600 })();
}
