import { DocFoot, DocHead } from '@/components/docs-kit';
import { docName, SCRIPT_DOCS } from '@/data/docs-scripts';
import { getPublishedDocs } from '@/lib/docs/store';
import { getPackages } from '@/lib/products';

/** Every script with documentation, with its picture from the store. */
export async function allScriptDocs() {
  const [published, packages] = await Promise.all([getPublishedDocs(), getPackages().catch(() => [])]);
  const image = (id: number) => packages.find(p => p.id === id)?.image || null;
  return [
    ...SCRIPT_DOCS.map(s => ({ href: `/docs/${s.slug}`, name: s.name, image: image(s.product) })),
    ...published.map(d => ({ href: `/docs/${d.slug}`, name: docName(d.title), image: image(Number(d.productId)) })),
  ];
}

export async function docImage(product?: number | string | null) {
  return (await getPackages().catch(() => [])).find(p => p.id === Number(product))?.image || null;
}

/** The top of a hand-built script page. */
export async function ScriptHead({ slug, text, works }: { slug: string; text: string; works: string[] }) {
  const script = SCRIPT_DOCS.find(s => s.slug === slug)!;
  return <DocHead title={`Flake ${script.name}`} text={text} works={works} product={script.product} image={await docImage(script.product)} />;
}

export async function ScriptFoot({ slug }: { slug: string }) {
  const all = await allScriptDocs(), at = all.findIndex(s => s.href === `/docs/${slug}`);
  return <DocFoot before={at > 0 ? all[at - 1] : undefined} next={all[at + 1] ?? { href: '/docs/escrow-errors', name: 'Escrow errors' }} />;
}
