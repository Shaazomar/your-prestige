import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublishedProjects } from "@/lib/projects";
import { PortfolioGrid } from "@/components/site/PortfolioGrid";
import { CatalogueHero } from "@/components/site/catalog/CatalogueHero";
import { siteUrl } from "@/lib/site-config";

export const metadata: Metadata = {
  title: "Projects & Portfolio",
  description:
    "Villas, apartments, hotels and commercial spaces across Mangaluru and Dakshina Kannada, finished with Prestige surfaces.",
  alternates: { canonical: `${siteUrl}/portfolio` },
};

export const revalidate = 300;

export default async function PortfolioPage() {
  const projects = await getPublishedProjects();
  if (projects.length === 0) notFound();

  return (
    <main className="min-h-screen bg-surface">
      <CatalogueHero
        eyebrow="THE PORTFOLIO"
        title={"Landmarks we've had\nthe honour to finish."}
        description="Villas, apartments, hotels and commercial spaces — a selection of our work across coastal Karnataka."
      />
      <PortfolioGrid projects={projects} />
    </main>
  );
}
