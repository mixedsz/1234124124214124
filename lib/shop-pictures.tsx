import 'server-only';
import { createElement } from 'react';
import { readFile } from 'fs/promises';
import { join } from 'path';
import { ImageResponse } from 'next/og';
import { ICONS, type IconName } from '@/lib/shop-icons';

// The pictures in the Discord scripts channel, drawn from the live store.

export interface PictureItem { name: string; price: string; icon: IconName; isNew: boolean; sale: boolean; free: boolean }
export interface PictureGroup { title: string; count: string; items: PictureItem[] }

const W = 1080;
const PAD = 30, GAP = 14, ROW = 82, HEAD = 104, HINT = 70, TIP = 42;
const TIP_X = 190; // the middle of the menu's text, which Discord always puts on the left
const COL = (W - PAD * 2 - GAP) / 2;

async function readAssets() {
  // Written out in full, so Vercel sees which files to include
  const [wide, semi, medium, sky, logo] = await Promise.all([
    readFile(join(process.cwd(), 'assets/shop/Archivo-Wide.woff')),
    readFile(join(process.cwd(), 'assets/shop/Archivo-SemiBold.woff')),
    readFile(join(process.cwd(), 'assets/shop/Archivo-Medium.woff')),
    readFile(join(process.cwd(), 'assets/shop/skyline.jpg')),
    readFile(join(process.cwd(), 'assets/shop/logo.png')),
  ]);
  return {
    fonts: [
      { name: 'Wide', data: wide, weight: 800 as const },
      { name: 'Archivo', data: semi, weight: 600 as const },
      { name: 'Archivo', data: medium, weight: 500 as const },
    ],
    sky: `data:image/jpeg;base64,${sky.toString('base64')}`,
    logo: `data:image/png;base64,${logo.toString('base64')}`,
  };
}
let assets: ReturnType<typeof readAssets> | null = null;
const loadAssets = () => (assets ??= readAssets().catch(err => { assets = null; throw err; }));

const Icon = ({ name, size }: { name: IconName; size: number }) => createElement('svg', {
  width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: '#ffffff', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round',
}, ICONS[name].map((d, i) => createElement('path', { key: i, d })));

async function draw(element: React.ReactElement, width: number, height: number, fonts?: Awaited<ReturnType<typeof readAssets>>['fonts']) {
  return Buffer.from(await new ImageResponse(element, { width, height, ...(fonts && { fonts }) }).arrayBuffer());
}

