import type { Metadata } from "next";
import type { ReactNode } from "react";
import { siteUrl } from "@/lib/site-config";

/** The page itself is a client component, so its metadata lives here. */
export const metadata: Metadata = {
  title: "Become a Dealer",
  description:
    "Apply to become a Prestige dealer for tiles, bathware and sanitaryware in Karnataka.",
  alternates: { canonical: `${siteUrl}/become-dealer` },
};

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
