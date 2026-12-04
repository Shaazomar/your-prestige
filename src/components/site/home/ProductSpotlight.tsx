import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { SafeImage } from "@/components/ui/SafeImage";
import { Reveal } from "@/components/motion/Reveal";
import { ProductCard } from "@/components/site/catalog/ProductCard";
import { WishlistButton } from "@/components/site/catalog/WishlistButton";
import type { CatalogProduct } from "@/lib/catalog";

/**
 * Featured products as an editorial spread: one piece at hero scale with its
 * story beside it, and a tighter grid of smaller cards around it. Replaces a
 * uniform horizontal carousel where every product carried the same weight.
 */
export function ProductSpotlight({ products }: { products: CatalogProduct[] }) {
  if (products.length === 0) return null;
  const [hero, ...rest] = products;
  const grid = rest.slice(0, 6);
  const href = `/products/${hero.category}/${hero.slug}`;
  const facts = [
    hero.sizes?.[0] && { k: "Size", v: hero.sizes[0] },
    hero.finish && hero.finish !== "Standard" && { k: "Finish", v: hero.finish },
    hero.collection && { k: "Collection", v: hero.collection },
    hero.sku && { k: "Code", v: hero.sku },
  ].filter(Boolean) as { k: string; v: string }[];

  return (
    <section className="bg-surface py-20 lg:py-28">
      <Container size="wide">
        <div className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between lg:mb-14">
          <div>
            <p className="text-eyebrow mb-4 text-gold-ink">Most viewed this season</p>
            <h2 className="text-h2 text-text">
              In the <span className="serif-accent">spotlight</span>
            </h2>
          </div>
          <Link href="/products" className="arrow-slide inline-flex items-center gap-2 text-sm font-semibold text-text">
            View all products <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid gap-x-5 gap-y-10 lg:grid-cols-12">
          {/* Hero product */}
          <Reveal className="lg:col-span-5">
            <article className="group relative flex h-full flex-col overflow-hidden rounded-[1.75rem] bg-secondary">
              <Link href={href} className="relative block aspect-[4/5] overflow-hidden bg-white lg:aspect-auto lg:flex-1" aria-label={hero.name}>
                <SafeImage
                  src={hero.lifestyleImage}
                  alt={hero.name}
                  fill
                  sizes="(max-width:1024px) 100vw, 40vw"
                  className={`${hero.category === "tiles" ? "object-cover" : "object-contain p-10"} transition-transform duration-[1.2s] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]`}
                  placeholderLabel={hero.brand}
                  lightSkeleton
                />
                <span className="absolute left-5 top-5 rounded-full bg-text px-3 py-1 text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-surface">
                  Editor&rsquo;s pick
                </span>
              </Link>
              <div className="absolute right-5 top-5 z-10">
                <WishlistButton slug={hero.slug} name={hero.name} />
              </div>
              <div className="p-6 md:p-8">
                <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.18em] text-gold-ink">{hero.brand}</p>
                <h3 className="mt-2 text-h3 text-text">
                  <Link href={href}>{hero.name}</Link>
                </h3>
                {facts.length > 0 && (
                  <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 border-t border-line pt-5">
                    {facts.slice(0, 4).map((f) => (
                      <div key={f.k} className="min-w-0">
                        <dt className="text-[0.6875rem] uppercase tracking-[0.14em] text-faint">{f.k}</dt>
                        <dd className="mt-0.5 truncate text-sm text-text">{f.v}</dd>
                      </div>
                    ))}
                  </dl>
                )}
                <Link
                  href={href}
                  className="mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-text px-6 text-sm font-semibold text-surface transition-colors hover:bg-graphite"
                >
                  View product <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </article>
          </Reveal>

          {/* Supporting grid */}
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:col-span-7 lg:gap-x-5">
            {grid.map((p, i) => (
              <Reveal key={p.slug} delay={0.05 * i}>
                <ProductCard product={p} showCategory />
              </Reveal>
            ))}
          </div>
        </div>
      </Container>
    </section>
  );
}
