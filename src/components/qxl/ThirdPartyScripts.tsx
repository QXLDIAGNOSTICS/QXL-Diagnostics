'use client';
/**
 * Loads Google Tag Manager and Microsoft Clarity without blocking the page.
 * Replace any existing <script> tags for GTM, GA4, Google Ads or Clarity in your layout with this.
 * GA4, Google Ads and any other pixels should then be configured inside GTM, not hard-coded.
 *
 *   <ThirdPartyScripts gtmId="GTM-XXXXXXX" clarityId="abcdefghij" />
 */
import Script from 'next/script';
import { usePathname } from 'next/navigation';
import { isSensitivePath } from '../../lib/qxl/sensitive';

export function ThirdPartyScripts({ gtmId, clarityId }: { gtmId?: string; clarityId?: string }) {
  const pathname = usePathname() || '/';
  // Clarity is not started on a sexual-health or HIV page; on other pages it loads when the browser is idle.
  const loadClarity = Boolean(clarityId) && !isSensitivePath(pathname);
  return (
    <>
      {gtmId ? (
        <Script id="qxl-gtm" strategy="afterInteractive">
          {`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${gtmId}');`}
        </Script>
      ) : null}
      {loadClarity ? (
        <Script id="qxl-clarity" strategy="lazyOnload">
          {`(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script","${clarityId}");`}
        </Script>
      ) : null}
    </>
  );
}
