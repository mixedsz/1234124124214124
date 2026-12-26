import { DocsMobileNav, DocsSidebar } from '@/components/docs-sidebar';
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
      <div className="flex min-h-screen bg-[#0e0e10]">
        <DocsSidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <DocsTopbar />
          <DocsMobileNav />
          {children}
          <DocsFooter />
        </div>
      </div>
    </DocsNavProvider>
  );
}
