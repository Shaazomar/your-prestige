import { normalize, contentWords } from "./normalize";
import { extract, bareName, type Extracted } from "./entities";
import { classify, type Intent } from "./intents";
import type { ChatReply, ChatState, Flow, Knowledge, KbShowroom, ProductFilters, Tools } from "./types";
import { EMPTY_STATE } from "./types";

/**
 * The conversation engine: one visitor message in, one reply out. Pure apart
 * from the injected `tools`, so it can be tested without a database.
 *
 * Order of reasoning for each message:
 *   1. If the last reply asked for something (a name, a number, a showroom),
 *      try to read this message as that answer.
 *   2. Otherwise classify the message and extract what it names.
 *   3. A message that only adds a detail ("in black", "Jaquar ones") refines
 *      the product search already under way.
 *   4. Unrecognised messages are checked against the FAQs before the
 *      assistant admits it did not understand.
 */

const MAX_CARDS = 4;

/** Varied wording, chosen deterministically from the turn so tests are stable. */
function pick<T>(options: T[], state: ChatState, salt = 0): T {
  return options[(state.turns * 7 + salt) % options.length];
}

function waHref(kb: Knowledge, body: string): string {
  const text = `${kb.whatsappGreeting}\n\n${body}`.trim();
  return `https://wa.me/${kb.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`;
}

function categoryName(kb: Knowledge, slug?: string): string | null {
  return kb.categories.find((c) => c.slug === slug)?.name ?? null;
}

function describe(kb: Knowledge, f: ProductFilters, wanted: ChatState["wanted"]): string {
  const bits = [wanted.color, wanted.finish, f.brand, categoryName(kb, f.category)?.toLowerCase(), wanted.size ? `(${wanted.size} mm)` : null, f.q ? `"${f.q}"` : null];
  return bits.filter(Boolean).join(" ") || "products";
}

function listingHref(f: ProductFilters): string {
  const sp = new URLSearchParams();
  if (f.category) sp.set("category", f.category);
  if (f.brand) sp.set("brand", f.brand);
  if (f.color) sp.set("colour", f.color);
  if (f.finish) sp.set("finish", f.finish);
  if (f.size) sp.set("size", f.size);
  // The listing takes one text query; the most specific word narrows it most.
  const q = f.q ?? [...(f.terms ?? [])].sort((a, b) => b.length - a.length)[0];
  if (q) sp.set("q", q);
  const qs = sp.toString();
  return `/products${qs ? `?${qs}` : ""}`;
}

function reply(state: ChatState, intent: string, messages: string[], extra: Partial<ChatReply> = {}, understood = true): ChatReply {
  return { messages, state: { ...state, lastIntent: intent, misses: understood ? 0 : state.misses }, intent, understood, ...extra };
}

const START_CHIPS = ["Bathware", "Tiles", "Find a showroom", "Book a visit", "Get a quote"];

/** Questions that can interrupt a booking without abandoning it. */
const ASIDES = new Set(["hours", "showroom", "contact", "delivery", "installation", "warranty", "returns", "payment", "offers", "price", "stock", "who_are_you", "faq", "brands", "catalogue"]);

const RESUME: Record<NonNullable<ChatState["awaiting"]>, string> = {
  name: "May I have your name?",
  phone: "What's the best mobile number to reach you?",
  showroom: "Which showroom would you like to visit?",
  category: "What kind of product are you after?",
  confirm: "Shall I have the team call you?",
};

export async function respond(raw: string, prev: ChatState | null, kb: Knowledge, tools: Tools): Promise<ChatReply> {
  const out = await answer(raw, prev, kb, tools);
  // A side question in the middle of a booking: answer it, then pick the booking back up.
  const paused = prev?.flow && prev.awaiting;
  if (paused && ASIDES.has(out.intent) && !out.state.awaiting && !out.state.flow) {
    const what = prev.flow === "visit" ? "your visit" : prev.flow === "quote" ? "your quote" : "your callback";
    return {
      ...out,
      messages: [...out.messages, `Now, back to ${what} — ${RESUME[prev.awaiting!].charAt(0).toLowerCase()}${RESUME[prev.awaiting!].slice(1)}`],
      chips: ["Cancel"],
      state: { ...out.state, flow: prev.flow, awaiting: prev.awaiting, lead: prev.lead },
    };
  }
  return out;
}

