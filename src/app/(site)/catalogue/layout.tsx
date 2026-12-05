import type { Metadata } from "next";
import type { ReactNode } from "react";
import { siteUrl } from "@/lib/site-config";

/** The page itself is a client component, so its metadata lives here. */
export const metadata: Metadata = {
  title: "Tile & Bathware Catalogues",
  description:
    "Download brand catalogues and specification sheets for tiles, bathware and sanitaryware from Prestige, Mangalore.",
  alternates: { canonical: `${siteUrl}/catalogue` },
};

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