export async function drawBanner(): Promise<Buffer> {
  const { fonts, sky, logo } = await loadAssets();
  return draw(
    <div style={{ width: W, height: 450, display: 'flex', position: 'relative', fontFamily: 'Archivo', color: '#fff' }}>
      <img src={sky} width={W} height={450} style={{ position: 'absolute', left: 0, top: 0 }} />
      <div style={{ position: 'absolute', left: 0, top: 0, width: W, height: 450, display: 'flex', backgroundImage: 'radial-gradient(ellipse 58% 78% at 50% 50%, rgba(3,9,30,0.86) 0%, rgba(3,9,30,0.6) 45%, rgba(3,9,30,0) 100%)' }} />
      <div style={{ width: W, height: 450, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
        <img src={logo} width={88} height={65} />
        <div style={{ display: 'flex', fontFamily: 'Wide', fontWeight: 800, fontSize: 88, lineHeight: 1, letterSpacing: -2, marginTop: 24 }}>Every script</div>
        <div style={{ display: 'flex', fontFamily: 'Wide', fontWeight: 800, fontSize: 88, lineHeight: 1, letterSpacing: -2, color: '#9cc2ff', marginTop: 2 }}>in one place</div>
        <div style={{ display: 'flex', fontWeight: 500, fontSize: 28, color: '#dbe6fb', marginTop: 28 }}>QBCore, Qbox and ESX. Instant delivery. Free updates forever.</div>
      </div>
    </div>, W, 450, fonts);
}

/** Roughly how wide a name is per pixel of font size, so long names get smaller instead of running into the price. */
const widthOf = (text: string) => [...text].reduce((n, c) => n + (/[il.,'|!]/.test(c) ? 0.28 : /[frtj ()\-/]/.test(c) ? 0.38 : /[MW&%@…]/.test(c) ? 0.92 : /[A-Z+]/.test(c) ? 0.68 : 0.57), 0);

function Row({ item, wide }: { item: PictureItem; wide: boolean }) {
  const width = wide ? COL * 2 + GAP : COL;
  const badge = item.sale ? 'SALE' : item.isNew ? 'NEW' : '';
  const room = width - 14 - 54 - 16 - (badge ? 86 : 10) - widthOf(item.price) * 29 - 22;
  const size = Math.max(20, Math.min(29, Math.floor(room / widthOf(item.name))));
  return (
    <div style={{ width, height: ROW, display: 'flex', alignItems: 'center', padding: '0 22px 0 14px', borderRadius: 14, backgroundColor: 'rgba(37,71,160,0.34)', border: badge ? '2px solid #5b8dff' : '2px solid rgba(110,150,255,0.2)' }}>
      <div style={{ width: 54, height: 54, borderRadius: 11, display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#1f57f5', flexShrink: 0 }}><Icon name={item.icon} size={32} /></div>
      <div style={{ display: 'flex', marginLeft: 16, fontWeight: 600, fontSize: size, color: '#fff', whiteSpace: 'nowrap' }}>{item.name}</div>
      {badge && <div style={{ display: 'flex', marginLeft: 12, padding: '4px 9px', borderRadius: 7, fontWeight: 600, fontSize: 19, backgroundColor: item.sale ? '#ffc53d' : '#16c65a', color: '#04130a', flexShrink: 0 }}>{badge}</div>}
      <div style={{ display: 'flex', marginLeft: 'auto', paddingLeft: 10, fontWeight: 600, fontSize: 29, color: item.free ? '#4ade80' : '#a9c8ff', flexShrink: 0 }}>{item.price}</div>
    </div>
  );
}

export async function drawGroup({ title, count, items }: PictureGroup): Promise<Buffer> {
  const { fonts, sky } = await loadAssets();
  const rows = Math.ceil(items.length / 2);
  const body = HEAD + rows * ROW + (rows - 1) * GAP + 22 + HINT;
  const height = body + TIP;
  return draw(
    <div style={{ width: W, height, display: 'flex', position: 'relative' }}>
    <div style={{ width: W, height: body, display: 'flex', flexDirection: 'column', position: 'relative', overflow: 'hidden', borderRadius: 16, padding: `0 ${PAD}px`, fontFamily: 'Archivo', backgroundColor: '#050f2b', backgroundImage: 'linear-gradient(155deg, #050d26 0%, #0a1d52 100%)' }}>
      <img src={sky} width={Math.round(body * 2.4)} height={body} style={{ position: 'absolute', right: 0, top: 0, opacity: 0.16 }} />
      <div style={{ height: HEAD, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', fontFamily: 'Wide', fontWeight: 800, fontSize: 46, letterSpacing: -1, color: '#fff' }}>{title}</div>
        <div style={{ display: 'flex', fontWeight: 500, fontSize: 27, color: '#8fb4ff' }}>{count}</div>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: GAP }}>
        {items.map((item, i) => <Row key={i} item={item} wide={items.length % 2 === 1 && i === items.length - 1} />)}
      </div>
      {/* The rows look like buttons, so say where to click. It is still there when someone opens the picture */}
      <div style={{ position: 'absolute', left: 0, bottom: 0, width: W, height: HINT, display: 'flex', alignItems: 'center', padding: `0 ${PAD}px`, backgroundColor: '#1f57f5', fontWeight: 600, fontSize: 32, color: '#fff' }}>
        Click this menu to view or buy
      </div>
    </div>
      {/* See-through around the tip, so it reaches out of the picture towards the menu */}
      <svg width={110} height={TIP + 2} viewBox={`0 0 110 ${TIP + 2}`} style={{ position: 'absolute', left: TIP_X - 55, top: body - 2 }}>
        <path d={`M0 0H110L61 ${TIP - 2}Q55 ${TIP + 4} 49 ${TIP - 2}Z`} fill="#1f57f5" />
      </svg>
    </div>, W, height, fonts);
}

/** A white line icon on nothing, for the buttons. */
export const drawIcon = (name: IconName) => draw(<div style={{ width: 96, height: 96, display: 'flex' }}><Icon name={name} size={96} /></div>, 96, 96);
