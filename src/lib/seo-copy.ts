/**
 * Search-facing copy shared by metadata and on-page content.
 *
 * Everything here is assembled from catalogue and showroom facts. Nothing
 * claims a price, a stock level or a dealership the business has not
 * confirmed.
 */

/** People search both spellings; "Mangalore" is the common one. */
export const CITY = "Mangalore";
export const CITY_BOTH = "Mangalore (Mangaluru)";

/** Brands the business is a confirmed authorised dealer for. */
const AUTHORISED = new Set(["jaquar"]);
export const isAuthorisedBrand = (slug: string) => AUTHORISED.has(slug);

export function listText(items: string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

/** A single clean snippet of at most `max` characters, cut on a word. */
export function snippet(text: string, max = 155): string {
  const clean = text.replace(/\s*\|\s*/g, ". ").replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 1).replace(/[\s.,;:–-]+\S*$/, "")}…`;
}

export interface ShowroomFact {
  name: string;
  locality: string | null;
  city: string;
  phone: string;
}

export interface BrandCopy {
  heading: string;
  paragraphs: string[];
  faqs: { q: string; a: string }[];
}

export function brandCopy(input: {
  brandName: string;
  brandSlug: string;
  /** Set on brand × category pages. */
  categoryName?: string;
  count: number;
  categoryNames?: string[];
  showrooms: ShowroomFact[];
}): BrandCopy {
  const { brandName, brandSlug, categoryName, count, categoryNames = [], showrooms } = input;
  const subject = categoryName ? `${brandName} ${categoryName.toLowerCase()}` : `${brandName} products`;
  const n = count.toLocaleString("en-IN");
  const towns = [...new Set(showrooms.map((s) => (s.city === "Mangaluru" ? CITY : s.city)))];
  const dealer = isAuthorisedBrand(brandSlug) ? `Prestige is an authorised ${brandName} dealer. ` : "";
  const where = showrooms.map((s) => `${s.name} (${[s.locality, s.city].filter(Boolean).join(", ")})`);
  const phone = showrooms[0]?.phone;
  const range = categoryNames.map((c) => c.toLowerCase());

  return {
    heading: `${brandName}${categoryName ? ` ${categoryName.toLowerCase()}` : ""} in ${CITY}`,
    paragraphs: [
      `${dealer}Browse ${n} ${subject} online${
        !categoryName && range.length ? `, covering ${listText(range)}` : ""
      }, then see finishes and sizes in person at our showrooms in ${listText(towns) || CITY_BOTH}.`,
      "Send an enquiry from any product page, or call us, to check current availability and get a quotation for your home or project.",
    ],
    faqs: [
      {
        q: `Where can I buy ${subject} in ${CITY}?`,
        a: `${dealer}You can view ${subject} through Prestige in ${CITY_BOTH}${
          where.length ? `. Our showrooms: ${listText(where)}` : ""
        }. Call ahead to confirm which pieces are on display at each one.`,
      },
      {
        q: `How do I get a price for ${subject}?`,
        a: `Add products to your enquiry list, use “Get a quote” on this website${
          phone ? `, or call ${phone}` : ""
        }. We reply with a quotation for your quantities.`,
      },
      {
        q: `How many ${subject} are listed?`,
        a: `${n} at the moment. The online catalogue changes as ranges are added, so ask us if you cannot find a particular model or code.`,
      },
    ],
  };
}
