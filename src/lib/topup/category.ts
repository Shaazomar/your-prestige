/**
 * Suggests one of the existing categories from the words on a product page.
 * It never invents a category: when nothing matches it answers null and the
 * draft is left for a person to file. The suggestion is only a head start,
 * since every new product is reviewed before it goes live.
 */
const RULES: [slug: string, pattern: RegExp][] = [
  ["switches-sockets", /\b(switch(es)?|sockets?|dimmers?|fan regulator|modular)\b/],
  ["shower-enclosures", /\b(enclosures?|cubicles?|shower (door|partition)|sliding door)\b/],
  ["water-heaters", /\b(geysers?|water heaters?|heat pumps?)\b/],
  ["flushing-systems", /\b(flush(ing)? (valve|plate|tank|system|cock)|control plate|urinal sensor|concealed (cistern|installation)|i-flush|stop cock (&|and) flush)\b/],
  // Bath fittings that merely mention a tub belong with the faucets, not the tubs.
  ["faucets", /\bbath ?tub (spouts?|fillers?|mixers?)|\b(spouts?|fillers?)\b.*bath ?tub/],
  ["bath-fittings", /\bbath ?tub (accessor(y|ies)|drain)|\bdrain ?pipe\b/],
  ["whirlpools", /\b(whirlpools?|combi systems?|water systems?)\b/],
  ["spas", /\b(spas?|hot ?tubs?|swim spas?|jacuzzi|hydro swim)\b/],
  ["bathtubs", /\b(bath ?tubs?|free ?-?standing|built[- ]in bath)\b/],
  ["wellness", /\b(saunas?|steam|steam (cabin|generator|enclosure)s?|massage|hydro)\b/],
  ["lighting", /\b(lights?|lamps?|led|downlights?|spotlights?|luminaires?|lighting|bulbs?)\b/],
  ["faucets", /\b(mixers?|taps?|faucets?|bib ?cocks?|pillar cocks?|sink cocks?|spouts?|diverters?|stop ?cocks?|angle valves?|cocks?)\b/],
  ["showers", /\b(showers?|rain ?(fall|joy|shower)?|overhead|shower arms?|shower pipes?)\b/],
  ["sanitary", /\b(wc|ewc|basins?|urinals?|pedestals?|cisterns?|toilets?|bidets?|commodes?|squatting|sanitaryware|wash ?basins?)\b/],
  ["accessories", /\b(towel|soap|holders?|hooks?|rails?|tumblers?|shelf|shelves|accessor(y|ies)|paper|brush|rings?)\b/],
];

export function suggestCategorySlug(hints: string[]): { slug: string; because: string } | null {
  if (hints.some((h) => h.toLowerCase() === "tiles")) return { slug: "tiles", because: "tile brand" };
  for (const [slug, pattern] of RULES) {
    for (const hint of hints) {
      const m = pattern.exec(hint.toLowerCase());
      if (m) return { slug, because: `"${m[0]}"` };
    }
  }
  return null;
}