async function answer(raw: string, prev: ChatState | null, kb: Knowledge, tools: Tools): Promise<ChatReply> {
  const state: ChatState = { ...EMPTY_STATE, ...(prev ?? {}), turns: (prev?.turns ?? 0) + 1 };
  const message = raw.slice(0, 500).trim();
  if (!message) return greet(state);

  const text = normalize(message);
  const ex = extract(text, kb);
  const { intent } = classify(text, ex);

  // 1. Answering a question we asked.
  if (state.awaiting) {
    const answered = await continueFlow(message, text, ex, intent, state, kb, tools);
    if (answered) return answered;
    state.awaiting = null;
    state.flow = null;
  }

  if (intent === "reset") return reply({ ...EMPTY_STATE, turns: state.turns }, "reset", ["Sure — let's start fresh. What are you looking for?"], { chips: START_CHIPS });

  // 2./3. Details that refine a search already under way.
  const refines = !intent || intent === "products" || intent === "affirm";
  if (refines && state.lastIntent === "products" && (ex.color || ex.finish || ex.size || ex.brand || ex.category)) {
    return products(state, ex, kb, tools, { refine: true });
  }
  if (/^(more|show more|see more|next|more options|others?)$/.test(text) && state.lastIntent === "products") {
    return reply(state, "products", ["You can browse the full list here — it updates as you filter."], {
      more: { label: `See all ${describe(kb, state.filters, state.wanted)}`, href: listingHref(state.filters) },
      chips: ["Get a quote", "Book a visit", "Start over"],
    });
  }

  // A close FAQ match beats a guess from a product word ("free tile samples"),
  // and a question about visits or quotes ("do I need an appointment?") gets
  // its answer rather than starting a booking.
  const asking = /\?\s*$|^(do|does|is|are|can|what|why|how|which|when|will|should)\b/.test(message.toLowerCase());
  if (!intent || intent === "products" || (asking && (intent === "visit" || intent === "quote"))) {
    const faq = matchFaq(text, kb, 0.6);
    if (faq) return reply(state, "faq", [faq.a], { chips: ["Browse products", "Talk to a person"] });
  }

  switch (intent) {
    case "greet":
      return greet(state);
    case "how_are_you":
      return reply(state, intent, [pick(["Doing well, thanks for asking!", "All good here, thank you!"], state), "What can I help you find today?"], { chips: START_CHIPS });
    case "who_are_you":
      return reply(state, intent, [
        `I'm the ${kb.businessName} virtual assistant — an automated helper, not a person.`,
        "I can find products, share showroom details and timings, and pass your request to our team. For anything I can't answer, a real person is a WhatsApp message away.",
      ], { chips: ["Talk to a person", ...START_CHIPS.slice(0, 3)] });
    case "help":
      return reply(state, intent, ["Here's what I can do:", "• Find tiles and bathware by brand, type, colour or size\n• Showroom addresses, timings and directions\n• Book a showroom visit or get a quote\n• Connect you with our team on WhatsApp"], { chips: START_CHIPS });
    case "thanks":
      return reply(state, intent, [pick(["You're welcome!", "Happy to help!", "Anytime!"], state), "Anything else you'd like to look at?"], { chips: ["No, that's all", "Book a visit", "Get a quote"] });
    case "bye":
      return reply(state, intent, [pick(["Thanks for stopping by — have a lovely day!", "Take care! We're here whenever you need us."], state)]);
    case "affirm":
      return reply(state, intent, ["Great! What would you like to look at?"], { chips: START_CHIPS });
    case "deny":
      return reply(state, intent, [pick(["No problem.", "Alright."], state), "If you need anything else, just ask."], { chips: START_CHIPS });
    case "products":
      return products(state, ex, kb, tools, { refine: false });
    case "price":
      return price(state, ex, kb);
    case "stock":
      return reply(state, intent, [
        "Availability changes day to day, so the showroom team confirms stock for each item.",
        "Shall I have them get back to you? It takes a name and a number.",
      ], { chips: ["Yes, call me back", "Chat on WhatsApp"], state: { ...state, awaiting: "confirm", flow: "callback" } });
    case "brands":
      return brands(state, kb);
    case "showroom":
      return showroom(state, ex, kb);
    case "hours":
      return hours(state, ex, kb);
    case "contact":
      return contact(state, kb);
    case "visit":
      return startFlow("visit", state, ex, kb, tools);
    case "quote":
      return startFlow("quote", state, ex, kb, tools);
    case "callback":
      return startFlow("callback", state, ex, kb, tools);
    case "human":
      return reply(state, intent, [
        "Of course — our team is on WhatsApp during showroom hours.",
        "Or leave your number and someone will call you back.",
      ], { links: [{ label: "Chat on WhatsApp", href: waHref(kb, "I'd like to speak to someone."), external: true }], chips: ["Call me back"] });
    case "offers":
      return reply(state, intent, ["Current offers are listed on our offers page, and showrooms often have in-store deals too."], { links: [{ label: "See offers", href: "/offers" }], chips: ["Get a quote", "Find a showroom"] });
    case "catalogue":
      return reply(state, intent, ["You can view and download brand catalogues here."], { links: [{ label: "Catalogues", href: "/catalogue" }], chips: ["Bathware", "Tiles"] });
    case "dealer":
      return reply(state, intent, ["We work with architects, builders and dealers on project pricing and priority sampling."], { links: [{ label: "Trade & dealer enquiries", href: "/become-dealer" }], chips: ["Get a quote", "Talk to a person"] });
    case "compare":
      return reply(state, intent, ["You can compare products side by side — tap \"Compare\" on any product, then open the compare page.", "Or tell me two products and I'll pull them up."], { links: [{ label: "Compare", href: "/compare" }] });
    case "delivery":
    case "installation":
    case "warranty":
    case "returns":
    case "payment":
      return policy(intent, text, state, kb);
  }

  // 4. Not an intent we know: the FAQs, then an honest miss.
  const faq = matchFaq(text, kb);
  if (faq) return reply(state, "faq", [faq.a], { chips: ["Browse products", "Talk to a person"] });
  if (ex.brand || ex.category) return products(state, ex, kb, tools, { refine: false });
  if (ex.showroom) return showroom(state, ex, kb);
  return miss(state, kb);
}

