import type { Extracted } from "./entities";

/**
 * Intent scoring. Each intent lists weighted patterns over the normalised
 * message; the highest total wins if it clears a threshold. Extracted
 * entities add evidence (a brand or category makes a product question
 * likelier). Plain, inspectable rules: a wrong answer can be traced to the
 * pattern that caused it and fixed in one line.
 */

export type Intent =
  | "greet" | "thanks" | "bye" | "how_are_you" | "who_are_you" | "help"
  | "affirm" | "deny" | "human" | "callback"
  | "products" | "price" | "stock" | "brands" | "compare"
  | "showroom" | "hours" | "contact" | "visit" | "quote"
  | "delivery" | "installation" | "warranty" | "offers" | "catalogue" | "returns" | "payment" | "dealer" | "reset";

type Rule = [RegExp, number];

const RULES: Record<Intent, Rule[]> = {
  greet: [[/^(hi+|hello+|hey+|hii+|hai|good (morning|afternoon|evening)|namaste|namaskara|yo|greetings)\b/, 3]],
  thanks: [[/\b(thanks|thank you|thank|great help|appreciate|awesome|perfect|cool|nice)\b/, 3]],
  bye: [[/\b(bye|goodbye|see you|tata|cya|good night)\b/, 4], [/\b(that'?s all|nothing else|no more questions)\b/, 3.5]],
  how_are_you: [[/\bhow (are|r) (you|u)\b|\bhow is it going\b|\bhows it going\b/, 4]],
  who_are_you: [[/\b(who are you|are you (a )?(bot|human|real|robot|person)|is this a bot|your name|what are you)\b/, 4]],
  help: [[/^(help|menu|options|what can you do|what do you do|start)\b|\bwhat can you (do|help)\b/, 4]],
  affirm: [[/^(yes|yeah|yep|yup|sure|ok|okay|okk|fine|please do|go ahead|correct|right|alright|definitely|of course)\b/, 3]],
  deny: [[/^(no|nope|nah|not now|not really|later|skip|cancel|stop|never ?mind)\b/, 3]],
  human: [[/\b(human|real person|agent|executive|someone|talk to (a )?(person|someone|staff|team)|speak to|customer care|support team|representative)\b/, 4]],
  callback: [[/\b(call ?back|call me|callback|ring me|contact me|reach me|get in touch with me)\b/, 5]],
  products: [
    [/\b(show|looking for|want|need|search|find|suggest|recommend|options?|designs?|models?|range|collection|latest|new|best|any|do you have|do you sell|do you stock|available in)\b/, 1.5],
    [/\b(buy|purchase|ideas?|catalog of)\b/, 1],
  ],
  price: [[/\b(price|prices|pricing|cost|costs|rate|rates|how much|mrp|expensive|cheap|budget|affordable|discount price|quotation price)\b/, 4]],
  stock: [[/\b(in stock|stock|available|availability|ready stock|out of stock)\b/, 3]],
  brands: [[/\b(brands?|which companies|what companies|makes|manufacturers?)\b/, 3]],
  compare: [[/\b(compare|comparison|difference between|vs|versus|better)\b/, 3]],
  showroom: [[/\b(showroom|address|location|located|where are you|where is|directions?|map|near me|nearest|branch|branches|outlet)\b/, 4]],
  hours: [[/\b(timings|hours|open|opening|closing|close|closed|working hours|sunday|today|holiday|what time)\b/, 3.5]],
  contact: [[/\b(phone|number|contact|email|mail|call you|whatsapp)\b/, 3]],
  visit: [[/\b(visit|book (a )?(visit|appointment|slot)|appointment|come (to|down)|walk in|consultation)\b/, 4.5]],
  quote: [[/\b(quote|quotation|estimate|estimation|bulk|project price|for my (house|home|project|site|villa|flat|apartment)|square feet|sq ?ft|sqft)\b/, 4]],
  delivery: [[/\b(deliver|delivery|shipping|ship|transport|courier|send to)\b/, 4]],
  installation: [[/\b(install|installation|fitting service|fix it|plumber|mason|laying|fitter)\b/, 4]],
  warranty: [[/\b(warranty|guarantee|guaranty|service centre|service center|repair|complaint|spare parts?)\b/, 4]],
  offers: [[/\b(offers?|deals?|discounts?|sale|promotion|coupon|cashback)\b/, 4]],
  catalogue: [[/\b(catalogue|brochure|pdf|e-?catalog|download)\b/, 4]],
  returns: [[/\b(return|refund|exchange|replace|replacement|cancel order)\b/, 4]],
  payment: [[/\b(payment|pay|upi|card|emi|cash|credit|gst invoice|invoice)\b/, 3.5]],
  dealer: [[/\b(dealer|dealership|distributor|franchise|become a partner|trade|architect|contractor|builder)\b/, 3.5]],
  reset: [[/\b(start over|restart|reset|new search|clear)\b/, 4]],
};

export interface Scored {
  intent: Intent | null;
  score: number;
  runnerUp: Intent | null;
}

export function classify(text: string, ex: Extracted): Scored {
  const scores = new Map<Intent, number>();
  for (const [intent, rules] of Object.entries(RULES) as [Intent, Rule[]][]) {
    let s = 0;
    for (const [re, w] of rules) if (re.test(text)) s += w;
    if (s > 0) scores.set(intent, s);
  }

  // What the message names is evidence too.
  const add = (i: Intent, n: number) => scores.set(i, (scores.get(i) ?? 0) + n);
  if (ex.category) add("products", 3);
  if (ex.brand) add("products", ex.category ? 1 : 2);
  if (ex.color || ex.finish || ex.size) add("products", 1);
  if (ex.showroom) add("showroom", 1.5);

  // A greeting that also asks something is the question, not the greeting.
  const greetOnly = text.split(" ").length <= 4;
  if (!greetOnly) scores.delete("greet");
  // "Yes"/"no" only count as answers when they are most of the message.
  if (text.split(" ").length > 4) {
    scores.delete("affirm");
    scores.delete("deny");
  }
  // "Show me black taps under 5000": the product is the question; price is a constraint.
  if (scores.has("price") && (ex.category || ex.brand) && /\b(show|suggest|looking|want|need|under|below|within)\b/.test(text)) {
    add("products", 2);
  }

  const ranked = [...scores].sort((a, b) => b[1] - a[1]);
  const [top, second] = ranked;
  if (!top || top[1] < 2.5) return { intent: null, score: top?.[1] ?? 0, runnerUp: top?.[0] ?? null };
  return { intent: top[0], score: top[1], runnerUp: second?.[0] ?? null };
}
