import 'server-only';
import { tebexAdmin } from '@/lib/tebex-admin';

// Finds a customer for the bot's /lookup command.
// Tebex can look up a username directly (Plus plan), but has no search by email. For an email,
// recent payments are searched for it, which gives the username to look up.

interface Payment {
  id: number; amount: string; date: string; status?: string; email?: string;
  currency?: { iso_4217?: string }; player?: { name?: string }; packages?: { name: string; quantity?: number }[];
}
interface PlayerLookup {
  player: { id: string; username: string };
  banCount: number;
  chargebackRate: number;
  payments: { txn_id: string; time: number; price: number; currency: string; status: number }[];
  purchaseTotals: Record<string, number> | [];
}

const BATCH = 10, MAX_PAGES = 100, PER_PAGE = 25;
const money = (n: number, currency: string) => {
  try { return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(n); } catch { return `${n.toFixed(2)} ${currency}`; }
};
const totals = (sums: Record<string, number>) =>
  Object.entries(sums).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]).map(([c, n]) => money(n, c)).join(' + ') || '$0.00';
// Text from Tebex must not turn into Discord formatting or pings
const plain = (s: string) => s.replace(/[\\*_`~|>@#\[\]()]/g, '\\$&').slice(0, 100);

async function searchPayments(match: (p: Payment) => boolean, stopAtFirst: boolean) {
  const found: Payment[] = [];
  let searched = 0;
  for (let start = 1; start <= MAX_PAGES; start += BATCH) {
    const pages = await Promise.all(Array.from({ length: BATCH }, (_, i) =>
      tebexAdmin<Payment[]>('GET', `/payments?paged=1&simple=true&page=${start + i}`)));
    const list = pages.flatMap(p => (Array.isArray(p) ? p : []));
    searched += list.length;
    found.push(...list.filter(match));
    if (list.length < BATCH * PER_PAGE || (stopAtFirst && found.length)) break;
  }
  return { found, searched };
}

export async function lookUpCustomer(query: string): Promise<{ content?: string; embeds?: unknown[] }> {
  const q = query.trim().toLowerCase();
  const isEmail = q.includes('@');
  let username = query.trim();
  let email = '';
  let recent: Payment[] = [];

  if (isEmail) {
    const { found, searched } = await searchPayments(p => p.email?.toLowerCase() === q, true);
    if (!found.length) return { content: `❌ No customer with that email in your latest ${searched.toLocaleString('en-US')} payments. Tebex can't search older ones by email, so try their FiveM username.` };
    recent = found;
    email = found[0].email ?? '';
    username = found[0].player?.name ?? '';
  }

  // Full history, straight from Tebex
  let full: PlayerLookup | null = null;
  let note = '';
  try {
    if (username) full = await tebexAdmin<PlayerLookup>('GET', `/user/${encodeURIComponent(username)}`);
  } catch {
    // Not on the Plus plan, or a name Tebex doesn't know: use recent payments instead
    const { found, searched } = await searchPayments(p => (isEmail && p.email?.toLowerCase() === q) || (!!username && p.player?.name?.toLowerCase() === username.toLowerCase()), false);
    if (!found.length) return { content: `❌ No customer called **${plain(query.trim())}** found.` };
    recent = found;
    note = `Counted from your latest ${searched.toLocaleString('en-US')} payments.`;
  }

  let spent: string, count: number, first: number, last: number;
  let latest: { when: number; amount: string; status: string; items: string }[];
  const extra: string[] = [];
  if (full) {
    const paid = full.payments.filter(p => p.status === 1);
    if (!full.payments.length) return { content: `**${plain(full.player.username)}** is known to Tebex, but has never bought anything.` };
    const times = full.payments.map(p => p.time * 1000);
    spent = totals(Array.isArray(full.purchaseTotals) ? {} : full.purchaseTotals);
    count = paid.length; first = Math.min(...times); last = Math.max(...times);
    if (full.chargebackRate > 0) extra.push(`⚠️ ${full.chargebackRate}% of payments charged back`);
    if (full.banCount > 0) extra.push(`⛔ Banned ${full.banCount} time${full.banCount === 1 ? '' : 's'}`);
    // The lookup leaves out what was bought, so fetch that for the newest few
    latest = await Promise.all([...full.payments].sort((a, b) => b.time - a.time).slice(0, 8).map(async p => {
      const d = await tebexAdmin<Payment>('GET', `/payments/${encodeURIComponent(p.txn_id)}`).catch(() => null);
      email ||= d?.email ?? '';
      return { when: p.time, amount: money(Number(p.price), p.currency), status: p.status === 1 ? '' : d?.status ?? 'Not completed', items: d?.packages?.map(x => x.name).join(', ') ?? '' };
    }));
    username = full.player.username;
  } else {
    const paid = recent.filter(p => (p.status ?? 'Complete') === 'Complete');
    const sums: Record<string, number> = {};
    for (const p of paid) { const c = p.currency?.iso_4217 ?? 'USD'; sums[c] = (sums[c] ?? 0) + Number(p.amount || 0); }
    const times = recent.map(p => new Date(p.date).getTime());
    spent = totals(sums); count = paid.length; first = Math.min(...times); last = Math.max(...times);
    email ||= recent.find(p => p.email)?.email ?? '';
    username = recent[0].player?.name ?? username;
    latest = recent.slice(0, 8).map(p => ({
      when: Math.floor(new Date(p.date).getTime() / 1000), amount: money(Number(p.amount || 0), p.currency?.iso_4217 ?? 'USD'),
      status: (p.status ?? 'Complete') === 'Complete' ? '' : p.status!, items: p.packages?.map(x => x.name).join(', ') ?? '',
    }));
  }

  const day = (ms: number) => `<t:${Math.floor(ms / 1000)}:D>`;
  return {
    embeds: [{
      color: 0x3b82f6,
      title: plain(username || 'Unknown'),
      url: `https://forum.cfx.re/u/${encodeURIComponent(username)}`,
      description: extra.join('\n') || undefined,
      fields: [
        { name: 'Total spent', value: spent, inline: true },
        { name: 'Purchases', value: String(count), inline: true },
        { name: 'Email', value: email ? `||${plain(email)}||` : 'Not found', inline: true },
        { name: 'First purchase', value: day(first), inline: true },
        { name: 'Latest purchase', value: day(last), inline: true },
        {
          name: 'Recent purchases',
          value: latest.map(p => `<t:${p.when}:d>  **${p.amount}**  ${plain(p.items || 'Unknown item')}${p.status ? ` (${plain(p.status)})` : ''}`).join('\n').slice(0, 1024),
        },
      ],
      footer: { text: `${note ? `${note} ` : ''}Only you can see this.` },
    }],
  };
}
