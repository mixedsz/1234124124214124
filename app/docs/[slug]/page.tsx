import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { DocsOnThisPage } from '@/components/docs-on-this-page';
import { DocsArticle } from '@/components/docs-article';
import { docImage, ScriptFoot } from '@/components/docs-page';
import { getPublishedDocs } from '@/lib/docs/store';

// Pages published from the admin panel. The hand-built pages next to this folder always win.
export const revalidate = 300;

type Props = { params: Promise<{ slug: string }> };

const find = async (params: Props['params']) => {
  const { slug } = await params;
  return (await getPublishedDocs()).find(d => d.slug === slug);
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const doc = await find(params);
  if (!doc) return { title: 'Not found' };
  return { title: `${doc.title} FiveM Script Docs`, description: doc.tagline, alternates: { canonical: `https://flakedev.com/docs/${doc.slug}` } };
}

export default async function PublishedDocPage({ params }: Props) {
  const doc = await find(params);
  if (!doc) notFound();
  return (
    <div className="flex flex-1 w-full">
      <main className="flex-1 min-w-0">
        <DocsArticle doc={doc} image={await docImage(doc.productId)} foot={<ScriptFoot slug={doc.slug} />} />
      </main>
      <DocsOnThisPage items={doc.sections.map(s => ({ href: `#${s.id}`, label: s.title }))} />
    </div>
  );
}
