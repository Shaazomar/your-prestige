import Link from "next/link";
import { SafeImage } from "@/components/ui/SafeImage";
import type { StorefrontSection } from "@/lib/storefront";
import { approxCount } from "@/lib/format-count";


/**
 * Visual category shortcuts above a listing — a horizontal rail of product
 * thumbnails with names and live counts, so a visitor landing on 6,000
 * products can narrow to a department in one tap instead of opening filters.
 */
export function CategoryRail({ sections }: { sections: StorefrontSection[] }) {
  const items = sections.flatMap((s) =>
    s.categories.length > 0
      ? s.categories.map((c) => ({ ...c, cover: false }))
      : [{ slug: s.slug, name: s.name, href: s.href, count: s.count, image: s.image, cover: true }]
  );
  // Whole departments (no sub-categories, e.g. Tiles) lead the rail so they are never scrolled out of view.
  items.sort((a, b) => Number(b.cover) - Number(a.cover));
  if (items.length === 0) return null;

  return (
    <nav aria-label="Shop by category" className="mb-6">
      <ul className="-mx-5 flex gap-3 overflow-x-auto px-5 pb-2 sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden [scrollbar-width:none]">
        {items.map((c) => (
          <li key={c.slug} className="shrink-0">
            <Link href={c.href} className="group flex w-[7.5rem] flex-col items-center text-center">
              <span className="relative block h-[5.5rem] w-[5.5rem] overflow-hidden rounded-full bg-well ring-1 ring-line transition-all duration-300 group-hover:ring-2 group-hover:ring-text">
                {c.image && (
                  <SafeImage
                    src={c.image}
                    alt=""
                    fill
                    sizes="88px"
                    className={c.cover ? "object-cover" : "object-contain p-3 transition-transform duration-500 group-hover:scale-110"}
                    lightSkeleton
                  />
                )}
              </span>
              <span className="mt-2.5 text-[0.8125rem] font-medium leading-tight text-text">{c.name}</span>
              <span className="tabular text-[0.6875rem] text-faint">{approxCount(c.count)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
