// Turns existing documentation (Markdown files, pasted text, or a GitBook space) into one
// of our docs pages. Several pages become the sections of a single page, which is how the
// other docs on this site are laid out.
import { cleanContent, type DocContent, toId } from './types';

export interface ImportPage {
  text: string;
  /** Web address the page came from, used to turn links between pages into links on this one */
  url?: string;
  /** File name, used when the page has no title */
  name?: string;
}

const HINTS: Record<string, string> = { info: 'INFO', success: 'SUCCESS', warning: 'WARNING', danger: 'DANGER', tip: 'SUCCESS', note: 'INFO' };
const quote = (text: string) => text.trim().split('\n').map(l => `> ${l}`.trimEnd()).join('\n');

/** Runs fn on everything that is not inside a code block. */
function outsideCode(text: string, fn: (s: string) => string): string {
  return text.split(/(^(`{3,}|~{3,})[^\n]*\n[\s\S]*?^\2[ \t]*$)/m).reduce((out, part, i) => (i % 3 === 0 ? out + fn(part) : i % 3 === 1 ? out + part : out), '');
}

function cleanMarkdown(text: string): string {
  let t = text.replace(/\r\n/g, '\n');
  // GitBook code blocks with a file name
  t = t.replace(/\{%\s*code\b([^%]*)%\}\s*```([^\n`]*)\n([\s\S]*?)```\s*\{%\s*endcode\s*%\}/g, (_, attrs, lang, code) => {
    const title = attrs.match(/title="([^"]+)"/)?.[1];
    return `\`\`\`${(lang.trim().split(/\s/)[0] || 'text')}${title ? ` ${title}` : ''}\n${code}\`\`\``;
  });
  t = t.replace(/\{%\s*hint\s+style="(\w+)"[^%]*%\}([\s\S]*?)\{%\s*endhint\s*%\}/g, (_, style, body) => {
    const lines = body.trim().split('\n');
    const heading = lines[0].match(/^(?:#+\s*(.+)|\*\*([^*]+)\*\*)\s*$/);
    return `\n> [!${HINTS[style] ?? 'INFO'}]${heading ? ` ${(heading[1] ?? heading[2]).trim()}` : ''}\n${quote((heading ? lines.slice(1) : lines).join('\n'))}\n`;
  });
  return outsideCode(t, s => s
    // Notes GitBook adds for AI tools
    .replace(/^>[^\n]*llms\.txt[^\n]*(?:\n>[^\n]*)*\n?/gim, '')
    .replace(/\n---\s*\n+#+\s*Agent Instructions[\s\S]*$/i, '\n')
    .replace(/\{%\s*tab\s+title="([^"]+)"[^%]*%\}/g, '\n### $1\n')
    .replace(/\{%\s*content-ref[\s\S]*?endcontent-ref\s*%\}/g, '')
    .replace(/\{%[^%]*%\}/g, '')
    .replace(/<figure>[\s\S]*?<\/figure>/g, '')
    .replace(/<\/?(?:mark|p|div|span|details|summary|br|strong|em|u|a)\b[^>]*>/g, '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/&#x20;|&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
    .replace(/[ \t]+$/gm, '')
    .replace(/\n{3,}/g, '\n\n'));
}

interface Parsed { title: string; meta: Record<string, string>; intro: string; sections: { id?: string; title: string; body: string }[] }

function parse(raw: string): Parsed {
  let text = raw.trim();
  // An answer copied with its surrounding code block
  const fence = text.match(/^(`{3,})(?:markdown|md)?[ \t]*\n([\s\S]*?)\n\1[ \t]*$/);
  if (fence) text = fence[2].trim();

  const meta: Record<string, string> = {};
  const front = text.match(/^---\n([\s\S]*?)\n---(?:\n|$)/);
  if (front) {
    for (const m of front[1].matchAll(/^(\w+):[ \t]*(?:>-?\s*\n\s+)?(.+)$/gm)) meta[m[1].toLowerCase()] = m[2].trim().replace(/^["']|["']$/g, '');
    text = text.slice(front[0].length);
  }
  text = cleanMarkdown(text);

  let title = meta.title ?? '';
  const intro: string[] = [];
  const sections: { id?: string; title: string; lines: string[] }[] = [];
  let code = '';
  for (const line of text.split('\n')) {
    const f = line.match(/^\s*(`{3,}|~{3,})/);
    if (f) code = code ? (line.trim().startsWith(code) ? '' : code) : f[1];
    const h = code ? null : line.match(/^(#{1,6})\s+(.*?)\s*#*$/);
    if (h?.[1].length === 1 && !title) { title = h[2]; continue; }
    if (h?.[1].length === 1 && h[2] === title) continue;
    if (h && h[1].length <= 2) { const id = h[2].match(/\s*\{#([\w-]+)\}$/); sections.push({ id: id?.[1], title: h[2].slice(0, id?.index).replace(/[*`]/g, ''), lines: [] }); continue; }
    // Our pages only use one size of heading inside a section
    (sections.at(-1)?.lines ?? intro).push(h ? `### ${h[2]}` : line);
  }
  return { title: title.replace(/[*`]/g, '').trim(), meta, intro: intro.join('\n').trim(), sections: sections.map(s => ({ id: s.id, title: s.title, body: s.lines.join('\n').trim() })) };
}

// "Documentation" lists on a start page that only link to the pages being imported
const onlyLinks = (body: string) => {
  const lines = body.split('\n').filter(l => l.trim());
  return lines.length > 0 && lines.every(l => /^(\s*[-*]\s+\[|\s*\|)/.test(l)) && lines.filter(l => /\]\(/.test(l)).length >= lines.length - 2;
};

/** The reverse of parsePages: one page as a Markdown file that can be imported again. */
export function toMarkdown(d: DocContent): string {
  const line = (s: string) => s.replace(/\s*\n\s*/g, ' ');
  const head = [`title: ${line(d.title)}`, `emoji: ${d.emoji}`, `tagline: ${line(d.tagline)}`, `labels: ${d.badges.join(', ')}`, `card: ${line(d.cardDesc)}`, ...(d.productId ? [`product: ${d.productId}`] : [])];
  return `---\n${head.join('\n')}\n---\n\n${d.sections.map(s => `## ${line(s.title)}${s.id === toId(s.title) ? '' : ` {#${s.id}}`}\n\n${s.body.trim()}`).join('\n\n')}\n`;
}

export function parsePages(pages: ImportPage[]): DocContent {
  const parsed = pages.map(p => ({ ...parse(p.text), url: p.url, name: p.name })).filter(p => p.intro || p.sections.length);
  if (parsed.length === 0) throw new Error('No documentation text was found.');
  const [first, ...rest] = parsed;

  let sections: { id: string; title: string; body: string }[];
  const add = (title: string, body: string, id?: string) => ({ id: id ?? toId(title), title, body });
  if (rest.length === 0) {
    sections = [...(first.intro && first.sections.length !== 0 ? [add('Overview', first.intro)] : []), ...first.sections.map(s => add(s.title, s.body, s.id))];
    if (sections.length === 0) sections = [add('Overview', first.intro)];
    // An intro and a separate Overview belong together
    if (sections.length > 1 && sections[0].id === 'overview' && sections[1].id === 'overview') {
      sections.splice(0, 2, add('Overview', `${sections[0].body}\n\n${sections[1].body}`));
    }
  } else {
    const whole = (p: Parsed) => [p.intro, ...p.sections.filter(s => !onlyLinks(s.body)).map(s => `### ${s.title}\n\n${s.body}`)].filter(Boolean).join('\n\n');
    sections = [add('Overview', whole(first)), ...rest.map((p, i) => add(p.title || p.name?.replace(/\.\w+$/, '') || `Page ${i + 2}`, whole(p)))].filter(s => s.body.trim());
  }

  // Links between the imported pages become links on this page
  const bare = (u: string) => u.replace(/\.md$/, '').replace(/\/$/, '');
  const targets = new Map(parsed.flatMap((p, i) => (p.url ? [[bare(p.url), i === 0 ? 'overview' : toId(p.title)] as const] : [])));
  const relink = (body: string) => outsideCode(body, s => s.replace(/\]\((https?:\/\/[^)\s#]+)(#[^)\s]*)?\)/g, (all, url) => { const id = targets.get(bare(url)); return id ? `](#${id})` : all; }));

  const { meta } = first;
  const plain = first.intro.split('\n\n').find(x => x && !/^[#>|`\-*]/.test(x))?.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[*`]/g, '') ?? '';
  const tagline = meta.tagline || meta.description || plain;
  return cleanContent({
    title: first.title || first.name?.replace(/\.\w+$/, ''),
    emoji: meta.emoji || '📦',
    tagline,
    badges: (meta.labels || 'FiveM').split(','),
    cardDesc: meta.card || tagline.slice(0, 140),
    productId: meta.product,
    sections: sections.map(s => ({ ...s, body: relink(s.body).trim() })),
  });
}
