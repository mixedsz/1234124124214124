// Runs in the browser: opens the script zip, keeps only readable source files,
// hides secrets, and works out what the script contains. The zip itself is never uploaded.
import { strFromU8, unzipSync } from 'fflate';

export interface ScanFile { path: string; content: string }
export interface ConfigOption { name: string; value: string; note: string }

export interface ScriptScan {
  resource: string;
  version: string;
  description: string;
  files: ScanFile[];          // readable source, most useful first
  tree: string[];             // every path in the resource
  encrypted: string[];        // escrow-protected files that can't be read
  truncated: boolean;
  secretsHidden: number;
  frameworks: string[];
  dependencies: string[];
  commands: { name: string; note: string }[];
  keys: { key: string; note: string }[];
  events: { name: string; side: string }[];
  exports: { name: string; side: string }[];
  items: string[];
  tables: string[];
  config: ConfigOption[];
  configFile: string;
  sqlFiles: string[];
}

const TEXT = /\.(lua|sql|md|txt|cfg|json|js|ts|jsx|tsx|html|css|yml|yaml)$/i;
const SKIP = /(^|\/)(node_modules|\.git|\.vscode|__MACOSX|stream)\//i;
const MAX_FILE = 400_000;
const MAX_TOTAL = 1_500_000;

