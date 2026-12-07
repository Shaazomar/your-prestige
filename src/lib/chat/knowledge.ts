import { unstable_cache } from "next/cache";
import { after } from "next/server";
import { notifyNewLead } from "@/lib/notify";
import { getStorefront } from "@/lib/storefront";
import { getShowrooms, formatAddress } from "@/lib/showrooms";
import { getPublishedFaqs } from "@/lib/faqs";
import { getBusiness } from "@/lib/business";
import { searchCatalog } from "@/lib/catalog-search";
import { FALLBACK_IMAGE } from "@/lib/products";
import { prisma } from "@/lib/prisma";
import type { Knowledge, ProductFilters, SearchOutcome, Tools } from "./types";

/**
 * Loads what the assistant knows from the live site, and implements the
 * side effects it may ask for. Facts are cached for ten minutes: brands,
 * categories and showrooms change rarely, and a chat must answer instantly.
 */

const loadKnowledge = unstable_cache(
  async (): Promise<Knowledge> => {
    const [store, showrooms, faqs, business] = await Promise.all([getStorefront(), getShowrooms(), getPublishedFaqs(), getBusiness()]);
    return {
      businessName: business.name,
      phone: business.phone,
      whatsapp: business.whatsapp,
      whatsappGreeting: business.whatsappGreeting,
      brands: [
        ...store.brands.map((b) => ({ name: b.name, slug: b.slug, count: b.count })),
        ...store.otherBrands.map((b) => ({ name: b.name, slug: b.slug, count: 0 })),
      ],
      categories: store.sections.flatMap((s) => [
        { slug: s.slug, name: s.name, section: null, href: s.href, count: s.count },
        ...s.categories.map((c) => ({ slug: c.slug, name: c.name, section: s.slug, href: c.href, count: c.count })),
      ]),
      showrooms: showrooms.map((s) => ({
        slug: s.slug,
        name: s.name,
        locality: s.locality,
        city: s.city,
        // The stored address line often repeats the locality; say each part once.
        address: [...new Set(formatAddress(s).split(/\s*,\s*/).filter(Boolean).map((x) => x.trim()))].join(", "),
        phone: s.phone,
        whatsapp: s.whatsapp,
        // Stored as "Monday–Saturday: 9:00 AM…" / "Sunday: Closed"; the replies add their own labels.
        hoursWeekdays: s.hoursWeekdays.replace(/^\s*(monday|mon)\s*[–-]\s*(saturday|sat)\s*:\s*/i, "Mon–Sat "),
        hoursSunday: s.hoursSunday.replace(/^\s*sunday\s*:\s*/i, ""),
        mapUrl: s.mapUrl,
      })),
      faqs: faqs.map((f) => ({ q: f.q, a: f.a })),
      totalProducts: store.totalProducts,
    };
  },
  ["chat-knowledge-v2"],
  { revalidate: 600, tags: ["chat-knowledge", "catalog", "storefront", "brands", "categories", "showrooms", "faqs"] }
);

/** The admin on/off switch, cached with the knowledge (Settings saves refresh both). */
export const getChatEnabled = unstable_cache(
  async (): Promise<boolean> => {
    const row = await prisma.setting.findUnique({ where: { key: "chat.enabled" } }).catch(() => null);
    return row?.value !== false;
  },
  ["chat-enabled-v1"],
  { revalidate: 600, tags: ["chat-knowledge"] }
);

export function getKnowledge(): Promise<Knowledge> {
  return loadKnowledge();
}

/** A facet value that contains every word the visitor used ("black" → "Black Matt"). */
function matchFacet(values: { value: string }[], wanted: string): string | null {
  const exact = values.find((v) => v.value.toLowerCase() === wanted.toLowerCase());
  if (exact) return exact.value;
  const parts = wanted.toLowerCase().split(/[x\s]+/).filter(Boolean);
  const hit = values.find((v) => {
    const val = v.value.toLowerCase().replace(/[×*]/g, "x");
    return parts.every((p) => new RegExp(`(^|[^a-z0-9])${p}([^a-z0-9]|$)`).test(val));
  });
  return hit?.value ?? null;
}

async function search(filters: ProductFilters, wanted: { color?: string; finish?: string; size?: string }): Promise<SearchOutcome> {
  const base = { category: filters.category, brand: filters.brand, q: filters.q, perPage: 8, page: 1, sort: "featured" as const };
  let result = await searchCatalog(base);
  const applied: ProductFilters = { category: filters.category, brand: filters.brand, q: filters.q };
  const ignored: string[] = [];

  // Colour words often live in the finish ("Black Matt"), so try both lists.
  if (wanted.color) {
    const c = matchFacet(result.facets.colors, wanted.color);
    const f = c ? null : matchFacet(result.facets.finishes, wanted.color);
    if (c) applied.color = c;
    else if (f) applied.finish = f;
    else ignored.push(wanted.color);
  }
  if (wanted.finish && !applied.finish) {
    const f = matchFacet(result.facets.finishes, wanted.finish) ?? matchFacet(result.facets.surfaces, wanted.finish);
    if (f) applied.finish = f;
    else ignored.push(wanted.finish);
  }
  if (wanted.size) {
    const s = matchFacet(result.facets.sizes, wanted.size);
    if (s) applied.size = s;
    else ignored.push(wanted.size);
  }
  // Words with no matching filter value are searched as text instead: many
  // bathware products carry their finish only in the name ("… - Black Matt"),
  // and tile sizes only in a free-text size field. Each word must match.
  const filtered = { ...base, color: applied.color, finish: applied.finish, size: applied.size };
  if (ignored.length > 0) {
    result = await searchCatalog({ ...filtered, terms: ignored });
    if (result.total === 0) return { products: [], total: 0, applied, ignored };
    applied.terms = ignored;
  } else if (applied.color || applied.finish || applied.size) {
    result = await searchCatalog(filtered);
  }

  return {
    total: result.total,
    applied,
    ignored,
    products: result.products
      .filter((p) => p.lifestyleImage && p.lifestyleImage !== FALLBACK_IMAGE)
      .slice(0, 4)
      .map((p) => ({
        name: p.name,
        brand: p.brand,
        href: `/products/${p.category}/${p.slug}`,
        image: p.lifestyleImage,
        detail: [p.finish && !/^standard$/i.test(p.finish) ? p.finish : null, p.sizes[0]].filter(Boolean).join(" · ") || null,
      })),
  };
}

export function makeTools(onLead: (leadId: string) => void): Tools {
  return {
    search,
    async saveLead(lead) {
      const row = await prisma.lead.create({
        data: {
          name: lead.name,
          phone: lead.phone,
          type: lead.type,
          message: lead.message,
          interest: lead.interest,
          source: "chat-assistant",
        },
        select: { id: true },
      });
      onLead(row.id);
      // Tell the team, after the visitor has their reply.
      after(async () => {
        const showroom = lead.showroomSlug
          ? await prisma.showroom
              .findFirst({ where: { slug: lead.showroomSlug, deletedAt: null }, select: { name: true, email: true } })
              .catch(() => null)
          : null;
        await notifyNewLead({
          id: row.id,
          type: lead.type,
          name: lead.name,
          phone: lead.phone,
          message: lead.message,
          interest: lead.interest,
          source: "chat-assistant",
          showroomName: showroom?.name,
          showroomEmail: showroom?.email,
        });
      });
    },
  };
}
