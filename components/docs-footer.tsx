import Link from 'next/link';

export function DocsFooter() {
  const link = 'hover:text-white transition';
  return (
    <footer className="mt-auto flex flex-shrink-0 flex-wrap items-center justify-between gap-x-8 gap-y-3 border-t border-neutral-800 px-6 py-6 text-sm text-neutral-500 lg:px-10">
      <p>© {new Date().getFullYear()} Flake Development</p>
      <div className="flex flex-wrap gap-x-6 gap-y-2"><Link href="/privacy" className={link}>Privacy</Link><Link href="/terms" className={link}>Terms</Link><Link href="/refunds" className={link}>Refunds</Link></div>
    </footer>
  );
}
