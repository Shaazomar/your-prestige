import { cache } from "react";
import { prisma } from "@/lib/prisma";

export interface FaqItem {
  id: string;
  q: string;
  a: string;
  category?: string | null;
}

/**
 * Published FAQs from Admin → FAQs, and nothing else: the FAQ page, its
 * FAQPage schema and the chat assistant all answer from exactly what the
 * admin keeps. No entries means no FAQs, never built-in copy.
 */
export const getPublishedFaqs = cache(async (): Promise<FaqItem[]> => {
  try {
    const rows = await prisma.faq.findMany({
      where: { published: true, deletedAt: null },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    });
    return rows.map((r) => ({ id: r.id, q: r.question, a: r.answer, category: r.category }));
  } catch (err) {
    console.error("getPublishedFaqs failed:", err);
    return [];
  }
});
