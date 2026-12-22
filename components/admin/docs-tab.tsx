'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowUp, Check, Copy, Download, ExternalLink, FileText, FolderInput, Plus, Sparkles, Trash2, Upload } from 'lucide-react';
import { DocsArticle } from '@/components/docs-article';
import { basicDoc, niceTitle } from '@/lib/docs/basic';
import { ImportPage, parsePages, toMarkdown } from '@/lib/docs/import';
import { claudePrompt } from '@/lib/docs/prompt';
import { scanZip, ScriptScan } from '@/lib/docs/scan';
import { DocContent, DocRecord, toId } from '@/lib/docs/types';
import { api, Button, Card, Field, inputClass, Loading, Notice, useLoad, when } from './ui';

interface Editing { slug: string; isNew: boolean; content: DocContent; published: boolean; note?: string }

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const TEMPLATE: DocContent = {
  title: 'Flake ', emoji: '📦', tagline: '', badges: ['FiveM', 'ESX', 'QBCore'], cardDesc: '', productId: '',
  sections: [
    { id: 'overview', title: 'Overview', body: '### Features\n\n- **Feature** — What it does.' },
    { id: 'installation', title: 'Installation', body: '### Step 1 — Drop the Resource\n\nPlace the `flake_script` folder into your `resources` directory and add it to `server.cfg`:\n\n```cfg server.cfg\nensure flake_script\n```' },
    { id: 'configuration', title: 'Configuration', body: '| Option | Default | Description |\n|---|---|---|\n| `Config.Debug` | `false` | Prints extra information |' },
    { id: 'troubleshooting', title: 'Troubleshooting', body: '| Issue | Fix |\n|---|---|\n| Script does not start | Check the folder name in `server.cfg`. |' },
  ],
};

export function Docs() {
  const { data, error, reload } = useLoad<{ docs: DocRecord[]; builtIn: string[]; ai: boolean }>('/api/admin/docs');
  const [view, setView] = useState<'list' | 'generate' | 'import'>('list');
  const [editing, setEditing] = useState<Editing | null>(null);

  if (editing) return <Editor start={editing} onClose={() => { setEditing(null); setView('list'); reload(); }} />;
  if (view === 'generate') return <Generate ai={!!data?.ai} onDone={setEditing} onBack={() => setView('list')} />;
  if (view === 'import') return <Import onDone={setEditing} onBack={() => setView('list')} />;
  if (error) return <Notice kind="error">{error}</Notice>;
  if (!data) return <Loading />;

  return (
    <div className="space-y-6">
      <div className="flex gap-3 flex-wrap">
        <Button kind="primary" onClick={() => setView('generate')}><Sparkles className="w-4 h-4" /> Generate documentation page</Button>
        <Button onClick={() => setView('import')}><FolderInput className="w-4 h-4" /> Import existing docs</Button>
        <Button onClick={() => setEditing({ slug: '', isNew: true, content: structuredClone(TEMPLATE), published: false })}><Plus className="w-4 h-4" /> Write one myself</Button>
      </div>
      <Card title="Your pages">
        {data.docs.length === 0 ? <p className="text-sm text-neutral-500">Pages you make here will show up in this list. Upload a script to make your first one.</p> : (
          <ul className="divide-y divide-neutral-800">
            {[...data.docs].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).map(d => (
              <li key={d.slug} className="flex items-center gap-4 py-3">
                <span className="text-xl">{d.draft.emoji}</span>
                <button className="flex-1 min-w-0 text-left group" onClick={() => setEditing({ slug: d.slug, isNew: false, content: d.draft, published: !!d.published })}>
                  <span className="block text-sm text-white font-medium group-hover:text-blue-400 transition truncate">{d.draft.title}</span>
                  <span className="block text-xs text-neutral-500">/docs/{d.slug}, edited {when(d.updatedAt)}</span>
                </button>
                <span className={`text-xs font-medium px-2 py-1 rounded-md ${d.published ? 'bg-green-500/10 text-green-300' : 'bg-neutral-800 text-neutral-400'}`}>
                  {!d.published ? 'Draft' : same(d.published, d.draft) ? 'Published' : 'Published, with unpublished edits'}
                </span>
                {d.published && <a href={`/docs/${d.slug}`} target="_blank" rel="noopener noreferrer" aria-label={`Open ${d.draft.title}`} className="text-neutral-500 hover:text-white"><ExternalLink className="w-4 h-4" /></a>}
              </li>
            ))}
          </ul>
        )}
      </Card>
      <Card title="Original pages">
        <p className="text-sm text-neutral-500 mb-3">These are part of the website&apos;s code, so they can&apos;t be edited here.</p>
        <div className="flex flex-wrap gap-2">{data.builtIn.map(s => <a key={s} href={`/docs/${s}`} target="_blank" rel="noopener noreferrer" className="text-xs px-2.5 py-1.5 rounded-lg bg-neutral-800/60 text-neutral-300 hover:text-white">{s}</a>)}</div>
      </Card>
    </div>
  );
}

