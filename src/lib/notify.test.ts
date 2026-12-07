import test from "node:test";
import assert from "node:assert/strict";
import { escapeHtml, sendEmail } from "./email";
import { parseEmailList } from "./notify";

test("visitor text cannot add markup to an email", () => {
  assert.equal(escapeHtml(`<script>alert("x")</script> & 'y'`), "&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; &amp; &#39;y&#39;");
});

test("alert addresses: valid ones kept, junk and duplicates dropped", () => {
  assert.deepEqual(parseEmailList("A@x.com, b@y.in; not-an-email\na@x.com"), ["a@x.com", "b@y.in"]);
  assert.deepEqual(parseEmailList(""), []);
  assert.deepEqual(parseEmailList(null), []);
});

test("sendEmail reports not-configured instead of throwing", async () => {
  delete process.env.RESEND_API_KEY;
  delete process.env.EMAIL_FROM;
  const r = await sendEmail({ to: "a@x.com", subject: "s", html: "h" });
  assert.deepEqual(r, { sent: false, error: "not-configured" });
});

test("sendEmail sends the right request and surfaces the provider's error", async () => {
  process.env.RESEND_API_KEY = "re_test";
  process.env.EMAIL_FROM = "Prestige <hello@example.com>";
  const real = globalThis.fetch;
  let seen: { url: string; body: Record<string, unknown>; auth: string } | null = null;
  globalThis.fetch = (async (url: string, init: RequestInit) => {
    seen = { url, body: JSON.parse(String(init.body)), auth: String((init.headers as Record<string, string>).Authorization) };
    return new Response(JSON.stringify({ message: "domain not verified" }), { status: 403 });
  }) as typeof fetch;
  try {
    const r = await sendEmail({ to: ["a@x.com", "b@x.com"], subject: "Hi", html: "<p>x</p>", replyTo: "c@x.com" });
    assert.deepEqual(r, { sent: false, error: "domain not verified" });
    assert.equal(seen!.url, "https://api.resend.com/emails");
    assert.equal(seen!.auth, "Bearer re_test");
    assert.deepEqual(seen!.body.to, ["a@x.com", "b@x.com"]);
    assert.equal(seen!.body.reply_to, "c@x.com");
    globalThis.fetch = (async () => new Response("{}", { status: 200 })) as typeof fetch;
    assert.deepEqual(await sendEmail({ to: "a@x.com", subject: "s", html: "h" }), { sent: true });
  } finally {
    globalThis.fetch = real;
    delete process.env.RESEND_API_KEY;
    delete process.env.EMAIL_FROM;
  }
});
