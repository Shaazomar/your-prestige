import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

/**
 * tailwind-merge only knows Tailwind's built-in font sizes. The design
 * system's own type scale (`text-h2`, `text-display-md`, …, see globals.css)
 * looked like a *colour* to it, so `cn("text-display-md", "text-ink")`
 * silently dropped the size and section titles rendered at body size.
 * Registering the scale as font sizes lets size and colour coexist.
 */
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [
        {
          text: [
            "display",
            "hero",
            "h1",
            "h2",
            "h3",
            "h4",
            "lead",
            "heading",
            "subheading",
            "display-lg",
            "display-md",
            "display-sm",
            "body",
            "body-lg",
            "eyebrow",
          ],
        },
      ],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatNumber(n: number): string {
  return new Intl.NumberFormat("en-IN").format(n);
}
