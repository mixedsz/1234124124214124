import { itemLabel, itemUrl, type Box } from '@/lib/description';

const ICONS = {
  folder: ['text-neutral-400', 'M5 4h4l3 3h7a2 2 0 0 1 2 2v8a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-11a2 2 0 0 1 2 -2'],
  framework: ['text-blue-400', 'M14 4h6v6h-6z M4 14h6v6h-6z M17 17m-3 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0 M7 7m-3 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0'],
  check: ['text-green-400', 'M12 3a9 9 0 1 0 0 18A9 9 0 0 0 12 3z M9 12l2 2l4-4'],
  onesync: ['text-purple-400', 'M9.828 9.172a4 4 0 1 0 0 5.656a10 10 0 0 0 2.172 -2.828a10 10 0 0 1 2.172 -2.828a4 4 0 1 1 0 5.656a10 10 0 0 1 -2.172 -2.828a10 10 0 0 0 -2.172 -2.828'],
  server: ['text-yellow-400', 'M12 9v4 M10.363 3.591l-8.106 13.534a1.914 1.914 0 0 0 1.636 2.871h16.214a1.914 1.914 0 0 0 1.636 -2.87l-8.106 -13.536a1.914 1.914 0 0 0 -3.274 0z M12 16h.01'],
} as const;

function iconFor(title: string, item: string): keyof typeof ICONS {
  if (title === 'Framework') return 'framework';
  if (title === 'Compatible With') return 'check';
  if (title !== 'Requirements') return 'folder';
  if (/qb-?core|esx|qbox|framework/i.test(item)) return 'framework';
  if (/one ?sync/i.test(item)) return 'onesync';
  if (/server\s*v\d|artifact|fxserver|\d{4}\s*or\s*(newer|later)/i.test(item)) return 'server';
  return 'folder';
}

/** The bordered box on a product page: Dependencies, Framework, or any title set in the admin panel. */
export function InfoBox({ box, className = '' }: { box: Box; className?: string }) {
  return (
    <div className={`border border-neutral-700/60 rounded-xl p-4 bg-neutral-800/30 ${className}`}>
      <p className="uppercase tracking-wide text-neutral-500 text-xs font-bold mb-3">{box.title}</p>
      <div className="space-y-2">
        {box.items.map((item, i) => {
          const url = itemUrl(box.title, item);
          const [color, path] = ICONS[iconFor(box.title, item)];
          return (
            <div key={i} className="flex items-start gap-2 text-sm text-neutral-300">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`${color} flex-shrink-0 mt-0.5`} aria-hidden="true"><path d={path} /></svg>
              {url ? (
                <a href={url} target="_blank" rel="noopener noreferrer" className="underline hover:text-white transition min-w-0 break-words">
                  {itemLabel(item)}
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="inline ml-0.5" aria-hidden="true"><path d="M17 7l-10 10M8 7l9 0l0 9" /></svg>
                </a>
              ) : <span className="min-w-0 break-words">{itemLabel(item)}</span>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
