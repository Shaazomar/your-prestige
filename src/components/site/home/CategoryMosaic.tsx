import Link from "next/link";
import { ArrowUpRight, ArrowRight } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { SafeImage } from "@/components/ui/SafeImage";
import { Reveal } from "@/components/motion/Reveal";
import type { StorefrontData, StorefrontCategory } from "@/lib/storefront";
import { approxCount } from "@/lib/format-count";


/**
 * Shop-by-category, composed as an uneven mosaic rather than a row of equal
 * cards: the two departments lead at large scale, the two biggest bathware
 * categories follow at medium scale, and the long tail closes as a dense
 * strip. Everything — names, counts, imagery — comes from the live catalogue.
 */
export function CategoryMosaic({ data }: { data: StorefrontData }) {
  const bath = data.sections.find((s) => s.slug === "bathware");
  const tiles = data.sections.find((s) => s.slug === "tiles");
  const cats = bath?.categories ?? [];
  const [first, second, ...rest] = cats;

  return (
    <section className="bg-canvas py-20 lg:py-28">
      <Container size="wide">
        <div className="mb-10 grid gap-6 lg:mb-14 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <p className="text-eyebrow mb-4 text-gold-ink">Shop by category</p>
            <h2 className="text-h2 max-w-2xl text-text">
              Everything for the bath — <span className="serif-accent">and the floor beneath it.</span>
            </h2>
          </div>
          <div className="flex items-end justify-between gap-6 lg:col-span-5 lg:justify-end">
            {data.totalProducts > 0 && (
              <p className="text-sm text-muted">
                <span className="tabular block text-3xl font-medium tracking-tight text-text">{approxCount(data.totalProducts)}</span>
                products online, more in the showroom
              </p>
            )}
            <Link href="/products" className="arrow-slide inline-flex shrink-0 items-center gap-2 text-sm font-semibold text-text">
              Shop all <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-12 lg:auto-rows-[12.5rem]">
          {/* Bathware — the anchor, tall */}
          {bath && (
            <Reveal className="col-span-2 lg:col-span-5 lg:row-span-3">
              <Link href={bath.href} className="hover-zoom group relative block h-[26rem] overflow-hidden rounded-[1.5rem] bg-night lg:h-full">
                <SafeImage src="/bathrooms.webp" alt="Bathware" fill sizes="(max-width:1024px) 100vw, 42vw" className="object-cover opacity-90" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-6 text-white md:p-8">
                  <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.2em] text-white/70">
                    {approxCount(bath.count)} products · {cats.length} categories
                  </p>
                  <h3 className="mt-2 text-h3 text-white">Bathware</h3>
                  <ul className="mt-4 flex flex-wrap gap-2">
                    {cats.slice(0, 4).map((c) => (
                      <li key={c.slug} className="rounded-full border border-white/25 px-3 py-1 text-[0.75rem] text-white/85">
                        {c.name}
                      </li>
                    ))}
                  </ul>
                </div>
                <Arrow />
              </Link>
            </Reveal>
          )}

          {/* Tiles — wide, offset */}
          {tiles && (
            <Reveal delay={0.08} className="col-span-2 lg:col-span-7 lg:row-span-2">
              <Link href={tiles.href} className="hover-zoom group relative block h-64 overflow-hidden rounded-[1.5rem] bg-stone-200 lg:h-full">
                <SafeImage src="/premium-tile.webp" alt="Tiles" fill sizes="(max-width:1024px) 100vw, 58vw" className="object-cover" />
                <div className="absolute inset-0 bg-gradient-to-r from-black/55 via-black/10 to-transparent" />
                <div className="absolute bottom-0 left-0 max-w-sm p-6 text-white md:p-8">
                  <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.2em] text-white/70">
                    {approxCount(tiles.count)} surfaces
                  </p>
                  <h3 className="mt-2 text-h3 text-white">Tiles &amp; surfaces</h3>
                  <p className="mt-2 text-sm text-white/75">Large-format porcelain, marble looks and textures for every room.</p>
                </div>
                <Arrow />
              </Link>
            </Reveal>
          )}

          {first && <ProductCategoryTile cat={first} className="col-span-1 lg:col-span-4" delay={0.12} />}
          {second && <ProductCategoryTile cat={second} className="col-span-1 lg:col-span-3" delay={0.16} />}
        </div>

        {/* The long tail — dense, compact */}
        {rest.length > 0 && (
          <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4 md:mt-4 md:gap-4 lg:grid-cols-8">
            {rest.map((c) => (
              <li key={c.slug}>
                <Link
                  href={c.href}
                  className="group flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface transition-all duration-300 hover:-translate-y-0.5 hover:border-line-strong hover:shadow-depth"
                >
                  <div className="relative aspect-square bg-white">
                    {c.image && (
                      <SafeImage src={c.image} alt="" fill sizes="(max-width:640px) 50vw, 12vw" className="object-contain p-4 transition-transform duration-500 group-hover:scale-105" lightSkeleton />
                    )}
                  </div>
                  <div className="border-t border-line px-3 py-2.5">
                    <p className="truncate text-[0.8125rem] font-medium text-text">{c.name}</p>
                    <p className="tabular text-[0.6875rem] text-faint">{approxCount(c.count)}</p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Container>
    </section>
  );
}

function ProductCategoryTile({ cat, className, delay }: { cat: StorefrontCategory; className?: string; delay?: number }) {
  return (
    <Reveal delay={delay} className={className}>
      <Link
        href={cat.href}
        className="group relative flex h-56 flex-col justify-between overflow-hidden rounded-[1.5rem] border border-line bg-white p-5 transition-shadow duration-500 hover:shadow-lift lg:h-full"
      >
        {cat.image && (
          <SafeImage
            src={cat.image}
            alt=""
            fill
            sizes="(max-width:1024px) 50vw, 30vw"
            className="object-contain object-right p-4 pl-[40%] transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
            lightSkeleton
          />
        )}
        <div className="relative">
          <h3 className="text-h4 text-on-gold">{cat.name}</h3>
          <p className="tabular mt-1 text-sm text-on-gold/55">{approxCount(cat.count)} products</p>
        </div>
        <span className="relative inline-flex items-center gap-1 text-sm font-medium text-on-gold">
          Shop <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
        </span>
      </Link>
    </Reveal>
  );
}

function Arrow() {
  return (
    <span className="absolute right-5 top-5 grid h-10 w-10 place-items-center rounded-full bg-surface/90 text-text transition-transform duration-500 group-hover:rotate-45">
      <ArrowUpRight className="h-4 w-4" />
    </span>
  );
}