function greet(state: ChatState): ChatReply {
  const opener = state.turns > 1 ? pick(["Hello again!", "Hi there!"], state) : pick(["Hi! Welcome to Prestige.", "Hello! Welcome to Prestige."], state);
  return reply(state, "greet", [opener, "I'm the Prestige assistant. I can help you find tiles and bathware, check showroom timings, or book a visit. What are you looking for?"], { chips: START_CHIPS });
}

function miss(state: ChatState, kb: Knowledge): ChatReply {
  const misses = state.misses + 1;
  const base = { ...state, misses, lastIntent: "unknown" };
  if (misses >= 2) {
    return { ...reply(base, "unknown", ["I'm still not getting it, sorry — I'm an automated assistant and my knowledge is limited.", "Our team can help directly on WhatsApp, or I can take your number for a callback."], {
      links: [{ label: "Chat on WhatsApp", href: waHref(kb, "I have a question."), external: true }],
      chips: ["Call me back", "Start over"],
    }, false), state: base };
  }
  return { ...reply(base, "unknown", [
    pick(["Sorry, I didn't quite catch that.", "Hmm, I'm not sure I understood."], state),
    "You can ask me things like \"Jaquar showers\", \"white floor tiles 600x1200\" or \"showroom timings in Puttur\".",
  ], { chips: START_CHIPS }, false), state: base };
}

/* ——— Products ——— */

