import { politeGet } from "../http";
import { decode, pick, sitemapLocs, text } from "../html";
import type { Adapter } from "../types";

const BASE = "https://www.kajariaceramics.com";

/**
 * kajariaceramics.com (server-rendered Laravel). The sitemap lists one
 * `/products/<slug>` page per tile; `/catalogo/…` pages are page-flip
 * catalogues and are ignored. The slug is the identity: the site publishes no
 * article code on the page.
 */
export const kajaria: Adapter = {
  key: "kajaria",
  brandName: "Kajaria",

  async discover() {
    const xml = await politeGet(`${BASE}/sitemap.xml`);
    return [...new Set(sitemapLocs(xml).filter((u) => /^https:\/\/www\.kajariaceramics\.com\/products\/[^/?#]+$/.test(u)))];
  },

  urlKey: (url) => new URL(url).pathname.replace(/\/+$/, "").split("/").pop()!.toLowerCase(),

  parse(html, url) {
    const name = text(pick(html, /<h1 class="product-title">([\s\S]*?)<\/h1>/));
    if (!name) return null;

    // First tag is the product type ("Polished Vitrified Tiles"), the second the use.
    const tags = [...html.matchAll(/<div class="tags">[\s\S]*?<span>([\s\S]*?)<\/span>/g)].map((m) => text(m[1])).filter(Boolean);
    const block = (label: string) => {
      const m = new RegExp(`<h4>${label}</h4>([\\s\\S]*?)</div>`, "i").exec(html);
      return m ? text(m[1].replace(/<small>[\s\S]*?<\/small>/g, " ")).replace(/\s+/g, " ").trim() || null : null;
    };
    const img = pick(html, /(?:data-src|src)="(https:\/\/www\.kajariaceramics\.com\/storage\/product\/[^"?]+\.(?:jpe?g|png|webp))/i);
    const slug = new URL(url).pathname.split("/").pop()!;

    return {
      url,
      name: decode(name),
      code: slug.toUpperCase(),
      range: null,
      finish: block("Finishes?"),
      color: null,
      size: block("Sizes?"),
      collection: null,
      material: tags[0] ?? null,
      description: null,
      mrp: null,
      imageUrl: img,
      categoryHints: ["tiles", ...tags],
    };
  },
};
