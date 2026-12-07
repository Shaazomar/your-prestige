/**
 * Product search: pure matching and ranking, no database.
 *
 * Rules that keep results on-topic:
 *  - every word typed must match (brand, name, type, colour, finish, size or
 *    code); long descriptions are not searched, because a faucet whose blurb
 *    mentions "basin" is not a basin;
 *  - words match from their start ("bas" → basin, but "tap" never "stapled");
 *  - the thing asked for outranks its parts: "basin" lists basins before
 *    basin mixers and basin wastes;
 *  - common names are understood (toilet/WC/commode, geyser, tap/faucet) and
 *    small typos are corrected.
 */

export interface SearchDoc {
  id: string;
  name: string;
  brand: string;
  category: string;
  parentCategory: string;
  collection: string;
  codes: string[];
  size: string;
  color: string;
  finish: string;
  material: string;
  featured: boolean;
  views: number;
}

interface Prepared {
  doc: SearchDoc;
  name: string;
  nameWords: string[];
  brand: string[];
  category: string[];
  parent: string[];
  collection: string[];
  look: string[];
  material: string[];
  size: string;
  codes: string[];
}

export interface SearchIndex {
  docs: Prepared[];
  /** word → how many products use it; drives typo correction. */
  vocabulary: Map<string, number>;
  /** Words that name a brand. */
  brandWords: Set<string>;
}

export function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/(\d)\s*[x×*]\s*(?=\d)/g, "$1x")
    .replace(/(\d)\s*mm\b/g, "$1")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function singular(w: string): string {
  if (w.length <= 3 || /\d/.test(w) || w.endsWith("ss")) return w;
  if (w.endsWith("ies")) return `${w.slice(0, -3)}y`;
  if (/(ches|shes|xes)$/.test(w)) return w.slice(0, -2);
  return w.endsWith("s") ? w.slice(0, -1) : w;
}

const words = (text: string) => normalize(text).split(" ").filter(Boolean).map(singular);

/** Words people type → any of these is as good. */
const SYNONYMS: string[][] = [
  ["toilet", "wc", "commode", "ewc", "closet"],
  ["tap", "faucet", "mixer", "cock"],
  ["geyser", "heater"],
  ["bathtub", "tub"],
  ["grey", "gray"],
  ["matt", "matte"],
  ["light", "lighting", "lamp"],
];

const STOPWORDS = new Set(["a", "an", "the", "for", "with", "of", "in", "and", "or", "price", "buy", "show", "me", "new", "best"]);

/** A word after the one asked for that turns it into a different thing ("basin mixer"). */
const ACCESSORY = new Set([
  "mixer", "tap", "cock", "faucet", "spout", "waste", "coupling", "trap", "stand", "pipe", "kit", "arm", "hose", "tube",
  "holder", "hook", "bracket", "drain", "cover", "seat", "enclosure", "door", "connector", "extension", "flange", "stopper",
  "roll", "brush", "paper",
]);

export function buildIndex(docs: SearchDoc[]): SearchIndex {
  const vocabulary = new Map<string, number>();
  const prepared = docs.map((doc) => {
    const p: Prepared = {
      doc,
      name: normalize(doc.name),
      nameWords: words(doc.name),
      brand: words(doc.brand),
      category: words(doc.category),
      parent: words(doc.parentCategory),
      collection: words(doc.collection),
      look: [...words(doc.color), ...words(doc.finish)],
      material: words(doc.material),
      size: normalize(doc.size).replace(/ /g, ""),
      codes: doc.codes.map((c) => normalize(c).replace(/ /g, "")).filter(Boolean),
    };
    for (const w of new Set([...p.nameWords, ...p.brand, ...p.category, ...p.collection, ...p.look])) {
      if (!/\d/.test(w)) vocabulary.set(w, (vocabulary.get(w) ?? 0) + 1);
    }
    return p;
  });
  return { docs: prepared, vocabulary, brandWords: new Set(prepared.flatMap((p) => p.brand)) };
}

export function queryTokens(query: string): string[] {
  const text = normalize(query).replace(/\bwash ?basins?\b/g, "basin");
  const all = text.split(" ").filter(Boolean).map(singular);
  const useful = all.filter((w) => !STOPWORDS.has(w));
  return (useful.length ? useful : all).slice(0, 8);
}

function distance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const rows: number[][] = [Array.from({ length: b.length + 1 }, (_, j) => j)];
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let d = Math.min(rows[i - 1][j] + 1, row[j - 1] + 1, rows[i - 1][j - 1] + cost);
      // Swapped neighbours ("shwoer") count as one mistake.
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d = Math.min(d, rows[i - 2][j - 2] + 1);
      row.push(d);
    }
    rows.push(row);
  }
  return rows[a.length][b.length];
}