async function products(state: ChatState, ex: Extracted, kb: Knowledge, tools: Tools, opts: { refine: boolean }): Promise<ChatReply> {
  let filters: ProductFilters = { ...state.filters };
  let wanted = { ...state.wanted };

  const refining = opts.refine && !(ex.category && ex.category !== filters.category);
  if (!refining) {
    // A new search: keep nothing the visitor did not repeat.
    filters = {};
    wanted = {};
  }
  if (ex.category) filters.category = ex.category;
  if (ex.brand) filters.brand = ex.brand;
  if (ex.color) wanted.color = ex.color;
  if (ex.finish) wanted.finish = ex.finish;
  if (ex.size) wanted.size = ex.size;

  // "Bathware" or "tiles" alone is too broad for four cards: ask which kind.
  if (!filters.brand && (filters.category === "bathware" || (!filters.category && !wanted.color && !wanted.size))) {
    const section = filters.category === "bathware" ? "bathware" : null;
    const options = kb.categories.filter((c) => (section ? c.section === section : c.section === "bathware") && c.count > 0).slice(0, 8);
    return reply({ ...state, filters, wanted, awaiting: "category" }, "products", [
      section ? "Sure! Which kind of bathware?" : "Happy to help! What kind of product are you after?",
    ], { chips: section ? options.map((c) => c.name) : ["Tiles", ...options.slice(0, 6).map((c) => c.name)] });
  }

  let result = await tools.search(filters, wanted);
  const notes: string[] = [];
  // Nothing matches every detail: drop the least specific one at a time
  // (colour, then finish, then size) and say which was dropped.
  const dropped: string[] = [];
  for (const key of ["color", "finish", "size"] as const) {
    if (result.total > 0) break;
    if (!wanted[key]) continue;
    dropped.push(wanted[key]!);
    wanted = { ...wanted, [key]: undefined };
    result = await tools.search(filters, wanted);
  }
  if (dropped.length > 0) {
    notes.push(`I couldn't find ${dropped.join(" or ")} in that range${result.total > 0 ? ", so here's the closest match" : ""}.`);
  }
  if (result.total === 0 && filters.brand && filters.category) {
    notes.push(`${filters.brand} doesn't have ${categoryName(kb, filters.category)?.toLowerCase()} online — here are other brands.`);
    filters = { category: filters.category };
    result = await tools.search(filters, wanted);
  }

  const carried: ProductFilters = { ...result.applied };
  delete carried.terms;
  const next = { ...state, filters: carried, wanted, awaiting: null as ChatState["awaiting"] };
  if (result.total === 0) {
    return reply(next, "products", [`I couldn't find ${describe(kb, filters, wanted)} online right now.`, "Our showrooms carry more than the website — want me to ask the team?"], {
      chips: ["Yes, call me back", "Start over"],
      state: { ...next, awaiting: "confirm", flow: "callback", lastIntent: "products" },
    });
  }

  const what = describe(kb, result.applied, wanted);
  const lead = refining
    ? pick([`Here are ${what}.`, `Narrowed down — ${what}.`], state)
    : pick([`Here are some ${what} we have.`, `Good choice! Here are a few ${what}.`, `Take a look at these ${what}.`], state);
  const count = result.total > MAX_CARDS ? ` There are ${result.total.toLocaleString("en-IN")} in all.` : "";

  const refineChips: string[] = [];
  if (!wanted.color) refineChips.push(result.applied.category === "tiles" ? "In white" : "In black");
  if (!wanted.finish) refineChips.push("Matt finish");
  if (!result.applied.brand && result.applied.category !== "tiles") refineChips.push("Only Jaquar");

  return reply(next, "products", [...notes, lead + count], {
    products: result.products.slice(0, MAX_CARDS),
    more: { label: result.total > MAX_CARDS ? `See all ${result.total.toLocaleString("en-IN")}` : "Open in catalogue", href: listingHref(result.applied) },
    chips: [...refineChips.slice(0, 2), "Get a quote", "Book a visit"],
  });
}

function price(state: ChatState, ex: Extracted, kb: Knowledge): ChatReply {
  const about = ex.brand || ex.category ? describe(kb, { brand: ex.brand, category: ex.category }, {}) : state.lastIntent === "products" ? describe(kb, state.filters, state.wanted) : null;
  return reply(state, "price", [
    "Prices depend on the exact model, finish and quantity, and we often have project or showroom offers — so we share them as a quote rather than online.",
    `I can have the team send you prices${about ? ` for ${about}` : ""} on WhatsApp, or call you back.`,
  ], {
    links: [{ label: "Ask on WhatsApp", href: waHref(kb, `Could you share prices${about ? ` for ${about}` : ""}?`), external: true }],
    chips: ["Get a quote", "Call me back"],
  });
}

