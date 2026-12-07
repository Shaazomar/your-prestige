"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { CheckCircle2, XCircle, Loader2, ArrowUpRight } from "lucide-react";
import { AField, ATextArea, AToggle } from "@/components/admin/FormField";
import { DEFAULT_CHAT_GREETING } from "@/lib/chat/defaults";
import {
  getBusinessSettings, saveBusinessSettings, getIntegrationStatuses, sendTestEmail,
  type BusinessSettings, type IntegrationStatus,
} from "./actions";

/**
 * Every field on this screen is shown somewhere on the public site; the hint
 * under each says where. The WhatsApp number and greeting are the same values
 * WhatsApp Commerce edits.
 */
export function SettingsManager({ canEdit }: { canEdit: boolean }) {
  const [business, setBusiness] = useState<BusinessSettings | null>(null);
  const [integrations, setIntegrations] = useState<IntegrationStatus[]>([]);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    getBusinessSettings().then(setBusiness);
    getIntegrationStatuses().then(setIntegrations);
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!business) return;
    setSaving(true);
    try {
      await saveBusinessSettings(business);
      toast.success("Settings saved. The website shows them now.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  async function handleTest() {
    setTesting(true);
    try {
      const r = await sendTestEmail();
      (r.ok ? toast.success : toast.error)(r.message);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Test failed");
    } finally {
      setTesting(false);
    }
  }

  if (!business) {
    return (
      <div className="flex h-48 items-center justify-center rounded-2xl border border-white/8 bg-[#141413]">
        <Loader2 className="h-6 w-6 animate-spin text-white/30" />
      </div>
    );
  }

  const set = <K extends keyof BusinessSettings>(key: K, value: BusinessSettings[K]) => setBusiness((b) => b && { ...b, [key]: value });
  const card = "space-y-4 rounded-2xl border border-white/8 bg-[#141413] p-6";
  const save = canEdit && (
    <button type="submit" disabled={saving} className="w-full rounded-xl bg-gold py-3 text-sm font-semibold text-ivory transition-colors hover:bg-gold-deep disabled:opacity-60">
      {saving ? "Saving…" : "Save settings"}
    </button>
  );

  return (
    <div className="grid gap-6 xl:grid-cols-3">
      {/* Column 1: Business profile */}
      <form onSubmit={handleSubmit} className={card}>
        <div>
          <h3 className="text-sm font-semibold text-white/80">Business profile</h3>
          <p className="mb-3 text-xs text-white/40">Header, footer, contact page and search-engine details.</p>
        </div>
        <AField label="Business name" value={business.name} onChange={(e) => set("name", e.target.value)} disabled={!canEdit} />
        <AField label="Tagline" value={business.tagline} onChange={(e) => set("tagline", e.target.value)} disabled={!canEdit} hint="Short line used in page descriptions." />
        <AField label="Phone" value={business.phone} onChange={(e) => set("phone", e.target.value)} disabled={!canEdit} hint="Top bar, footer and call buttons." />
        <AField label="Email" type="email" value={business.email} onChange={(e) => set("email", e.target.value)} disabled={!canEdit} hint="Leave empty to hide email on the site." />
        <AField label="Address" value={business.address} onChange={(e) => set("address", e.target.value)} disabled={!canEdit} hint="Head office address in the footer. Each showroom has its own under Showrooms." />
        <AField label="Google Maps URL" value={business.mapUrl} onChange={(e) => set("mapUrl", e.target.value)} disabled={!canEdit} />
        <AField label="Hours, Monday–Saturday" value={business.hoursWeekdays} onChange={(e) => set("hoursWeekdays", e.target.value)} disabled={!canEdit} />
        <AField label="Hours, Sunday" value={business.hoursSunday} onChange={(e) => set("hoursSunday", e.target.value)} disabled={!canEdit} />
        <div className="space-y-3 border-t border-white/8 pt-5">
          <p className="text-sm font-medium text-white/70">Email alerts</p>
          <AField
            label="Send new enquiries to"
            value={business.leadAlertEmail}
            onChange={(e) => set("leadAlertEmail", e.target.value)}
            placeholder="sales@yourdomain.com, owner@yourdomain.com"
            disabled={!canEdit}
            hint="Every contact, quote and visit form and every chat lead is emailed here. Separate several addresses with commas. Empty = the business email above. A showroom's own email is added when the enquiry is for that showroom."
          />
          {integrations.some((i) => i.name.startsWith("Resend") && !i.configured) && (
            <p className="rounded-lg border border-amber-400/20 bg-amber-400/10 px-3 py-2 text-xs text-amber-200">
              Email isn&apos;t switched on yet. Add RESEND_API_KEY and EMAIL_FROM to the server settings, then redeploy.
            </p>
          )}
          {canEdit && (
            <button type="button" onClick={handleTest} disabled={testing} className="rounded-lg border border-white/15 px-3 py-2 text-xs font-medium text-white/70 transition-colors hover:border-gold hover:text-gold disabled:opacity-60">
              {testing ? "Sending…" : "Send a test email (save first)"}
            </button>
          )}
        </div>
        {save}
      </form>

      {/* Column 2: Social links, analytics, chat assistant */}
      <form onSubmit={handleSubmit} className={card}>
        <div>
          <h3 className="text-sm font-semibold text-white/80">Links, analytics & chat</h3>
          <p className="mb-3 text-xs text-white/40">Social icons in the header and footer, tracking, and the website assistant.</p>
        </div>
        <AField label="Instagram URL" value={business.instagram} onChange={(e) => set("instagram", e.target.value)} disabled={!canEdit} />
        <AField label="Facebook URL" value={business.facebook} onChange={(e) => set("facebook", e.target.value)} disabled={!canEdit} />
        <AField label="Threads URL" value={business.threads} onChange={(e) => set("threads", e.target.value)} disabled={!canEdit} />
        <AField
          label="Google Analytics 4 Measurement ID"
          value={business.ga4MeasurementId}
          onChange={(e) => set("ga4MeasurementId", e.target.value)}
          placeholder="G-XXXXXXXXXX"
          disabled={!canEdit}
          hint="From GA4 → Admin → Data streams. Leave empty and no tracking script is loaded."
        />

        <div className="space-y-3 border-t border-white/8 pt-5">
          <p className="text-sm font-medium text-white/70">Chat assistant</p>
          <AToggle label="Show the chat assistant" checked={business.chatEnabled} onChange={(v) => set("chatEnabled", v)} />
          <ATextArea
            label="Assistant greeting"
            value={business.chatGreeting}
            onChange={(e) => set("chatGreeting", e.target.value)}
            placeholder={DEFAULT_CHAT_GREETING}
            hint="The first message visitors see when they open the chat. Leave empty to use the default. When the assistant is off, the floating button opens WhatsApp directly."
            disabled={!canEdit}
          />
        </div>
        {save}
      </form>

      {/* Column 3: WhatsApp + integrations */}
      <div className="space-y-6">
        <form onSubmit={handleSubmit} className={card}>
          <div>
            <h3 className="text-sm font-semibold text-white/80">WhatsApp</h3>
            <p className="mb-3 text-xs text-white/40">Used by every WhatsApp button, product enquiry and order.</p>
          </div>
          <AField
            label="WhatsApp number"
            value={business.whatsappNumber}
            onChange={(e) => set("whatsappNumber", e.target.value)}
            placeholder="+918182996633"
            disabled={!canEdit}
            hint="With country code. Only WhatsApp uses this; the phone number above is for calls."
          />
          <ATextArea
            label="Message greeting"
            value={business.whatsappGreeting}
            onChange={(e) => set("whatsappGreeting", e.target.value)}
            placeholder="Hello Prestige Tiles and Sanitary Ware,"
            hint="First line of every WhatsApp message the website pre-fills."
            disabled={!canEdit}
          />
          <Link href="/admin/whatsapp" className="inline-flex items-center gap-1 text-xs text-gold hover:underline">
            Message preview & WhatsApp click analytics <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
          {save}
        </form>

        <div className="space-y-3 rounded-2xl border border-white/8 bg-[#141413] p-6">
          <p className="text-sm font-medium text-white/70">Integrations</p>
          <p className="text-xs text-white/35">Set through server environment variables, not here.</p>
          <div className="space-y-2 pt-2">
            {integrations.map((i) => (
              <div key={i.name} className="flex items-center justify-between gap-3 rounded-xl border border-white/8 px-4 py-3">
                <div className="min-w-0">
                  <p className="text-sm text-white/80">{i.name}</p>
                  <p className="break-words font-mono text-[0.65rem] text-white/25">{i.envVars.join(", ")}</p>
                </div>
                {i.configured ? (
                  <span className="flex shrink-0 items-center gap-1.5 text-xs font-medium text-emerald-300">
                    <CheckCircle2 className="h-4 w-4" /> Configured
                  </span>
                ) : (
                  <span className="flex shrink-0 items-center gap-1.5 text-xs font-medium text-white/30">
                    <XCircle className="h-4 w-4" /> Not configured
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
