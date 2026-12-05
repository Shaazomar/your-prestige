"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Fragment, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { ProductCard } from "./ProductCard";
import { loadProducts } from "@/lib/load-products";
import type { CatalogSearchResult } from "@/lib/catalog-search";
import type { CatalogProduct } from "@/lib/catalog";
import { cn } from "@/lib/utils";

/**
 * What each listing had loaded, so Back from a product returns to the same
 * place. Only written from effects, so it stays empty on the server.
 */
const loaded = new Map<string, { first?: string; more: CatalogProduct[]; page: number }>();

/**
 * Product grid that loads the next page as the visitor nears the end. Give it
 * a `key` that changes with the filters, so it starts over when they do.
 */
export function InfiniteProductGrid({
  result,
  promo,
  showCategory,
  pending,
}: {
  result: CatalogSearchResult;
  promo?: ReactNode;
  showCategory: boolean;
  pending: boolean;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const cacheKey = `${pathname}:${JSON.stringify(result.filters)}`;
  const first = result.products[0]?.slug;

  const [state, setState] = useState(() => {
    const saved = loaded.get(cacheKey);
    return saved && saved.first === first ? saved : { first, more: [] as CatalogProduct[], page: result.page };
  });
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(false);
  const busy = useRef(false);
  const sentinel = useRef<HTMLDivElement>(null);

  const hasMore = state.page < result.pageCount;

  useEffect(() => {
    loaded.set(cacheKey, state);
  }, [cacheKey, state]);

  const loadMore = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    setLoading(true);
    setFailed(false);
    const next = state.page + 1;
    const products = await loadProducts(result.filters, next).catch(() => null);
    if (products) setState((s) => ({ ...s, more: [...s.more, ...products], page: next }));
    else setFailed(true);
    setLoading(false);
    busy.current = false;
  }, [result.filters, state.page]);

  useEffect(() => {
    const el = sentinel.current;
    // After a failure, wait for the visitor to retry rather than looping.
    if (!el || !hasMore || failed) return;
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && loadMore(), {
      rootMargin: "0px 0px 800px 0px",
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasMore, failed, loadMore]);

  // The catalogue can shift between requests, so drop any repeat.
  const seen = new Set<string>();
  const products = [...result.products, ...state.more].filter((p) => !seen.has(p.slug) && !!seen.add(p.slug));

  const pageHref = (n: number) => {
    const params = new URLSearchParams(searchParams.toString());
    if (n <= 1) params.delete("page");
    else params.set("page", String(n));
    const qs = params.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  };

  return (
    <>
      {result.page > 1 && (
        <p className="mb-6 text-center">
          <Link href={pageHref(1)} className="text-sm text-gold underline underline-offset-4">
            Show from the start
          </Link>
        </p>
      )}

      <div className={cn("grid grid-cols-2 gap-x-4 gap-y-10 transition-opacity sm:grid-cols-3 md:gap-x-6 xl:grid-cols-4", pending && "opacity-60")}>
        {products.map((product, i) => (
          <Fragment key={product.slug}>
            {promo && i === 7 && <div className="col-span-2 row-span-1">{promo}</div>}
            <div className="animate-rise" style={{ animationDelay: `${(i % 4) * 70}ms` }}>
              <ProductCard product={product} className="h-full" showCategory={showCategory} />
            </div>
          </Fragment>
        ))}
      </div>

      {hasMore && (
        <div ref={sentinel} className="mt-12 flex flex-col items-center gap-3" aria-live="polite">
          {failed && <p className="text-sm text-muted">Could not load more products.</p>}
          {/* A real link, so crawlers can still reach every page. */}
          <a
            href={pageHref(state.page + 1)}
            onClick={(e) => {
              e.preventDefault();
              loadMore();
            }}
            className="inline-flex items-center gap-2 rounded-full border border-ink/10 px-5 py-2.5 text-sm transition-colors hover:border-gold/50"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin text-gold" />}
            {loading ? "Loading…" : failed ? "Try again" : "Load more"}
          </a>
        </div>
      )}
    </>
  );
}