/** "25+" rather than an exact 28 that goes stale as brands are added. */
export function roughCount(n: number): string {
  return n >= 10 ? `${Math.floor(n / 5) * 5}+` : String(n);
}

function brands(state: ChatState, kb: Knowledge): ChatReply {
  const online = kb.brands.filter((b) => b.count > 0).slice(0, 8);
  return reply(state, "brands", [
    `We carry ${roughCount(kb.brands.length)} brands. The biggest ranges online: ${online.map((b) => b.name).join(", ")}.`,
    "Which one would you like to see?",
  ], { chips: online.slice(0, 5).map((b) => b.name), links: [{ label: "All brands", href: "/brands" }] });
}

/* ——— Showrooms ——— */

/** Showroom buttons: the town, or the area within a town that has several. */
function showroomChips(kb: Knowledge): string[] {
  return kb.showrooms.map((x) => (kb.showrooms.filter((y) => y.city === x.city).length > 1 ? (x.locality ?? x.city) : x.city));
}

function showroomLine(s: KbShowroom): string {
  return `${s.name}${s.locality && !s.name.includes(s.locality) ? `, ${s.locality}` : ""} (${s.city})`;
}

function showroom(state: ChatState, ex: Extracted, kb: Knowledge): ChatReply {
  const s = ex.showroom;
  if (s) {
    return reply(state, "showroom", [
      `${s.name} is at ${s.address}.`,
      `Open ${s.hoursWeekdays}${s.hoursSunday ? `; Sunday ${s.hoursSunday}` : ""}. Phone ${s.phone}.`,
    ], {
      links: [
        ...(s.mapUrl ? [{ label: "Directions", href: s.mapUrl, external: true }] : []),
        { label: "Showroom page", href: `/showrooms/${s.slug}` },
      ],
      chips: ["Book a visit", "Other showrooms"],
    });
  }
  return reply(state, "showroom", [
    `We have ${kb.showrooms.length} showrooms:`,
    kb.showrooms.map((x) => `• ${showroomLine(x)}`).join("\n"),
    "Which one is closest to you?",
  ], { chips: showroomChips(kb), links: [{ label: "All showrooms", href: "/showrooms" }] });
}

function hours(state: ChatState, ex: Extracted, kb: Knowledge): ChatReply {
  const s = ex.showroom;
  if (s) {
    return reply(state, "hours", [`${s.name} is open ${s.hoursWeekdays}${s.hoursSunday ? `, and Sunday ${s.hoursSunday}` : ""}.`], { chips: ["Directions to " + (s.locality ?? s.city), "Book a visit"] });
  }
  const sets = new Map<string, string[]>();
  const cityCount = (city: string) => kb.showrooms.filter((y) => y.city === city).length;
  for (const x of kb.showrooms) {
    const key = `${x.hoursWeekdays}${x.hoursSunday ? `; Sunday ${x.hoursSunday}` : ""}`;
    sets.set(key, [...(sets.get(key) ?? []), cityCount(x.city) > 1 ? (x.locality ?? x.city) : x.city]);
  }
  const lines = [...sets].map(([h, where]) => (sets.size === 1 ? `All our showrooms are open ${h}.` : `• ${where.join(", ")}: ${h}`));
  return reply(state, "hours", lines, { chips: ["Find a showroom", "Book a visit"] });
}

function contact(state: ChatState, kb: Knowledge): ChatReply {
  return reply(state, "contact", [`You can call us on ${kb.phone}, or message us on WhatsApp — we reply during showroom hours.`], {
    links: [{ label: "Chat on WhatsApp", href: waHref(kb, "I have an enquiry."), external: true }, { label: "Call", href: `tel:${kb.phone.replace(/[^\d+]/g, "")}` }],
    chips: ["Find a showroom", "Call me back"],
  });
}

/* ——— Policy-type questions: FAQ first, otherwise route to a person ——— */

const POLICY_TEXT: Record<string, string> = {
  // Deliberately non-committal: exact policies belong in admin FAQs, which are matched first.
  delivery: "Delivery depends on the order and your location, so the team confirms it, along with any charges, when they prepare your quote.",
  installation: "The showroom team can advise on installation for what you choose, including fitting requirements for each product.",
  warranty: "Branded products carry their manufacturer's warranty. For a claim or service request, the showroom you bought from can help you with the brand.",
  returns: "Returns and exchanges depend on the product and its condition. The showroom you bought from will look into it.",
  payment: "The showroom confirms payment options and invoicing when you place your order.",
};

