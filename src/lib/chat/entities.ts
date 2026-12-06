import { closest, tokens } from "./normalize";
import type { Knowledge, KbShowroom } from "./types";

/**
 * Pulls the concrete things a message names out of normalised text. Every
 * matcher is anchored to real site data (brand and category names, showroom
 * places) or to a closed word list, so it never invents a filter.
 */

/** Words a visitor uses → category slug. Only slugs that exist on the site are used. */
const CATEGORY_WORDS: [slug: string, pattern: RegExp][] = [
  ["spas", /\b(spas?|hot tubs?|swim spas?|jacuzzis?)\b/],
  ["whirlpools", /\b(whirlpools?|jacuzzi bath|massage (bath|tub))\b/],
  ["bathtubs", /\b(bathtub|bath tub|tubs?|free ?standing tub)\b/],
  ["water-heaters", /\b(geyser|water heaters?|heaters?|heat pumps?)\b/],
  ["shower-enclosures", /\b(enclosures?|shower (cubicle|partition|glass|door)s?|cubicles?)\b/],
  ["flushing-systems", /\b(flush(ing)?( valves?| plates?| tanks?| systems?)?|cisterns? concealed|concealed cisterns?)\b/],
  ["sanitary", /\b(sanitary ?ware|sanitary|toilets?|commode|wc|western|closets?|basins?|washbasin|wash basin|urinals?|bidets?|pedestals?|vanity|vanities)\b/],
  ["showers", /\b(shower|rain ?shower|overhead|hand ?shower|shower ?head|body jets?)\b/],
  ["faucets", /\b(tap|mixer|faucet|bib ?cock|pillar ?cock|sink cock|diverter|spout)\b/],
  ["accessories", /\b(accessor(y|ies)|towel (rail|ring|rack)s?|soap (dish|dispenser)s?|robe hooks?|tumbler holders?|paper holders?|shelf|shelves)\b/],
  ["lighting", /\b(lights?|lamps?|lighting|downlights?|spotlights?|chandeliers?|led)\b/],
  ["switches-sockets", /\b(switch(es)?|sockets?|switchboard|modular switch)\b/],
  ["wellness", /\b(steam|sauna|wellness)\b/],
  ["bath-fittings", /\b(bath fittings?|cp fittings?|angle valves?|stop ?cocks?|health faucets?|drains?|gratings?)\b/],
  ["tile-adhesives-chemicals", /\b(adhesives?|grouts?|tile (glue|chemicals?)|epoxy)\b/],
  ["tiles", /\b(tiles|flooring|floor|wall cladding|vitrified|gvt|pgvt|porcelain|ceramic|marble|granite|slabs?|wooden tiles|parking tiles|kitchen tiles|bathroom tiles)\b/],
  ["bathware", /\b(bathware|bathroom fittings|bathroom products|bath products)\b/],
];

export const COLORS = [
  "rose gold", "black chrome", "gun metal", "white", "black", "gray", "silver", "beige", "brown", "blue", "green", "gold", "chrome", "ivory",
  "cream", "red", "pink", "copper", "bronze", "graphite", "walnut", "oak", "teak", "wenge", "nero", "bianco", "crema", "marfil",
];
export const FINISHES = ["matt", "gloss", "polished", "satin", "brushed", "rustic", "carving", "lappato", "sugar", "high gloss", "glazed", "textured", "wooden", "stone", "pvd"];

export interface Extracted {
  brand?: string;
  category?: string;
  color?: string;
  finish?: string;
  size?: string;
  showroom?: KbShowroom;
  phone?: string;
  name?: string;
  budget?: number;
  room?: string;
}

