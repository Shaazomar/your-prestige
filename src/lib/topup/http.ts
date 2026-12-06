/**
 * Polite fetching for the brand-site top-up: one request at a time per host,
 * a pause between requests, a few retries on server errors. The sites are
 * other people's servers, so this is deliberately slow rather than fast.
 */

const BROWSER_UA =
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";

const nextSlot = new Map<string, number>();
const MIN_GAP_MS = 1200;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function waitForSlot(host: string) {
  const now = Date.now();
  const at = Math.max(now, nextSlot.get(host) ?? 0);
  nextSlot.set(host, at + MIN_GAP_MS);
  if (at > now) await sleep(at - now);
}

export async function politeGet(url: string, retries = 2): Promise<string> {
  const host = new URL(url).host;
  let lastError = "";
  for (let attempt = 0; attempt <= retries; attempt++) {
    await waitForSlot(host);
    try {
      const res = await fetch(url, {
        headers: { "User-Agent": BROWSER_UA, Accept: "text/html,application/xml;q=0.9,*/*;q=0.8", "Accept-Language": "en" },
        signal: AbortSignal.timeout(30_000),
        redirect: "follow",
      });
      if (res.ok) return await res.text();
      lastError = `HTTP ${res.status}`;
      if (res.status < 500 && res.status !== 429) break; // a 404 will not get better
    } catch (err) {
      lastError = err instanceof Error ? err.message : "request failed";
    }
    await sleep(2000 * (attempt + 1));
  }
  throw new Error(`${url}: ${lastError}`);
}
