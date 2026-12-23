'use client';

/** Shrinks a picture in the browser, so the site stays fast and storage stays small. */
export async function shrink(file: File): Promise<Blob> {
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

/** Puts a picture on the website and returns its address. */
export async function uploadPicture(file: File): Promise<string> {
  const res = await fetch('/api/admin/products/image', { method: 'POST', body: await shrink(file) }).catch(() => null);
  const data = await res?.json().catch(() => null);
  if (!res?.ok || !data?.url) throw new Error(data?.error ?? 'The picture could not be uploaded. Try again.');
  return data.url;
}

/** A picture as base64 WebP, small enough to send along with a request. */
export async function pictureData(file: File): Promise<string> {
  const bytes = new Uint8Array(await (await shrink(file)).arrayBuffer());
  let text = '';
  for (let i = 0; i < bytes.length; i += 8192) text += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(text);
}
