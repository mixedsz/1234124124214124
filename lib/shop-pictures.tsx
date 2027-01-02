import 'server-only';
import { createElement } from 'react';
import { readFile } from 'fs/promises';
import { join } from 'path';
import { ImageResponse } from 'next/og';
import { ICONS, type IconName } from '@/lib/shop-icons';
import type { PostKey } from '@/lib/shop-list';

// The pictures in the Discord scripts channel, drawn from the live store.

export interface PictureItem { name: string; price: string; icon: IconName; isNew: boolean; sale: boolean; free: boolean }
export interface PictureGroup { title: string; count: string; items: PictureItem[]; hint?: string }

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

const Icon = ({ name, size, color = '#ffffff' }: { name: IconName; size: number; color?: string }) => createElement('svg', {
  width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: color, strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round',
}, ICONS[name].map((d, i) => createElement('path', { key: i, d })));

async function draw(element: React.ReactElement, width: number, height: number, fonts?: Awaited<ReturnType<typeof readAssets>>['fonts']) {
  return Buffer.from(await new ImageResponse(element, { width, height, ...(fonts && { fonts }) }).arrayBuffer());
}

const BANNERS: Record<PostKey, [string, string, string]> = {
  scripts: ['Every script', 'in one place', 'QBCore, Qbox and ESX. Instant delivery. Free updates forever.'],
  mlos: ['Every MLO', 'in one place', 'Maps and interiors for your FiveM server. Instant delivery.'],
  free: ['Free scripts', 'for your server', 'QBCore, Qbox and ESX. Nothing to pay.'],
};

