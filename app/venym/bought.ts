// Remembers in the buyer's browser which basket has a Venym license in it, so the key can be shown after paying
export const BOUGHT = 'venym_bought';
export const KEY_PAGE = '/venym/key';

export function hasVenym(basket: { ident: string; packages?: { id: number }[] } | null): boolean {
  try {
    const b = JSON.parse(localStorage.getItem(BOUGHT) ?? '{}');
    return !!basket && b.basket === basket.ident && !!basket.packages?.some(p => b.ids?.includes(p.id));
  } catch { return false; }
}
