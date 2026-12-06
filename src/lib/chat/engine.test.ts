import { test } from "node:test";
import assert from "node:assert/strict";
import { respond } from "./engine";
import { normalize } from "./normalize";
import { extract } from "./entities";
import { classify } from "./intents";
import type { ChatState, Knowledge, ProductFilters, Tools } from "./types";

const kb: Knowledge = {
  businessName: "Prestige Tiles & Sanitary Ware",
  phone: "+91 90089 19195",
  whatsapp: "918182996633",
  whatsappGreeting: "Hello Prestige Tiles and Sanitary Ware,",
  brands: [
    { name: "Jaquar", slug: "jaquar", count: 4800 },
    { name: "Artize", slug: "artize", count: 490 },
    { name: "Essco", slug: "essco", count: 420 },
    { name: "Kajaria", slug: "kajaria", count: 0 },
    { name: "DC & Nano", slug: "dc-nano", count: 0 },
  ],
  categories: [
    { slug: "bathware", name: "Bathware", section: null, href: "/bathware", count: 5700 },
    { slug: "tiles", name: "Tiles", section: null, href: "/tiles", count: 400 },
    { slug: "faucets", name: "Faucets", section: "bathware", href: "/bathware/faucets", count: 2100 },
    { slug: "showers", name: "Showers", section: "bathware", href: "/bathware/showers", count: 740 },
    { slug: "sanitary", name: "Sanitaryware", section: "bathware", href: "/bathware/sanitary", count: 520 },
    { slug: "bathtubs", name: "Bathtubs", section: "bathware", href: "/bathware/bathtubs", count: 36 },
    { slug: "spas", name: "Spas & Hot Tubs", section: "bathware", href: "/bathware/spas", count: 14 },
    { slug: "water-heaters", name: "Water Heaters", section: "bathware", href: "/bathware/water-heaters", count: 40 },
  ],
  showrooms: [
    { slug: "jeppinamogaru-mangaluru", name: "Your Prestige Tiles & Sanitary", locality: "Jeppinamogaru", city: "Mangaluru", address: "NH 66, Jeppinamogaru, Mangaluru", phone: "+91 1", whatsapp: null, hoursWeekdays: "Mon–Sat 9:30am–8pm", hoursSunday: "", mapUrl: "https://maps.example/1" },
    { slug: "pandeshwer", name: "Pandeshwer", locality: "Pandeshwar", city: "Mangaluru", address: "Pandeshwar, Mangaluru", phone: "+91 2", whatsapp: null, hoursWeekdays: "Mon–Sat 9:30am–8pm", hoursSunday: "", mapUrl: null },
    { slug: "puttur", name: "Pro Prestige", locality: "Yelmudi", city: "Puttur", address: "Yelmudi, Puttur", phone: "+91 3", whatsapp: null, hoursWeekdays: "Mon–Sat 9am–7:30pm", hoursSunday: "", mapUrl: null },
  ],
  faqs: [{ q: "Do you provide free samples of tiles?", a: "Yes, small samples are available at the showroom." }],
  totalProducts: 6100,
};

function fakeTools() {
  const searches: { f: ProductFilters; w: object }[] = [];
  const leads: object[] = [];
  const tools: Tools = {
    async search(f, w) {
      searches.push({ f, w });
      const none = f.brand === "Essco" && f.category === "bathtubs";
      const applied: ProductFilters = { ...f, ...(w.color ? { finish: `${w.color[0].toUpperCase()}${w.color.slice(1)} Matt` } : {}) };
      return {
        total: none ? 0 : 12,
        applied,
        ignored: [],
        products: none ? [] : [{ name: "Test", brand: f.brand ?? "Jaquar", href: "/products/bathware/test", image: "/x.jpg", detail: null }],
      };
    },
    async saveLead(l) {
      leads.push(l);
    },
  };
  return { tools, searches, leads };
}

async function talk(lines: string[]) {
  const t = fakeTools();
  let state: ChatState | null = null;
  const replies = [];
  for (const l of lines) {
    const r = await respond(l, state, kb, t.tools);
    state = r.state;
    replies.push(r);
  }
  return { replies, last: replies[replies.length - 1], ...t };
}

