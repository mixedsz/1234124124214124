'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Crosshair, ExternalLink, Eye, EyeOff, ImagePlus, MapPin, Pencil, Plus, Trash2, Upload, X } from 'lucide-react';
import { CityMap } from '@/components/city-map';
import { placeName } from '@/lib/mlo/city';
import { scanMlo, type MloScan } from '@/lib/mlo/scan';
import { NAME_MAX, SPOTS_MAX, TEXT_MAX, type Mlo, type MloSpot } from '@/lib/mlo/types';
import { api, Button, Card, Field, inputClass, Loading, Notice, useLoad } from './ui';
import { uploadPicture } from './picture';
import { Select } from './select';

interface Data { mlos: Mlo[]; products: { id: number; name: string; image: string | null; category: string }[] }
type Draft = Omit<Mlo, 'id' | 'createdAt'> & { id?: string };
type Message = { kind: 'ok' | 'error' | 'info'; text: string } | null;

const where = (x: number, y: number) => placeName(x, y).catch(() => '');
const withPlaces = (spots: { x: number; y: number; z: number }[]): Promise<MloSpot[]> => Promise.all(spots.map(async ({ x, y, z }) => ({ x, y, z, place: await where(x, y) })));

function whyNone(scan: MloScan): string {
  if (scan.protectedFiles) return 'The map files in this zip are escrow-protected, so I can\'t read where it stands. Use your original version, or click the map to place it.';
  if (!scan.maps) return 'There is no .ymap file in this zip, so it doesn\'t say where it stands. Click the map to place it.';
  return 'I couldn\'t find a location in this zip. Click the map to place it.';
}

