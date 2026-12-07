import { z } from "zod";

/** The "Why architects & developers choose Prestige" band on the home page. */
export const MAX_STATS = 5;
export const MAX_PILLARS = 4;

export const whyUsSchema = z.object({
  visible: z.boolean(),
  eyebrow: z.string().trim().max(80),
  title: z.string().trim().min(2, "Give the section a heading.").max(120),
  /** The italic end of the heading. */
  titleAccent: z.string().trim().max(60),
  intro: z.string().trim().max(300),
  image: z.string().trim().max(1000),
  /** The first is shown large over the photo. */
  stats: z
    .array(
      z.object({
        value: z.number().int("Use a whole number.").min(0).max(1_000_000),
        suffix: z.string().trim().max(5),
        label: z.string().trim().min(1, "Every figure needs a label.").max(60),
        note: z.string().trim().max(80),
      })
    )
    .max(MAX_STATS),
  pillars: z
    .array(
      z.object({
        title: z.string().trim().min(1, "Every point needs a title.").max(70),
        description: z.string().trim().max(220),
      })
    )
    .max(MAX_PILLARS),
});

export type WhyUs = z.infer<typeof whyUsSchema>;

/** Used only until the section is first saved in admin. */
export const defaultWhyUs: WhyUs = {
  visible: true,
  eyebrow: "Uncompromising quality",
  title: "Why architects & developers",
  titleAccent: "choose Prestige.",
  intro: "Combining Italian surface technology, stringent quality assurance, and a reliable depot network.",
  image: "/showrooms/showroom-08.webp",
  stats: [
    { value: 2400, suffix: "+", label: "Architectural Projects", note: "Villas, hotels & commercial towers" },
    { value: 18, suffix: "+", label: "Years of Craftsmanship", note: "Established leadership in luxury surfaces" },
    { value: 35, suffix: "+", label: "Cities Served", note: "Karnataka, Kerala & Goa" },
    { value: 120, suffix: "+", label: "Authorised Dealer Outlets", note: "Rapid fulfillment network" },
    { value: 5, suffix: "", label: "States Covered", note: "Direct depot logistics" },
  ],
  pillars: [
    { title: "State-of-the-Art Infrastructure", description: "Equipped with Italian Sacmi press lines and 1200°C continuous kilns for zero-warpage slab precision." },
    { title: "International Quality Standards", description: "ISO 9001 certified vitrification ensuring <0.05% water absorption and R11 slip resistance." },
    { title: "Exclusive Designer Curation", description: "Handpicked Italian marble, Spanish ceramic motifs, and custom metallic PVD bathware." },
    { title: "Direct Depot Logistics", description: "Centralized warehouse reserves preventing job site delays and shade mismatch." },
  ],
};
