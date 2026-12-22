'use client';

import { Analytics } from '@vercel/analytics/next';

/** Cookie-free visit counts. Admin visits are left out, and everything in the address except campaign tags is dropped. */
export function SiteAnalytics() {
  return (
    <Analytics beforeSend={event => {
      const url = new URL(event.url);
      if (url.pathname.startsWith('/admin')) return null;
      for (const key of [...url.searchParams.keys()]) if (!key.startsWith('utm_')) url.searchParams.delete(key);
      url.hash = '';
      return { ...event, url: url.toString() };
    }} />
  );
}
