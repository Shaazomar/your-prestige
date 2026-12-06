import { politeGet } from "../http";
import { breadcrumbNames, pick, rupees, sitemapLocs, text } from "../html";
import type { Adapter } from "../types";

/** artize.com/in (OpenCart). The product sitemap lists one page per article code. */
export const artize: Adapter = {
  key: "artize",
  brandName: "Artize",

  async discover() {
    const xml = await politeGet("https://www.artize.com/in/sitemap-products.xml");
    return [...new Set(sitemapLocs(xml).filter((u) => u.startsWith("https://www.artize.com/in/") && !/\.(jpe?g|png|webp)$/i.test(u)))];
  },

  urlKey: (url) => new URL(url).pathname.replace(/\/+$/, "").split("/").pop()!.toLowerCase(),

  parse(html, url) {
    const name = text(pick(html, /<h1 class="product-title[^"]*">([\s\S]*?)<\/h1>/));
    const code = text(pick(html, /Code:<\/div>\s*<strong[^>]*>([\s\S]*?)<\/strong>/));
    if (!name || !code) return null;

    // The page lists every finish of the model as an option; the one whose
    // code matches this page carries its own image, price and finish name.
    const opts = [...html.matchAll(/<li class="option-image"([^>]*)>/g)].map((m) => m[1]);
    const attr = (a: string, k: string) => pick(a, new RegExp(`${k}="([^"]*)"`)) ?? "";
    const mine = opts.find((a) => attr(a, "option-sku").toUpperCase() === code.toUpperCase());

    return {
      url,
      name,
      code: code.toUpperCase(),
      range: text(pick(html, /Range:\s*<\/span>\s*<strong[^>]*>([\s\S]*?)<\/strong>/)) || null,
      finish: mine ? attr(mine, "option-name") || null : null,
      color: null,
      size: null,
      collection: null,
      material: null,
      description: text(pick(html, /<span class="orig-d">([\s\S]*?)<\/span>/)) || null,
      mrp: rupees(mine ? attr(mine, "option-price") : null),
      imageUrl: (mine && attr(mine, "option_orig_image")) || pick(html, /<img[^>]+class="[^"]*product-main-image[^"]*"[^>]+src="([^"]+)"/) || null,
      categoryHints: [...breadcrumbNames(html), name],
    };
  },
};
