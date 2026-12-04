import Link from "next/link";
import { Plus } from "lucide-react";
import { Container } from "@/components/ui/Container";
import type { BrandCopy } from "@/lib/seo-copy";

/**
 * Readable, server-rendered context under a listing, with its questions
 * mirrored as FAQPage data. Native <details> keeps every answer in the HTML.
 */
export function SeoContent({ copy, links = [] }: { copy: BrandCopy; links?: { label: string; href: string }[] }) {
  const schema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: copy.faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };

  return (
    <section className="border-t border-line bg-canvas py-16 lg:py-24">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
      <Container size="wide">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-5">
            <h2 className="text-h3 text-text">{copy.heading}</h2>
            {copy.paragraphs.map((p) => (
              <p key={p} className="mt-4 text-[0.9375rem] leading-relaxed text-muted">{p}</p>
            ))}
            {links.length > 0 && (
              <ul className="mt-6 flex flex-wrap gap-2">
                {links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="inline-block rounded-full border border-line bg-surface px-3.5 py-1.5 text-[0.8125rem] font-medium text-muted transition-colors hover:border-line-strong hover:text-text">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="lg:col-span-7">
            {copy.faqs.map((f) => (
              <details key={f.q} className="group border-b border-line py-5 first:border-t">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 font-semibold text-text [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <Plus className="h-4 w-4 shrink-0 transition-transform group-open:rotate-45" />
                </summary>
                <p className="mt-3 max-w-2xl text-[0.9375rem] leading-relaxed text-muted">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </Container>
    </section>
  );
}
