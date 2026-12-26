'use client';

import { useEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';

interface TOCItem {
  href: string;
  label: string;
}

export function DocsOnThisPage({ items }: { items: TOCItem[] }) {
  const [activeId, setActiveId] = useState<string>(items[0]?.href.slice(1) ?? '');

  useEffect(() => {
    const ids = items.map(i => i.href.slice(1));
    const observer = new IntersectionObserver(
      (entries) => {
        // Pick the topmost intersecting heading
        const visible = entries.filter(e => e.isIntersecting).map(e => e.target.id);
        if (visible.length > 0) {
          const first = ids.find(id => visible.includes(id));
          if (first) setActiveId(first);
        }
      },
      { rootMargin: '0px 0px -70% 0px', threshold: 0 }
    );

    ids.forEach(id => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [items]);

  return (
    <aside className="sticky top-16 hidden h-[calc(100vh-64px)] w-60 flex-shrink-0 overflow-y-auto px-6 py-12 docs-scrollbar xl:block">
      <p className="mb-3 text-sm font-semibold text-white">On this page</p>
      <nav aria-label="On this page" className="space-y-0.5 text-sm">
        {items.map(({ href, label }) => <a key={href} href={href} className={`block py-1.5 transition-colors ${activeId === href.slice(1) ? 'font-semibold text-blue-400' : 'text-neutral-400 hover:text-white'}`}>{label}</a>)}
      </nav>
      <button type="button" onClick={() => scrollTo({ top: 0, behavior: 'smooth' })} className="mt-5 flex items-center gap-2 border-t border-neutral-800 pt-4 text-sm text-neutral-400 hover:text-white transition"><ArrowUp className="h-4 w-4" />Back to top</button>
    </aside>
  );
}