// ── Generate ──────────────────────────────────────────────────────────────────

function Generate({ ai, onDone, onBack }: { ai: boolean; onDone: (e: Editing) => void; onBack: () => void }) {
  const [scan, setScan] = useState<ScriptScan | null>(null);
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [seconds, setSeconds] = useState(0);
  const [drag, setDrag] = useState(false);
  const [copied, setCopied] = useState(false);
  const [answer, setAnswer] = useState('');
  const picker = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (busy !== 'ai') return;
    setSeconds(0);
    const t = setInterval(() => setSeconds(s => s + 1), 1000);
    return () => clearInterval(t);
  }, [busy]);

  const open = async (file?: File) => {
    if (!file) return;
    setError(''); setScan(null); setCopied(false); setAnswer('');
    if (!/\.zip$/i.test(file.name)) { setError('Upload your script as a .zip file.'); return; }
    setBusy('scan');
    try { setScan(scanZip(new Uint8Array(await file.arrayBuffer()), file.name)); }
    catch (e) { setError((e as { code?: number }).code !== undefined ? 'That zip file could not be opened. Zip the script again and retry.' : (e as Error).message); }
    setBusy('');
  };

  const finish = (content: DocContent, note?: string) =>
    onDone({ slug: toId(scan!.resource), isNew: true, content, published: false, note });

  const input = () => {
    const { files, tree, ...facts } = scan!;
    return { resource: scan!.resource, files, tree, facts: JSON.stringify(facts), notes };
  };

  const copyForClaude = async () => {
    setError('');
    try { await navigator.clipboard.writeText(claudePrompt(input()).prompt); setCopied(true); }
    catch { setError('Your browser blocked copying. Allow clipboard access for this site and try again.'); }
  };

  const useAnswer = () => {
    setError('');
    try { finish(parsePages([{ text: answer, name: niceTitle(scan!.resource) }]), 'Made from Claude\'s answer. Check the details, then publish.'); }
    catch (e) { setError((e as Error).message); }
  };

  const write = async () => {
    if (!scan) return;
    setBusy('ai'); setError('');
    try {
      const r = await api<{ content: DocContent; partial: boolean }>('/api/admin/docs/generate', input());
      finish(r.content, `Written from your script's files.${r.partial || scan.truncated ? ' The script was very large, so some files were left out.' : ''} Check the details, then publish.`);
    } catch (e) { setError((e as Error).message); setBusy(''); }
  };

  const found = scan && [
    ['Files read', scan.files.length], ['Config options', scan.config.length], ['Commands', scan.commands.length], ['Usable items', scan.items.length],
    ['Exports', scan.exports.length], ['Database tables', scan.tables.length],
  ] as const;

  return (
    <div className="space-y-6 max-w-3xl">
      <button onClick={onBack} disabled={busy === 'ai'} className="flex items-center gap-1.5 text-sm text-neutral-400 hover:text-white disabled:opacity-40"><ArrowLeft className="w-4 h-4" /> All pages</button>
      <Card title="1. Upload your script">
        <button type="button" disabled={!!busy} onClick={() => picker.current?.click()}
          onDragOver={e => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={e => { e.preventDefault(); setDrag(false); open(e.dataTransfer.files[0]); }}
          className={`w-full rounded-xl border-2 border-dashed px-6 py-10 text-center transition ${drag ? 'border-blue-500 bg-blue-500/5' : 'border-neutral-700 hover:border-neutral-500'}`}>
          <Upload className="w-6 h-6 text-blue-400 mx-auto mb-3" />
          <span className="block text-sm text-white font-medium">{scan ? 'Choose a different zip' : 'Drop your script zip here, or click to choose it'}</span>
          <span className="block text-xs text-neutral-500 mt-1.5">Use your original version, not the escrow-protected one. The zip stays on your computer.</span>
        </button>
        <input ref={picker} type="file" accept=".zip" aria-label="Script zip" className="hidden" onChange={e => { open(e.target.files?.[0]); e.target.value = ''; }} />
      </Card>
      {error && <Notice kind="error">{error}</Notice>}
      {scan && found && (
        <>
          <Card title={`2. Found in ${niceTitle(scan.resource)}`}>
            <dl className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">{found.map(([k, v]) => <div key={k}><dt className="text-neutral-500">{k}</dt><dd className="text-white font-semibold text-lg">{v}</dd></div>)}</dl>
            <p className="text-sm text-neutral-400 mt-4">Frameworks: {scan.frameworks.join(', ') || 'none found'}. Needs: {scan.dependencies.join(', ') || 'nothing extra'}.</p>
            {scan.secretsHidden > 0 && <p className="text-sm text-neutral-400 mt-2">{scan.secretsHidden} webhook{scan.secretsHidden === 1 ? '' : 's'} or key{scan.secretsHidden === 1 ? '' : 's'} hidden before anything is sent or written.</p>}
            {scan.encrypted.length > 0 && <div className="mt-4"><Notice kind="info">{scan.encrypted.length} escrow-protected file{scan.encrypted.length === 1 ? '' : 's'} couldn&apos;t be read, so the page may miss things.</Notice></div>}
          </Card>
          <Card title="3. Write the page">
            <Field label="Anything it should know? (optional)"><textarea className={`${inputClass} h-24`} value={notes} onChange={e => setNotes(e.target.value)} placeholder="For example: players open the menu with F6. Mention the video tutorial." /></Field>
            <div className="mt-6 space-y-6">
              <div>
                <h3 className="text-sm font-semibold text-white mb-1">With Claude, free</h3>
                <ol className="text-sm text-neutral-400 list-decimal pl-5 space-y-1 mb-4">
                  <li>Copy the prompt. It includes your script&apos;s text files and your docs style.</li>
                  <li>Paste it into a new chat at <a href="https://claude.ai/new" target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline">claude.ai</a> and send it.</li>
                  <li>Copy the answer and paste it below.</li>
                </ol>
                <Button kind="primary" disabled={!!busy} onClick={copyForClaude}>{copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />} {copied ? 'Copied, now paste it in Claude' : 'Copy prompt for Claude'}</Button>
                <textarea aria-label="Claude's answer" className={`${inputClass} h-28 mt-4 font-mono text-[13px]`} value={answer} onChange={e => setAnswer(e.target.value)} placeholder="Paste Claude's answer here" />
                {answer.trim() && <Button kind="primary" className="mt-3" onClick={useAnswer}>Make the page</Button>}
              </div>
              <div className="border-t border-neutral-800 pt-5">
                <h3 className="text-sm font-semibold text-white mb-1">Instant basic version, free</h3>
                <p className="text-sm text-neutral-400 mb-4">Lists the config, commands, items and install steps found in the files. You add the descriptions.</p>
                <Button disabled={!!busy} onClick={() => finish(basicDoc(scan), 'This basic version lists what was found in the files. Add your own descriptions, then publish.')}><FileText className="w-4 h-4" /> Make basic version</Button>
              </div>
              {ai && (
                <div className="border-t border-neutral-800 pt-5">
                  <h3 className="text-sm font-semibold text-white mb-1">Write it here with your API key, paid per use</h3>
                  <p className="text-sm text-neutral-400 mb-4">{busy === 'ai' ? 'Keep this tab open. Large scripts can take a few minutes.' : 'Sends the script\'s text files to Anthropic.'}</p>
                  <Button busy={busy === 'ai'} onClick={write}><Sparkles className="w-4 h-4" /> {busy === 'ai' ? `Writing… ${seconds}s` : 'Write with AI'}</Button>
                </div>
              )}
            </div>
          </Card>
        </>
      )}
    </div>
  );
}

