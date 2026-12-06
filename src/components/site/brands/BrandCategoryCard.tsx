import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { SafeImage } from "@/components/ui/SafeImage";
import type { BrandCategoryView } from "@/lib/brands";
import { approxCount } from "@/lib/format-count";

/** Visual "Shop by Category" card — image, name, real count, hover arrow, entire card clickable. */
export function BrandCategoryCard({
  brandSlug,
  brandName,
  category,
}: {
  brandSlug: string;
  /** The brand's display name, for alt text — `brandSlug` alone reads as "jaquar", not "Jaquar". */
  brandName?: string;
  category: BrandCategoryView;
}) {
  // No photograph for this category: a plain card, never an empty image frame.
  if (!category.image) {
    return (
      <Link
        href={`/brands/${brandSlug}/${category.slug}`}
        className="group flex h-full min-h-28 flex-col justify-between rounded-2xl bg-surface p-4 ring-1 ring-line transition-shadow hover:shadow-lift md:p-5"
      >
        <span className="flex items-start justify-between gap-2">
          <h3 className="text-base font-semibold text-text">{category.name}</h3>
          <ArrowUpRight className="h-4 w-4 shrink-0 text-faint group-hover:text-text" />
        </span>
        <span className="mt-3 text-xs text-faint">
          {approxCount(category.count)} Product{category.count === 1 ? "" : "s"}
        </span>
      </Link>
    );
  }

  return (
    <Link
      href={`/brands/${brandSlug}/${category.slug}`}
      className="group relative block aspect-[4/3] overflow-hidden rounded-2xl bg-stone-100"
    >
      <SafeImage
        src={category.image}
        alt={brandName ? `${category.name} by ${brandName} at Prestige` : `${category.name} at Prestige`}
        fill
        sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
        className="object-cover object-center transition-transform duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.05]"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />

      <div className="absolute inset-x-0 bottom-0 p-4 md:p-5">
        <h3 className="text-base font-semibold text-ivory md:text-lg">{category.name}</h3>
        <div className="mt-1 flex items-center justify-between">
          <span className="text-xs text-ivory/65">
            {approxCount(category.count)} Product{category.count === 1 ? "" : "s"}
          </span>
          <ArrowUpRight className="h-4 w-4 text-gold opacity-0 transition-opacity group-hover:opacity-100" />
        </div>
      </div>
    </Link>
  );
}
