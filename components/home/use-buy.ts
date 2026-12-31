'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useBasket } from '@/contexts/basket-context';
import { getAuthUrl } from '@/lib/tebex';

interface Item { id: number; simple: boolean }
/** Puts products in the cart from the homepage. Same steps as the product page: log in with FiveM first, then add. */
export function useBuy() {
  const { basket, isAuthenticated, addItem } = useBasket();
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const buy = async (key: string, items: Item[]) => {
    const [first] = items;
    if (busy) return;
    // Anything that asks for more, such as a Discord account, is handled on its own page
    if (items.some(i => !i.simple)) return router.push(`/product/${first.id}`);
    setBusy(key);
    try {
      if (!isAuthenticated) {
        if (!basket) throw new Error('no basket');
        const alone = items.length === 1;
        const url = await getAuthUrl(basket.ident, alone ? `${window.location.origin}/product/${first.id}` : `${window.location.origin}/`);
        if (!url) throw new Error('no login page');
        if (alone) { localStorage.setItem('tebex_fivem_auth_pending', '1'); localStorage.setItem('tebex_pending_add_pkg', String(first.id)); }
        window.location.assign(url);
        return;
      }
      const inCart = new Set(basket?.packages?.map(p => p.id));
      for (const i of items) if (!inCart.has(i.id)) await addItem(i.id);
      setDone(key);
      setTimeout(() => setDone(d => (d === key ? null : d)), 6000);
    } catch { router.push(`/product/${first.id}`); }
    setBusy(null);
  };
  return { buy, busy, done };
}
