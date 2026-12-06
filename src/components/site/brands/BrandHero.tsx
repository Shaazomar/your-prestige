import Image from "next/image";
import Link from "next/link";
import { ArrowDown } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { SafeImage } from "@/components/ui/SafeImage";
import type { BrandView } from "@/lib/brands";
import type { CatalogProduct } from "@/lib/catalog";
import { isAuthorisedBrand } from "@/lib/seo-copy";
import { approxCount } from "@/lib/format-count";

/**
 * The top of a brand page, in order of preference: the brand's uploaded video,
 * its cover image, otherwise its top products. There is never an empty media
 * frame: a brand with none of the three gets a plain text opener.
 */
export function BrandHero({ brand, topProducts = [] }: { brand: BrandView; topProducts?: CatalogProduct[] }) {
  const cover = brand.banner ?? brand.mobileCoverImage;

  if (brand.heroVideo || cover) {
    return (
      <section className="bg-canvas">
        <Container size="wide" className="max-sm:px-3">
          <div className="relative isolate flex min-h-[28rem] items-end overflow-hidden rounded-[1.5rem] bg-night text-white sm:rounded-[2rem] lg:h-[min(72vh,44rem)]">
            {brand.heroVideo ? (
              <video
                key={brand.heroVideo}
                src={brand.heroVideo}
                poster={brand.heroPoster ?? cover ?? undefined}
                autoPlay
                muted
                loop
                playsInline
                aria-hidden="true"
                className="absolute inset-0 h-full w-full object-cover"
              />
            ) : (
              <Image src={cover!} alt={`${brand.name} products on display at Prestige`} fill priority sizes="100vw" className="object-cover" />
            )}
            <div aria-hidden className="absolute inset-0 bg-[linear-gradient(0deg,rgb(0_0_0/0.72)_0%,rgb(0_0_0/0.25)_55%,transparent)]" />
            <div className="relative w-full p-6 sm:p-10 lg:p-14">
              <Intro brand={brand} dark />
            </div>
          </div>
        </Container>
      </section>
    );
  }

  const [lead, ...rest] = topProducts.slice(0, 3);

  return (
    <section className="bg-canvas">
      <Container size="wide">
        <div className="grid items-center gap-10 py-4 lg:grid-cols-12 lg:gap-14">
          <div className={lead ? "lg:col-span-5" : "lg:col-span-8"}>
            <Intro brand={brand} />
          </div>
          {lead && (
            <div className="grid grid-cols-2 gap-3 lg:col-span-7 lg:grid-cols-3 lg:grid-rows-2">
              <TopProduct product={lead} large />
              {rest.map((p) => (
                <TopProduct key={p.slug} product={p} />
              ))}
            </div>
          )}
        </div>
      </Container>
    </section>
  );
}

function Intro({ brand, dark = false }: { brand: BrandView; dark?: boolean }) {
  return (
    <>
      {/* No logo over the brand video, for now. */}
      {brand.logo && !brand.heroVideo && (
        <div className="relative mb-6 h-12 w-32">
          <Image src={brand.logo} alt="" fill sizes="128px" className={`object-contain object-left ${dark ? "brightness-0 invert" : "dark:brightness-0 dark:invert"}`} />
        </div>
      )}
      <p className={`text-eyebrow mb-4 ${dark ? "text-gold" : "text-gold-ink"}`}>
        {isAuthorisedBrand(brand.slug) ? "Authorised dealer" : "Available at Prestige"}
      </p>
      <h1 className={`text-hero ${dark ? "text-white" : "text-text"}`}>{brand.name}</h1>
      <p className={`mt-5 max-w-xl text-base leading-relaxed sm:text-lg ${dark ? "text-white/75" : "text-muted"}`}>
        {brand.description ?? `${brand.name} at Prestige, in our Mangalore (Mangaluru) showrooms.`}
      </p>
      {brand.productCount > 0 && (
        <a
          href="#products"
          className={`mt-8 inline-flex h-12 items-center gap-2 rounded-full px-7 text-sm font-semibold transition-colors ${
            dark ? "bg-gold text-on-gold hover:bg-white" : "bg-text text-surface hover:bg-graphite"
          }`}
        >
          Explore {approxCount(brand.productCount)} products
          <ArrowDown className="h-4 w-4" />
        </a>
      )}
    </>
  );
}

function TopProduct({ product, large = false }: { product: CatalogProduct; large?: boolean }) {
  return (
    <Link
      href={`/products/${product.category}/${product.slug}`}
      className={`group relative flex flex-col overflow-hidden rounded-[1.5rem] bg-white ring-1 ring-line transition-shadow duration-500 hover:shadow-lift ${
        large ? "col-span-2 lg:row-span-2" : ""
      }`}
    >
      <span className={`relative block ${large ? "aspect-[4/3] lg:aspect-auto lg:min-h-[22rem] lg:flex-1" : "aspect-square"}`}>
        <SafeImage
          src={product.lifestyleImage}
          alt={product.name}
          fill
          priority={large}
          sizes={large ? "(max-width:1024px) 100vw, 40vw" : "(max-width:1024px) 50vw, 20vw"}
          className={`${product.category === "tiles" ? "object-cover" : "object-contain p-[10%]"} transition-transform duration-700 group-hover:scale-105`}
          lightSkeleton
        />
      </span>
      <span className="block truncate border-t border-line px-4 py-3 text-[0.8125rem] font-medium text-text">{product.name}</span>
    </Link>
  );
}
