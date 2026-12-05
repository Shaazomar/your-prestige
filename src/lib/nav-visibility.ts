/** Pages that exist only once the CMS has something to put on them. */
export interface ContentFlags {
  hasCollections: boolean;
  hasTestimonials: boolean;
  hasProjects: boolean;
}

export function isLinkVisible(href: string | undefined, flags: ContentFlags): boolean {
  if (href === "/collections") return flags.hasCollections;
  if (href === "/testimonials") return flags.hasTestimonials;
  if (href === "/portfolio") return flags.hasProjects;
  return true;
}
