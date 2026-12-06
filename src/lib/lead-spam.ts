/**
 * Spam scoring for website enquiry forms.
 *
 * A bot has been submitting the contact, quote and visit forms in bursts since
 * September 2026: random-letter names ("Peremiuc Jwnfsycwb"), a single
 * mixed-case token as the message ("ZWATigbwDHfCbgkOlsiihG"), Gmail
 * dot-trick addresses ("iha.z.uy.odew.u9.3.5@gmail.com") and numbers that
 * are not Indian mobiles. No single signal is proof — a real landline or an
 * unusual name can trip one — so a lead is spam only when several agree, or
 * when the hidden honeypot field (invisible to people) was filled in.
 */

export interface LeadLike {
  name?: string | null;
  phone?: string | null;
  email?: string | null;
  message?: string | null;
  city?: string | null;
  interest?: string | null;
  /** Honeypot: rendered off-screen in every form; people never fill it. */
  website?: string | null;
}

/** Five consonants in a row ("Jwnfsycwb") — rare in real names, common in random strings. */
const CONSONANT_RUN = /[bcdfghjklmnpqrstvwxz]{5,}/i;

function gibberishWord(s: string): boolean {
  return s.split(/\s+/).some((w) => w.length >= 4 && CONSONANT_RUN.test(w));
}

/** One unbroken token, 12+ letters, flipping case inside it ("JLQEpReqkuQDRzmkh"). */
function tokenNoise(s: string): boolean {
  const t = s.trim();
  if (!/^[A-Za-z]{12,}$/.test(t)) return false;
  return (t.match(/[a-z][A-Z]/g) ?? []).length >= 2;
}

export function spamScore(lead: LeadLike): { score: number; reasons: string[] } {
  const reasons: string[] = [];
  if (lead.website?.trim()) return { score: 99, reasons: ["honeypot"] };

  if (lead.name && gibberishWord(lead.name)) reasons.push("name");
  if (lead.message && tokenNoise(lead.message)) reasons.push("message");
  if (lead.city && (gibberishWord(lead.city) || tokenNoise(lead.city))) reasons.push("city");

  const local = lead.email?.split("@")[0] ?? "";
  if ((local.match(/\./g) ?? []).length >= 4) reasons.push("email");

  const digits = (lead.phone ?? "").replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, "");
  if (digits.length === 10 && !/^[6-9]/.test(digits)) reasons.push("phone");

  return { score: reasons.length, reasons };
}

export function isSpamLead(lead: LeadLike): boolean {
  return spamScore(lead).score >= 2;
}
