/**
 * Shared shapes for the site assistant.
 *
 * The assistant is a deterministic, rule-based engine — no language model. It
 * understands a message by normalising it, pulling out the things it names
 * (brand, category, colour, size, showroom, phone…), scoring it against a set
 * of intents, and answering from live site data. Conversation state travels
 * with each request, so the server holds nothing between turns.
 */

export interface KbBrand {
  name: string;
  slug: string;
  count: number;
}

export interface KbCategory {
  slug: string;
  name: string;
  /** "bathware" | "tiles" | null for top-level groupings. */
  section: string | null;
  href: string;
  count: number;
}

export interface KbShowroom {
  slug: string;
  name: string;
  locality: string | null;
  city: string;
  address: string;
  phone: string;
  whatsapp: string | null;
  hoursWeekdays: string;
  hoursSunday: string;
  mapUrl: string | null;
}

export interface KbFaq {
  q: string;
  a: string;
}

/** Everything the engine may say facts about, loaded from the database. */
export interface Knowledge {
  businessName: string;
  phone: string;
  whatsapp: string;
  whatsappGreeting: string;
  brands: KbBrand[];
  categories: KbCategory[];
  showrooms: KbShowroom[];
  faqs: KbFaq[];
  totalProducts: number;
}

export interface ProductFilters {
  q?: string;
  /** Words matched as text because no filter value fits them (not carried between turns). */
  terms?: string[];
  brand?: string;
  category?: string;
  color?: string;
  finish?: string;
  size?: string;
}

export interface ProductCard {
  name: string;
  brand: string;
  href: string;
  image: string | null;
  detail: string | null;
}

export interface SearchOutcome {
  products: ProductCard[];
  total: number;
  /** The filters actually applied after matching colour/size to real values. */
  applied: ProductFilters;
  /** Free-text words that matched nothing and were dropped. */
  ignored: string[];
}

/** Side effects the engine can ask for; implemented by the API route. */
export interface Tools {
  search(filters: ProductFilters, wanted: { color?: string; finish?: string; size?: string }): Promise<SearchOutcome>;
  saveLead(lead: { name: string; phone: string; type: "QUOTE" | "VISIT" | "CONTACT"; message: string; interest: string | null; showroomSlug: string | null }): Promise<void>;
}

export type Flow = "callback" | "quote" | "visit";

export interface ChatState {
  /** What the visitor is currently browsing for, carried across turns. */
  filters: ProductFilters;
  /** Raw colour/finish/size words asked for; matched against real values per search. */
  wanted: { color?: string; finish?: string; size?: string };
  /** A multi-step task in progress (taking a callback, a quote, a visit). */
  flow: Flow | null;
  /** The detail the last reply asked for, so a bare answer can fill it. */
  awaiting: "name" | "phone" | "showroom" | "category" | "confirm" | null;
  lead: { name?: string; phone?: string; showroomSlug?: string };
  lastIntent: string | null;
  /** Consecutive messages the engine did not understand. */
  misses: number;
  turns: number;
  leadSaved: boolean;
}

export const EMPTY_STATE: ChatState = {
  filters: {},
  wanted: {},
  flow: null,
  awaiting: null,
  lead: {},
  lastIntent: null,
  misses: 0,
  turns: 0,
  leadSaved: false,
};

export interface ChatReply {
  /** One to three short bubbles, shown with a typing pause between them. */
  messages: string[];
  products?: ProductCard[];
  /** "See all 42 results" style link under product cards. */
  more?: { label: string; href: string };
  links?: { label: string; href: string; external?: boolean }[];
  /** Tappable suggestions; tapping sends the text as the next message. */
  chips?: string[];
  state: ChatState;
  /** For analytics and the admin transcript. */
  intent: string;
  understood: boolean;
}
