import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { SafeImage } from "@/components/ui/SafeImage";

/** The editorial tile `CatalogBrowser` sets into the first page of the shop grid. */
export function ShopPromo() {
  return (
    <Link
      href="/book-visit"
      className="hover-zoom group relative flex h-full min-h-[22rem] flex-col justify-end overflow-hidden rounded-[1.25rem] bg-[#141412] p-6 text-white md:p-8"
    >
      <SafeImage src="/showrooms/showroom-12.webp" alt="" fill sizes="(max-width:768px) 100vw, 40vw" className="object-cover opacity-70" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
      <div className="relative">
        <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.2em] text-white/70">Showroom</p>
        <p className="mt-2 max-w-xs text-h4 text-white">Photographs flatten a finish. See it under real light.</p>
        <span className="mt-5 inline-flex h-10 items-center gap-2 rounded-full bg-white px-5 text-[0.8125rem] font-semibold text-text transition-colors group-hover:bg-gold">
          Book a visit <ArrowUpRight className="h-4 w-4" />
        </span>
      </div>
    </Link>
  );
}
