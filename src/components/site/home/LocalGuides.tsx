import Link from "next/link";
import { ArrowUpRight, MapPin } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { getLandingPages } from "@/lib/landing-pages";

/**
 * Homepage → local-guide internal linking.
 *
 * `src/app/(site)/[landing]/page.tsx` serves genuine, individually written
 * pages for real local search demand — "Tiles in Mangaluru", "Bathroom Tiles
 * in Mangaluru", "Jaquar Dealer in Mangaluru" — but nothing on the site ever
 * linked to any of them. They existed, they were servable, and a crawler had
 * no way to find one without already knowing its exact URL. This section is
 * that link, from the page every crawler starts at.
 *
 * Renders nothing if the CMS has no published landing pages, so an empty
 * database never ships a section with nothing in it.
 */
export async function LocalGuides() {
  const pages = await getLandingPages();
  if (pages.length === 0) return null;

  return (
    <section className="border-t border-line bg-surface py-20 lg:py-24">
      <Container size="wide">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-4">
            <p className="text-eyebrow mb-5 text-gold-ink">Local guides</p>
            <h2 className="text-h3 text-text">
              Wherever you&rsquo;re building in <span className="serif-accent">coastal Karnataka.</span>
            </h2>
            <p className="mt-4 max-w-sm text-[0.9375rem] leading-relaxed text-muted">
              Genuine, showroom-specific guidance for the searches people actually run — not the same page with the place name swapped.
            </p>
          </div>

          {/* Dense index: a deliberate quiet beat between two image-led sections. */}
          <ul className="grid border-t border-line sm:grid-cols-2 sm:gap-x-10 lg:col-span-8">
            {pages.map((p) => (
              <li key={p.slug} className="border-b border-line">
                <Link href={`/${p.slug}`} className="group flex items-center gap-4 py-5">
                  <MapPin className="h-4 w-4 shrink-0 text-gold-ink" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[0.9375rem] font-semibold leading-snug text-text">{p.heading}</span>
                    <span className="block text-[0.75rem] text-faint">
                      {[p.locality, p.city].filter(Boolean).join(", ") || "Karnataka"}
                    </span>
                  </span>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-faint transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-text" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </section>
  );
}
