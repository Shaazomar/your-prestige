import { politeGet } from "../http";
import { decode, text } from "../html";
import type { Adapter, ScrapedProduct } from "../types";

const BASE = "https://jacuzzi.co.in";
const PAGES = ["bathroom", "hot-tubs", "swim-spa", "wellness"] as const;
const HINTS: Record<(typeof PAGES)[number], string[]> = {
  bathroom: ["whirlpool bathtub"],
  "hot-tubs": ["hot tub spa"],
  "swim-spa": ["swim spa"],
  wellness: ["wellness spa"],
};

/**
 * jacuzzi.co.in. The Indian site has no product pages: each category page is a
 * slider whose slides name a product, link out to Jacuzzi's global site and
 * carry a banner image. A "page" here is therefore `<category>/#<product>`.
 * The site publishes no prices or specifications, so drafts carry a name,
 * image and category only and are completed by hand.
 */
export const jacuzzi: Adapter = {
  key: "jacuzzi",
  brandName: "Jacuzzi",

  async discover() {
    const urls: string[] = [];
    for (const page of PAGES) {
      const html = await politeGet(`${BASE}/${page}/`);
      for (const m of html.matchAll(/<strong>([^<]+)<\/strong><br><a href="[^"]+"[^>]*class="link-slider"/g)) {
        urls.push(`${BASE}/${page}/#${encodeURIComponent(decode(m[1]).trim())}`);
      }
    }
    return [...new Set(urls)];
  },

  urlKey: (url) => url.replace(BASE + "/", "").toLowerCase(),

  parse(html, url): ScrapedProduct | null {
    const page = new URL(url).pathname.replace(/\//g, "") as (typeof PAGES)[number];
    const name = decodeURIComponent(new URL(url).hash.slice(1));
    if (!name || !HINTS[page]) return null;
    const at = html.indexOf(`<strong>${name.replace(/&/g, "&amp;")}</strong>`);
    const pos = at >= 0 ? at : html.indexOf(`<strong>${name}</strong>`);
    if (pos < 0) return null;
    // The slide's background image is the last `ls-bg` image before its title.
    const before = html.slice(0, pos);
    const bg = [...before.matchAll(/<img[^>]*src="([^"]+)"[^>]*class="ls-bg"/g)].pop()?.[1] ?? null;
    const clean = text(name).replace(/[®™]/g, "").trim();
    return {
      url,
      name: clean,
      code: `JACUZZI-${clean.toUpperCase().replace(/[^A-Z0-9]+/g, "-").replace(/^-|-$/g, "")}`,
      range: null,
      finish: null,
      color: null,
      size: null,
      collection: null,
      material: null,
      description: null,
      mrp: null,
      imageUrl: bg,
      categoryHints: HINTS[page],
    };
  },
};
