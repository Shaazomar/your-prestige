import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight, Download, ExternalLink } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { RevealStagger, RevealItem } from "@/components/motion/Reveal";
import { ButtonLink } from "@/components/ui/Button";
import { CatalogBrowser } from "@/components/site/catalog/CatalogBrowser";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { BrandHero } from "@/components/site/brands/BrandHero";
import { SeoContent } from "@/components/site/SeoContent";
import { brandCopy } from "@/lib/seo-copy";
import { getShowrooms } from "@/lib/showrooms";
import { BrandCategoryCard } from "@/components/site/brands/BrandCategoryCard";
import { FeaturedCollectionCard } from "@/components/site/brands/FeaturedCollectionCard";
import {
  getBrands,
  getBrandBySlug,
  getBrandCollections,
  getBrandCategories,
  getBrandFeaturedProducts,
  getBrandFeaturedCollections,
} from "@/lib/brands";
import { parseFilters, searchCatalog } from "@/lib/catalog-search";
import { applySeo, getSeoForPath } from "@/lib/seo";
import { buildBrandMetadata } from "@/lib/seo-metadata";

/**
 * A brand's page: hero (video, cover or top products), its categories and
 * collections, then one searchable catalogue of everything it sells.
 */

export const revalidate = 600;

export async function generateStaticParams() {
  try {
    const brands = await getBrands();
    return brands.filter((b) => b.productCount > 0).slice(0, 60).map((b) => ({ slug: b.slug }));
  } catch {
    return [];
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const brand = await getBrandBySlug(slug);
  if (!brand) return {};

  // Derived from the brand's own categories, so Jaquar reads as bathroom
  // products and a tile brand reads as surfaces — without hardcoding either.
  const categories = await getBrandCategories(slug);
  const base = buildBrandMetadata({
    name: brand.name,
    slug: brand.slug,
    description: brand.description,
    shortDescription: brand.shortDescription,
    productCount: brand.productCount,
    categoryNames: categories.map((c) => c.name),
    image: brand.banner ?? brand.logo,
  });

  return applySeo(base, await getSeoForPath(`/brands/${slug}`), `/brands/${slug}`);
}

export default async function BrandPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { slug } = await params;
  const brand = await getBrandBySlug(slug);
  if (!brand) notFound();

  const sp = await searchParams;
  const [categories, collections, featuredProducts, featuredCollections, result, showrooms] = await Promise.all([
    getBrandCategories(slug),
    getBrandCollections(slug),
    getBrandFeaturedProducts({ id: brand.id, featuredProductIds: brand.featuredProductIds }),
    getBrandFeaturedCollections(slug),
    searchCatalog({ ...parseFilters(sp), brand: brand.name }),
    getShowrooms(),
  ]);
  const outline = "inline-flex h-10 items-center gap-2 rounded-full border border-line bg-surface px-4 text-[0.8125rem] font-semibold text-text transition-colors hover:border-line-strong";

  return (
    <>
      <div className="bg-canvas pb-4 pt-24 lg:pt-[8.25rem]">
        <Container size="wide">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Breadcrumbs items={[{ label: "Brands", href: "/brands" }, { label: brand.name }]} />
            <div className="flex flex-wrap gap-2">
              {brand.catalogPdf && (
                <a href={brand.catalogPdf} target="_blank" rel="noopener noreferrer" className={outline}>
                  <Download className="h-4 w-4" /> Catalogue PDF
                </a>
              )}
              {brand.website && (
                <a href={brand.website} target="_blank" rel="noopener noreferrer" className={outline}>
                  <ExternalLink className="h-4 w-4" /> Brand site
                </a>
              )}
              <Link href="/book-visit" className={outline}>
                Book a viewing
              </Link>
            </div>
          </div>
        </Container>
      </div>

      <BrandHero brand={brand} topProducts={featuredProducts} />

      {brand.productCount === 0 ? (
        <section className="bg-canvas py-20 text-center">
          <Container>
            <p className="text-lead">No {brand.name} products are listed online yet. Ask us what is in the showrooms.</p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <ButtonLink href="/contact">Enquire</ButtonLink>
              <ButtonLink href="/brands" variant="outline">All brands</ButtonLink>
            </div>
          </Container>
        </section>
      ) : (
        <>
          {categories.length > 1 && (
            <section className="bg-canvas py-12 lg:py-16">
              <Container size="wide">
                <h2 className="text-h3 mb-6 text-text">
                  Shop {brand.name} <span className="serif-accent">by category</span>
                </h2>
                <RevealStagger className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                  {categories.map((c) => (
                    <RevealItem key={c.slug}>
                      <BrandCategoryCard brandSlug={brand.slug} brandName={brand.name} category={c} />
                    </RevealItem>
                  ))}
                </RevealStagger>
              </Container>
            </section>
          )}

          {featuredCollections.length > 0 && (
            <section className="bg-canvas pb-12">
              <Container size="wide">
                <h2 className="text-h4 mb-5 text-text">Featured collections</h2>
                <RevealStagger className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                  {featuredCollections.map((c) => (
                    <RevealItem key={c.slug}>
                      <FeaturedCollectionCard brandSlug={brand.slug} collection={c} />
                    </RevealItem>
                  ))}
                </RevealStagger>
              </Container>
            </section>
          )}

          <div id="products" className="scroll-mt-28 border-t border-line bg-surface pt-10">
            <Container size="wide">
              <h2 className="text-h3 mb-4 text-text">All {brand.name} products</h2>
              {collections.length > 1 && (
                <ul className="mb-6 flex gap-2 overflow-x-auto pb-2 [scrollbar-width:none]" aria-label="Collections">
                  {collections.map((c) => (
                    <li key={c.name} className="shrink-0">
                      <Link href={`/brands/${brand.slug}?collection=${encodeURIComponent(c.name)}#products`} className={outline}>
                        {c.name}
                        <span className="font-normal text-faint">{c.count}</span>
                        <ArrowUpRight className="h-3.5 w-3.5 text-faint" />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Container>
            <CatalogBrowser result={result} lockedBrand={brand.name} showHero={false} />
          </div>
        </>
      )}

      {brand.productCount > 0 && (
        <SeoContent
          copy={brandCopy({
            brandName: brand.name,
            brandSlug: brand.slug,
            count: brand.productCount,
            categoryNames: categories.map((c) => c.name),
            showrooms,
          })}
          links={categories.map((c) => ({ label: `${brand.name} ${c.name}`, href: `/brands/${brand.slug}/${c.slug}` }))}
        />
      )}
    </>
  );
}
