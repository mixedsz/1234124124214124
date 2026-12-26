export interface DocSection {
  id: string;
  title: string;
  /** Markdown. See components/docs-article.tsx for what it supports. */
  body: string;
}

export interface DocContent {
  title: string;
  emoji: string;
  /** Sentence under the title */
  tagline: string;
  /** Pills under the tagline, e.g. FiveM, ESX, QBCore */
  badges: string[];
  /** Short text on the card on the main docs page */
  cardDesc: string;
  /** Tebex product number for the "Purchase Script" button (optional) */
  productId: string;
  sections: DocSection[];
}

export interface DocRecord {
  slug: string;
  draft: DocContent;
  /** What visitors see. null = never published or taken offline */
  published: DocContent | null;
  updatedAt: string;
  publishedAt: string | null;
}

/** The hand-built pages in app/docs. New pages can't reuse these addresses. */
export const BUILT_IN_DOCS = [
  'smoking', 'shops', 'addiction', 'flake_bodybag', 'flake_loading', 'flake_physicaltherapy', 'flake_onehandweapon',
  'flake_blackmarkets', 'flake_aiems', 'flake_scoreboard', 'flake_wearables', 'escrow-errors',
];

export const toId = (s: string) =>
  s.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9_]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);

const text = (v: unknown, max: number) => (typeof v === 'string' ? v : '').slice(0, max);

/** Forces any input into a safe, complete DocContent. */
export function cleanContent(input: unknown): DocContent {
  const d = (input ?? {}) as Record<string, unknown>;
  const used = new Set<string>();
  const sections = (Array.isArray(d.sections) ? d.sections : []).slice(0, 30).map((s, i) => {
    const title = text(s?.title, 120).trim() || `Section ${i + 1}`;
    let id = toId(text(s?.id, 60)) || toId(title) || `section-${i + 1}`;
    while (used.has(id)) id += '-2';
    used.add(id);
    return { id, title, body: text(s?.body, 60_000) };
  });
  return {
    title: text(d.title, 120).trim() || 'Untitled',
    emoji: text(d.emoji, 16).trim() || '📄',
    tagline: text(d.tagline, 500).trim(),
    badges: (Array.isArray(d.badges) ? d.badges : []).map(b => text(b, 40).trim()).filter(Boolean).slice(0, 8),
    cardDesc: text(d.cardDesc, 240).trim(),
    productId: text(d.productId, 20).replace(/\D/g, ''),
    sections,
  };
}
