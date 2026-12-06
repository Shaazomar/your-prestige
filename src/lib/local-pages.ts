import type { LandingPageView } from "@/lib/landing-pages";

/**
 * Local search pages shipped with the code, for databases that have none.
 * A published CMS landing page with the same slug replaces the one here.
 *
 * Each has its own angle and claims only what the site's own data supports.
 * Addresses, hours and phone numbers are not repeated in the copy: the page
 * renders them live from the showroom records named in `showroomSlugs`.
 */
export interface LocalPage extends LandingPageView {
  /** Empty means every showroom. */
  showroomSlugs: string[];
  links: { label: string; href: string }[];
}

type Input = Pick<LocalPage, "slug" | "title" | "heading" | "subheading" | "intro" | "city" | "locality" | "serviceType" | "areaServed" | "blocks" | "faqs" | "showroomSlugs" | "links">;

const page = (p: Input): LocalPage => ({
  ...p,
  id: `local-${p.slug}`,
  kind: "location",
  heroImage: null,
  gallery: [],
  showroomIds: [],
  featuredProductIds: [],
  jsonLd: null,
});

export const LOCAL_PAGES: LocalPage[] = [
  page({
    slug: "jaquar-dealer-mangalore",
    title: "Jaquar Dealer in Mangalore | Prestige Tiles & Sanitary Ware",
    heading: "Jaquar authorised dealer in Mangalore.",
    subheading: "Faucets, showers, sanitaryware, lighting, wellness and water heaters.",
    intro:
      "Prestige is an authorised Jaquar dealer in Mangalore (Mangaluru). Browse the Jaquar range online by category, note the product codes you like, then see pieces in person and ask us for a quotation.",
    city: "Mangaluru",
    locality: "Mangalore",
    serviceType: "Jaquar bathroom and lighting products",
    areaServed: ["Mangalore", "Mangaluru", "Dakshina Kannada"],
    blocks: [
      { heading: "Search by product code", body: "Every Jaquar product page shows its code. Paste a code from an architect's schedule or a plumber's list into the site search to find that exact piece." },
      { heading: "Match a whole bathroom", body: "Choosing the basin mixer, shower, accessories and flush plate together keeps finishes consistent. Add them all to one enquiry list." },
      { heading: "Check before you travel", body: "Displays differ between showrooms. Call ahead if you want to see a particular series or finish working." },
    ],
    faqs: [
      { q: "Is Prestige an authorised Jaquar dealer?", a: "Yes. Prestige is an authorised Jaquar dealer in Mangalore." },
      { q: "How do I get a Jaquar price?", a: "Add products to your enquiry list or send us the product codes, and we will reply with a quotation." },
      { q: "Do you have Artize and Essco too?", a: "Artize and Essco products are listed on this website alongside Jaquar. Ask us about availability." },
    ],
    showroomSlugs: [],
    links: [
      { label: "Jaquar faucets", href: "/brands/jaquar/faucets" },
      { label: "Jaquar showers", href: "/brands/jaquar/showers" },
      { label: "Jaquar sanitaryware", href: "/brands/jaquar/sanitary" },
      { label: "Jaquar lighting", href: "/brands/jaquar/lighting" },
      { label: "Jaquar water heaters", href: "/brands/jaquar/water-heaters" },
      { label: "All Jaquar products", href: "/brands/jaquar" },
      { label: "Artize", href: "/brands/artize" },
      { label: "Essco", href: "/brands/essco" },
    ],
  }),
  page({
    slug: "tiles-mangalore",
    title: "Tiles in Mangalore | Prestige Tiles & Sanitary Ware",
    heading: "Tiles in Mangalore, seen at full size.",
    subheading: "Motto, Velzone and Monolith surfaces online, with showrooms to visit.",
    intro:
      "A small sample hides how veining repeats across a floor. Shortlist tiles from Motto, Velzone and Monolith online, then visit a Prestige showroom in Mangalore (Mangaluru) to judge colour and finish under real light.",
    city: "Mangaluru",
    locality: "Mangalore",
    serviceType: "Tiles",
    areaServed: ["Mangalore", "Mangaluru", "Dakshina Kannada"],
    blocks: [
      { heading: "Think about the monsoon", body: "For balconies, car porches and other wet areas, ask for a low-absorption tile with a slip-resistant surface rather than a high gloss." },
      { heading: "Bring your measurements", body: "Room dimensions or a floor plan let us estimate quantities, including an allowance for cuts and breakage." },
      { heading: "Buy one batch", body: "Shades can vary between production batches, so it is safer to order a whole area together." },
    ],
    faqs: [
      { q: "Which tile brands can I browse online?", a: "Motto, Velzone and Monolith. Other names are carried in the showrooms; ask us for what is available." },
      { q: "How many extra tiles should I order?", a: "A common allowance is 5 to 10 percent, more for diagonal layouts or very large formats." },
    ],
    showroomSlugs: [],
    links: [
      { label: "All tiles", href: "/tiles" },
      { label: "Motto tiles", href: "/brands/motto/tiles" },
      { label: "Velzone tiles", href: "/brands/velzone/tiles" },
      { label: "Monolith tiles", href: "/brands/monolith/tiles" },
      { label: "Bathroom tiles", href: "/applications/bathroom" },
      { label: "Outdoor tiles", href: "/applications/outdoor" },
    ],
  }),
  page({
    slug: "sanitaryware-mangalore",
    title: "Sanitaryware in Mangalore | Prestige Tiles & Sanitary Ware",
    heading: "Sanitaryware and bathroom fittings in Mangalore.",
    subheading: "Basins, closets, faucets, showers and accessories in one place.",
    intro:
      "Plan a bathroom in one visit: compare sanitaryware, faucets, showers and accessories from Jaquar, Artize and Essco online, then see them at a Prestige showroom in Mangalore (Mangaluru).",
    city: "Mangaluru",
    locality: "Mangalore",
    serviceType: "Sanitaryware and bathroom fittings",
    areaServed: ["Mangalore", "Mangaluru", "Dakshina Kannada"],
    blocks: [
      { heading: "Plumbing first", body: "Check the waste outlet position and water pressure before choosing a closet or a rain shower. Your plumber can confirm both." },
      { heading: "Three ranges to compare", body: "Jaquar, Artize and Essco sit at different price points and styles. Comparing them side by side makes the choice easier." },
      { heading: "Don't leave out the small parts", body: "Traps, angle valves and concealed bodies are separate items on many fittings. List them in your enquiry." },
    ],
    faqs: [
      { q: "Which sanitaryware brands are online?", a: "Jaquar, Artize and Essco." },
      { q: "Can you quote for a whole house?", a: "Yes. Send us your list of bathrooms and fittings through the quote form." },
    ],
    showroomSlugs: [],
    links: [
      { label: "Sanitaryware", href: "/bathware/sanitary" },
      { label: "Faucets", href: "/bathware/faucets" },
      { label: "Showers", href: "/bathware/showers" },
      { label: "Bath fittings", href: "/bathware/bath-fittings" },
      { label: "Get a quote", href: "/request-quote" },
    ],
  }),
  page({
    slug: "tiles-sanitaryware-puttur",
    title: "Pro Prestige Puttur | Tiles & Sanitaryware Showroom",
    heading: "Pro Prestige: tiles and sanitaryware in Puttur.",
    subheading: "The Prestige showroom at Yelmudi, Puttur.",
    intro: "Pro Prestige is the Prestige showroom in Puttur, for customers who want to see tiles and bathroom products without travelling to Mangalore.",
    city: "Puttur",
    locality: "Puttur",
    serviceType: "Tiles and sanitaryware",
    areaServed: ["Puttur"],
    blocks: [
      { heading: "Shortlist online", body: "Save the products you like on this website and show the list at the Puttur showroom." },
      { heading: "Ask what is on display", body: "The online catalogue is larger than any one floor. Phone first if you need to see a particular item." },
    ],
    faqs: [{ q: "Is Pro Prestige part of Prestige?", a: "Yes. Pro Prestige is the Prestige showroom in Puttur." }],
    showroomSlugs: ["puttur"],
    links: [{ label: "Showroom details", href: "/showrooms/puttur" }, { label: "Tiles", href: "/tiles" }, { label: "Bathware", href: "/bathware" }],
  }),
  page({
    slug: "tiles-sanitaryware-moodbidri",
    title: "Accu Prestige Moodbidri | Tiles & Sanitaryware Showroom",
    heading: "Accu Prestige: tiles and sanitaryware in Moodbidri.",
    subheading: "The Prestige showroom at Alangar, Moodbidri.",
    intro: "Accu Prestige is the Prestige showroom in Moodbidri, serving home builders and renovators looking for tiles and bathroom products locally.",
    city: "Moodbidri",
    locality: "Moodbidri",
    serviceType: "Tiles and sanitaryware",
    areaServed: ["Moodbidri"],
    blocks: [
      { heading: "Bring your plan", body: "A floor plan or bathroom measurements help us suggest sizes and work out quantities." },
      { heading: "Confirm before visiting", body: "Phone to check that the range you want is on the floor or can be arranged." },
    ],
    faqs: [{ q: "Is Accu Prestige part of Prestige?", a: "Yes. Accu Prestige is the Prestige showroom in Moodbidri." }],
    showroomSlugs: ["moodbidri"],
    links: [{ label: "Showroom details", href: "/showrooms/moodbidri" }, { label: "Tiles", href: "/tiles" }, { label: "Bathware", href: "/bathware" }],
  }),
];
