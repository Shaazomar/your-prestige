import Script from "next/script";
import { getGa4Id } from "@/lib/analytics";

/**
 * Google Analytics 4. The measurement ID comes from admin → Settings, falling
 * back to `NEXT_PUBLIC_GA_ID`; with neither, nothing is loaded. Mounted in the
 * public site layout, so admin traffic is never measured.
 */
export async function Analytics() {
  const id = await getGa4Id();
  if (!id) return null;
  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${id}`} strategy="afterInteractive" />
      <Script id="ga4" strategy="afterInteractive">
        {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${id}',{anonymize_ip:true});`}
      </Script>
    </>
  );
}