test("normalises typos and shorthand", () => {
  assert.equal(normalize("Jaguar SHWER pls"), "jaquar shower please");
  assert.equal(normalize("600×1200 tiels"), "600x1200 tiles");
});

test("extracts brand, category, colour and size", () => {
  const ex = extract(normalize("black jaquar showers"), kb);
  assert.equal(ex.brand, "Jaquar");
  assert.equal(ex.category, "showers");
  assert.equal(ex.color, "black");
  assert.equal(extract(normalize("tiles 2x4 feet"), kb).size, "600x1200");
  assert.equal(extract(normalize("60x120 cm floor tiles"), kb).size, "600x1200");
  assert.equal(extract(normalize("my number is 98450 12345"), kb).phone, "+919845012345");
  assert.equal(extract(normalize("my name is rahul shetty"), kb).name, "Rahul Shetty");
  assert.equal(extract(normalize("jaqar taps"), kb).brand, "Jaquar");
  assert.equal(extract(normalize("dc & nano"), kb).brand, "DC & Nano");
});

test("classifies common questions", () => {
  const c = (s: string) => classify(normalize(s), extract(normalize(s), kb)).intent;
  assert.equal(c("hi"), "greet");
  assert.equal(c("where is your showroom"), "showroom");
  assert.equal(c("what are your timings on sunday"), "hours");
  assert.equal(c("how much is this"), "price");
  assert.equal(c("do you have bathtubs"), "products");
  assert.equal(c("show me jaquar showers under 10k"), "products");
  assert.equal(c("I want to book a visit"), "visit");
  assert.equal(c("can I talk to a real person"), "human");
  assert.equal(c("do you deliver to udupi"), "delivery");
  assert.equal(c("are you a bot"), "who_are_you");
  assert.equal(c("hello, what are your timings"), "hours");
  assert.equal(c("call me back"), "callback");
});

test("greeting offers starting points", async () => {
  const { last } = await talk(["hello"]);
  assert.equal(last.intent, "greet");
  assert.ok(last.chips?.includes("Book a visit"));
});

test("product search then refinement keeps context", async () => {
  const { replies, searches } = await talk(["show me jaquar showers", "in black"]);
  assert.equal(replies[0].intent, "products");
  assert.equal(searches[0].f.brand, "Jaquar");
  assert.equal(searches[0].f.category, "showers");
  assert.equal(searches[1].f.category, "showers", "category carried over");
  assert.deepEqual(searches[1].w, { color: "black" });
  assert.ok(replies[1].products?.length);
});

test("broad request asks which kind", async () => {
  const { last } = await talk(["bathware"]);
  assert.equal(last.state.awaiting, "category");
  assert.ok(last.chips?.includes("Faucets"));
  const t = fakeTools();
  const r = await respond("Faucets", last.state, kb, t.tools);
  assert.equal(r.intent, "products");
  assert.equal(t.searches[0].f.category, "faucets");
});

