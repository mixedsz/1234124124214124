/**
 * Splits a product description into its info boxes (Dependencies, Framework…) and the normal text.
 *
 * Boxes come from two places:
 *  - a heading such as "Dependencies" followed by short list items (how descriptions are written in Tebex)
 *  - [box: Title] … [/box], written by the admin panel. Every line in there is shown exactly as typed.
 * No browser APIs, so the server and the browser always build the same page.
 */
export interface Box { title: string; items: string[] }

export const BOX_TITLES = ['Requirements', 'Dependencies', 'Framework', 'Compatible With'] as const;
const HEADINGS: Record<string, string> = {
  requirement: 'Requirements', requirements: 'Requirements',
  dependency: 'Dependencies', dependencies: 'Dependencies',
  framework: 'Framework', frameworks: 'Framework',
  compatible: 'Compatible With', compatibles: 'Compatible With', 'compatible with': 'Compatible With',
};
const OTHER_HEADINGS = /^(key |main )?(features?|description|overview|about|installation|install|config|configuration|commands?|exports?|support|notes?|includes?|included|what you get|how it works|faq|update|updates|changelog)$/i;

const KNOWN_URLS: Record<string, string> = {
  oxmysql: 'https://github.com/overextended/oxmysql/releases/latest',
  oxlib: 'https://github.com/overextended/ox_lib/releases/latest',
  oxinventory: 'https://github.com/overextended/ox_inventory/releases/latest',
  oxtarget: 'https://github.com/overextended/ox_target/releases/latest',
  oxdoorlock: 'https://github.com/overextended/ox_doorlock/releases/latest',
  wasabiambulance: 'https://www.wasabiscripts.com/product/7242186',
  wasabicrutch: 'https://www.wasabiscripts.com/product/5453692',
  ak47ambulancejob: 'https://menanak47.tebex.io/package/5884442',
  ak47qbambulancejob: 'https://menanak47.tebex.io/package/5893947',
  ak47crutch: 'https://menanak47.tebex.io/package/6419367',
  ak47qbcrutch: 'https://menanak47.tebex.io/package/6419368',
  esxambulancejob: 'https://github.com/esx-framework/ESX-Legacy-Addons/tree/main/%5Besx_addons%5D/esx_ambulancejob',
};
const FRAMEWORK_URLS: Record<string, string> = {
  esx: 'https://github.com/esx-framework/esx_core',
  qbcore: 'https://github.com/qbcore-framework/qb-core',
  qbox: 'https://github.com/Qbox-project/qbx_core',
};
const URL_RE = /https?:\/\/[^\s)>\]"]+/g;
const find = (urls: Record<string, string>, item: string) => {
  const name = item.toLowerCase().replace(/[^a-z0-9]/g, '');
  return Object.entries(urls).find(([key]) => name.includes(key))?.[1];
};

/** What is shown for an item: without its link and without brackets left empty by removing it. */
export const itemLabel = (item: string) =>
  item.replace(/\[([^\]]+)\]\(https?:[^)]+\)/g, '$1').replace(URL_RE, '').replace(/\(\s*\)|\[\s*\]/g, '').replace(/\s+/g, ' ').trim() || item;

/** A link in the item wins. Known names are only linked in short items, never in a sentence that mentions one. */
export function itemUrl(title: string, item: string): string | null {
  const own = item.match(URL_RE)?.[0];
  if (own) return own;
  if (!isListItem(item)) return null;
  return (title === 'Framework' ? find(FRAMEWORK_URLS, item) : find(KNOWN_URLS, item)) ?? null;
}

const isResource = (text: string) => /^[\w.-]+$/.test(text) && (/[_-]/.test(text) || !!find(KNOWN_URLS, text));

