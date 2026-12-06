/** Room/space destinations — the `/applications/[slug]` pages. */
export const SPACES = [
  {
    slug: "bathroom",
    title: "Bathroom & Wellness Spa",
    subtitle: "Luxury & comfort",
    image: "https://images.unsplash.com/photo-1584622650111-993a426fbf0a?q=80&w=900&auto=format&fit=crop",
  },
  {
    slug: "living-room",
    title: "Living Room",
    subtitle: "Elegant & timeless",
    image: "/spaces/living-room.webp",
  },
  {
    slug: "kitchen",
    title: "Kitchen",
    subtitle: "Stylish & functional",
    image: "/spaces/kitchen.webp",
  },
  {
    slug: "outdoor",
    title: "Outdoor & Patio",
    subtitle: "Durable & beautiful",
    image: "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?q=80&w=900&auto=format&fit=crop",
  },
  {
    slug: "commercial",
    title: "Commercial",
    subtitle: "Striking & professional",
    image: "/spaces/commercial.webp",
  },
] as const;