test("brand without that category falls back honestly", async () => {
  const { last } = await talk(["essco bathtubs"]);
  assert.match(last.messages.join(" "), /doesn't have bathtubs/);
});

test("price questions never invent a price", async () => {
  const { last } = await talk(["jaquar showers", "what is the price"]);
  assert.equal(last.intent, "price");
  assert.doesNotMatch(last.messages.join(" "), /₹\s?\d/);
  assert.ok(last.links?.[0].href.startsWith("https://wa.me/918182996633"));
});

test("visit flow collects showroom, name and phone, then saves a lead", async () => {
  const { replies, leads } = await talk(["I'd like to visit the showroom", "Puttur", "Priya", "9845012345"]);
  assert.equal(replies[0].state.awaiting, "showroom");
  assert.equal(replies[1].state.awaiting, "name");
  assert.equal(replies[2].state.awaiting, "phone");
  assert.equal(replies[3].intent, "visit_done");
  assert.equal(leads.length, 1);
  assert.deepEqual({ ...(leads[0] as object), message: undefined }, { name: "Priya", phone: "+919845012345", type: "VISIT", message: undefined, interest: null, showroomSlug: "puttur" });
});

test("a bad number is questioned, cancel backs out", async () => {
  const { replies, leads } = await talk(["call me back", "Ravi", "12345", "cancel"]);
  assert.match(replies[2].messages[0], /10-digit/);
  assert.equal(replies[3].intent, "cancel");
  assert.equal(leads.length, 0);
});

test("a question mid-flow is answered instead of taken as a name", async () => {
  const { replies } = await talk(["get a quote", "what are your timings"]);
  assert.equal(replies[1].intent, "hours");
});

test("quote carries what the visitor was browsing", async () => {
  const { leads } = await talk(["black jaquar showers", "get a quote", "my name is Anil", "9876543210"]);
  assert.equal(leads.length, 1);
  assert.match((leads[0] as { interest: string }).interest, /Jaquar/);
});

test("showroom by place, and hours for all", async () => {
  const a = await talk(["where is the puttur showroom"]);
  assert.match(a.last.messages[0], /Yelmudi, Puttur/);
  const b = await talk(["what are your timings"]);
  assert.match(b.last.messages.join(" "), /Puttur: Mon–Sat 9am/);
});

test("FAQ answers unrecognised questions", async () => {
  const { last } = await talk(["can I get free tile samples"]);
  assert.match(last.messages[0], /samples are available/);
});

test("two misses offer a person", async () => {
  const { replies } = await talk(["asdf qwer", "zzzz blorp"]);
  assert.equal(replies[0].understood, false);
  assert.ok(replies[1].links?.some((l) => l.href.startsWith("https://wa.me/")));
});

test("is honest about being automated", async () => {
  const { last } = await talk(["are you a real person?"]);
  assert.match(last.messages[0], /automated/);
});

test("a second request reuses known details and still saves", async () => {
  const { leads, last } = await talk(["call me back", "Meera", "9845012345", "also get a quote"]);
  assert.equal(leads.length, 2);
  assert.equal(last.intent, "quote_done");
});

test("details that match nothing are dropped one at a time", async () => {
  const t = fakeTools();
  const search = t.tools.search;
  t.tools.search = async (f, w) => (w.color ? { products: [], total: 0, applied: f, ignored: [w.color] } : search(f, w));
  const r = await respond("white tiles 600x1200", null, kb, t.tools);
  assert.match(r.messages[0], /couldn't find white/);
  assert.equal(r.state.wanted.size, "600x1200", "size kept");
});

test("a side question pauses a booking instead of dropping it", async () => {
  const { replies, leads } = await talk(["book a visit", "puttur", "what are your timings", "Asha", "9845012345"]);
  assert.equal(replies[2].intent, "hours");
  assert.match(replies[2].messages.at(-1)!, /back to your visit/);
  assert.equal(replies[2].state.awaiting, "name");
  assert.equal(replies[4].intent, "visit_done");
  assert.equal(leads.length, 1);
});

test("thanks and bye together is a goodbye", async () => {
  const { last } = await talk(["thanks bye"]);
  assert.equal(last.intent, "bye");
});

test("'call me back' is not a name", async () => {
  const { replies } = await talk(["call me back"]);
  assert.equal(replies[0].state.awaiting, "name");
  assert.equal(extract(normalize("I am looking for tiles"), kb).name, undefined);
});

test("brand count is rounded", async () => {
  const { roughCount } = await import("./engine");
  assert.equal(roughCount(28), "25+");
  assert.equal(roughCount(30), "30+");
  assert.equal(roughCount(7), "7");
});

test("policy questions answer from the matching FAQ", async () => {
  const k = { ...kb, faqs: [...kb.faqs, { q: "Do you deliver outside Mangaluru?", a: "We deliver across Dakshina Kannada." }, { q: "Do I need an appointment to visit?", a: "No, walk in any time." }] };
  const t = fakeTools();
  const r = await respond("do you deliver to udupi", null, k, t.tools);
  assert.match(r.messages[0], /Dakshina Kannada/);
  const v = await respond("do I need an appointment?", null, k, t.tools);
  assert.match(v.messages[0], /walk in/);
  const b = await respond("I want to book a visit", null, k, t.tools);
  assert.equal(b.state.awaiting, "showroom");
});