/** The filter: "ox_lib", "OneSync enabled" and "ox_target (optional)" are list items. Sentences are not. */
export function isListItem(raw: string): boolean {
  const text = raw.replace(/\[([^\]]+)\]\(https?:[^)]+\)/g, '$1').replace(URL_RE, '').replace(/[*`]/g, '').replace(/\([^)]*\)/g, '').replace(/\s+/g, ' ').trim();
  if (!text) return false;
  const [head, note] = text.split(/\s+[-–—]\s+|:\s+/);
  if (note && isResource(head)) return true; // "ox_lib - menus and progress bars"
  if (/[.!?]$/.test(text) && !/\d\.?$|etc\.$/i.test(text)) return false;
  if (/^(works|designed|built|made|created|supports?|players?|includes?|features?|fully|easily|perfect|this|these|you|your|it|its|we|our|when|if|some|comes)\b/i.test(text)) return false;
  return text.length <= 80 && text.split(' ').length <= 8;
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
/** Plain text of one line of HTML or markdown. Links keep their address, so the item can link to it. */
const plain = (line: string) => line
  .replace(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi, (_, href, text) => (/https?:/.test(text) || !/^https?:/.test(href) ? text : `${text} ${href}`))
  .replace(/<[^>]+>/g, '')
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Math.min(Number(n), 0x10ffff)))
  .replace(/&(amp|lt|gt|quot|apos|nbsp);/g, (_, name) => ENTITIES[name])
  .trim();
const headingText = (text: string) => text.replace(/^#+\s*/, '').replace(/[*_[\]]/g, '').replace(/[:\s]+$/, '').trim();

const BLOCK = /<(?:p|div|ul|ol|li|h[1-6]|br)\b/i;
/** Removing a line of HTML keeps its opening and closing tags, so what stays is still in one piece. */
const tagsOnly = (line: string) => (line.match(/<\/?(?:p|div|ul|ol|li|h[1-6])\b[^>]*>/gi) ?? []).join('');
const dropEmpty = (html: string) => {
  let before;
  do { before = html; html = html.replace(/<(p|div|ul|ol|li|h[1-6])\b[^>]*>(?:\s|<br\s*\/?>)*<\/\1>/gi, ''); } while (html !== before);
  return html;
};

export function readBoxes(raw: string): { boxes: Box[]; text: string } {
  const found = new Map<string, string[]>();
  const put = (title: string, items: string[]) => found.set(title, [...new Set([...(found.get(title) ?? []), ...items])]);

  const source = (raw ?? '').replace(/\r\n?/g, '\n').replace(/\n*\[box:([^\]\n]+)\]\n([\s\S]*?)\n?\[\/box\]/gi, (_, title: string, body: string) => {
    const name = HEADINGS[title.trim().toLowerCase()] ?? title.trim();
    put(name, body.split('\n').map(l => l.trim()).filter(Boolean));
    return '';
  });

  const html = BLOCK.test(source);
  const lines = (html ? source.replace(/(<br\s*\/?>|<\/(?:p|div|ul|ol|li|h[1-6])>|<(?:ul|ol)\b[^>]*>)[ \t]*\n?/gi, '$1\n') : source).split('\n');
  let changed = false;

  for (let i = 0; i < lines.length; i++) {
    const title = HEADINGS[headingText(plain(lines[i])).toLowerCase()];
    if (!title) continue;
    const taken: number[] = [];
    const items: string[] = [];
    let skipped = 0;
    for (let j = i + 1; j < lines.length && items.length < 20 && skipped < 3; j++) {
      const text = plain(lines[j]);
      if (!text) continue;
      const name = headingText(text);
      if (HEADINGS[name.toLowerCase()] || OTHER_HEADINGS.test(name) || /^#+\s/.test(text) || /<h[1-6]\b/i.test(lines[j]) || /^[A-Z][^:]{0,40}:$/.test(text) || /^\W*(preview|video|showcase)\b/i.test(text)) break;
      const item = text.replace(/^[-*•]\s*/, '').replace(/\*\*|`/g, '').trim();
      // After the first sentence the list is over. Only an obvious script name still counts.
      if (skipped ? isResource(item) : isListItem(item)) { items.push(item); taken.push(j); } else skipped++;
    }
    if (items.length === 0) continue;
    put(title, items);
    for (const k of [i, ...taken]) lines[k] = html ? tagsOnly(lines[k]) : '';
    changed = true;
  }

  const text = changed ? (html ? dropEmpty(lines.join('\n')) : lines.join('\n')).replace(/\n{3,}/g, '\n\n').trim() : source.trim();
  const order = [...BOX_TITLES as readonly string[], ...found.keys()];
  return { boxes: [...new Set(order)].filter(t => found.get(t)?.length).map(t => ({ title: t, items: found.get(t)! })), text };
}

/** The opposite of readBoxes, used when the admin panel saves. */
export function writeBoxes({ boxes, text }: { boxes: Box[]; text: string }): string {
  const written = boxes
    .map(b => ({ title: b.title.replace(/[[\]\n]/g, '').trim(), items: b.items.map(i => i.trim()).filter(Boolean) }))
    .filter(b => b.title && b.items.length > 0)
    .map(b => `[box: ${b.title}]\n${b.items.join('\n')}\n[/box]`);
  return [text.trim(), ...written].filter(Boolean).join('\n\n');
}

/** Frameworks listed under a "Compatibility:" heading in the text, for the badges on the product page. */
export function listedFrameworks(text: string): string[] {
  const lines = text.replace(/<br\s*\/?>|<\/(?:p|li|div|h[1-6])>/gi, '\n').split('\n').map(plain).filter(Boolean);
  const start = lines.findIndex(l => /^compatib(ility|le( with)?)$/i.test(headingText(l)));
  if (start < 0) return [];
  const found: string[] = [];
  for (const line of lines.slice(start + 1)) {
    const name = line.replace(/^[-*•]\s*/, '').trim();
    if (!/^(esx|qb-?core|qbox|qbx)\b.{0,20}$/i.test(name)) break;
    found.push(name);
  }
  return found;
}
