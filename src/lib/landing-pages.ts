import { cache } from "react";
import { prisma } from "@/lib/prisma";
import { LOCAL_PAGES } from "@/lib/local-pages";

/**
 * Keyword landing pages served at root URLs (/tiles-mangaluru).
 *
 * Every field is CMS-managed so each page can carry genuinely distinct copy.
 * That matters more than it sounds: eight near-identical pages differing only
 * by place name is the textbook definition of a doorway page, which Google
 * demotes rather than ranks. The seed writes real, different content per
 * location, and the admin module exists so it stays that way.
 */

export interface LandingBlock {
  type?: string;
  heading?: string;
  body?: string;
  image?: string;
}

export interface LandingPageView {
  id: string;
  slug: string;
  kind: string;
  title: string;
  heading: string;
  subheading: string | null;
  intro: string | null;
  blocks: LandingBlock[];
  city: string | null;
  locality: string | null;
  areaServed: string[];
  serviceType: string | null;
  heroImage: string | null;
  gallery: string[];
  faqs: { q: string; a: string }[];
  showroomIds: string[];
  featuredProductIds: string[];
  jsonLd: string | null;
}

const arr = <T,>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);

function toView(row: {
  id: string; slug: string; kind: string; title: string; heading: string;
  subheading: string | null; intro: string | null; blocks: unknown;
  city: string | null; locality: string | null; areaServed: unknown;
  serviceType: string | null; heroImage: string | null; gallery: unknown;
  faqs: unknown; showroomIds: unknown; featuredProductIds: unknown; jsonLd: string | null;
}): LandingPageView {
  return {
    id: row.id,
    slug: row.slug,
    kind: row.kind,
    title: row.title,
    heading: row.heading,
    subheading: row.subheading,
    intro: row.intro,
    blocks: arr<LandingBlock>(row.blocks),
    city: row.city,
    locality: row.locality,
    areaServed: arr<string>(row.areaServed),
    serviceType: row.serviceType,
    heroImage: row.heroImage,
    gallery: arr<string>(row.gallery),
    faqs: arr<{ q: string; a: string }>(row.faqs),
    showroomIds: arr<string>(row.showroomIds),
    featuredProductIds: arr<string>(row.featuredProductIds),
    jsonLd: row.jsonLd,
  };
}

export const getLandingPages = cache(async (): Promise<LandingPageView[]> => {
  let rows: LandingPageView[] = [];
  try {
    rows = (
      await prisma.landingPage.findMany({
        where: { published: true, deletedAt: null },
        orderBy: [{ sortOrder: "asc" }, { title: "asc" }],
      })
    ).map(toView);
  } catch {
    /* fall back to the bundled pages */
  }
  const taken = new Set(rows.map((r) => r.slug));
  return [...rows, ...LOCAL_PAGES.filter((p) => !taken.has(p.slug))];
});

export const getLandingPage = cache(
  async (slug: string): Promise<LandingPageView | null> =>
    (await getLandingPages()).find((p) => p.slug === slug) ?? null
);

/**
 * Slugs the root `[landing]` segment is allowed to serve — an explicit
 * allowlist, so an unknown path still reaches the not-found page.
 */
export async function getLandingSlugs(): Promise<string[]> {
  return (await getLandingPages()).map((p) => p.slug);
}
