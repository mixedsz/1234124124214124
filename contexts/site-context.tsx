'use client';

import { createContext, useContext, type ReactNode } from 'react';

const SiteContext = createContext({ hasMap: false });

/** Facts about the website that the menu needs on every page. */
export const SiteProvider = ({ hasMap, children }: { hasMap: boolean; children: ReactNode }) => <SiteContext.Provider value={{ hasMap }}>{children}</SiteContext.Provider>;
export const useSite = () => useContext(SiteContext);
