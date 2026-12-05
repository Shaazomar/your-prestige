import type { Metadata } from "next";
import type { ReactNode } from "react";
import { siteUrl } from "@/lib/site-config";

/** The page itself is a client component, so its metadata lives here. */
export const metadata: Metadata = {
  title: "Compare Products",
  description:
    "Compare your shortlisted tiles and sanitaryware side by side.",
  alternates: { canonical: `${siteUrl}/compare` },
  robots: { index: false, follow: true },
};

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
