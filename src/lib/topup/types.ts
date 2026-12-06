export type BrandKey = "jaquar" | "artize" | "essco" | "motto" | "kajaria" | "jacuzzi";

export interface ScrapedProduct {
  url: string;
  name: string;
  /** Manufacturer article code; the identity of the product. */
  code: string;
  range: string | null;
  finish: string | null;
  color: string | null;
  size: string | null;
  /** Series / collection name where the site has one. */
  collection: string | null;
  material: string | null;
  description: string | null;
  mrp: number | null;
  imageUrl: string | null;
  /** Words from the page that say what kind of product this is. */
  categoryHints: string[];
}

export interface Adapter {
  key: BrandKey;
  /** Brand name as stored in the database. */
  brandName: string;
  /** Every product page the site currently lists (may include non-product pages). */
  discover(opts?: { deadline?: number }): Promise<string[]>;
  /** Stable id of a page, comparable between the site and the stored `sourceProductUrl`. */
  urlKey(url: string): string;
  /** Lower numbers are opened first; pages least likely to be products go last. */
  priority?(url: string): number;
  /** Null when the page is not a product page. */
  parse(html: string, url: string): ScrapedProduct | null;
}
