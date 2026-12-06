import { decode, pick, text } from "../html";
import { politeGet } from "../http";
import type { Adapter } from "../types";

const BASE = "https://www.mottogroup.in/";

/**
 * mottogroup.in. Products sit under size sections (`product.php?sid=…`) that
 * are listed in the site menu and paged with `&page=N`. The page for one
 * product is `product-detail.php?sid=…&size=…&pid=…&pname=…`.
 */
export const motto: Adapter = {
  key: "motto",
  brandName: "Motto",

  async discover({ deadline }: { deadline?: number } = {}) {
    // Any product page carries the full menu of sections.
    const menuPage = await politeGet(`${BASE}product.php?sid=2&name=800x1600mm`);
    const sections = new Map<string, string>();
    for (const m of menuPage.matchAll(/product\.php\?sid=(\d+)&(?:amp;)?name=([^'"&]+)/g)) sections.set(m[1], m[2]);

    // Reading every section takes minutes. A run with a deadline starts at a
    // different section each day, so over a few runs every section is covered.
    const entries = [...sections];
    const start = deadline ? Math.floor(Date.now() / 86_400_000) % Math.max(1, entries.length) : 0;
    const ordered = [...entries.slice(start), ...entries.slice(0, start)];

    const urls = new Map<string, string>(); // pid → page url
    for (const [sid, size] of ordered) {
      if (deadline && Date.now() > deadline) break;
      for (let page = 1; page <= 40; page++) {
        const html = await politeGet(`${BASE}product.php?sid=${sid}&name=${size}${page > 1 ? `&page=${page}` : ""}`);
        let added = 0;
        for (const m of html.matchAll(/href=['"](product-detail\.php\?[^'"]*pid=(\d+)[^'"]*)['"]/g)) {
          if (!urls.has(m[2])) {
            urls.set(m[2], BASE + decode(m[1]));
            added++;
          }
        }
        if (added === 0 || !html.includes(`page=${page + 1}`)) break;
      }
    }
    return [...urls.values()];
  },

  urlKey: (url) => pick(url, /[?&]pid=(\d+)/) ?? url,

  parse(html, url) {
    const title = text(pick(html, /<h1 class="breadcrumb-title[^"]*">([\s\S]*?)<\/h1>/));
    const pname = pick(url, /[?&]pname=([^&]+)/);
    if (!title || !pname) return null;

    const row = (label: string) => text(pick(html, new RegExp(`<th>[\\s\\S]*?${label}\\s*<\\/th>\\s*<td>([\\s\\S]*?)<\\/td>`, "i"))) || null;
    const image = pick(html, /data-fancybox="gallery"\s+href="(uploads\/products\/[^"]+)"/);

    // "IRIS STONE NERO" → series "Iris Stone", colour "Nero", the way the first import filed them.
    const name = title.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
    const words = name.split(" ");
    const colour = words.length > 1 ? words[words.length - 1] : null;

    return {
      url,
      name,
      code: decodeURIComponent(pname).toUpperCase(),
      range: null,
      finish: row("Finish"),
      color: colour,
      size: row("Size"),
      collection: words.length > 1 ? words.slice(0, -1).join(" ") : name,
      material: row("Collection"),
      description: null,
      mrp: null,
      imageUrl: image ? BASE + image : null,
      categoryHints: ["tiles"],
    };
  },
};
