/**
 * Curated demo content — stands in for CMS data until the database is seeded.
 * Every structure here mirrors the Prisma models 1:1 so swapping to live
 * data is a query change, not a refactor.
 */


export const collections = [
  {
    slug: "tiles",
    title: "Premium Tiles",
    subtitle: "Italian marble, large-format porcelain & artisan ceramics",
    image: "/premium-tile.webp",
    count: "600+ designs",
  },
  {
    slug: "sanitary",
    title: "Luxury Bathrooms",
    subtitle: "Complete sanctuary suites from the world's finest houses",
    image: "/bathrooms.webp",
    count: "250+ suites",
  },
  {
    slug: "sanitary",
    title: "Sanitary Collection",
    subtitle: "Faucets, fittings & wellness engineered to perfection",
    image: "/sanitory-colllection.webp",
    count: "400+ pieces",
  },
  {
    slug: "designer-picks",
    title: "Designer Picks",
    subtitle: "Hand-selected statements by our design consultants",
    image: "/designer-picks.webp",
    count: "Curated monthly",
  },
] as const;

export const brands = [
  "Kajaria", "Somany", "Jaquar", "Kohler", "Grohe", "Hindware",
  "Cera", "Nitco", "RAK Ceramics", "Simpolo", "Johnson", "Queo",
  "Duravit", "Hansgrohe", "Toto", "Astral",
] as const;


export const testimonials = [
  {
    name: "Arjun Shetty",
    role: "Villa Owner, Bejai",
    quote:
      "Walking into Prestige felt like entering a design museum. They didn't sell us tiles — they designed our entire home's character.",
    rating: 5,
  },
  {
    name: "Ar. Kavya Rao",
    role: "Principal Architect, KR Studio",
    quote:
      "The only showroom in coastal Karnataka where I can confidently bring my most demanding clients. World-class range, flawless service.",
    rating: 5,
  },
  {
    name: "Mohammed Faisal",
    role: "Builder, Crest Constructions",
    quote:
      "Fifteen projects together and counting. Their large-format porcelain collection rivals what I've seen in Milan showrooms.",
    rating: 5,
  },
  {
    name: "Deepa & Sunil Kamath",
    role: "Homeowners, Kadri",
    quote:
      "From selection to delivery, everything felt effortless. Our bathroom is now the most photographed room in the house.",
    rating: 5,
  },
] as const;

// Product catalog moved to src/lib/catalog.ts — richer model for the
// luxury catalog experience (collections, sizes[], applications, imagery sets).

