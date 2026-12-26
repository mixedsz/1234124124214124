'use client';

import { createContext, useContext, useEffect, useState, useCallback, ReactNode } from 'react';
import { TebexBasket, createBasket, getBasket, addToBasket, removeFromBasket } from '@/lib/tebex';
import { hasVenym, KEY_PAGE } from '@/app/venym/bought';

const BASKET_STORAGE_KEY = 'tebex_basket_ident';

interface BasketContextType {
  basket: TebexBasket | null;
  loading: boolean;
  error: Error | null;
  username: string | null;
  isAuthenticated: boolean;
  itemCount: number;
  addItem: (packageId: number, quantity?: number, variableData?: Record<string, string>) => Promise<TebexBasket | undefined>;
  removeItem: (packageId: number) => Promise<TebexBasket | null | undefined>;
  refreshBasket: () => Promise<TebexBasket | null>;
  getBasketIdent: () => string | null;
}

const BasketContext = createContext<BasketContextType | null>(null);

export function BasketProvider({ children }: { children: ReactNode }) {
  const [basket, setBasket] = useState<TebexBasket | null>(null);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false); // Separate state for add operations
  const [error, setError] = useState<Error | null>(null);

  // Helper to create basket with proper URLs
  const createNewBasket = async () => {
    const returnUrl = typeof window !== 'undefined' ? `${window.location.origin}/cart` : '';
    const completeUrl = typeof window !== 'undefined' ? `${window.location.origin}/checkout-complete` : '';
    return await createBasket(returnUrl, completeUrl);
  };

  const refreshBasket = useCallback(async () => {
    const storedIdent = localStorage.getItem(BASKET_STORAGE_KEY);
    if (!storedIdent) return null;
    
    try {
      const updated = await getBasket(storedIdent);
      if (updated) {
        setBasket(updated);
        return updated;
      }
    } catch (err) {
      console.error('[BasketProvider] Error refreshing basket:', err);
    }
    return null;
  }, []);

  // Initialize basket
  useEffect(() => {
    const initBasket = async () => {
      try {
        setLoading(true);
        const storedIdent = localStorage.getItem(BASKET_STORAGE_KEY);

        if (storedIdent) {
          // Try to fetch existing basket
          const existingBasket = await getBasket(storedIdent);
          
          if (existingBasket && !existingBasket.complete) {
            setBasket(existingBasket);
          } else {
            // Basket completed, expired, or not found (404) - create new one
            // Back from Tebex with a paid Venym license: show the key
            if (existingBasket?.complete && window.location.pathname === '/checkout-complete' && hasVenym(existingBasket)) return window.location.replace(`${KEY_PAGE}?paid=1`);
            localStorage.removeItem(BASKET_STORAGE_KEY);
            const newBasket = await createNewBasket();
            if (newBasket) {
              setBasket(newBasket);
              localStorage.setItem(BASKET_STORAGE_KEY, newBasket.ident);
            }
          }
        } else {
          // Create new basket
          const newBasket = await createNewBasket();
          if (newBasket) {
            setBasket(newBasket);
            localStorage.setItem(BASKET_STORAGE_KEY, newBasket.ident);
          }
        }
      } catch (err) {
        console.error('[BasketProvider] Error initializing basket:', err);
        setError(err instanceof Error ? err : new Error('Failed to initialize basket'));
      } finally {
        setLoading(false);
      }
    };

    initBasket();
  }, []);

  const addItem = async (packageId: number, quantity: number = 1, variableData?: Record<string, string>) => {
    if (!basket) throw new Error('Basket not initialized');

    const attemptAdd = async (vars?: Record<string, string>) => {
      await addToBasket(basket.ident, packageId, quantity, vars);
      const fresh = await getBasket(basket.ident);
      if (fresh) {
        setBasket(fresh);
        return fresh;
      }
      return null;
    };

    try {
      setAdding(true);

      // First attempt without username_id (works for most package types).
      try {
        return await attemptAdd(variableData);
      } catch (firstErr) {
        const detail = (
          (firstErr as Error & { tebexDetail?: { body?: { detail?: string } } })
            .tebexDetail?.body?.detail ?? (firstErr instanceof Error ? firstErr.message : '')
        ).toLowerCase();

        // "One of the options provided is invalid" on game server command packages
        // means username_id is required. Discord is handled via Tebex ident (server-side).
        if (detail.includes('options provided is invalid') && basket.username_id) {
          console.log('[BasketProvider] Retrying with username_id for game server command package');
          return await attemptAdd({ ...variableData, username_id: String(basket.username_id) });
        }

        throw firstErr;
      }
    } catch (err) {
      console.error('[BasketProvider] Error adding item:', err);
      throw err;
    } finally {
      setAdding(false);
    }
  };

  const removeItem = async (packageId: number) => {
    if (!basket) throw new Error('Basket not initialized');

    try {
      setLoading(true);
      await removeFromBasket(basket.ident, packageId);
      // Re-fetch via GET to preserve auth state
      const fresh = await getBasket(basket.ident);
      if (fresh) {
        setBasket(fresh);
        return fresh;
      }
      return null;
    } catch (err) {
      console.error('[BasketProvider] Error removing item:', err);
      setError(err instanceof Error ? err : new Error('Failed to remove item'));
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const getBasketIdent = () => {
    return basket?.ident || localStorage.getItem(BASKET_STORAGE_KEY) || null;
  };

  const itemCount = basket?.packages?.length || 0;
  const username = basket?.username || null;
  // Derive isAuthenticated from basket data - no separate state needed
  const isAuthenticated = !!(basket?.username && basket?.username_id);

  return (
    <BasketContext.Provider value={{
      basket,
      loading,
      error,
      username,
      isAuthenticated,
      itemCount,
      addItem,
      removeItem,
      refreshBasket,
      getBasketIdent,
    }}>
      {children}
    </BasketContext.Provider>
  );
}

export function useBasket() {
  const context = useContext(BasketContext);
  if (!context) {
    // Return default values when context is not available (SSR/outside provider)
    return {
      basket: null,
      loading: true,
      error: null,
      username: null,
      isAuthenticated: false,
      itemCount: 0,
      addItem: async (_id: number, _qty?: number, _vars?: Record<string, string>) => { throw new Error('Basket not initialized'); },
      removeItem: async () => { throw new Error('Basket not initialized'); },
      refreshBasket: async () => null,
      getBasketIdent: () => null,
    } as BasketContextType;
  }
  return context;
}
