import { getBusiness } from "@/lib/business";
import { getStorefront } from "@/lib/storefront";
import { getShowrooms } from "@/lib/showrooms";
import { absoluteUrl, DEFAULT_DESCRIPTION } from "@/lib/seo-config";
import { approxCount } from "@/lib/format-count";

export const revalidate = 3600;

/**
 * /llms.txt — a plain-Markdown map of the site for AI assistants and answer
 * engines (llmstxt.org). It states who the business is, where it is, what it
 * sells and which pages answer which question, built from the live catalogue
 * so it never drifts from the site.
 */
export async function GET() {
  const [business, store, showrooms] = await Promise.all([getBusiness(), getStorefront(), getShowrooms().catch(() => [])]);

  const lines: string[] = [
    `# ${business.legalName}`,
    "",
    `> ${DEFAULT_DESCRIPTION}`,
    "",
    `${business.legalName} is a tiles, bathware and sanitaryware retailer in Mangaluru (Mangalore), Karnataka, India, and an authorised dealer for brands such as Jaquar. Over ${approxCount(store.totalProducts)} products can be browsed online; ask on WhatsApp or visit a showroom for availability and project quotes.`,
    "",
    "## Contact",
    `- Phone: ${business.phone}`,
    `- WhatsApp: https://wa.me/${business.whatsapp.replace(/\D/g, "")}`,
    ...(business.email ? [`- Email: ${business.email}`] : []),
    `- Website: ${absoluteUrl("/")}`,
    "",
    "## Showrooms",
    ...showrooms.map((s) => `- [${s.name}](${absoluteUrl(`/showrooms/${s.slug}`)}): ${[s.locality, s.city].filter(Boolean).join(", ")}`),
    "",
    "## Product ranges",
    ...store.sections.flatMap((sec) => [
      `- [${sec.name}](${absoluteUrl(sec.href)}): ${approxCount(sec.count)} products`,
      ...sec.categories.map((c) => `  - [${c.name}](${absoluteUrl(c.href)}): ${approxCount(c.count)} products`),
    ]),
    "",
    "## Brands",
    ...store.brands.map((b) => `- [${b.name}](${absoluteUrl(b.href)}): ${approxCount(b.count)} products`),
    "",
    "## Key pages",
    `- [Book a showroom visit](${absoluteUrl("/book-visit")})`,
    `- [Contact](${absoluteUrl("/contact")})`,
    `- [FAQs](${absoluteUrl("/faqs")})`,
    `- [Sitemap](${absoluteUrl("/sitemap.xml")})`,
    "",
  ];

  return new Response(lines.filter((l, i, a) => !(l === "" && a[i - 1] === "")).join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" },
  });
}