export function Mlos() {
  const { data, error, reload, setData } = useLoad<Data>('/api/admin/mlos');
  const [draft, setDraft] = useState<Draft | null>(null);
  const [message, setMessage] = useState<Message>(null);
  const [busy, setBusy] = useState('');
  if (error) return <Notice kind="error">{error} <button className="underline" onClick={reload}>Try again</button></Notice>;
  if (!data) return <Loading />;

  const add = async (files: File[]) => {
    setMessage(null); setBusy('zip');
    try {
      const drafts: Draft[] = [];
      const problems: string[] = [];
      let hint: Message = null;
      for (const file of files) {
        try {
          const scan = await scanMlo(file);
          drafts.push({ name: scan.name, text: scan.text, spots: await withPlaces(scan.spots) });
          if (!scan.spots.length) { hint = { kind: 'info', text: whyNone(scan) }; problems.push(`${file.name}: no location found.`); }
          else hint = { kind: 'ok', text: scan.spots.length === 1 ? 'Found the location. Check the details and save.' : `Found ${scan.spots.length} locations. Check the details and save.` };
        } catch (e) { problems.push(`${file.name}: ${(e as Error).message}`); }
      }
      if (files.length === 1) { if (drafts[0]) { setDraft(drafts[0]); setMessage(hint); } else setMessage({ kind: 'error', text: problems[0] }); }
      else {
        const ready = drafts.filter(d => d.spots.length);
        if (ready.length) { const res = await api<{ mlos: Mlo[] }>('/api/admin/mlos', { mlos: ready.map(d => ({ ...d, hidden: true })) }); setData({ ...data, mlos: res.mlos }); }
        setMessage({ kind: problems.length ? 'info' : 'ok', text: [ready.length && `${ready.length} added and still hidden. Open each one, check it and turn it on.`, ...problems].filter(Boolean).join(' ') });
      }
    } catch (e) { setMessage({ kind: 'error', text: (e as Error).message }); }
    setBusy('');
  };
  const toggle = async (m: Mlo) => {
    setBusy(m.id); setMessage(null);
    try { const res = await api<{ mlos: Mlo[] }>('/api/admin/mlos', { mlos: [{ ...m, hidden: !m.hidden }] }); setData({ ...data, mlos: res.mlos }); } catch (e) { setMessage({ kind: 'error', text: (e as Error).message }); }
    setBusy('');
  };

  if (draft) return (
    <Editor key={draft.id ?? 'new'} start={draft} products={data.products} first={message}
      onClose={() => { setDraft(null); setMessage(null); }}
      onSaved={(mlos, text) => { setData({ ...data, mlos }); setDraft(null); setMessage({ kind: 'ok', text }); }} />
  );
  return (
    <div className="space-y-6">
      <Card title="Add an MLO" action={<button onClick={() => { setMessage(null); setDraft({ name: '', text: '', spots: [] }); }} className="text-sm text-blue-400 hover:text-blue-300">Place one by hand</button>}>
        <Drop busy={busy === 'zip'} onFiles={add} />
        {message && <div className="mt-4"><Notice kind={message.kind}>{message.text}</Notice></div>}
      </Card>
      <Card title={data.mlos.length === 1 ? '1 MLO' : `${data.mlos.length} MLOs`} action={<a href="/map" target="_blank" className="flex items-center gap-1.5 text-sm text-blue-400 hover:text-blue-300">Open the map <ExternalLink className="w-3.5 h-3.5" /></a>}>
        {!data.mlos.length ? <p className="text-sm text-neutral-500">Nothing here yet. The map link shows in your website&apos;s menu once the first MLO is on it.</p> : (
          <ul className="divide-y divide-neutral-800">
            {data.mlos.map(m => {
              const product = data.products.find(p => p.id === m.productId);
              const image = m.image ?? product?.image;
              return (
                <li key={m.id} className="flex items-center gap-4 py-3 text-sm">
                  {image ? <img src={image} alt="" className="w-16 h-10 rounded-md object-cover bg-neutral-800" /> : <span className="w-16 h-10 rounded-md bg-neutral-800 flex items-center justify-center"><MapPin className="w-4 h-4 text-neutral-600" /></span>}
                  <div className="flex-1 min-w-0">
                    <span className="text-white truncate block">{m.name}</span>
                    <span className="text-xs text-neutral-500 truncate block">{m.spots.length > 1 ? `${m.spots.length} locations` : m.spots[0].place || `${m.spots[0].x}, ${m.spots[0].y}`}{product ? `, sold as ${product.name}` : ', not linked to a product'}</span>
                  </div>
                  <button onClick={() => toggle(m)} disabled={!!busy} aria-label={m.hidden ? `Show ${m.name}` : `Hide ${m.name}`} className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition disabled:opacity-50 ${m.hidden ? 'bg-neutral-800 text-neutral-400 hover:text-white' : 'bg-green-500/10 text-green-300 hover:bg-green-500/20'}`}>
                    {m.hidden ? <><EyeOff className="w-3.5 h-3.5" /> Hidden</> : <><Eye className="w-3.5 h-3.5" /> On the map</>}
                  </button>
                  <button onClick={() => { setMessage(null); setDraft(m); }} aria-label={`Edit ${m.name}`} className="p-2 text-neutral-400 hover:text-white transition"><Pencil className="w-4 h-4" /></button>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}

function Drop({ busy, small, onFiles }: { busy: boolean; small?: boolean; onFiles: (files: File[]) => void }) {
  const [drag, setDrag] = useState(false);
  const picker = useRef<HTMLInputElement>(null);
  return (
    <>
      {small ? <Button busy={busy} onClick={() => picker.current?.click()}><Upload className="w-4 h-4" /> Read a zip</Button> : (
        <button type="button" disabled={busy} onClick={() => picker.current?.click()}
          onDragOver={e => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={e => { e.preventDefault(); setDrag(false); if (e.dataTransfer.files.length) onFiles([...e.dataTransfer.files]); }}
          className={`w-full rounded-xl border-2 border-dashed px-6 py-10 text-center transition disabled:opacity-60 ${drag ? 'border-blue-500 bg-blue-500/5' : 'border-neutral-700 hover:border-neutral-500'}`}>
          <Upload className="w-6 h-6 text-blue-400 mx-auto mb-3" />
          <span className="block text-sm text-white font-medium">{busy ? 'Looking for the location…' : 'Drop your MLO zip here, or click to choose it'}</span>
          <span className="block text-xs text-neutral-500 mt-1.5">The location, name and description fill in by themselves. Use your original files, not the escrow-protected ones. The zip stays on your computer.</span>
        </button>
      )}
      <input ref={picker} type="file" accept=".zip,.ymap,.xml" multiple={!small} aria-label="MLO zip" className="hidden" onChange={e => { if (e.target.files?.length) onFiles([...e.target.files]); e.target.value = ''; }} />
    </>
  );
}

function Editor({ start, products, first, onClose, onSaved }: { start: Draft; products: Data['products']; first: Message; onClose: () => void; onSaved: (mlos: Mlo[], text: string) => void }) {
  const [draft, setDraft] = useState(start);
  const [at, setAt] = useState(0);
  const [message, setMessage] = useState<Message>(first);
  const [busy, setBusy] = useState('');
  const [sure, setSure] = useState(false);
  const [focus, setFocus] = useState(() => start.spots[0] ? { ...start.spots[0], zoom: 0.8, key: 'start' } : null);
  const picker = useRef<HTMLInputElement>(null);
  const change = (part: Partial<Draft>) => setDraft(d => ({ ...d, ...part }));
  const look = (s: MloSpot) => setFocus({ ...s, zoom: 0.8, key: `${Date.now()}` });
  const setSpot = (i: number, part: Partial<MloSpot>) => setDraft(d => ({ ...d, spots: d.spots.map((s, n) => (n === i ? { ...s, ...part } : s)) }));

  const pick = async (x: number, y: number) => {
    const spot = { x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100 };
    const i = draft.spots.length ? at : 0;
    setDraft(d => (d.spots.length ? { ...d, spots: d.spots.map((s, n) => (n === i ? { ...s, ...spot } : s)) } : { ...d, spots: [{ ...spot, z: 0, place: '' }] }));
    const place = await where(spot.x, spot.y);
    setDraft(d => ({ ...d, spots: d.spots.map((s, n) => (n === i && s.x === spot.x && s.y === spot.y ? { ...s, place } : s)) }));
  };
  const run = async (name: string, work: () => Promise<void>) => { setBusy(name); setMessage(null); try { await work(); } catch (e) { setMessage({ kind: 'error', text: (e as Error).message }); } setBusy(''); };
  const save = () => run('save', async () => { const res = await api<{ mlos: Mlo[] }>('/api/admin/mlos', { mlos: [draft] }); onSaved(res.mlos, draft.hidden ? `${draft.name} is saved and hidden.` : `${draft.name} is on the map.`); });
  const remove = () => run('delete', async () => { const res = await api<{ mlos: Mlo[] }>(`/api/admin/mlos?id=${draft.id}`, undefined, 'DELETE'); onSaved(res.mlos, `${draft.name} was deleted.`); });
  const rescan = ([file]: File[]) => run('zip', async () => {
    const scan = await scanMlo(file);
    if (!scan.spots.length) { setMessage({ kind: 'info', text: whyNone(scan) }); return; }
    const spots = await withPlaces(scan.spots);
    setDraft(d => ({ ...d, spots, name: d.name || scan.name, text: d.text || scan.text })); setAt(0); look(spots[0]);
    setMessage({ kind: 'ok', text: `Location${spots.length > 1 ? 's' : ''} updated from the zip. Save to keep it.` });
  });
  const picture = (file?: File) => file && run('picture', async () => { const image = await uploadPicture(file); change({ image }); });

  const product = products.find(p => p.id === draft.productId);
  const image = draft.image ?? product?.image;
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <button onClick={onClose} className="flex items-center gap-2 text-sm text-neutral-400 hover:text-white transition"><ArrowLeft className="w-4 h-4" /> All MLOs</button>
        <div className="flex items-center gap-2">
          {draft.id && (sure
            ? <><Button onClick={() => setSure(false)}>Keep it</Button><Button kind="danger" busy={busy === 'delete'} onClick={remove}>Yes, delete</Button></>
            : <Button kind="danger" disabled={!!busy} onClick={() => setSure(true)}><Trash2 className="w-4 h-4" /> Delete</Button>)}
          <Button kind="primary" busy={busy === 'save'} disabled={!!busy || !draft.name.trim() || !draft.spots.length} onClick={save}>Save</Button>
        </div>
      </div>
      {message && <Notice kind={message.kind}>{message.text}</Notice>}
      <div className="grid xl:grid-cols-[1fr_360px] gap-6 items-start">
        <Card title="Location" action={<Drop small busy={busy === 'zip'} onFiles={rescan} />}>
          <CityMap className="h-[420px] rounded-xl border border-neutral-800" pins={draft.spots.map((s, i) => ({ key: String(i), x: s.x, y: s.y, label: draft.spots.length > 1 ? `Location ${i + 1}` : draft.name || 'New MLO' }))}
            active={String(at)} onPin={key => setAt(Number(key))} onPick={pick} focus={focus} />
          <p className="text-xs text-neutral-500 mt-2">{draft.spots.length ? 'Click the map to move the white pin.' : 'Click the map where the MLO stands.'}</p>
          <ul className="mt-4 space-y-3">
            {draft.spots.map((s, i) => (
              <li key={i} onFocus={() => setAt(i)} className={`rounded-xl border p-3 ${i === at && draft.spots.length > 1 ? 'border-blue-500/50 bg-blue-500/5' : 'border-neutral-800'}`}>
                <div className="flex flex-wrap items-center gap-2">
                  {(['x', 'y', 'z'] as const).map(k => <NumberBox key={k} label={k} spot={i + 1} value={s[k]} onChange={v => setSpot(i, { [k]: v })} onDone={async () => { if (k !== 'z') { const place = await where(draft.spots[i].x, draft.spots[i].y); setSpot(i, { place }); look(draft.spots[i]); } }} />)}
                  <button type="button" onClick={() => { setAt(i); look(s); }} aria-label={`Show location ${i + 1}`} className="p-2 text-neutral-400 hover:text-white transition"><Crosshair className="w-4 h-4" /></button>
                  <button type="button" onClick={() => { change({ spots: draft.spots.filter((_, n) => n !== i) }); setAt(0); }} aria-label={`Remove location ${i + 1}`} className="p-2 text-neutral-400 hover:text-red-300 transition"><X className="w-4 h-4" /></button>
                </div>
                <input value={s.place} onChange={e => setSpot(i, { place: e.target.value })} maxLength={120} aria-label={`Area name of location ${i + 1}`} placeholder="Street and area" className={`${inputClass} mt-2`} />
              </li>
            ))}
          </ul>
          {draft.spots.length > 0 && draft.spots.length < SPOTS_MAX && (
            <button type="button" onClick={() => { const last = draft.spots[draft.spots.length - 1]; change({ spots: [...draft.spots, { ...last, x: last.x + 120 }] }); setAt(draft.spots.length); }} className="mt-3 flex items-center gap-1.5 text-sm text-blue-400 hover:text-blue-300"><Plus className="w-4 h-4" /> Add another location</button>
          )}
        </Card>
        <Card title="Details">
          <div className="space-y-4">
            <Field label="Name"><input value={draft.name} onChange={e => change({ name: e.target.value })} maxLength={NAME_MAX} className={inputClass} /></Field>
            <Field label="Description" hint="Shown when somebody clicks the pin."><textarea value={draft.text} onChange={e => change({ text: e.target.value })} maxLength={TEXT_MAX} rows={5} className={inputClass} /></Field>
            <div>
              <span className="block text-sm font-medium text-neutral-300 mb-1.5">Product in your store</span>
              <Select label="Product in your store" value={String(draft.productId ?? '')} onChange={v => change({ productId: Number(v) || undefined })}
                groups={[{ options: [{ value: '', label: 'Not in the store yet', hint: 'The pin says Coming soon' }] }, ...[...new Set(products.map(p => p.category))].map(c => ({ label: c, options: products.filter(p => p.category === c).map(p => ({ value: String(p.id), label: p.name })) }))]} />
              <span className="block text-xs text-neutral-500 mt-1.5">Adds the price and a button to the product page.</span>
            </div>
            <div>
              <span className="block text-sm font-medium text-neutral-300 mb-1.5">Picture</span>
              {image && <img src={image} alt="" className="w-full aspect-video object-cover rounded-xl bg-neutral-800 mb-2" />}
              <div className="flex gap-2">
                <Button busy={busy === 'picture'} onClick={() => picker.current?.click()}><ImagePlus className="w-4 h-4" /> {draft.image ? 'Change' : 'Add picture'}</Button>
                {draft.image && <Button onClick={() => change({ image: undefined })}>Remove</Button>}
              </div>
              {!draft.image && product?.image && <span className="block text-xs text-neutral-500 mt-1.5">Using the product&apos;s picture.</span>}
              <input ref={picker} type="file" accept="image/*" aria-label="Picture" className="hidden" onChange={e => { picture(e.target.files?.[0]); e.target.value = ''; }} />
            </div>
            <label className="flex items-center gap-3 text-sm text-neutral-300 cursor-pointer"><input type="checkbox" checked={!draft.hidden} onChange={e => change({ hidden: !e.target.checked || undefined })} className="w-4 h-4 accent-blue-600" /> Show on the public map</label>
          </div>
        </Card>
      </div>
    </div>
  );
}

/** Lets you type "-" and "12." without the number jumping. */
function NumberBox({ label, spot, value, onChange, onDone }: { label: string; spot: number; value: number; onChange: (v: number) => void; onDone: () => void }) {
  const [text, setText] = useState(String(value));
  useEffect(() => { setText(t => (Number(t) === value && t !== '' ? t : String(value))); }, [value]);
  return (
    <label className="flex items-center flex-1 min-w-24 rounded-lg bg-neutral-800/60 border border-neutral-700 focus-within:border-blue-500 transition">
      <span className="pl-3 text-xs text-neutral-500 uppercase">{label}</span>
      <input value={text} inputMode="decimal" aria-label={`${label.toUpperCase()} of location ${spot}`} onBlur={() => { setText(String(value)); onDone(); }}
        onChange={e => { const t = e.target.value.replace(',', '.'); if (!/^-?\d*\.?\d*$/.test(t)) return; setText(t); if (t && !Number.isNaN(Number(t))) onChange(Number(t)); }}
        className="w-full bg-transparent px-2 py-2.5 text-sm text-white tabular-nums focus:outline-none" />
    </label>
  );
}