/** Replace a word nothing in the catalogue starts with by the closest one that exists. */
function correct(token: string, vocabulary: Map<string, number>): string {
  if (token.length < 4 || /\d/.test(token)) return token;
  for (const w of vocabulary.keys()) if (w.startsWith(token)) return token;
  if (SYNONYMS.some((g) => g.includes(token))) return token;
  const max = token.length >= 6 ? 2 : 1;
  let best = token;
  let bestD = max + 1;
  let bestN = 0;
  for (const [w, n] of vocabulary) {
    if (w[0] !== token[0]) continue;
    const d = distance(token, w, max);
    if (d < bestD || (d === bestD && n > bestN)) {
      best = w;
      bestD = d;
      bestN = n;
    }
  }
  return bestD <= max ? best : token;
}

/** 0 = no match; otherwise how strong the best match for this word is. */
function scoreWord(p: Prepared, token: string, brandWords: Set<string>): number {
  // A brand name means that brand: "jaquar" is not every "Essco by Jaquar" listing.
  if (brandWords.has(token)) return p.brand.includes(token) ? 9 : 0;
  if (/\d/.test(token)) {
    if (p.size.includes(token)) return 8;
    if (p.nameWords.some((w) => w.startsWith(token))) return 7;
    if (p.codes.some((c) => c.includes(token))) return 6;
    return 0;
  }
  let best = 0;
  const alts = SYNONYMS.find((g) => g.includes(token)) ?? [token];
  for (const alt of alts) {
    // What was actually typed beats a synonym of it.
    const own = alt === token ? 1 : 0.8;
    const field = (list: string[], exact: number, prefix: number) => {
      // Short words must match whole, or "tub" would find "tube".
      if (list.includes(alt)) best = Math.max(best, exact * own);
      else if (alt.length >= 3 && alt !== "tub" && alt !== "tap" && list.some((w) => w.startsWith(alt))) best = Math.max(best, prefix * own);
    };
    field(p.nameWords, 10, 6);
    field(p.brand, 9, 7);
    field(p.category, 9, 7);
    field(p.look, 6, 4);
    field(p.collection, 6, 4);
    field(p.parent, 3, 2);
    field(p.material, 3, 2);
  }
  if (!best && token.length >= 4 && p.codes.some((c) => c.startsWith(token))) best = 5;
  return best;
}

export interface Ranked {
  ids: string[];
  /** The query actually used, when a typo was corrected. */
  corrected: string | null;
}

export function search(index: SearchIndex, query: string): Ranked {
  const raw = queryTokens(query);
  if (raw.length === 0) return { ids: [], corrected: null };

  // An article code, typed with or without its dashes and spaces.
  const compact = normalize(query).replace(/ /g, "");
  if (compact.length >= 5 && /\d/.test(compact) && !/^\d+x\d+$/.test(compact)) {
    const hits = index.docs.filter((p) => p.codes.some((c) => c.includes(compact)));
    if (hits.length) {
      hits.sort((a, b) => Number(b.codes.includes(compact)) - Number(a.codes.includes(compact)));
      return { ids: hits.map((p) => p.doc.id), corrected: null };
    }
  }

  // On its own, "toilet" means the WC; many basins are listed as "toilet wash basin".
  const asked = raw.length === 1 && raw[0] === "toilet" ? ["wc"] : raw;
  const tokens = asked.map((t) => correct(t, index.vocabulary));
  const corrected = tokens.join(" ") !== asked.join(" ") ? tokens.join(" ") : null;
  const phrase = tokens.join(" ");
  const head = tokens[tokens.length - 1];

  const scored: { p: Prepared; score: number }[] = [];
  outer: for (const p of index.docs) {
    let score = 0;
    for (const t of tokens) {
      const s = scoreWord(p, t, index.brandWords);
      if (!s) continue outer;
      score += s;
    }
    const joined = p.nameWords.join(" ");
    if (tokens.length > 1 && joined.includes(phrase)) score += 14;
    if (joined.startsWith(phrase)) score += 3;
    const alts = SYNONYMS.find((g) => g.includes(head)) ?? [head];
    const at = p.nameWords.findIndex((w) => alts.includes(w));
    if (at >= 0) {
      const next = p.nameWords[at + 1];
      // "basin mixer" is not a basin, and "hose for hand shower" is not a shower.
      const partFor = p.nameWords.indexOf("for");
      if ((next && ACCESSORY.has(next) && !tokens.includes(next)) || (partFor >= 0 && partFor < at)) score -= 9;
    }
    if (p.category.includes(head)) score += 6;
    scored.push({ p, score });
  }

  scored.sort(
    (a, b) =>
      b.score - a.score ||
      Number(b.p.doc.featured) - Number(a.p.doc.featured) ||
      b.p.doc.views - a.p.doc.views ||
      a.p.name.length - b.p.name.length ||
      a.p.doc.id.localeCompare(b.p.doc.id)
  );
  return { ids: scored.map((s) => s.p.doc.id), corrected };
}

/** Whether a short label (brand or category name) answers the query. */
export function labelMatches(label: string, query: string): boolean {
  const tokens = queryTokens(query);
  const have = words(label);
  return tokens.length > 0 && tokens.some((t) => {
    const alts = SYNONYMS.find((g) => g.includes(t)) ?? [t];
    return alts.some((a) => a.length >= 3 && have.some((w) => w.startsWith(a)));
  });
}
