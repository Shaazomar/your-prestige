import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { SafeImage } from "@/components/ui/SafeImage";
import { Reveal } from "@/components/motion/Reveal";
import { cn } from "@/lib/utils";
import type { StorefrontBrand, StorefrontData } from "@/lib/storefront";
import { approxCount } from "@/lib/format-count";


/**
 * The one dark band in the page body. A sticky statement on the left, and
 * the top brands on the right as a staggered wall — the largest range leads
 * at double width, the rest step down the page so no two rows line up.
 *
 * Only the largest few are shown, so the band stays the same size as the
 * catalogue grows; the last cell of the wall links to the full brand list.
 */
const FEATURED_BRANDS = 5;

export function BrandShowcase({ data }: { data: StorefrontData }) {
  if (data.brands.length === 0) return null;
  const [lead, ...others] = data.brands.slice(0, FEATURED_BRANDS);
  const total = data.brands.length + data.otherBrands.length;
  // "25+" rather than an exact 28 that goes stale as brands are added.
  const onFloors = total >= 10 ? `${Math.floor(total / 5) * 5}+` : String(total);

  return (
    <section className="overflow-hidden bg-night py-20 text-white lg:py-28">
      <Container size="wide">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-4">
            <div className="lg:sticky lg:top-32">
              <p className="text-eyebrow mb-5 text-gold">Authorised partner</p>
              <h2 className="text-h2 text-white">
                {data.brands.length} houses online.
                <span className="serif-accent block text-white/60">{onFloors} on our floors.</span>
              </h2>
              <p className="mt-6 max-w-sm text-[0.9375rem] leading-relaxed text-white/60">
                Browse each brand&rsquo;s full range by category, or see it installed at full scale in our showrooms.
              </p>
              <Link
                href="/brands"
                className="mt-8 inline-flex h-11 items-center gap-2 rounded-full bg-white px-6 text-sm font-semibold text-on-gold transition-colors hover:bg-gold"
              >
                All brands <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 lg:col-span-8 lg:grid-cols-3">
            <BrandTile brand={lead} className="col-span-2 lg:row-span-2" large />
            {others.map((b, i) => (
              <BrandTile key={b.slug} brand={b} className={cn(i % 3 === 1 && "lg:translate-y-10")} delay={0.06 * (i + 1)} />
            ))}
            {total > FEATURED_BRANDS && (
              <Reveal delay={0.06 * (others.length + 1)} className="lg:translate-y-10">
                <Link
                  href="/brands"
                  className="group flex h-full min-h-[14rem] flex-col justify-between rounded-[1.5rem] bg-white/5 p-6 ring-1 ring-white/5 transition-all duration-500 hover:ring-white/20"
                >
                  <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.2em] text-white/40">Explore</p>
                  <div className="flex items-end justify-between gap-3">
                    <div>
                      <h3 className="text-xl font-medium tracking-tight text-white">+{total - FEATURED_BRANDS} more brands</h3>
                      <p className="mt-1 text-[0.8125rem] text-white/50">See every house we carry</p>
                    </div>
                    <ArrowUpRight className="h-5 w-5 shrink-0 text-white/40 transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-gold" />
                  </div>
                </Link>
              </Reveal>
            )}
          </div>
        </div>
      </Container>
    </section>
  );
}

function BrandTile({
  brand,
  className,
  large,
  delay,
}: {
  brand: StorefrontBrand;
  className?: string;
  large?: boolean;
  delay?: number;
}) {
  const imgs = brand.images;
  // Tile photography is surface texture (fill it); bathware is cut-out product shots (contain it).
  const fit = brand.section === "tiles" ? "object-cover" : "object-contain p-4";
  return (
    <Reveal delay={delay} className={className}>
      <Link
        href={brand.href}
        className="group flex h-full flex-col overflow-hidden rounded-[1.5rem] bg-white/5 ring-1 ring-white/5 transition-all duration-500 hover:ring-white/20"
      >
        <div className={cn("grid gap-px bg-white/5", large ? "min-h-[18rem] flex-1 grid-cols-3 grid-rows-2" : "aspect-[4/3] grid-cols-1")}>
          {(large ? imgs.slice(0, 3) : imgs.slice(0, 1)).map((src, i) => (
            <div
              key={src}
              className={cn("relative overflow-hidden bg-white", large && i === 0 && "col-span-2 row-span-2")}
            >
              <SafeImage
                src={src}
                alt=""
                fill
                sizes={large ? "30vw" : "20vw"}
                className={cn(fit, "transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105")}
                lightSkeleton
              />
            </div>
          ))}
        </div>
        <div className={cn("flex items-end justify-between gap-3 p-5", !large && "flex-1")}>
          <div className="min-w-0">
            <h3 className={cn("font-medium tracking-tight text-white", large ? "text-h3" : "text-xl")}>{brand.name}</h3>
            <p className="mt-1 truncate text-[0.8125rem] text-white/50">
              {approxCount(brand.count)} products
              {brand.categories.length > 0 && ` · ${brand.categories.slice(0, large ? 4 : 2).map((c) => c.name).join(", ")}`}
            </p>
          </div>
          <ArrowUpRight className="h-5 w-5 shrink-0 text-white/40 transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-gold" />
        </div>
      </Link>
    </Reveal>
  );
}