export async function drawBanner(post: PostKey = 'scripts'): Promise<Buffer> {
  const [first, second, small] = BANNERS[post];
  const { fonts, sky, logo } = await loadAssets();
  return draw(
    <div style={{ width: W, height: 450, display: 'flex', position: 'relative', fontFamily: 'Archivo', color: '#fff' }}>
      <img src={sky} width={W} height={450} style={{ position: 'absolute', left: 0, top: 0 }} />
      <div style={{ position: 'absolute', left: 0, top: 0, width: W, height: 450, display: 'flex', backgroundImage: 'radial-gradient(ellipse 58% 78% at 50% 50%, rgba(3,9,30,0.86) 0%, rgba(3,9,30,0.6) 45%, rgba(3,9,30,0) 100%)' }} />
      <div style={{ width: W, height: 450, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
        <img src={logo} width={88} height={65} />
        <div style={{ display: 'flex', fontFamily: 'Wide', fontWeight: 800, fontSize: 88, lineHeight: 1, letterSpacing: -2, marginTop: 24 }}>{first}</div>
        <div style={{ display: 'flex', fontFamily: 'Wide', fontWeight: 800, fontSize: 88, lineHeight: 1, letterSpacing: -2, color: '#9cc2ff', marginTop: 2 }}>{second}</div>
        <div style={{ display: 'flex', fontWeight: 500, fontSize: 28, color: '#dbe6fb', marginTop: 28 }}>{small}</div>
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

export async function drawGroup({ title, count, items, hint = 'Click this menu to view or buy' }: PictureGroup): Promise<Buffer> {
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
        {hint}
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

export interface LaunchPicture { look: number; headline: string; name: string; icon: IconName; color: string; price: string; before: string; video: boolean; photo?: string | null; map?: (w: number, h: number, x: number, width: number, shape: string) => Promise<string | null> }

/** The picture on top of a launch post. Three designs, and a fourth for updates. */
export async function drawLaunch(p: LaunchPicture): Promise<Buffer> {
  const { fonts, sky, logo } = await loadAssets();
  const w = 1200, h = 560, bar = 92, top = h - bar;
  const flip = p.look === 1; // the color fills the picture and the panel is dark
  const wide = { fontFamily: 'Wide', fontWeight: 800 as const, letterSpacing: -2 };
  // The name gets as big as fits on two lines beside the panel
  const words = p.name.split(' ');
  const size = Math.min(104, ...words.map(x => 700 / (widthOf(x) * 1.22)));
  const lines = (s: number) => words.reduce((l: string[], x) => { const last = l[l.length - 1]; const next = last ? `${last} ${x}` : x; if (last !== undefined && widthOf(next) * 1.22 * s <= 700) l[l.length - 1] = next; else l.push(x); return l; }, []);
  let fit = Math.floor(size);
  while (fit > 44 && lines(fit).length > 2) fit -= 2;
  const shape = `M880 0H${w}V${top}H720Z`;
  // An MLO shows where it stands instead of an icon
  const map = p.map && await p.map(w, top, 800, 400, shape);
  const panel = map || `data:image/svg+xml;base64,${Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${top}"><path d="${shape}" fill="${flip ? '#0a0e1a' : p.color}"/></svg>`).toString('base64')}`;
  const Step = ({ icon, text }: { icon: IconName; text: string }) => (
    <div style={{ display: 'flex', alignItems: 'center' }}><Icon name={icon} size={42} color="#1f57f5" /><div style={{ display: 'flex', marginLeft: 16, fontWeight: 600, fontSize: 34, color: '#0a0e1a' }}>{text}</div></div>
  );
  return draw(
    <div style={{ width: w, height: h, display: 'flex', position: 'relative', fontFamily: 'Archivo', color: '#fff', backgroundColor: flip ? p.color : '#0a0e1a' }}>
      {p.photo && <img src={p.photo} width={880} height={top} style={{ position: 'absolute', left: 0, top: 0, objectFit: 'cover' }} />}
      {p.photo && <div style={{ position: 'absolute', left: 0, top: 0, width: 880, height: top, display: 'flex', backgroundImage: 'linear-gradient(90deg, rgba(6,10,22,0.86) 0%, rgba(6,10,22,0.66) 60%, rgba(6,10,22,0.3) 100%)' }} />}
      {p.look === 2 && !p.photo && <img src={sky} width={w} height={500} style={{ position: 'absolute', left: 0, top: 0, opacity: 0.75 }} />}
      <img src={panel} width={w} height={top} style={{ position: 'absolute', left: 0, top: 0 }} />
      {!map && <div style={{ position: 'absolute', left: 835, top: 80, display: 'flex' }}><Icon name={p.icon} size={310} /></div>}
      <div style={{ position: 'absolute', left: 60, top: 0, width: 760, height: top, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', height: 60, padding: '0 22px 0 16px', borderRadius: 10, backgroundColor: '#fff', color: '#0a0e1a', fontWeight: 600, fontSize: 32 }}>
            <img src={logo} width={49} height={36} style={{ marginRight: 14 }} />{p.headline}
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', marginTop: 26 }}>
          {lines(fit).map((l, i) => <div key={i} style={{ ...wide, display: 'flex', fontSize: fit, lineHeight: 1.02, whiteSpace: 'nowrap' }}>{l}</div>)}
        </div>
        {p.price && (
          <div style={{ display: 'flex', alignItems: 'baseline', marginTop: 24 }}>
            <div style={{ ...wide, display: 'flex', fontSize: 56 }}>{p.price}</div>
            {p.before && <div style={{ display: 'flex', marginLeft: 18, fontWeight: 500, fontSize: 36, textDecoration: 'line-through', color: 'rgba(255,255,255,0.65)' }}>{p.before}</div>}
          </div>
        )}
      </div>
      <div style={{ position: 'absolute', left: 0, top, width: w, height: bar, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 60px', backgroundColor: '#fff' }}>
        {!p.price && p.video && <Step icon="player-play" text="Watch the video below" />}
        <Step icon="shopping-cart" text={!p.price ? 'Free for everyone who owns it' : p.price === 'Free' ? 'Read below to get it free' : 'Read below to purchase'} />
        {p.price ? (
          <svg width={50} height={50} viewBox="0 0 24 24" fill="none" stroke="#1f57f5" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M12 5v14" /><path d="M18 13l-6 6" /><path d="M6 13l6 6" /></svg>
        ) : !p.video && <div style={{ display: 'flex', fontWeight: 600, fontSize: 32, color: '#0a0e1a' }}>flakedev.com</div>}
      </div>
    </div>, w, h, fonts);
}

export interface DropPicture { name: string; line: string; icon: IconName; color: string; price: string; photo: string | null }

/** Two or three scripts under each other, each fading into its own gameplay. */
export async function drawDrop(title: string, items: DropPicture[]): Promise<Buffer> {
  const { fonts, logo } = await loadAssets();
  const w = 1200, gap = 8, head = 116, row = items.length === 2 ? 264 : 212, h = head + items.length * (row + gap), dark = '#0a0e1a';
  const size = Math.min(items.length === 2 ? 62 : 54, ...items.map(i => 640 / (widthOf(i.name) * 1.24)));
  const pw = 820, ph = Math.round(pw * 9 / 16);
  return draw(
    <div style={{ width: w, height: h, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', fontFamily: 'Archivo', color: '#fff', backgroundColor: '#fff' }}>
      <div style={{ width: w, height: head, display: 'flex', alignItems: 'center', padding: '0 44px', backgroundColor: '#1f5cff' }}>
        <div style={{ width: 84, height: 68, borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff' }}><img src={logo} width={60} height={44} /></div>
        <div style={{ display: 'flex', marginLeft: 24, fontFamily: 'Wide', fontWeight: 800, letterSpacing: -1.5, fontSize: 56 }}>{title}</div>
        <div style={{ display: 'flex', marginLeft: 'auto', fontWeight: 600, fontSize: 36 }}>Out now</div>
      </div>
      {items.map((x, i) => (
        <div key={i} style={{ width: w, height: row, display: 'flex', position: 'relative', overflow: 'hidden', backgroundColor: dark }}>
          {x.photo
            ? <img src={x.photo} width={pw} height={ph} style={{ position: 'absolute', left: w - pw, top: -Math.round((ph - row) * 0.38), objectFit: 'cover' }} />
            : <div style={{ position: 'absolute', left: w - 460, top: 0, width: 460, height: row, display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: x.color }}><Icon name={x.icon} size={150} /></div>}
          {x.photo && <div style={{ position: 'absolute', left: 0, top: 0, width: w, height: row, display: 'flex', backgroundImage: `linear-gradient(90deg, ${dark} 0%, ${dark} 36%, rgba(10,14,26,0) 76%)` }} />}
          <div style={{ position: 'absolute', left: 44, top: 0, height: row, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            <div style={{ display: 'flex', fontFamily: 'Wide', fontWeight: 800, letterSpacing: -1.5, fontSize: size, lineHeight: 1.05, whiteSpace: 'nowrap' }}>{x.name}</div>
            {x.line && <div style={{ display: 'flex', marginTop: 10, fontWeight: 500, fontSize: 30, color: '#c9d3e8', whiteSpace: 'nowrap' }}>{x.line}</div>}
            <div style={{ display: 'flex', marginTop: 12, fontFamily: 'Wide', fontWeight: 800, fontSize: 40 }}>{x.price}</div>
          </div>
        </div>
      ))}
    </div>, w, h, fonts);
}

export interface GiveawayPicture { top: string; name: string; line: string; icon: IconName; photo: { src: string; zoom: number } | null; dim: boolean }

/** The banner of a weekly giveaway: the words on the left, the product on the right. */
export async function drawGiveaway(p: GiveawayPicture): Promise<Buffer> {
  const { fonts, logo } = await loadAssets();
  const w = 1200, h = 480, dark = '#0a1020', room = 480;
  const words = p.name.split(' ');
  const lines = (s: number) => words.reduce((l: string[], x) => { const last = l[l.length - 1]; const next = last ? `${last} ${x}` : x; if (last !== undefined && widthOf(next) * 1.22 * s <= room) l[l.length - 1] = next; else l.push(x); return l; }, []);
  let size = Math.floor(Math.min(60, ...words.map(x => room / (widthOf(x) * 1.22))));
  while (size > 38 && lines(size).length > 2) size -= 2;
  const panel = `data:image/svg+xml;base64,${Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><path d="M0 0H655L535 ${h}H0Z" fill="#1f5cff"/><path d="M0 0H643L523 ${h}H0Z" fill="${dark}"/></svg>`).toString('base64')}`;
  return draw(
    <div style={{ width: w, height: h, display: 'flex', position: 'relative', fontFamily: 'Archivo', color: '#fff', backgroundColor: p.photo ? dark : '#17306f' }}>
      {p.photo
        ? <img src={p.photo.src} width={Math.round(853 * p.photo.zoom)} height={Math.round(h * p.photo.zoom)} style={{ position: 'absolute', left: Math.round(w - 387 - 853 * p.photo.zoom / 2), top: Math.round(h * (1 - p.photo.zoom) / 2), objectFit: 'cover' }} />
        : <div style={{ position: 'absolute', left: 770, top: 95, display: 'flex' }}><Icon name={p.icon} size={290} /></div>}
      {p.dim && <div style={{ position: 'absolute', left: 0, top: 0, width: w, height: h, display: 'flex', backgroundColor: 'rgba(10,16,32,0.66)' }} />}
      <img src={panel} width={w} height={h} style={{ position: 'absolute', left: 0, top: 0 }} />
      <div style={{ position: 'absolute', left: 54, top: 0, height: h, width: 560, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', marginBottom: 32 }}>
          <img src={logo} width={49} height={36} /><div style={{ display: 'flex', marginLeft: 14, fontWeight: 600, fontSize: 24, letterSpacing: 3 }}>FLAKE DEVELOPMENT</div>
        </div>
        <div style={{ display: 'flex', fontWeight: 500, fontSize: 28, color: '#8fb2ff', marginBottom: 10 }}>{p.top}</div>
        {lines(size).map((l, i) => <div key={i} style={{ display: 'flex', fontFamily: 'Wide', fontWeight: 800, letterSpacing: -1.5, fontSize: size, lineHeight: 1.06, whiteSpace: 'nowrap' }}>{l}</div>)}
        <div style={{ display: 'flex', fontWeight: 500, fontSize: 27, color: '#cfdaf3', marginTop: 18 }}>{p.line}</div>
      </div>
    </div>, w, h, fonts);
}
