import { politeGet } from "../http";
import { breadcrumbNames, meta, pick, rupees, sitemapLocs, text } from "../html";
import type { Adapter } from "../types";

/** jaquar.com (nopCommerce). Its sitemap mixes products with category and content pages. */
export const jaquar: Adapter = {
  key: "jaquar",
  brandName: "Jaquar",

  async discover() {
    const xml = await politeGet("https://www.jaquar.com/sitemap.xml");
    return [...new Set(sitemapLocs(xml).filter((u) => u.startsWith("https://www.jaquar.com/en/")))];
  },

  // Product pages sit under a range folder or end in an article number; the
  // rest of the sitemap is category and content pages.
  priority(url) {
    const parts = new URL(url).pathname.split("/").filter(Boolean);
    return parts.length >= 3 || /-\d{3,}[a-z0-9]*$/i.test(parts[parts.length - 1]) ? 0 : 1;
  },

  urlKey: (url) => new URL(url).pathname.replace(/\/+$/, "").split("/").pop()!.toLowerCase(),

  parse(html, url) {
    // Only product pages carry a numbered SKU block.
    const code = text(pick(html, /id="sku-\d+"[^>]*>([\s\S]*?)<\/div>/));
    const name = text(pick(html, /<h1[^>]*itemprop="name"[^>]*>([\s\S]*?)<\/h1>/));
    if (!code || !name) return null;

    const range = text(pick(html, /id="product-range-\d+"[^>]*>([\s\S]*?)<\/div>/)) || null;
    const description = text(pick(html, /id="short-description-\d+"[^>]*>([\s\S]*?)<\/div>/)) || null;
    const mrp = rupees(text(pick(html, /class="Productprice">\s*MRP<\/span>\s*<span[^>]*>([\s\S]*?)<\/span>/)));
    // "Bib Cock - Chrome" → finish; "IARA 3 Part - (Size: W:1200-1600; H:2000)" → size.
    const tail = name.lastIndexOf(" - ") > 0 ? name.slice(name.lastIndexOf(" - ") + 3).trim() : "";
    const size = /^\(size:\s*(.+)\)$/i.exec(tail)?.[1]?.trim() ?? null;
    const finish = tail && !size && !/size|\d{3,}/i.test(tail) ? tail : null;

    return {
      url,
      name,
      code: code.toUpperCase(),
      range,
      finish,
      color: null,
      size,
      collection: null,
      material: null,
      description,
      mrp,
      imageUrl: meta(html, "og:image"),
      categoryHints: [...breadcrumbNames(html), new URL(url).pathname.split("/").filter(Boolean).slice(1, -1).join(" ").replace(/-/g, " "), name].filter(Boolean),
    };
  },
};