// ── Import ────────────────────────────────────────────────────────────────────

function Import({ onDone, onBack }: { onDone: (e: Editing) => void; onBack: () => void }) {
  const [url, setUrl] = useState('');
  const [mine, setMine] = useState(false);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const picker = useRef<HTMLInputElement>(null);

  const finish = (pages: ImportPage[], missed = 0) => {
    const content = parsePages(pages);
    const last = pages[0].url?.split('/').pop();
    onDone({
      slug: toId(last ?? content.title).replace(/-/g, '_'), isNew: true, content, published: false,
      note: `Imported ${pages.length} page${pages.length === 1 ? '' : 's'}${pages.length > 1 ? ', each as its own section' : ''}.${missed ? ` ${missed} could not be read.` : ''} Pictures are not copied. Check it, then publish.`,
    });
  };
  const run = async (work: () => Promise<void> | void) => {
    setBusy(true); setError('');
    try { await work(); } catch (e) { setError((e as Error).message); setBusy(false); }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <button onClick={onBack} className="flex items-center gap-1.5 text-sm text-neutral-400 hover:text-white"><ArrowLeft className="w-4 h-4" /> All pages</button>
      <p className="text-sm text-neutral-400 leading-relaxed">If your docs have several pages, like Installation and Configuration, they become the sections of one page here, with the same menu your other docs have.</p>
      {error && <Notice kind="error">{error}</Notice>}
      <Card title="From a GitBook link">
        <div className="space-y-4">
          <Field label="Link to the script's main page" hint="The pages under it are brought in too."><input className={inputClass} value={url} onChange={e => setUrl(e.target.value)} placeholder="https://your-name.gitbook.io/docs/scripts/your-script" /></Field>
          <label className="flex gap-3 text-sm text-neutral-300 cursor-pointer"><input type="checkbox" className="mt-0.5 w-4 h-4 accent-blue-600" checked={mine} onChange={e => setMine(e.target.checked)} /> I wrote these docs, or I have permission to use them</label>
          <Button kind="primary" busy={busy} disabled={!url.trim() || !mine} onClick={() => run(async () => { const r = await api<{ pages: ImportPage[]; missed: number }>('/api/admin/docs/import', { url: url.trim(), mine }); finish(r.pages, r.missed); })}>Import pages</Button>
        </div>
      </Card>
      <Card title="From files">
        <p className="text-sm text-neutral-400 mb-4">Choose one or more Markdown (.md) files. The first one by name becomes the overview, or the one called readme or overview.</p>
        <Button disabled={busy} onClick={() => picker.current?.click()}><Upload className="w-4 h-4" /> Choose files</Button>
        <input ref={picker} type="file" accept=".md,.markdown,.txt" multiple aria-label="Markdown files" className="hidden" onChange={e => {
          const files = [...(e.target.files ?? [])]; e.target.value = '';
          if (files.length) run(async () => {
            const start = (n: string) => (/^(readme|overview|index)\b/i.test(n) ? 0 : 1);
            files.sort((a, b) => start(a.name) - start(b.name) || a.name.localeCompare(b.name, undefined, { numeric: true }));
            finish(await Promise.all(files.map(async f => ({ name: f.name, text: await f.text() }))));
          });
        }} />
      </Card>
      <Card title="From text">
        <textarea aria-label="Documentation text" className={`${inputClass} h-40 font-mono text-[13px]`} value={text} onChange={e => setText(e.target.value)} placeholder={'# Flake Garage\n\nWhat the script does.\n\n## Installation\n\n...'} />
        <Button kind="primary" className="mt-4" disabled={busy || !text.trim()} onClick={() => run(() => finish([{ text }]))}>Make a page from this text</Button>
      </Card>
    </div>
  );
}

