import type { Metadata } from "next";
import { CatalogBrowser } from "@/components/site/catalog/CatalogBrowser";
import { getStorefront } from "@/lib/storefront";
import { DepartmentHero } from "@/components/site/catalog/DepartmentHero";
import { parseFilters, searchCatalog } from "@/lib/catalog-search";
import { buildCategoryMetadata } from "@/lib/seo-metadata";

/**
 * Category-first browsing across every brand — the sibling of `/brands`
 * (brand-first). `/bathware/[category]` narrows to one category; this page
 * spans the whole "bathware" subtree via `categoryGroup`.
 */

export const revalidate = 600;

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<Metadata> {
  const sp = await searchParams;
  // See the identical fix on `/tiles`: a hardcoded canonical here meant every
  // paginated and filtered view claimed to be the same page as `/bathware`
  // itself, and no filtered view ever dropped out of the index.
  return buildCategoryMetadata({
    name: "Luxury Sanitaryware & Bathware",
    path: "/bathware",
    description:
      "Faucets, showers, sanitaryware, wellness and more from every brand we carry — displayed at full scale across our Mangaluru showrooms.",
    searchParams: sp,
  });
}

export default async function BathwarePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const [storefront, result] = await Promise.all([
    getStorefront(),
    searchCatalog({ ...parseFilters(sp), categoryGroup: "bathware" }),
  ]);

  return (
    <main className="min-h-screen bg-surface">
      <DepartmentHero
        section={storefront.sections.find((x) => x.slug === "bathware")}
        brands={storefront.brands.filter((b) => b.section === "bathware")}
        eyebrow="Sanitary collection"
        title="Luxury Sanitaryware"
        description="Faucets, wellness systems, freestanding tubs and sculptural basins from the world's finest houses."
        image="/bathrooms.webp"
      />

      <CatalogBrowser result={result} showCategoryOnCards showHero={false} />
    </main>
  );
}
