import type { Metadata } from "next";
import Link from "next/link";
import { Download } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { PageHero } from "@/components/site/PageHero";
import { getBrands } from "@/lib/brands";
import { applySeo, getSeoForPath } from "@/lib/seo";
import { siteUrl } from "@/lib/site-config";

export const revalidate = 600;

export async function generateMetadata(): Promise<Metadata> {
  const base: Metadata = {
    title: "Tile & Bathware Catalogues",
    description: "Brand catalogues and specification sheets for tiles, bathware and sanitaryware from Prestige, Mangalore.",
    alternates: { canonical: `${siteUrl}/catalogue` },
  };
  return applySeo(base, await getSeoForPath("/catalogue"), "/catalogue");
}

export default async function CataloguePage() {
  const brands = (await getBrands()).filter((b) => b.catalogPdf);

  return (
    <main className="min-h-screen bg-surface">
      <PageHero
        eyebrow="Downloads"
        title="Brand catalogues"
        description="Look through the ranges at home, then see and touch them in our showroom."
      />

      <section className="py-16 md:py-24">
        <Container size="wide">
          {brands.length > 0 && (
            <ul className="mb-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {brands.map((b) => (
                <li key={b.slug}>
                  <a
                    href={b.catalogPdf!}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex h-full items-center justify-between gap-4 rounded-2xl p-6 ring-1 ring-line transition-shadow hover:shadow-lift"
                  >
                    <span>
                      <span className="block text-lg font-semibold text-text">{b.name}</span>
                      <span className="mt-1 block text-sm text-muted">Open catalogue</span>
                    </span>
                    <Download className="h-5 w-5 shrink-0 text-gold" aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          )}

          <div className="mx-auto max-w-xl text-center">
            <h2 className="text-h3 text-text">{brands.length ? "Looking for another brand?" : "Ask us for a catalogue"}</h2>
            <p className="mt-3 text-muted">Tell us the brand or range and we will send you its latest catalogue.</p>
            <Link href="/request-quote" className="mt-6 inline-flex h-12 items-center rounded-full bg-gold px-7 text-sm font-semibold text-on-gold">
              Request a catalogue
            </Link>
          </div>
        </Container>
      </section>
    </main>
  );
}