/** The FAQ that covers each policy topic, found by the topic word in its question. */
const POLICY_FAQ: Partial<Record<Intent, RegExp>> = {
  delivery: /deliver/i,
  installation: /install/i,
  warranty: /warrant|guarantee/i,
  returns: /return|exchange|refund/i,
  payment: /pay|emi|invoice/i,
};

function policy(intent: Intent, text: string, state: ChatState, kb: Knowledge): ChatReply {
  const topic = POLICY_FAQ[intent];
  const faq = (topic && kb.faqs.find((f) => topic.test(f.q))) || matchFaq(text, kb, 0.34);
  const body = faq?.a ?? POLICY_TEXT[intent];
  return reply(state, intent, [body, "Want me to connect you with the team for specifics?"], {
    links: [{ label: "Ask on WhatsApp", href: waHref(kb, `I have a question about ${intent}.`), external: true }],
    chips: ["Call me back", "Find a showroom"],
  });
}

/* ——— FAQs ——— */

export function matchFaq(text: string, kb: Knowledge, threshold = 0.5): { q: string; a: string } | null {
  const mine = new Set(contentWords(text));
  if (mine.size === 0) return null;
  let best: { q: string; a: string } | null = null;
  let bestScore = 0;
  for (const f of kb.faqs) {
    const theirs = new Set(contentWords(normalize(f.q)));
    if (theirs.size === 0) continue;
    let shared = 0;
    for (const w of theirs) if (mine.has(w)) shared++;
    const score = shared / Math.max(theirs.size, Math.min(mine.size, theirs.size + 2));
    if (shared >= 2 && score > bestScore) {
      bestScore = score;
      best = f;
    }
  }
  return bestScore >= threshold ? best : null;
}

/* ——— Multi-step flows: visit, quote, callback ——— */

async function startFlow(flow: Flow, state: ChatState, ex: Extracted, kb: Knowledge, tools: Tools): Promise<ChatReply> {
  const s: ChatState = { ...state, flow, lead: { ...state.lead } };
  if (ex.name) s.lead.name = ex.name;
  if (ex.phone) s.lead.phone = ex.phone;
  if (ex.showroom) s.lead.showroomSlug = ex.showroom.slug;
  if (flow === "visit" && !s.lead.showroomSlug) {
    return reply({ ...s, awaiting: "showroom" }, flow, ["Lovely — which showroom would you like to visit?"], {
      chips: showroomChips(kb),
      links: [{ label: "Pick a date online", href: "/book-visit" }],
    });
  }
  const intro =
    flow === "quote"
      ? `Happy to get you a quote${s.filters.category || s.filters.brand ? ` for ${describe(kb, s.filters, s.wanted)}` : ""}.`
      : flow === "visit"
        ? `Great, ${kb.showrooms.find((x) => x.slug === s.lead.showroomSlug)?.name ?? "the showroom"} it is.`
        : "Sure, I'll have someone call you.";
  return finishOrAsk(s, kb, tools, intro);
}

/** Asks for the next missing detail. Only called while one is missing. */
function askNext(s: ChatState, intro: string | null): ChatReply {
  const lead = intro ? [intro] : [];
  if (!s.lead.name) return reply({ ...s, awaiting: "name" }, s.flow ?? "flow", [...lead, "May I have your name?"]);
  if (!s.lead.phone) return reply({ ...s, awaiting: "phone" }, s.flow ?? "flow", [...lead, `Thanks, ${s.lead.name.split(" ")[0]}. What's the best mobile number to reach you?`]);
  return reply({ ...s, awaiting: "phone" }, s.flow ?? "flow", [...lead, "What's the best mobile number to reach you?"]);
}

