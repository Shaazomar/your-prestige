import type { Metadata } from "next";
import { PageHero } from "@/components/site/PageHero";
import { Container } from "@/components/ui/Container";
import { FaqAccordion } from "@/components/site/FaqAccordion";
import { getPublishedFaqs } from "@/lib/faqs";
import { Reveal } from "@/components/motion/Reveal";
import { ButtonLink } from "@/components/ui/Button";
import { siteUrl } from "@/lib/site-config";

// Admin saves refresh this page immediately; this is the fallback.
export const revalidate = 300;

export const metadata: Metadata = {
  title: "FAQs",
  description:
    "Answers to common questions about visiting, brands, delivery, trade pricing and installation at Prestige, Mangaluru.",
  alternates: { canonical: `${siteUrl}/faqs` },
};

export default async function FaqsPage() {
  const faqs = await getPublishedFaqs();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };

  return (
    <>
      {faqs.length > 0 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      )}
      <PageHero
        eyebrow="Questions, Answered"
        title="Everything you'd like to know."
      />
      <section className="bg-surface py-20 md:py-28">
        <Container>
          <Reveal>
            {faqs.length > 0 ? (
              <FaqAccordion items={faqs} />
            ) : (
              <p className="text-center text-slate-warm">No questions have been added yet.</p>
            )}
          </Reveal>
          <Reveal delay={0.2}>
            <div className="mt-12 flex flex-col items-center gap-5 text-center">
              <p className="text-slate-warm">Still curious? We love questions.</p>
              <ButtonLink href="/contact" variant="outline" size="lg">
                Talk to Us
              </ButtonLink>
            </div>
          </Reveal>
        </Container>
      </section>
    </>
  );
}
