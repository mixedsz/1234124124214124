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

const Icon = ({ name, size, color = '#ffffff' }: { name: IconName; size: number; color?: string }) => createElement('svg', {
  width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: color, strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round',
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

export interface LaunchPicture { look: number; headline: string; name: string; icon: IconName; color: string; price: string; before: string; video: boolean }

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
  const panel = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${top}"><path d="M880 0H${w}V${top}H720Z" fill="${flip ? '#0a0e1a' : p.color}"/></svg>`;
  const Step = ({ icon, text }: { icon: IconName; text: string }) => (
    <div style={{ display: 'flex', alignItems: 'center' }}><Icon name={icon} size={42} color="#1f57f5" /><div style={{ display: 'flex', marginLeft: 16, fontWeight: 600, fontSize: 34, color: '#0a0e1a' }}>{text}</div></div>
  );
  return draw(
    <div style={{ width: w, height: h, display: 'flex', position: 'relative', fontFamily: 'Archivo', color: '#fff', backgroundColor: flip ? p.color : '#0a0e1a' }}>
      {p.look === 2 && <img src={sky} width={w} height={500} style={{ position: 'absolute', left: 0, top: 0, opacity: 0.75 }} />}
      <img src={`data:image/svg+xml;base64,${Buffer.from(panel).toString('base64')}`} width={w} height={top} style={{ position: 'absolute', left: 0, top: 0 }} />
      <div style={{ position: 'absolute', left: 835, top: 80, display: 'flex' }}><Icon name={p.icon} size={310} /></div>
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
        {p.video && <Step icon="player-play" text="Watch the video below" />}
        <Step icon="shopping-cart" text={!p.price ? 'Free for everyone who owns it' : p.price === 'Free' ? 'Get it free below' : 'Buy it below'} />
        {!p.video && <div style={{ display: 'flex', fontWeight: 600, fontSize: 32, color: '#0a0e1a' }}>flakedev.com</div>}
      </div>
    </div>, w, h, fonts);
}

export interface DropPicture { look: number; headline: string; video: boolean; items: { name: string; icon: IconName; color: string; price: string }[] }

/** The same, for two or three scripts next to each other. */
export async function drawDrop(p: DropPicture): Promise<Buffer> {
  const { fonts, sky, logo } = await loadAssets();
  const w = 1200, h = 560, bar = 92, top = h - bar, n = p.items.length, col = w / n, lean = 55, dark = '#0a0e1a';
  // Every other part has the script's color, so two of the same kind still look apart
  const filled = (i: number) => (p.look === 1 ? i % 2 === 0 : i % 2 === 1);
  const parts = p.items.map((x, i) => `<path d="M${i ? i * col + lean : 0} 0H${i === n - 1 ? w : (i + 1) * col + lean}L${i === n - 1 ? w : (i + 1) * col - lean} ${top}H${i ? i * col - lean : 0}Z" fill="${filled(i) ? x.color : dark}" fill-opacity="${p.look === 2 && !filled(i) ? 0 : 1}"/>`).join('');
  const back = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${top}">${parts}</svg>`;
  const room = col - 145;
  // One size for all of them: the biggest where every name fits on its lines
  const wrap = (name: string, s: number) => name.split(' ').reduce((l: string[], x) => { const last = l[l.length - 1]; const next = `${last} ${x}`; if (last !== undefined && widthOf(next) * 1.24 * s <= room) l[l.length - 1] = next; else l.push(x); return l; }, []);
  const fits = (s: number) => p.items.every(x => { const l = wrap(x.name, s); return l.length <= (n === 2 ? 2 : 3) && l.every(t => widthOf(t) * 1.24 * s <= room); });
  let size = n === 2 ? 66 : 46;
  while (size > 26 && !fits(size)) size -= 2;
  const Step = ({ icon, text }: { icon: IconName; text: string }) => (
    <div style={{ display: 'flex', alignItems: 'center' }}><Icon name={icon} size={42} color="#1f57f5" /><div style={{ display: 'flex', marginLeft: 16, fontWeight: 600, fontSize: 34, color: dark }}>{text}</div></div>
  );
  return draw(
    <div style={{ width: w, height: h, display: 'flex', position: 'relative', fontFamily: 'Archivo', color: '#fff', backgroundColor: dark }}>
      {p.look === 2 && <img src={sky} width={w} height={500} style={{ position: 'absolute', left: 0, top: 0, opacity: 0.75 }} />}
      <img src={`data:image/svg+xml;base64,${Buffer.from(back).toString('base64')}`} width={w} height={top} style={{ position: 'absolute', left: 0, top: 0 }} />
      {p.items.map((x, i) => (
        <div key={i} style={{ position: 'absolute', left: i * col + (i ? 72 : 56), top: 116, width: room + 20, height: top - 130, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <Icon name={x.icon} size={n === 2 ? 92 : 76} />
          <div style={{ display: 'flex', flexDirection: 'column', marginTop: 18 }}>
            {wrap(x.name, size).map((l, k) => <div key={k} style={{ display: 'flex', fontFamily: 'Wide', fontWeight: 800, letterSpacing: -1, fontSize: size, lineHeight: 1.04, whiteSpace: 'nowrap' }}>{l}</div>)}
          </div>
          {x.price && <div style={{ display: 'flex', fontFamily: 'Wide', fontWeight: 800, fontSize: n === 2 ? 46 : 38, marginTop: 12 }}>{x.price}</div>}
        </div>
      ))}
      <div style={{ position: 'absolute', left: 56, top: 38, display: 'flex', alignItems: 'center', height: 60, padding: '0 22px 0 16px', borderRadius: 10, backgroundColor: '#fff', color: dark, fontWeight: 600, fontSize: 32 }}>
        <img src={logo} width={49} height={36} style={{ marginRight: 14 }} />{p.headline}
      </div>
      <div style={{ position: 'absolute', left: 0, top, width: w, height: bar, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 60px', backgroundColor: '#fff' }}>
        {p.video && <Step icon="player-play" text={n > 1 ? 'Watch the videos below' : 'Watch the video below'} />}
        <Step icon="shopping-cart" text="Buy them below" />
        {!p.video && <div style={{ display: 'flex', fontWeight: 600, fontSize: 32, color: dark }}>flakedev.com</div>}
      </div>
    </div>, w, h, fonts);
}
