// The hand-built script pages in app/docs, in the order they are shown. Pages published from the admin panel come after them.
export interface ScriptDoc { slug: string; name: string; product: number }
export const SCRIPT_DOCS: ScriptDoc[] = [
  { slug: 'smoking', name: 'Smoking & Vaping', product: 7412744 },
  { slug: 'shops', name: 'Shops', product: 7121054 },
  { slug: 'addiction', name: 'Addiction', product: 7454052 },
  { slug: 'flake_bodybag', name: 'Bodybag', product: 7089135 },
  { slug: 'flake_loading', name: 'Loading Screen', product: 7084570 },
  { slug: 'flake_physicaltherapy', name: 'Physical Therapy', product: 6855751 },
  { slug: 'flake_onehandweapon', name: 'One-Hand Weapons', product: 7451961 },
  { slug: 'flake_blackmarkets', name: 'Blackmarkets', product: 6855746 },
  { slug: 'flake_aiems', name: 'AI EMS', product: 7072839 },
  { slug: 'flake_scoreboard', name: 'Scoreboard', product: 7121057 },
  { slug: 'flake_wearables', name: 'Wearables', product: 6855783 },
];
/** Every script here is Flake's, so the name doesn't need to say it. */
export const docName = (title: string) => title.replace(/^flake('s)?\s+/i, '');
