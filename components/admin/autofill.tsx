'use client';

import { useEffect, useState } from 'react';
import { Check, Copy, FileText, Loader2, X } from 'lucide-react';
import { api, Button, inputClass, Notice, useLoad } from './ui';
import { ZipDrop } from './zip-drop';
import { cleanDescription, describePrompt, neededResources, quickDescription } from '@/lib/docs/description';
import type { ScriptScan } from '@/lib/docs/scan';

/** Upload a script, get its store description. Writes by itself with an API key, otherwise through a free Claude chat. */
export function Autofill({ product, current, onFill, onClose }: { product: string; current: string; onFill: (html: string, needs: string[]) => void; onClose: () => void }) {
  const { data: setup, error: setupError } = useLoad<{ ai: boolean }>('/api/admin/products/generate');
  const [scan, setScan] = useState<ScriptScan | null>(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [answer, setAnswer] = useState('');
  const [seconds, setSeconds] = useState<number | null>(null);
  const writing = seconds !== null;

  useEffect(() => {
    if (!writing) return;
    const t = setInterval(() => setSeconds(s => (s ?? 0) + 1), 1000);
    return () => clearInterval(t);
  }, [writing]);

  const input = (s: ScriptScan) => {
    const { files, tree, ...facts } = s;
    return { resource: s.resource, files, tree, facts: JSON.stringify(facts), notes: '', product, current };
  };
  const fill = (s: ScriptScan, html: string) => onFill(html, neededResources(s));

  const write = async (s: ScriptScan) => {
    setError(''); setSeconds(0);
    try { fill(s, (await api<{ html: string }>('/api/admin/products/generate', input(s))).html); }
    catch (e) { setError((e as Error).message); setSeconds(null); }
  };
  const scanned = (s: ScriptScan) => {
    setScan(s); setError(''); setCopied(false); setAnswer('');
    if (setup?.ai) write(s);
  };
  const copy = async () => {
    setError('');
    try { await navigator.clipboard.writeText(describePrompt(input(scan!))); setCopied(true); }
    catch { setError('Your browser blocked copying. Allow clipboard access for this site and try again.'); }
  };
  const accept = (text: string) => {
    setAnswer(text); setError('');
    if (!text.trim()) return;
    try { fill(scan!, cleanDescription(text)); } catch (e) { setError((e as Error).message); }
  };

  return (
    <div className="rounded-xl border border-blue-500/30 bg-blue-500/5 p-4 mb-4 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-white">Autofill description</p>
          <p className="text-xs text-neutral-400 mt-0.5">Upload the script. Its files are read to write the intro, features, compatibility and dependencies.</p>
        </div>
        <button type="button" aria-label="Close autofill" disabled={writing} onClick={onClose} className="p-1 text-neutral-400 hover:text-white disabled:opacity-40"><X className="w-4 h-4" /></button>
      </div>
      <ZipDrop disabled={writing || (!setup && !setupError)} again={!!scan} onScan={scanned} onError={message => { setScan(null); setError(message); }} />
      {error && <Notice kind="error">{error}</Notice>}
      {scan && scan.encrypted.length > 0 && <Notice kind="info">{scan.encrypted.length} escrow-protected file{scan.encrypted.length === 1 ? '' : 's'} couldn&apos;t be read, so some features may be missed.</Notice>}
      {writing && <p className="flex items-center gap-2 text-sm text-neutral-300"><Loader2 className="w-4 h-4 animate-spin" /> Reading the script and writing… {seconds}s. Keep this tab open.</p>}
      {scan && !writing && (
        <>
          <p className="text-sm text-neutral-400">Read {scan.files.length} files{scan.secretsHidden > 0 ? ` and hid ${scan.secretsHidden} ${scan.secretsHidden === 1 ? 'webhook or key' : 'webhooks and keys'}` : ''}.</p>
          {setup?.ai && <Button kind="primary" onClick={() => write(scan)}>Try again</Button>}
          <ol className="text-sm text-neutral-300 list-decimal pl-5 space-y-4">
            <li>
              <span className="block mb-2">Copy the prompt. Your script&apos;s text files are inside it.</span>
              <Button kind={setup?.ai ? 'plain' : 'primary'} onClick={copy}>{copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />} {copied ? 'Copied' : 'Copy prompt'}</Button>
            </li>
            <li>Paste it into a new chat at <a href="https://claude.ai/new" target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline">claude.ai</a>, send it, and copy the answer.</li>
            <li>
              <span className="block mb-2">Paste the answer here. The description fills in by itself.</span>
              <textarea aria-label="Claude's answer" className={`${inputClass} h-24 font-mono text-[13px]`} value={answer} onChange={e => accept(e.target.value)} placeholder="Paste here" />
            </li>
          </ol>
          <div className="border-t border-neutral-800 pt-4 flex items-center gap-3 flex-wrap">
            <Button onClick={() => fill(scan, quickDescription(scan, product))}><FileText className="w-4 h-4" /> Use the quick version</Button>
            <span className="text-xs text-neutral-500">Instant, but plain. It only lists what the scan finds.</span>
          </div>
        </>
      )}
    </div>
  );
}