async function continueFlow(raw: string, text: string, ex: Extracted, intent: Intent | null, state: ChatState, kb: Knowledge, tools: Tools): Promise<ChatReply | null> {
  // Backing out is always allowed.
  if (intent === "deny" || intent === "reset" || /^(cancel|stop|never ?mind|forget it)$/.test(text)) {
    const s = { ...state, awaiting: null, flow: null };
    return reply(s, "cancel", ["No problem, I've cancelled that.", "Anything else I can help with?"], { chips: START_CHIPS });
  }

  switch (state.awaiting) {
    case "confirm":
      if (intent === "affirm" || /call me|yes/.test(text)) return finishOrAsk({ ...state, awaiting: null }, kb, tools, "Great.");
      return null;

    case "category":
      if (ex.category || ex.brand) return products({ ...state, awaiting: null }, ex, kb, tools, { refine: false });
      return null;

    case "showroom": {
      const s = ex.showroom;
      if (!s) {
        if (intent && intent !== "visit") return null;
        return reply(state, "visit", ["Sorry, which showroom? You can tap one below."], { chips: showroomChips(kb) });
      }
      return finishOrAsk({ ...state, awaiting: null, lead: { ...state.lead, showroomSlug: s.slug } }, kb, tools, `Great, ${s.name} it is.`);
    }

    case "name": {
      const name = ex.name ?? bareName(raw);
      if (!name) {
        // A question instead of a name: answer it, keep the flow paused.
        if (intent && !["affirm", "products"].includes(intent)) return null;
        return reply(state, state.flow ?? "flow", ["Just your first name is fine."]);
      }
      const s = { ...state, lead: { ...state.lead, name, phone: state.lead.phone ?? ex.phone } };
      return finishOrAsk(s, kb, tools);
    }

    case "phone": {
      if (ex.phone) return finishOrAsk({ ...state, lead: { ...state.lead, phone: ex.phone } }, kb, tools);
      if (/\d{4,}/.test(text)) return reply(state, state.flow ?? "flow", ["That doesn't look like a 10-digit Indian mobile number — could you check it?"]);
      if (intent && intent !== "affirm") return null;
      return reply(state, state.flow ?? "flow", ["What's your mobile number? We only use it for this request."]);
    }
  }
  return null;
}

async function finishOrAsk(s: ChatState, kb: Knowledge, tools: Tools, intro: string | null = null): Promise<ChatReply> {
  if (!s.lead.name || !s.lead.phone) return askNext(s, intro);
  const flow = s.flow ?? "callback";
  const showroom = kb.showrooms.find((x) => x.slug === s.lead.showroomSlug) ?? null;
  const interest = s.filters.category || s.filters.brand ? describe(kb, s.filters, s.wanted) : null;
  await tools.saveLead({
    name: s.lead.name,
    phone: s.lead.phone,
    type: flow === "quote" ? "QUOTE" : flow === "visit" ? "VISIT" : "CONTACT",
    message: [
      `Via website chat assistant (${flow === "visit" ? "showroom visit" : flow === "quote" ? "quote request" : "callback request"}).`,
      interest ? `Interested in: ${interest}.` : null,
      showroom ? `Showroom: ${showroom.name}.` : null,
    ].filter(Boolean).join(" "),
    interest,
    showroomSlug: showroom?.slug ?? null,
  });
  const first = s.lead.name.split(" ")[0];
  const done: ChatState = { ...s, awaiting: null, flow: null, leadSaved: true };
  const messages =
    flow === "visit"
      ? [`Thank you, ${first}! ${showroom ? `${showroom.name} will` : "The team will"} call you on ${s.lead.phone} to fix a time.`, "If you'd like to choose a date now, you can do that online too."]
      : flow === "quote"
        ? [`Thank you, ${first}! Our team will send your quote and call you on ${s.lead.phone}.`, "It usually helps to share room sizes or a floor plan on WhatsApp."]
        : [`Thanks, ${first}! Someone from the team will call you on ${s.lead.phone} during showroom hours.`];
  return reply(done, `${flow}_done`, messages, {
    links:
      flow === "visit"
        ? [{ label: "Pick a date", href: "/book-visit" }]
        : flow === "quote"
          ? [{ label: "Share details on WhatsApp", href: waHref(kb, `I just requested a quote${interest ? ` for ${interest}` : ""}. Name: ${s.lead.name}.`), external: true }]
          : undefined,
    chips: ["Browse products", "Find a showroom"],
  });
}
