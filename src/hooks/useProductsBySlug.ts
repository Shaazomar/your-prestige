"use client";

import { useEffect, useState } from "react";
import type { CatalogProduct } from "@/lib/catalog";

/**
 * The real products behind a list of slugs kept in the visitor's browser
 * (compare, saved items), in the same order. `loading` is true until the
 * current list has been answered.
 */
export function useProductsBySlug(slugs: string[]) {
  const key = slugs.join(",");
  const [result, setResult] = useState<{ key: string; products: CatalogProduct[] }>({ key: "", products: [] });

  useEffect(() => {
    if (!key) return;
    const controller = new AbortController();
    fetch(`/api/products/by-slug?slugs=${encodeURIComponent(key)}`, { signal: controller.signal })
      .then((r) => r.json())
      .then((data: { products: CatalogProduct[] }) => setResult({ key, products: data.products }))
      .catch(() => {
        if (!controller.signal.aborted) setResult({ key, products: [] });
      });
    return () => controller.abort();
  }, [key]);

  return {
    // Removed items disappear at once, without waiting for the refetch.
    products: result.products.filter((p) => slugs.includes(p.slug)),
    loading: key !== "" && result.key !== key,
  };
}
