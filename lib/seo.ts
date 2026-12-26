import type { TebexPackage } from '@/lib/tebex';
import { itemLabel, readBoxes } from '@/lib/description';

export const SITE_URL = 'https://flakedev.com';

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

/** The sentences of a description, and what its Framework and Compatible With boxes list. */
export function readDescription(raw: string) {
  const { boxes, text } = readBoxes(raw);
  const list = (title: string) => (boxes.find(b => b.title === title)?.items ?? []).map(itemLabel);
  const prose = text
    .replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, '')
    .replace(/<br\s*\/?>|<\/(p|div|li|ul|ol|h[1-6]|tr)>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Math.min(Number(n), 0x10ffff)))
    .replace(/&(amp|lt|gt|quot|apos|nbsp);/g, (_, name) => ENTITIES[name])
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .split('\n')
    .map(line => line.replace(/https?:\/\/\S+/g, '').replace(/[*`#]+/g, '').replace(/^\s*[-•]\s*/, '').replace(/\s+/g, ' ').trim())
    .filter(line => line && !/^\[?(preview|video|showcase)\]?\b.{0,20}$/i.test(line) && !/^.{1,40}:$/.test(line))
    .map(line => (/[.!?:,;]$/.test(line) ? line : `${line}.`))
    .join(' ');
  return { prose, frameworks: list('Framework'), compatible: list('Compatible With') };
}

const shorten = (text: string, max = 158) =>
  text.length <= max ? text : `${text.slice(0, max - 1).replace(/\s+\S*$/, '').replace(/[,;:.\s]+$/, '')}…`;

/** Only the frameworks the description names, so a page never promises support the script may not have. */
function frameworksOf(listed: string[], prose: string): string {
  const all = (listed.length ? listed.join(' ') : prose).toLowerCase();
  const found = [/\besx\b/.test(all) && 'ESX', /\bqb[-_ ]?core\b/.test(all) && 'QBCore', /\b(qbox|qbx)\b/.test(all) && 'Qbox'].filter(Boolean);
  return found.join(', ').replace(/, ([^,]*)$/, ' & $1');
}

export function productSeo(pkg: TebexPackage) {
  const { prose, frameworks, compatible } = readDescription(pkg.description);
  const works = frameworksOf(frameworks, prose);
  const name = pkg.name.trim();
  const full = /fivem/i.test(name) ? name : `${name} for FiveM`;
  const description = prose.length >= 60
    ? (/fivem/i.test(prose) ? prose : `${full}. ${prose}`)
    : [`${full} servers.`, prose, works && `Works with ${works}.`, compatible.length > 0 && `Compatible with ${compatible.slice(0, 3).join(', ')}.`, 'Delivered through Cfx.re escrow.'].filter(Boolean).join(' ');
  return { title: works ? `${full} (${works})` : full, description: shorten(description) };
}

/** What Google reads for price and picture. No ratings: reviews here are for the store, not for one product. */
export function productJsonLd(pkg: TebexPackage) {
  const url = `${SITE_URL}/product/${pkg.id}`;
  const price = pkg.discount > 0 ? Math.max(0, pkg.base_price - pkg.discount) : pkg.total_price;
  const images = [pkg.image, ...(pkg.media ?? []).filter(m => m.type === 'image').map(m => m.url)].filter(Boolean);
  const crumbs = breadcrumbs([['Home', '/'], ['FiveM Scripts', '/scripts'], [pkg.name, `/product/${pkg.id}`]]);
  if (pkg.type === 'subscription') return [crumbs];
  return [{
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: pkg.name,
    description: productSeo(pkg).description,
    ...(images.length > 0 && { image: [...new Set(images)] }),
    sku: String(pkg.id),
    url,
    category: 'FiveM script',
    brand: { '@type': 'Brand', name: 'Flake Development' },
    offers: {
      '@type': 'Offer', url, price: Number(price).toFixed(2), priceCurrency: pkg.currency,
      availability: 'https://schema.org/InStock',
      seller: { '@id': `${SITE_URL}/#organization` },
    },
  }, crumbs];
}

export const breadcrumbs = (items: [name: string, path: string][]) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `${SITE_URL}${path}` })),
});