export function extract(text: string, kb: Knowledge): Extracted {
  const out: Extracted = {};
  const words = tokens(text);

  // Brand: exact name, then a one/two-letter typo of a single-word name.
  for (const b of [...kb.brands].sort((a, b) => b.name.length - a.name.length)) {
    const n = b.name.toLowerCase();
    if (new RegExp(`(^|\\s)${n.replace(/[.*+?^${}()|[\]\\&]/g, "\\$&")}(\\s|$)`).test(text)) {
      out.brand = b.name;
      break;
    }
  }
  if (!out.brand) {
    const single = new Map(kb.brands.filter((b) => !/\s/.test(b.name) && b.name.length >= 5).map((b) => [b.name.toLowerCase(), b.name]));
    for (const w of words) {
      const hit = closest(w, single.keys());
      if (hit) {
        out.brand = single.get(hit);
        break;
      }
    }
  }

  const slugs = new Set(kb.categories.map((c) => c.slug));
  for (const [slug, re] of CATEGORY_WORDS) {
    if (slugs.has(slug) && re.test(text)) {
      out.category = slug;
      break;
    }
  }
  if (!out.category) {
    for (const c of kb.categories) {
      if (text.includes(c.name.toLowerCase())) {
        out.category = c.slug;
        break;
      }
    }
  }

  out.color = COLORS.find((c) => new RegExp(`\\b${c}\\b`).test(text));
  out.finish = FINISHES.find((f) => new RegExp(`\\b${f}\\b`).test(text));

  const mm = /\b(\d{2,4})\s*x\s*(\d{2,4})\s*(mm|cm)?\b/.exec(text);
  const ft = /\b(\d)\s*(?:x|by)\s*(\d)\s*(?:ft|feet|foot)?\b/.exec(text);
  if (mm) {
    const factor = mm[3] === "cm" || (Number(mm[1]) < 200 && Number(mm[2]) < 300) ? 10 : 1;
    out.size = `${Number(mm[1]) * factor}x${Number(mm[2]) * factor}`;
  } else if (ft && /ft|feet|foot|by/.test(text)) {
    // Tile sizes in feet are nominal: 2x2 ft is sold as 600x600 mm.
    out.size = `${Number(ft[1]) * 300}x${Number(ft[2]) * 300}`;
  }

  const phone = /(?:\+?91[\s-]?)?\b([6-9]\d{4})[\s-]?(\d{5})\b/.exec(text.replace(/[^\d\s+-]/g, " "));
  if (phone) out.phone = `+91${phone[1]}${phone[2]}`;

  const named = /\b(?:my name is|my name s|this is|i am|im|name is)\s+([a-z][a-z.]{1,20}(?:\s[a-z][a-z.]{1,20})?)\b/.exec(text);
  if (named && !/\b(looking|interested|from|in|at|searching|not|just|fine|good|here|planning|back|later|now|today|tomorrow|calling|asking|sure|ok|okay|a|an|the|very|so)\b/.test(named[1])) out.name = titleCase(named[1]);

  const budget = /\b(?:under|below|within|less than|upto|up to|budget(?: of| is)?|around|max)\s*(?:rs\.?\s*)?(\d+(?:\.\d+)?)\s*(k|thousand|lakh|lakhs|l)?\b/.exec(text);
  if (budget) {
    const unit = budget[2] ?? "";
    out.budget = Number(budget[1]) * (/^k|thousand/.test(unit) ? 1000 : /^l/.test(unit) ? 100000 : 1);
  }

  out.room = (/\b(bathroom|kitchen|living room|bedroom|balcony|outdoor|parking|terrace|staircase|commercial|office|hotel|elevation|pooja room)\b/.exec(text) ?? [])[1];
  out.showroom = matchShowroom(text, kb.showrooms) ?? undefined;
  return out;
}

export function matchShowroom(text: string, showrooms: KbShowroom[]): KbShowroom | null {
  for (const s of showrooms) {
    const keys = [s.locality, s.slug.replace(/-/g, " "), s.name]
      .filter((k): k is string => !!k)
      .map((k) => k.toLowerCase());
    if (keys.some((k) => k.length > 3 && text.includes(k))) return s;
  }
  // A city with exactly one showroom picks it; Mangaluru has several and does not.
  const byCity = showrooms.filter((s) => text.includes(s.city.toLowerCase()));
  return byCity.length === 1 ? byCity[0] : null;
}

/** The visitor's bare reply when we asked for their name ("Rahul", "it's Priya S"). */
export function bareName(raw: string): string | null {
  const t = raw.trim().replace(/^(it'?s|its|i'?m|im|this is|my name is|name is|call me)\s+/i, "").replace(/[.!]+$/, "");
  if (!/^[A-Za-z][A-Za-z.]{1,20}(\s[A-Za-z][A-Za-z.]{0,20}){0,2}$/.test(t)) return null;
  if (/^(yes|no|ok|okay|sure|hi|hello|hey|thanks|thank you|nope|yeah|yep|fine|later|skip|cancel)$/i.test(t)) return null;
  return titleCase(t);
}

function titleCase(s: string) {
  return s.toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase());
}
