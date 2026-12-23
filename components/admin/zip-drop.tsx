'use client';

import { useRef, useState } from 'react';
import { Upload } from 'lucide-react';
import { scanZip, type ScriptScan } from '@/lib/docs/scan';

/** Opens a script zip in the browser and hands over what was found in it. The zip is never uploaded. */
export function ZipDrop({ disabled, again, onScan, onError }: { disabled?: boolean; again: boolean; onScan: (scan: ScriptScan) => void; onError: (message: string) => void }) {
  const [drag, setDrag] = useState(false);
  const [reading, setReading] = useState(false);
  const picker = useRef<HTMLInputElement>(null);

  const open = async (file?: File) => {
    if (!file || disabled) return;
    if (!/\.zip$/i.test(file.name)) { onError('Upload your script as a .zip file.'); return; }
    setReading(true);
    try { onScan(scanZip(new Uint8Array(await file.arrayBuffer()), file.name)); }
    catch (e) { onError((e as { code?: number }).code !== undefined ? 'That zip file could not be opened. Zip the script again and retry.' : (e as Error).message); }
    setReading(false);
  };

  return (
    <>
      <button type="button" disabled={disabled || reading} onClick={() => picker.current?.click()}
        onDragOver={e => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={e => { e.preventDefault(); setDrag(false); open(e.dataTransfer.files[0]); }}
        className={`w-full rounded-xl border-2 border-dashed px-6 ${again ? 'py-5' : 'py-10'} text-center transition disabled:opacity-50 ${drag ? 'border-blue-500 bg-blue-500/5' : 'border-neutral-700 hover:border-neutral-500'}`}>
        <Upload className="w-6 h-6 text-blue-400 mx-auto mb-3" />
        <span className="block text-sm text-white font-medium">{reading ? 'Reading the files…' : again ? 'Choose a different zip' : 'Drop your script zip here, or click to choose it'}</span>
        <span className="block text-xs text-neutral-500 mt-1.5">Use your original version, not the escrow-protected one. The zip stays on your computer.</span>
      </button>
      <input ref={picker} type="file" accept=".zip" aria-label="Script zip" className="hidden" onChange={e => { open(e.target.files?.[0]); e.target.value = ''; }} />
    </>
  );
}
