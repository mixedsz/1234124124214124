import { DocsTopbar } from '@/components/docs-topbar';
import { DocsFooter } from '@/components/docs-footer';
import { DocsNavProvider } from '@/components/docs-nav-context';
import { getPublishedDocs } from '@/lib/docs/store';

export default async function DocsLayout({ children }: { children: React.ReactNode }) {
  const pages = (await getPublishedDocs()).map(d => ({
    slug: d.slug,
    title: d.title,
    summary: d.tagline,
    sections: d.sections.map(s => ({
      id: s.id,
      label: s.title,
      content: s.body.replace(/[`*#>|[\]]+/g, ' ').replace(/\s+/g, ' ').slice(0, 1200),
    })),
  }));
  return (
    <DocsNavProvider pages={pages}>
      <div className="min-h-screen bg-neutral-900 flex flex-col">
        <DocsTopbar />
        {children}
        <DocsFooter />
      </div>
    </DocsNavProvider>
  );
}
