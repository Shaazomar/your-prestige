"use server";

import { searchCatalog, type CatalogFilters } from "@/lib/catalog-search";

const TEXT_KEYS = [
  "q", "category", "categoryGroup", "brand", "collection", "finish",
  "material", "color", "size", "surface", "application",
] as const;

/**
 * The next page of a listing, for infinite scroll. A server action is public,
 * so the filters are rebuilt from known keys and the page size stays fixed.
 * Returns null when the page could not be loaded.
 */
export async function loadProducts(input: CatalogFilters, page: number) {
  const filters: CatalogFilters = {
    page: Number.isInteger(page) && page > 0 ? page : 1,
    sort: input.sort === "newest" || input.sort === "name" ? input.sort : "featured",
  };
  for (const key of TEXT_KEYS) {
    const value = input[key];
    if (typeof value === "string" && value) filters[key] = value.slice(0, 200);
  }

  const result = await searchCatalog(filters);
  // searchCatalog answers a database failure with an empty result.
  return result.total === 0 ? null : result.products;
}
