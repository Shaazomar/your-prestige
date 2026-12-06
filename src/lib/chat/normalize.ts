/**
 * Message normalisation: lower-case, tidy punctuation, fix the misspellings
 * and shorthand visitors actually type, and fuzzy-correct words that are one
 * or two keystrokes away from something the site sells.
 */

const SPELLING: Record<string, string> = {
  jaguar: "jaquar", jacquar: "jaquar", jaqaur: "jaquar", jaquer: "jaquar", jaqar: "jaquar",
  esco: "essco", artise: "artize", artiz: "artize", kajeria: "kajaria", kajariya: "kajaria", somani: "somany",
  jacuzi: "jacuzzi", jakuzzi: "jacuzzi", jaccuzi: "jacuzzi",
  tiels: "tiles", tyles: "tiles", tils: "tiles", tile: "tiles",
  commod: "commode", comode: "commode", comod: "commode", toilette: "toilet",
  geysar: "geyser", gyser: "geyser", geezer: "geyser", geysers: "geyser",
  shwer: "shower", showr: "shower", showers: "shower",
  bathtube: "bathtub", bathtubs: "bathtub",
  wasbasin: "washbasin", washbasins: "washbasin", basins: "basin",
  faucet: "faucet", faucets: "faucet", taps: "tap", mixers: "mixer",
  showroon: "showroom", showrom: "showroom", shoroom: "showroom", showrooms: "showroom", store: "showroom",
  adress: "address", addres: "address", loaction: "location", locaton: "location",
  timimg: "timings", timing: "timings", timeing: "timings", hrs: "hours",
  whatsap: "whatsapp", watsapp: "whatsapp", whatsup: "whatsapp", wa: "whatsapp",
  pls: "please", plz: "please", thx: "thanks", thnx: "thanks", thanku: "thanks", ty: "thanks",
  u: "you", ur: "your", r: "are", wat: "what", wht: "what", hw: "how", abt: "about",
  mangalore: "mangaluru", manglore: "mangaluru", mlore: "mangaluru", moodabidri: "moodbidri", mudbidri: "moodbidri", moodabidre: "moodbidri",
  colour: "color", colours: "color", colors: "color", grey: "gray",
  matte: "matt", glossy: "gloss",
};

export function normalize(text: string): string {
  const cleaned = text
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/₹/g, " rs ")
    .replace(/(\d)\s*[×*]\s*(\d)/g, "$1x$2")
    .replace(/[^a-z0-9&.+/x\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return cleaned
    .split(" ")
    .map((w) => SPELLING[w] ?? w)
    .join(" ");
}

export function tokens(text: string): string[] {
  return text.split(/[\s/,-]+/).filter(Boolean);
}

/** Levenshtein distance, early exit past `max`. */
export function editDistance(a: string, b: string, max = 2): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let best = i;
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      best = Math.min(best, cur[j]);
    }
    if (best > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}

/** The vocabulary word a typo most likely meant, or null. Short words must match exactly. */
export function closest(word: string, vocabulary: Iterable<string>): string | null {
  if (word.length < 4) return null;
  const allowed = word.length >= 7 ? 2 : 1;
  let best: string | null = null;
  let bestD = allowed + 1;
  for (const v of vocabulary) {
    if (v === word) return v;
    if (Math.abs(v.length - word.length) > allowed) continue;
    const d = editDistance(word, v, allowed);
    if (d < bestD) {
      bestD = d;
      best = v;
    }
  }
  return best;
}

/** Light stemmer for comparing FAQ questions: plural and -ing forms collapse. */
export function stem(w: string): string {
  return w.replace(/(ies)$/, "y").replace(/(ing|ed|es|s)$/, "");
}

const STOP = new Set(
  "a an the is are am do does did can could would will shall should i you we they it me my your our of to in on for at by with and or from this that these those what which how when where who whom there here be have has had any some please about".split(" ")
);

export function contentWords(text: string): string[] {
  return tokens(text).filter((w) => !STOP.has(w) && w.length > 1).map(stem);
}
