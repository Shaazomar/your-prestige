/** Small HTML helpers. The sites are scraped with patterns, not a DOM parser. */

const NAMED: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", rsquo: "’", lsquo: "‘", ndash: "–", mdash: "—" };

export function decode(s: string): string {
  return s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&([a-z]+);/gi, (m, n) => NAMED[n.toLowerCase()] ?? m);
}

/** Visible text of a fragment: tags gone, entities decoded, whitespace collapsed. */
export function text(fragment: string | null | undefined): string {
  if (!fragment) return "";
  return decode(fragment.replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ").replace(/<br\s*\/?>/gi, " ").replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

/** First capture group of the first match, or null. */
export function pick(html: string, re: RegExp): string | null {
  const m = re.exec(html);
  return m ? (m[1] ?? null) : null;
}

export function meta(html: string, property: string): string | null {
  const m =
    new RegExp(`<meta[^>]+(?:property|name)="${property}"[^>]+content="([^"]*)"`, "i").exec(html) ??
    new RegExp(`<meta[^>]+content="([^"]*)"[^>]+(?:property|name)="${property}"`, "i").exec(html);
  return m ? decode(m[1]).trim() : null;
}

/** Every `<loc>` of a sitemap. */
export function sitemapLocs(xml: string): string[] {
  return [...xml.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)].map((m) => decode(m[1]).replace(/&amp;/g, "&"));
}

/** "₹ 3,850.00" → 3850. Null when there is no usable number. */
export function rupees(s: string | null | undefined): number | null {
  const n = Number((s ?? "").replace(/[^0-9.]/g, ""));
  return Number.isFinite(n) && n > 0 ? n : null;
}

/** Names of the entries of a schema.org BreadcrumbList, if the page has one. */
export function breadcrumbNames(html: string): string[] {
  for (const m of html.matchAll(/<script[^>]*ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const data = JSON.parse(m[1].replace(/[\u0000-\u001f]+/g, " "));
      for (const node of Array.isArray(data) ? data : (data["@graph"] ?? [data])) {
        if (node?.["@type"] === "BreadcrumbList") {
          return (node.itemListElement ?? []).map((i: { name?: string }) => decode(String(i.name ?? "")).trim()).filter(Boolean);
        }
      }
    } catch {
      /* a malformed block is skipped, not fatal */
    }
  }
  return [];
}
