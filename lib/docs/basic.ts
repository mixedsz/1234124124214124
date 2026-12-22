// Builds a documentation page straight from the scan, with no AI. It only states what
// was found in the files, in the same section order as the hand-built pages.
import type { ScriptScan } from './scan';
import type { DocContent, DocSection } from './types';

const cell = (s: string) => s.replace(/\|/g, '\\|').replace(/\s+/g, ' ').trim();
const code = (s: string) => '`' + s.replace(/`/g, '').replace(/\|/g, '\\|') + '`';
const table = (headers: string[], rows: string[][]) =>
  [`| ${headers.join(' | ')} |`, `|${headers.map(() => '---').join('|')}|`, ...rows.map(r => `| ${r.join(' | ')} |`)].join('\n');

export const niceTitle = (resource: string) =>
  resource.replace(/[_-]+/g, ' ').replace(/\b\w/g, c => c.toUpperCase()).replace(/\b(Ems|Ui|Npc|Ck|Ai|Hud)\b/g, m => m.toUpperCase()).trim();

export function fileTree(resource: string, paths: string[]): string {
  type Node = Map<string, Node>;
  const root: Node = new Map();
  for (const p of paths) {
    let node = root;
    for (const part of p.split('/')) {
      if (!node.has(part)) node.set(part, new Map());
      node = node.get(part)!;
    }
  }
  const lines = [`${resource}/`];
  const walk = (node: Node, prefix: string, depth: number) => {
    const entries = [...node.entries()].sort((a, b) => Number(b[1].size > 0) - Number(a[1].size > 0) || a[0].localeCompare(b[0]));
    const shown = entries.slice(0, 12);
    shown.forEach(([name, child], i) => {
      const last = i === shown.length - 1 && entries.length === shown.length;
      lines.push(`${prefix}${last ? '└── ' : '├── '}${name}${child.size ? '/' : ''}`);
      if (child.size && depth < 2 && !/^(stream|assets?|build|dist|node_modules|images?|img|html|web)$/i.test(name)) walk(child, prefix + (last ? '    ' : '│   '), depth + 1);
    });
    if (entries.length > shown.length) lines.push(`${prefix}└── …  (${entries.length - shown.length} more)`);
  };
  walk(root, '', 0);
  return lines.join('\n');
}

export function basicDoc(scan: ScriptScan): DocContent {
  const title = niceTitle(scan.resource);
  const badges = ['FiveM', ...scan.frameworks, ...(scan.dependencies.includes('ox_lib') ? ['ox_lib'] : [])];
  const summary = scan.description || `${title} for FiveM${scan.frameworks.length ? `, with support for ${scan.frameworks.join(', ')}` : ''}.`;
  const sections: DocSection[] = [];
  const add = (id: string, heading: string, parts: (string | false)[]) =>
    sections.push({ id, title: heading, body: parts.filter(Boolean).join('\n\n') });

  const needs = [...scan.dependencies, ...scan.frameworks.map(f => (f === 'ESX' ? 'es_extended' : f === 'QBCore' ? 'qb-core' : 'qbx_core')).filter(f => !scan.dependencies.includes(f))];
  add('overview', 'Overview', [
    summary,
    needs.length > 0 && '### Requirements\n\n' + table(['Dependency', 'Purpose'], needs.map(d => [code(d), /^(es_extended|qb-core|qbx_core)$/.test(d) ? 'Framework' : /mysql/.test(d) ? 'Database' : 'Required resource'])),
    scan.frameworks.length > 1 && '> [!INFO] Frameworks\n> You only need one of the supported frameworks.',
  ]);

  let step = 1;
  add('installation', 'Installation', [
    `### Step ${step++} — Drop the Resource\n\nPlace the \`${scan.resource}\` folder into your server's \`resources\` directory and add it to \`server.cfg\`${needs.length ? ', after its dependencies' : ''}:`,
    '```cfg server.cfg\nensure ' + scan.resource + '\n```',
    scan.sqlFiles.length > 0 && `### Step ${step++} — Import the SQL\n\nRun ${scan.sqlFiles.map(code).join(', ')} against your database.`,
    scan.configFile !== '' && `### Step ${step++} — Configure\n\nOpen \`${scan.configFile}\` and adjust the settings for your server. See [Configuration](#configuration).`,
    `### Step ${step++} — Restart\n\nFully restart your server.`,
    '### File Structure\n\n```tree\n' + fileTree(scan.resource, scan.tree) + '\n```',
  ]);

  if (scan.config.length) {
    add('configuration', 'Configuration', [
      `All settings are in \`${scan.configFile}\`.`,
      table(['Option', 'Default', 'Description'], scan.config.map(o => [code(o.name), code(o.value || '-'), cell(o.note) || '-'])),
    ]);
  }
  if (scan.items.length) add('items', 'Items', ['These items can be used by players. Add them to your inventory if they are missing.', table(['Item'], scan.items.map(i => [code(i)]))]);
  if (scan.commands.length || scan.keys.length) {
    add('commands', 'Commands', [
      scan.commands.length > 0 && table(['Command', 'Description'], scan.commands.map(c => [code('/' + c.name), cell(c.note) || '-'])),
      scan.keys.length > 0 && '### Keybinds\n\n' + table(['Key', 'Action'], scan.keys.map(k => [code(k.key || 'Unbound'), cell(k.note) || '-'])),
    ]);
  }
  if (scan.exports.length) add('exports', 'Exports', [table(['Export', 'Side'], scan.exports.map(e => [code(e.name), e.side]))]);
  if (scan.tables.length) add('database', 'Database', [table(['Table'], scan.tables.map(t => [code(t)]))]);

  add('troubleshooting', 'Troubleshooting', [table(['Issue', 'Fix'], [
    ['Script does not start', `Make sure the folder is named \`${scan.resource}\` and is ensured in \`server.cfg\`${needs.length ? ' after its dependencies' : ''}.`],
    ...(scan.tables.length ? [['Database errors', 'Make sure the SQL file was imported into the right database.']] : []),
    ['Escrow or entitlement errors', 'See [FiveM Escrow Errors](/docs/escrow-errors).'],
  ])]);

  return { title, emoji: '📦', tagline: summary, badges, cardDesc: summary.slice(0, 140), productId: '', sections };
}
