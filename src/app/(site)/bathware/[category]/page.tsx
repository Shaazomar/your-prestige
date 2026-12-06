import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Container } from "@/components/ui/Container";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { CatalogBrowser } from "@/components/site/catalog/CatalogBrowser";
import { getSectionCategory, getSectionCategoryTree } from "@/lib/brands";
import { parseFilters, searchCatalog } from "@/lib/catalog-search";
import { applySeo, getSeoForPath } from "@/lib/seo";
import { buildCategoryMetadata } from "@/lib/seo-metadata";
import { approxCount } from "@/lib/format-count";

/**
 * One bathware category across every brand — e.g. `/bathware/faucets` shows
 * Jaquar, Artize and Essco faucets together. Category list is read live from
 * the `bathware` Category subtree (`getBathwareCategories`), not hardcoded,
 * so a new category created in the CMS shows up here automatically.
 */

export const revalidate = 600;

export async function generateStaticParams() {
  try {
    const categories = await getSectionCategoryTree("bathware");
    return categories.map((c) => ({ category: c.slug }));
  } catch {
    return [];
  }
}

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ category: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<Metadata> {
  const { category } = await params;
  const cat = await getSectionCategory("bathware", category);
  if (!cat) return {};

  const path = `/bathware/${cat.slug}`;
  const base = buildCategoryMetadata({
    name: cat.name,
    path,
    qualifier: "Bathware & Bathroom Products",
    count: cat.count,
    searchParams: await searchParams,
  });

  return applySeo(base, await getSeoForPath(path), path);
}

export default async function BathwareCategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ category: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { category } = await params;
  const cat = await getSectionCategory("bathware", category);
  if (!cat) notFound();

  const sp = await searchParams;
  const result = await searchCatalog({ ...parseFilters(sp), category: cat.slug });

  return (
    <main className="min-h-screen bg-surface">
      <section className="relative z-10 pb-4 pt-24 lg:pt-[7.5rem]">
        <Container size="wide">
          <Breadcrumbs
            items={[
              { label: "Bathware", href: "/bathware" },
              // A third-level category sits under a second-level one; the
              // trail says so rather than flattening the tree.
              ...(cat.parentSlug && cat.parentName
                ? [{ label: cat.parentName, href: `/bathware/${cat.parentSlug}` }]
                : []),
              { label: cat.name },
            ]}
          />
        </Container>
      </section>

      <CatalogBrowser
        compactTop
        result={result}
        lockedCategory={cat.slug}
        eyebrow="Sanitary Collection"
        title={cat.name}
        description={`${approxCount(cat.count)} ${cat.name.toLowerCase()} piece${cat.count === 1 ? "" : "s"} across every brand we carry.`}
      />
    </main>
  );
}