// ── Editor ────────────────────────────────────────────────────────────────────

function Editor({ start, onClose }: { start: Editing; onClose: () => void }) {
  const [doc, setDoc] = useState(start.content);
  const [slug, setSlug] = useState(start.slug);
  const [isNew, setIsNew] = useState(start.isNew);
  const [published, setPublished] = useState(start.published);
  const [saved, setSaved] = useState<DocContent | null>(start.isNew ? null : start.content);
  const [busy, setBusy] = useState('');
  const [message, setMessage] = useState<{ kind: 'ok' | 'error' | 'info'; text: string } | null>(start.note ? { kind: 'info', text: start.note } : null);
  const [pane, setPane] = useState<'edit' | 'preview'>('edit');
  const dirty = !same(doc, saved);

  useEffect(() => { window.scrollTo(0, 0); }, []);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const download = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([toMarkdown(doc)], { type: 'text/markdown' }));
    a.download = `${slug || 'page'}.md`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  const set = (patch: Partial<DocContent>) => setDoc(d => ({ ...d, ...patch }));
  const setSection = (i: number, patch: Partial<DocContent['sections'][0]>) => set({ sections: doc.sections.map((s, j) => (j === i ? { ...s, ...patch } : s)) });
  const move = (i: number, by: number) => { const next = [...doc.sections]; [next[i], next[i + by]] = [next[i + by], next[i]]; set({ sections: next }); };

  const act = async (action: 'save' | 'publish' | 'unpublish' | 'delete') => {
    if (action === 'delete' && !window.confirm(`Delete "${doc.title}" for good? This can't be undone.`)) return;
    setBusy(action); setMessage(null);
    try {
      const r = await api<{ doc?: DocRecord; github?: string }>('/api/admin/docs', { action, slug, content: doc, isNew });
      if (action === 'delete') { onClose(); return; }
      if (r.doc) {
        if (action !== 'unpublish') { setDoc(r.doc.draft); setSaved(r.doc.draft); }
        setSlug(r.doc.slug); setIsNew(false); setPublished(!!r.doc.published);
      }
      const text = { save: published ? 'Edits saved. Visitors still see the published version until you publish again.' : 'Draft saved. Only you can see it.', publish: `Published at flakedev.com/docs/${r.doc?.slug}`, unpublish: 'Taken offline. It is a draft again.' }[action];
      const failed = action === 'publish' && !!r.github && r.github !== 'off' && r.github !== 'saved';
      const copy = failed ? ` The page is live, but the GitHub copy failed: ${r.github}` : action === 'publish' && r.github === 'saved' ? '. A copy is saved in your GitHub repo.' : '';
      setMessage({ kind: failed ? 'info' : 'ok', text: text + copy });
    } catch (e) { setMessage({ kind: 'error', text: (e as Error).message }); }
    setBusy('');
  };

  return (
    <div>
      <div className="flex items-center justify-between gap-3 flex-wrap mb-5 sticky top-14 z-30 bg-neutral-950 py-3">
        <button onClick={() => { if (!dirty || window.confirm('Leave without saving your changes?')) onClose(); }} className="flex items-center gap-1.5 text-sm text-neutral-400 hover:text-white"><ArrowLeft className="w-4 h-4" /> All pages</button>
        <div className="flex gap-2 flex-wrap">
          <Button className="xl:hidden" onClick={() => setPane(p => (p === 'edit' ? 'preview' : 'edit'))}>{pane === 'edit' ? 'Preview' : 'Edit'}</Button>
          <Button onClick={download}><Download className="w-4 h-4" /> Download</Button>
          <Button busy={busy === 'save'} disabled={!!busy || !dirty || !slug} onClick={() => act('save')}>{published ? 'Save edits' : 'Save draft'}</Button>
          <Button kind="primary" busy={busy === 'publish'} disabled={!!busy || !slug} onClick={() => act('publish')}>{published ? 'Publish changes' : 'Publish'}</Button>
        </div>
      </div>
      {message && <div className="mb-5"><Notice kind={message.kind}>{message.text}</Notice></div>}
      <div className="grid xl:grid-cols-2 gap-6 items-start">
        <div className={`space-y-6 min-w-0 ${pane === 'preview' ? 'hidden xl:block' : ''}`}>
          <Card title="Page details">
            <div className="space-y-4">
              <div className="flex gap-3">
                <div className="w-20"><Field label="Emoji"><input className={`${inputClass} text-center`} value={doc.emoji} onChange={e => set({ emoji: e.target.value })} /></Field></div>
                <div className="flex-1"><Field label="Title"><input className={inputClass} value={doc.title} onChange={e => set({ title: e.target.value })} /></Field></div>
              </div>
              <Field label="Web address" hint={isNew ? `flakedev.com/docs/${slug || '...'}` : 'This can\'t be changed once the page is saved.'}><input className={inputClass} value={slug} disabled={!isNew} onChange={e => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, '_'))} placeholder="flake_garage" /></Field>
              <Field label="Sentence under the title"><textarea className={`${inputClass} h-20`} value={doc.tagline} onChange={e => set({ tagline: e.target.value })} /></Field>
              <Field label="Labels" hint="Separate them with commas"><BadgeInput value={doc.badges} onChange={badges => set({ badges })} /></Field>
              <Field label="Text on the docs home page card"><input className={inputClass} value={doc.cardDesc} onChange={e => set({ cardDesc: e.target.value })} /></Field>
              <Field label="Product number (optional)" hint="Adds the Purchase Script button. You can find the number in the Products tab."><input className={inputClass} inputMode="numeric" value={doc.productId} onChange={e => set({ productId: e.target.value.replace(/\D/g, '') })} /></Field>
            </div>
          </Card>
          {doc.sections.map((s, i) => (
            <Card key={i}>
              <div className="flex items-center gap-2 mb-3">
                <input aria-label="Section title" className={`${inputClass} font-semibold`} value={s.title} onChange={e => setSection(i, { title: e.target.value })} />
                <button aria-label={`Move ${s.title} up`} disabled={i === 0} onClick={() => move(i, -1)} className="p-2 text-neutral-500 hover:text-white disabled:opacity-20"><ArrowUp className="w-4 h-4" /></button>
                <button aria-label={`Move ${s.title} down`} disabled={i === doc.sections.length - 1} onClick={() => move(i, 1)} className="p-2 text-neutral-500 hover:text-white disabled:opacity-20"><ArrowDown className="w-4 h-4" /></button>
                <button aria-label={`Remove ${s.title}`} onClick={() => { if (window.confirm(`Remove the "${s.title}" section?`)) set({ sections: doc.sections.filter((_, j) => j !== i) }); }} className="p-2 text-neutral-500 hover:text-red-400"><Trash2 className="w-4 h-4" /></button>
              </div>
              <textarea aria-label={`${s.title} text`} spellCheck className={`${inputClass} font-mono text-[13px] leading-relaxed resize-y`} style={{ height: Math.min(560, 90 + s.body.split('\n').length * 21) }} value={s.body} onChange={e => setSection(i, { body: e.target.value })} />
            </Card>
          ))}
          <Button className="w-full" onClick={() => set({ sections: [...doc.sections, { id: '', title: 'New section', body: '' }] })}><Plus className="w-4 h-4" /> Add section</Button>
          <Card title="How to format text">
            <pre className="text-xs text-neutral-400 whitespace-pre-wrap leading-relaxed font-mono">{'### Smaller heading\n**bold**   `inline code`   [link](https://...)\n- list item\n\n```lua config.lua\ncode with a file name and copy button\n```\n\n> [!WARNING] Title\n> Colored box. Also INFO, SUCCESS and DANGER.\n\n| Option | Default |\n|---|---|\n| `Config.Debug` | `false` |'}</pre>
          </Card>
          {!isNew && (
            <div className="flex gap-3 flex-wrap">
              {published && <Button busy={busy === 'unpublish'} disabled={!!busy} onClick={() => act('unpublish')}>Take offline</Button>}
              <Button kind="danger" busy={busy === 'delete'} disabled={!!busy} onClick={() => act('delete')}><Trash2 className="w-4 h-4" /> Delete page</Button>
            </div>
          )}
        </div>
        <div className={`min-w-0 rounded-2xl border border-neutral-800 bg-neutral-900 xl:sticky xl:top-36 xl:max-h-[calc(100vh-170px)] overflow-y-auto docs-scrollbar ${pane === 'edit' ? 'hidden xl:block' : ''}`}>
          <p className="text-xs text-neutral-500 px-6 py-3 border-b border-neutral-800">Preview of the page visitors will see</p>
          <DocsArticle doc={{ ...doc, sections: doc.sections.map((s, i) => ({ ...s, id: s.id || `new-${i}` })) }} />
        </div>
      </div>
    </div>
  );
}

function BadgeInput({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const [text, setText] = useState(value.join(', '));
  return <input className={inputClass} value={text} onChange={e => { setText(e.target.value); onChange(e.target.value.split(',').map(x => x.trim()).filter(Boolean)); }} />;
}
