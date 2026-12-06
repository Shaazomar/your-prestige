import { politeGet } from "../http";
import { breadcrumbNames, pick, rupees, sitemapLocs, text } from "../html";
import type { Adapter } from "../types";

/** esscobathware.com (OpenCart, same group as Artize). */
export const essco: Adapter = {
  key: "essco",
  brandName: "Essco",

  async discover() {
    const xml = await politeGet("https://www.esscobathware.com/sitemap.xml");
    return [...new Set(sitemapLocs(xml).filter((u) => u.startsWith("https://www.esscobathware.com/en-gb/") && !/\.(jpe?g|png|webp)$/i.test(u)))];
  },

  urlKey: (url) => new URL(url).pathname.replace(/\/+$/, "").split("/").pop()!.toLowerCase(),

  parse(html, url) {
    const name = text(pick(html, /<h1 class="signle-product-title[^"]*">([\s\S]*?)<\/h1>/));
    const code = text(pick(html, /class="product-modal-name">([\s\S]*?)<\/span>/));
    if (!name || !code) return null;
    const image = pick(html, /<a[^>]+class="[^"]*product-thumbnail-link[^"]*"[^>]+href="([^"]+)"/);

    return {
      url,
      name,
      code: code.toUpperCase(),
      range: text(pick(html, /class="product-range-name">([\s\S]*?)<\/a>/)) || null,
      finish: null,
      color: null,
      size: null,
      collection: null,
      material: null,
      description: text(pick(html, /class="product-description-name">([\s\S]*?)<\/span>\s*<\/div>/)) || null,
      mrp: rupees(text(pick(html, /class="price-special">([\s\S]*?)<\/span>/))),
      imageUrl: image,
      categoryHints: [...breadcrumbNames(html), name, new URL(url).pathname.split("/").pop()?.replace(/-/g, " ") ?? ""],
    };
  },
};