const SECRETS: [RegExp, string][] = [
  [/https:\/\/(?:\w+\.)?discord(?:app)?\.com\/api\/webhooks\/\d+\/[\w-]+/gi, 'YOUR_DISCORD_WEBHOOK'],
  [/\bmysql:\/\/[^\s"']+/gi, 'mysql://user:password@localhost/database'],
  [/\b(?:sk|pk|rk)[-_](?:live|test|ant|proj)?[\w-]{20,}/g, 'YOUR_API_KEY'],
  [/\bcfxk_\w+/g, 'YOUR_LICENSE_KEY'],
  [/\b[\w-]{23,28}\.[\w-]{6}\.[\w-]{27,}\b/g, 'YOUR_BOT_TOKEN'],
];
const SECRET_FIELD = /((?:api[_-]?key|token|secret|password|licen[sc]e[_-]?key)["']?\]?\s*[=:]\s*)(["'])([^"'\n]{12,})\2/gi;

export function hideSecrets(input: string): { text: string; hidden: number } {
  let hidden = 0;
  let text = input;
  for (const [re, label] of SECRETS) text = text.replace(re, () => { hidden++; return label; });
  text = text.replace(SECRET_FIELD, (all, start, q, value) => {
    if (/^YOUR_|\s/.test(value)) return all;
    hidden++;
    return `${start}${q}YOUR_KEY_HERE${q}`;
  });
  return { text, hidden };
}

function openZip(bytes: Uint8Array, prefix = '', depth = 0): Record<string, Uint8Array> {
  const out: Record<string, Uint8Array> = {};
  const entries = unzipSync(bytes, {
    // Media and models are only listed, not unpacked
    filter: f => !f.name.endsWith('/') && !SKIP.test('/' + f.name) && ((TEXT.test(f.name) && f.originalSize < MAX_FILE) || /\.zip$/i.test(f.name)),
  });
  for (const [name, data] of Object.entries(entries)) {
    if (/\.zip$/i.test(name)) {
      if (depth < 1) Object.assign(out, openZip(data, prefix + name.replace(/\.zip$/i, '/'), depth + 1));
    } else out[prefix + name] = data;
  }
  return out;
}

function listZip(bytes: Uint8Array): string[] {
  const names: string[] = [];
  unzipSync(bytes, { filter: f => { if (!f.name.endsWith('/') && !/__MACOSX|\.git\//.test(f.name)) names.push(f.name); return false; } });
  return names;
}

const rank = (p: string) =>
  /(fxmanifest|__resource)\.lua$/i.test(p) ? 0
  : /config[^/]*\.(lua|js|json)$/i.test(p) || /(^|\/)config\//i.test(p) ? 1
  : /readme|install/i.test(p) ? 2
  : /\.sql$/i.test(p) ? 3
  : /items?[^/]*\.lua$/i.test(p) ? 4
  : /\.lua$/i.test(p) ? 5
  : /locale|lang/i.test(p) ? 7
  : /\.(html|css|js|ts|jsx|tsx|json)$/i.test(p) ? 8 : 6;

const all = (text: string, re: RegExp) => [...text.matchAll(re)];
const uniqueBy = <T,>(list: T[], key: (t: T) => string) => [...new Map(list.map(x => [key(x), x])).values()];
const sideOf = (p: string) => (/(^|\/)(sv_|server)|server\.lua$/i.test(p) ? 'Server' : /(^|\/)(cl_|client)|client\.lua$/i.test(p) ? 'Client' : 'Shared');

function readConfig(source: string): ConfigOption[] {
  const options: ConfigOption[] = [];
  let comments: string[] = [];
  let depth = 0;
  for (const raw of source.split(/\r?\n/)) {
    const line = raw.trim();
    const code = line.replace(/(["'])(?:\\.|(?!\1).)*\1/g, '""').replace(/--.*$/, '');
    if (depth === 0) {
      const m = line.match(/^Config\.([\w.]+)\s*=\s*(.*)$/);
      if (m) {
        const split = m[2].match(/^((?:"[^"]*"|'[^']*'|[^"'-]|-(?!-))*)(?:--+\s*(.*))?$/);
        const value = (split?.[1] ?? m[2]).trim().replace(/,$/, '');
        const opens = (code.match(/\{/g) ?? []).length > (code.match(/\}/g) ?? []).length;
        options.push({
          name: `Config.${m[1]}`,
          value: opens || value.length > 60 ? 'table' : value,
          note: (split?.[2] || comments.join(' ')).replace(/[-=]{3,}/g, '').trim(),
        });
        comments = [];
      } else if (/^--(?!\[\[)/.test(line)) comments.push(line.replace(/^-+\s*/, ''));
      else comments = [];
    }
    depth = Math.max(0, depth + (code.match(/\{/g) ?? []).length - (code.match(/\}/g) ?? []).length);
  }
  return options;
}

export function scanZip(bytes: Uint8Array, zipName: string): ScriptScan {
  const opened = openZip(bytes);
  const paths = uniqueBy([...listZip(bytes), ...Object.keys(opened)], x => x).filter(p => !/\.zip$/i.test(p));
  if (paths.length === 0) throw new Error('That zip is empty.');

  // The resource root is the folder holding the main fxmanifest.lua
  const manifests = Object.keys(opened).filter(p => /(^|\/)(fxmanifest|__resource)\.lua$/i.test(p)).sort((a, b) => a.split('/').length - b.split('/').length);
  const root = manifests[0]?.includes('/') ? manifests[0].slice(0, manifests[0].lastIndexOf('/') + 1) : '';
  // A bundle can hold several resources, so then keep them all
  const base = manifests.length === 1 ? root : '';
  const strip = (p: string) => (p.startsWith(base) ? p.slice(base.length) : p);

  const encrypted: string[] = [];
  let secretsHidden = 0, total = 0, truncated = false;
  const files: ScanFile[] = [];
  for (const p of Object.keys(opened).sort((a, b) => rank(a) - rank(b) || a.localeCompare(b))) {
    const data = opened[p];
    if (strFromU8(data.subarray(0, 4), true) === 'FXAP') { encrypted.push(strip(p)); continue; }
    const { text, hidden } = hideSecrets(strFromU8(data));
    // Built/minified web files say nothing useful about the script
    if (/\.(js|css|html)$/i.test(p) && !/config/i.test(p) && text.length / (text.split('\n').length || 1) > 300) continue;
    if (total + text.length > MAX_TOTAL) { truncated = true; continue; }
    total += text.length;
    secretsHidden += hidden;
    files.push({ path: strip(p), content: text });
  }
  if (files.length === 0) throw new Error(encrypted.length ? 'Every file in this zip is escrow-protected, so it can\'t be read. Upload your original version instead.' : 'No readable script files were found in that zip.');

  const manifest = files.find(f => /(fxmanifest|__resource)\.lua$/i.test(f.path))?.content ?? '';
  const lua = files.filter(f => /\.lua$/i.test(f.path));
  const everything = files.filter(f => /\.(lua|sql)$/i.test(f.path)).map(f => f.content).join('\n');
  const grab = (re: RegExp) => lua.flatMap(f => all(f.content, re).map(m => ({ m, side: sideOf(f.path) })));

  const dependencies = [...new Set([
    ...all(manifest, /dependenc(?:y|ies)\s*\(?\s*(\{[^}]*\}|["'][^"']+["'])/g).flatMap(m => all(m[1], /["']([^"']+)["']/g).map(x => x[1])),
    ...all(manifest, /@([\w-]+)\//g).map(m => m[1]),
  ])].filter(d => !d.startsWith('/'));

  const configFiles = files.filter(f => /config[^/]*\.lua$/i.test(f.path) || /(^|\/)config\/.*\.lua$/i.test(f.path));
  const field = (name: string) => manifest.match(new RegExp(`^\\s*${name}\\s*\\(?\\s*["']([^"'\\n]+)["']`, 'm'))?.[1] ?? '';
  const folder = root.split('/').filter(Boolean).pop() ?? '';

  return {
    resource: (folder || zipName.replace(/\.zip$/i, '')).replace(/[\s()]+/g, '_').replace(/-(main|master)$/i, ''),
    version: field('version'),
    description: field('description'),
    files,
    tree: paths.map(strip).sort(),
    encrypted,
    truncated,
    secretsHidden,
    frameworks: [
      /es_extended|\bESX\b/.test(everything) && 'ESX',
      /qb-core|\bQBCore\b/.test(everything) && 'QBCore',
      /qbx_core|\bQBX\b/i.test(everything) && 'Qbox',
    ].filter((x): x is string => !!x),
    dependencies,
    commands: uniqueBy([
      ...grab(/RegisterCommand\(\s*["']([^"']+)["']/g).map(({ m }) => ({ name: m[1], note: '' })),
      ...grab(/lib\.addCommand\(\s*["']([^"']+)["']\s*,\s*\{(?:[^}]*?help\s*=\s*["']([^"']+)["'])?/g).map(({ m }) => ({ name: m[1], note: m[2] ?? '' })),
      ...grab(/(?:QBCore|ESX)\.(?:Commands\.Add|RegisterCommand)\(\s*["']([^"']+)["'](?:\s*,\s*["']([^"']+)["'])?/g).map(({ m }) => ({ name: m[1], note: m[2] ?? '' })),
    ], c => c.name).filter(c => !/^[+-]/.test(c.name)),
    keys: grab(/RegisterKeyMapping\(\s*["'][^"']+["']\s*,\s*["']([^"']*)["']\s*,\s*["'][^"']*["']\s*,\s*["']([^"']*)["']/g).map(({ m }) => ({ key: m[2], note: m[1] })),
    events: uniqueBy(grab(/Register(?:NetEvent|ServerEvent)\(\s*["']([^"']+)["']/g).map(({ m, side }) => ({ name: m[1], side })), e => e.name + e.side),
    exports: uniqueBy(grab(/\bexports\(\s*["']([^"']+)["']/g).map(({ m, side }) => ({ name: m[1], side })), e => e.name + e.side),
    items: [...new Set(grab(/(?:RegisterUsableItem|CreateUseableItem|CreateUsableItem)\(\s*["']([^"']+)["']/g).map(({ m }) => m[1]))],
    tables: [...new Set(all(everything, /CREATE TABLE\s+(?:IF NOT EXISTS\s+)?[`"']?(\w+)/gi).map(m => m[1]))],
    config: configFiles.flatMap(f => readConfig(f.content)).slice(0, 120),
    configFile: configFiles[0]?.path ?? '',
    sqlFiles: files.filter(f => /\.sql$/i.test(f.path)).map(f => f.path),
  };
}
