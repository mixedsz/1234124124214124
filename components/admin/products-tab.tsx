'use client';

import { useRef, useState } from 'react';
import { ArrowLeft, ExternalLink, ImagePlus, Pencil, X } from 'lucide-react';
import { api, Button, Card, Field, inputClass, Loading, money, Notice, useLoad } from './ui';
import type { OverviewData } from './store-tabs';
import { readDescription } from '@/lib/seo';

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
  const [text, setText] = useState(product.edit?.description ?? product.tebexDescription ?? '');
  const [images, setImages] = useState(product.edit?.images ?? []);
  const [busy, setBusy] = useState('');
  const [message, setMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const picker = useRef<HTMLInputElement>(null);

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
    await api('/api/admin/products', { id: product.id, description: text === (product.tebexDescription ?? '') ? null : text, images });
    return 'Saved and checked. Open the page to see it.';
  });
  const reset = () => run('reset', async () => {
    if (!window.confirm('Go back to the description and pictures from Tebex?')) return '';
    await api('/api/admin/products', { id: product.id, description: null, images: [] });
    setText(product.tebexDescription ?? ''); setImages([]);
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
          <Field label="Description" hint="Markdown or HTML, the same as in Tebex.">
            <textarea className={`${inputClass} h-80 font-mono text-[13px] leading-relaxed`} value={text} onChange={e => setText(e.target.value)} />
          </Field>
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
