import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/seo-config";

/**
 * robots.txt.
 *
 * The disallow list names private surfaces explicitly. Note what is *not*
 * here: no wildcard over query strings. Filtered listing URLs are kept out of
 * the index by a `noindex` meta tag instead (see `crawlDirectivesFor`), which
 * still lets crawlers follow the product links on those pages — a
 * `Disallow: /*?*` would block the crawl entirely and hide the long tail of
 * the catalogue.
 *
 * The catalogue paths (/products, /brands, /tiles, /bathware, /collections)
 * are deliberately never disallowed.
 */
/**
 * Search and answer-engine crawlers are named explicitly so the intent is on
 * the record: the catalogue is meant to be read, quoted and cited by AI
 * assistants. (`*` already allows them; named groups survive a later tightening
 * of the default rule.) Training-only crawlers are a business choice — add
 * them to AI_TRAINING_BLOCKED to opt out.
 */
const AI_CRAWLERS = [
  "GPTBot", "OAI-SearchBot", "ChatGPT-User",
  "ClaudeBot", "Claude-SearchBot", "Claude-User", "anthropic-ai",
  "PerplexityBot", "Perplexity-User",
  "Google-Extended", "Applebot-Extended", "Bingbot", "DuckAssistBot", "Meta-ExternalAgent", "CCBot",
];
const AI_TRAINING_BLOCKED: string[] = [];

const PRIVATE_PATHS = [
  "/admin/", "/api/", "/dashboard/", "/account/", "/cart/", "/checkout/", "/orders/",
  // Internal search results are thin, duplicate-heavy pages.
  "/search",
  // Personal, per-visitor lists held in localStorage — nothing to index.
  "/wishlist", "/compare",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      ...AI_CRAWLERS.filter((b) => !AI_TRAINING_BLOCKED.includes(b)).map((userAgent) => ({
        userAgent,
        allow: "/",
        disallow: PRIVATE_PATHS,
      })),
      ...AI_TRAINING_BLOCKED.map((userAgent) => ({ userAgent, disallow: "/" })),
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/admin/",
          "/api/",
          "/dashboard/",
          "/account/",
          "/cart/",
          "/checkout/",
          "/orders/",
          // Internal search results are thin, duplicate-heavy pages.
          "/search",
          // Personal, per-visitor lists held in localStorage — nothing to index.
          "/wishlist",
          "/compare",
        ],
      },
    ],
    sitemap: absoluteUrl("/sitemap.xml"),
    host: absoluteUrl("/").replace(/\/$/, ""),
  };
}
