/** The shape the blog templates render (see lib/posts.ts for the DB mapping). */
export interface BlogPost {
  slug: string;
  title: string;
  excerpt: string;
  cover: string;
  date: string;
  readTime: string;
  sections: { heading: string; body: string }[];
}
