# SEO: steps for the deployment / business owner

These need account access, so they cannot be done in code.

## Vercel (then redeploy)
- `NEXT_PUBLIC_SITE_URL=https://www.prestigetilessanitary.com` (the code already
  defaults to this; make sure no older value overrides it).
- `GOOGLE_SITE_VERIFICATION` – the token from Search Console (HTML tag method).
- `BING_SITE_VERIFICATION` – optional, from Bing Webmaster Tools.
- `NEXT_PUBLIC_GA_ID` – optional GA4 ID (`G-XXXXXXX`). If enabled, mention
  analytics in the privacy page.

## Search Console
- Verify the domain, submit `https://www.prestigetilessanitary.com/sitemap.xml`.
- Request indexing for `/`, `/brands/jaquar`, `/showrooms` and the local pages.

## Google Business Profile
- One profile per showroom (five). Use the same name, address and phone as the
  website, and link each profile to its own `/showrooms/...` page.
- Ask customers for reviews.

## Links
- Ask Jaquar to add the website to the dealer listing on dealers.jaquar.com.
- Ask other brands for a dealer-locator link.
- Keep Justdial, Facebook and Instagram details identical to the website.

## Optional database change
`prisma/sql/2026-10-13-brand-categories-and-orders.sql` has not been applied to
production. The site now works without it.
