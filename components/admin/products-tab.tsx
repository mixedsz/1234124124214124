'use client';

import { useRef, useState } from 'react';
import { ArrowLeft, ExternalLink, ImagePlus, Pencil, Plus, Sparkles, Trash2, X } from 'lucide-react';
import { api, Button, Card, inputClass, Loading, money, Notice, useLoad } from './ui';
import type { OverviewData } from './store-tabs';
import { readDescription } from '@/lib/seo';
import { BOX_TITLES, readBoxes, writeBoxes, type Box } from '@/lib/description';
import { InfoBox } from '@/components/info-box';
import { Autofill } from './autofill';
import { renderDescription } from '@/lib/render-description';

type Product = OverviewData['products'][number];
const TEBEX = 'https://creator.tebex.io/packages';
/** Fewer than about 25 words of real text, not counting framework lists and video links. */
const isThin = (p: Product) => readDescription(p.edit?.description ?? p.tebexDescription ?? '').prose.length < 150;

export function Products() {
  const { data, error, reload } = useLoad<Pick<OverviewData, 'products'>>('/api/admin/overview?part=products');
  const [editing, setEditing] = useState<Product | null>(null);
  if (error) return <Notice kind="error">{error}</Notice>;
  if (!data) return <Loading />;
  const thin = data.products.filter(isThin).length;
  if (editing) return <ProductEditor product={editing} onClose={() => { setEditing(null); reload(); }} />;
  return (
    <Card title={`${data.products.length} products`} action={<a className="text-sm text-blue-400 hover:text-blue-300" href={TEBEX} target="_blank" rel="noopener noreferrer">Prices and new products are in Tebex</a>}>
      {thin > 0 && <div className="mb-4"><Notice kind="info">{thin} {thin === 1 ? 'product has' : 'products have'} almost no text. Google and AI search need a few sentences saying what the script does. Start with the ones marked below.</Notice></div>}
      {data.products.length === 0 ? <p className="text-sm text-neutral-500">No products loaded from Tebex.</p> : (
        <ul className="divide-y divide-neutral-800">
          {data.products.map(p => (
            <li key={p.id} className="flex items-center gap-4 py-3 text-sm">
              {p.image ? <img src={p.image} alt="" className="w-14 h-9 rounded-md object-cover bg-neutral-800" /> : <span className="w-14 h-9 rounded-md bg-neutral-800" />}
              <div className="flex-1 min-w-0">
                <span className="text-white truncate block">{p.name}</span>
                <span className="text-xs text-neutral-500">Product number {p.id}{p.edit && ', edited here'}</span>
              </div>
              {isThin(p) && <span className="text-xs px-2 py-1 rounded-md bg-yellow-500/10 text-yellow-300">Needs text</span>}
              {p.discount > 0 && <span className="text-xs px-2 py-1 rounded-md bg-green-500/10 text-green-300">On sale</span>}
              <span className="text-white tabular-nums">{money(p.price, p.currency)}</span>
              <button onClick={() => setEditing(p)} aria-label={`Edit ${p.name}`} className="p-2 text-neutral-400 hover:text-white transition"><Pencil className="w-4 h-4" /></button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

/** Shrinks a picture in the browser, so the site stays fast and storage stays small. */
async function shrink(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file).catch(() => { throw new Error(`${file.name} is not a picture this browser can open.`); });
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>(done => canvas.toBlob(done, 'image/webp', 0.86));
  if (blob?.type !== 'image/webp') throw new Error('This browser can\'t prepare pictures. Try Chrome or Edge.');
  return blob;
}

function ProductEditor({ product, onClose }: { product: Product; onClose: () => void }) {
  const saved = product.edit?.description ?? product.tebexDescription ?? '';
  const [parts, setParts] = useState(() => readBoxes(saved));
  const [images, setImages] = useState(product.edit?.images ?? []);
  const [busy, setBusy] = useState('');
  const [message, setMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const picker = useRef<HTMLInputElement>(null);
  const [autofill, setAutofill] = useState(false);
  const [before, setBefore] = useState<typeof parts | null>(null);

  const fill = (html: string, needs: string[]) => {
    const next = readBoxes(html);
    // Boxes made by hand stay. The script's own needs are added to Dependencies.
    const boxes = parts.boxes.map(b => ({ ...b, items: [...b.items] }));
    for (const box of [...next.boxes, { title: 'Dependencies', items: needs }]) {
      const mine = boxes.find(b => b.title === box.title);
      const known = (mine?.items ?? []).map(i => i.toLowerCase());
      const extra = box.items.filter(i => !known.some(k => k.startsWith(i.toLowerCase())));
      if (mine) mine.items.push(...extra); else if (extra.length) boxes.push({ title: box.title, items: extra });
    }
    setBefore(parts); setParts({ text: next.text, boxes }); setAutofill(false); setMessage(null);
  };

  const run = async (name: string, work: () => Promise<string>) => {
    setBusy(name); setMessage(null);
    try { const text = await work(); if (text) setMessage({ kind: 'ok', text }); } catch (e) { setMessage({ kind: 'error', text: (e as Error).message }); }
    setBusy('');
  };
  const add = (files: File[]) => run('upload', async () => {
    for (const f of files) {
      const res = await fetch('/api/admin/products/image', { method: 'POST', body: await shrink(f) });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error ?? 'The picture could not be uploaded.');
      setImages(list => [...list, d.url]);
    }
    return '';
  });
  const save = () => run('save', async () => {
    // The same as Tebex means nothing to store, so later changes in Tebex keep showing up.
    const text = writeBoxes(parts);
    const same = text === writeBoxes(readBoxes(product.tebexDescription ?? ''));
    await api('/api/admin/products', { id: product.id, description: same ? null : text, images });
    setBefore(null);
    return 'Saved and checked. Open the page to see it.';
  });
  const reset = () => run('reset', async () => {
    if (!window.confirm('Go back to the description and pictures from Tebex?')) return '';
    await api('/api/admin/products', { id: product.id, description: null, images: [] });
    setParts(readBoxes(product.tebexDescription ?? '')); setImages([]);
    return 'This product uses the Tebex version again.';
  });

  return (
    <div className="space-y-6 max-w-3xl">
      <button onClick={onClose} className="flex items-center gap-1.5 text-sm text-neutral-400 hover:text-white"><ArrowLeft className="w-4 h-4" /> All products</button>
      <Card title={product.name} action={<a href={`/product/${product.id}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-sm text-blue-400 hover:text-blue-300"><ExternalLink className="w-4 h-4" /> Open page</a>}>
        <div className="space-y-6">
          <div className="flex items-center justify-between gap-4 flex-wrap rounded-xl bg-neutral-800/50 px-4 py-3 text-sm">
            <span><span className="text-white font-semibold">{money(product.price, product.currency)}</span><span className="text-neutral-400 ml-3">Tebex charges the customer, so the price is changed there.</span></span>
            <a href={TEBEX} target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:text-blue-300">Change price in Tebex</a>
          </div>
          <div>
            <p className="text-sm font-medium text-neutral-300 mb-1.5">Pictures</p>
            <div className="flex flex-wrap gap-3">
              {images.map((url, i) => (
                <div key={url} className="relative">
                  <img src={url} alt={`Picture ${i + 1}`} className="w-32 h-20 object-cover rounded-lg bg-neutral-800" />
                  <button aria-label={`Remove picture ${i + 1}`} onClick={() => setImages(l => l.filter(x => x !== url))} className="absolute -top-2 -right-2 p-1 rounded-full bg-neutral-700 text-white hover:bg-red-600"><X className="w-3 h-3" /></button>
                  {i === 0 ? <span className="block text-xs text-neutral-400 mt-1">Main picture</span> : <button onClick={() => setImages(l => [url, ...l.filter(x => x !== url)])} className="block text-xs text-blue-400 hover:underline mt-1">Make main</button>}
                </div>
              ))}
              {images.length === 0 && product.tebexImage && <div><img src={product.tebexImage} alt="Current picture" className="w-32 h-20 object-cover rounded-lg bg-neutral-800" /><span className="block text-xs text-neutral-400 mt-1">From Tebex</span></div>}
              <button disabled={!!busy} onClick={() => picker.current?.click()} className="w-32 h-20 rounded-lg border-2 border-dashed border-neutral-700 hover:border-neutral-500 flex flex-col items-center justify-center gap-1 text-xs text-neutral-400 disabled:opacity-50"><ImagePlus className="w-4 h-4" />{busy === 'upload' ? 'Uploading…' : 'Add pictures'}</button>
              <input ref={picker} type="file" accept="image/*" multiple aria-label="Product pictures" className="hidden" onChange={e => { const f = [...(e.target.files ?? [])]; e.target.value = ''; if (f.length) add(f); }} />
            </div>
          </div>
          <div>
            <div className="flex items-end justify-between gap-3 flex-wrap mb-1.5">
              <label htmlFor="product-description" className="text-sm font-medium text-neutral-300">Description</label>
              {!autofill && <Button disabled={!!busy} onClick={() => setAutofill(true)}><Sparkles className="w-4 h-4" /> Autofill description</Button>}
            </div>
            {autofill && <Autofill product={product.name} current={parts.text} onFill={fill} onClose={() => setAutofill(false)} />}
            {before && !autofill && <div className="mb-3"><Notice kind="ok">Description filled in, not saved yet. Read it through, then press Save. <button type="button" className="underline hover:no-underline" onClick={() => { setParts(before); setBefore(null); }}>Undo</button></Notice></div>}
            <textarea id="product-description" className={`${inputClass} h-80 font-mono text-[13px] leading-relaxed`} value={parts.text} onChange={e => { const text = e.target.value; setParts(p => ({ ...p, text })); }} />
            <p className="text-xs text-neutral-500 mt-1.5">Markdown or HTML, the same as in Tebex.</p>
            {parts.text.trim() && <details className="mt-3 rounded-xl border border-neutral-800" open={!!before}>
              <summary className="cursor-pointer px-4 py-3 text-sm text-neutral-300">How it looks on the page</summary>
              <div className="px-4 pb-4 text-neutral-400 leading-relaxed text-sm prose prose-invert prose-sm max-w-none" dangerouslySetInnerHTML={{ __html: renderDescription(parts.text) }} />
            </details>}
          </div>
          <BoxEditor boxes={parts.boxes} onChange={boxes => setParts(p => ({ ...p, boxes }))} />
          {message && <Notice kind={message.kind}>{message.text}</Notice>}
          <div className="flex gap-3 flex-wrap">
            <Button kind="primary" busy={busy === 'save'} disabled={!!busy} onClick={save}>Save</Button>
            <Button busy={busy === 'reset'} disabled={!!busy} onClick={reset}>Use the Tebex version</Button>
          </div>
          <p className="text-xs text-neutral-500">Changes here show on flakedev.com. The Tebex checkout keeps its own version.</p>
        </div>
      </Card>
    </div>
  );
}

const COMMON = ['ox_lib', 'oxmysql', 'ox_inventory', 'ox_target', 'qb-target'];
const FRAMEWORKS = ['ESX', 'QBCore', 'Qbox'];

/** The bordered lists on the product page. Whatever is typed here is shown as it is, without the sentence filter. */
function BoxEditor({ boxes, onChange }: { boxes: Box[]; onChange: (boxes: Box[]) => void }) {
  const set = (i: number, change: Partial<Box>) => onChange(boxes.map((b, k) => (k === i ? { ...b, ...change } : b)));
  const taken = (title: string) => boxes.some(b => b.title.trim().toLowerCase() === title.toLowerCase());
  const newTitle = ['More info', 'More info 2', 'More info 3', 'More info 4'].find(t => !taken(t));
  const add = (title: string) => onChange([...boxes, { title, items: [] }]);
  return (
    <div>
      <p className="text-sm font-medium text-neutral-300">Boxes</p>
      <p className="text-xs text-neutral-500 mt-0.5 mb-3">Lists in a bordered box above the description, like Dependencies. Write one item per line. To link an item, put the address after it.</p>
      <div className="space-y-4">
        {boxes.map((box, i) => {
          const fixed = (BOX_TITLES as readonly string[]).includes(box.title);
          const picks = (box.title === 'Framework' ? FRAMEWORKS : box.title === 'Dependencies' || box.title === 'Requirements' ? COMMON : []).filter(x => !box.items.includes(x));
          const shown = { title: box.title, items: box.items.filter(x => x.trim()) };
          return (
            <div key={i} className="rounded-xl border border-neutral-800 p-4 grid md:grid-cols-2 gap-4">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  {fixed ? <span className="flex-1 text-sm font-semibold text-white">{box.title}</span>
                    : <input aria-label="Box title" maxLength={40} className={`${inputClass} flex-1`} value={box.title} onChange={e => set(i, { title: e.target.value })} />}
                  <button type="button" aria-label={`Remove ${box.title} box`} onClick={() => onChange(boxes.filter((_, k) => k !== i))} className="p-2 text-neutral-400 hover:text-red-400 transition"><Trash2 className="w-4 h-4" /></button>
                </div>
                <textarea aria-label={`${box.title} items`} rows={Math.max(3, box.items.length + 1)} className={`${inputClass} font-mono text-[13px] leading-relaxed`} value={box.items.join('\n')} onChange={e => set(i, { items: e.target.value ? e.target.value.split('\n') : [] })} />
                {picks.length > 0 && <div className="flex flex-wrap gap-2 mt-2">{picks.map(x => <button type="button" key={x} onClick={() => set(i, { items: [...box.items.filter(y => y.trim()), x] })} className="flex items-center gap-1 text-xs px-2 py-1 rounded-md bg-neutral-800 text-neutral-300 hover:text-white hover:bg-neutral-700 transition"><Plus className="w-3 h-3" />{x}</button>)}</div>}
              </div>
              <div>
                <p className="text-xs text-neutral-500 mb-2">On the page</p>
                {shown.items.length > 0 && shown.title.trim() ? <InfoBox box={shown} /> : <p className="text-xs text-neutral-500">Nothing shows until the box has a title and an item.</p>}
              </div>
            </div>
          );
        })}
      </div>
      <div className="flex flex-wrap gap-2 mt-3">
        {BOX_TITLES.filter(t => !taken(t)).map(t => <Button key={t} onClick={() => add(t)}><Plus className="w-4 h-4" /> {t}</Button>)}
        {newTitle && <Button onClick={() => add(newTitle)}><Plus className="w-4 h-4" /> Your own title</Button>}
      </div>
    </div>
  );
}
