import { cache } from "react";
import { unstable_cache } from "next/cache";

/** One tag for every cached catalogue read, so any CMS save can drop them all. */
export const CATALOG_TAG = "catalog";

/**
 * Keep a database read for ten minutes across requests (and once per render).
 *
 * `load` must throw on failure: only successful results are stored, so a
 * database blip can never be remembered as an empty brand or a 404.
 */
export function cachedRead<A extends unknown[], R>(key: string, load: (...args: A) => Promise<R>) {
  return cache(unstable_cache(load, [key], { revalidate: 600, tags: [CATALOG_TAG, "brands", "products"] }));
}
