'use client';

import { createContext, useContext, ReactNode } from 'react';

/** Pages published from the admin panel, for the docs sidebar and search. */
export interface DocsNavPage {
  slug: string;
  title: string;
  summary: string;
  sections: { id: string; label: string; content: string }[];
}

const DocsNavContext = createContext<DocsNavPage[]>([]);

export function DocsNavProvider({ pages, children }: { pages: DocsNavPage[]; children: ReactNode }) {
  return <DocsNavContext.Provider value={pages}>{children}</DocsNavContext.Provider>;
}

export const useDocsNav = () => useContext(DocsNavContext);
