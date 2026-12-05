import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { SafeImage } from "@/components/ui/SafeImage";
import type { CatalogProduct } from "@/lib/catalog";

/**
 * A dense swatch board of tile surfaces — the visual opposite of the spacious
 * sections around it. Small square samples, eight across, like a showroom
 * sample wall: quick to scan, one click to the product.
 */
export function SurfaceSwatches({ products }: { products: CatalogProduct[] }) {
  if (products.length < 4) return null;
  const items = products.slice(0, 16);

  return (
    <section className="border-y border-line bg-surface py-16 lg:py-20">
      <Container size="wide">
        <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex items-baseline gap-4">
            <h2 className="text-h4 text-text">The sample wall</h2>
            <p className="hidden text-sm text-faint sm:block">Tile surfaces customers ask for most</p>
          </div>
          <Link href="/tiles" className="arrow-slide inline-flex items-center gap-2 text-sm font-semibold text-text">
            All tiles <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8">
          {items.map((p) => (
            <li key={p.slug}>
              <Link href={`/products/${p.category}/${p.slug}`} className="group block">
                <div className="relative aspect-square overflow-hidden rounded-lg bg-stone-100 ring-1 ring-line">
                  <SafeImage
                    src={p.lifestyleImage}
                    alt={p.name}
                    fill
                    sizes="(max-width:640px) 33vw, 12vw"
                    className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-110"
                    placeholderLabel={p.brand}
                    lightSkeleton
                  />
                  <span className="absolute inset-x-1.5 bottom-1.5 translate-y-1 rounded-md bg-surface/95 px-2 py-1 text-[0.6875rem] font-medium leading-tight text-text opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
                    {p.brand}
                  </span>
                </div>
                <p className="mt-2 truncate text-[0.8125rem] font-medium text-text">{p.name}</p>
                <p className="truncate text-[0.6875rem] text-faint">{p.sizes?.[0] ?? p.finish}</p>
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
