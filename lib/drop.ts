// The text for two or three scripts in one post. Shared by the bot and the admin panel, so both write the same.
export const MOST_SCRIPTS = 3;
export const LINE_MAX = 40; // the line under a name on the banner
export interface DropItem { name: string; page: string; price: string; mini: string; where?: string }

export interface Place { x: number; y: number; z: number; place: string }
export const coords = (s: Place) => `${s.x.toFixed(2)}, ${s.y.toFixed(2)}, ${s.z.toFixed(2)}`;
/** One short line with where an MLO stands. */
export const whereLine = (spots: Place[], most = 2) => spots.slice(0, most).map(s => `📍 ${s.place ? `${s.place} ` : ''}\`${coords(s)}\``).join('\n') + (spots.length > most ? `\n-# And ${spots.length - most} more ${spots.length === most + 1 ? 'location' : 'locations'}` : '');
/** "2 new scripts", "3 new MLOs", or both named when they are mixed. */
export function newCount(mlo: boolean[]): string {
  const m = mlo.filter(Boolean).length, s = mlo.length - m, some = (n: number, name: string) => `${n} ${name}${n === 1 ? '' : 's'}`;
  return !m ? `${s} new scripts` : !s ? `${m} new MLOs` : `New: ${some(s, 'script')}, ${some(m, 'MLO')}`;
}

export const dropText = (items: DropItem[]) => items.map(i => `### [${i.name}](${i.page}) ${i.price}\n${[i.mini, i.where].filter(Boolean).join('\n')}`.trim()).join('\n');
