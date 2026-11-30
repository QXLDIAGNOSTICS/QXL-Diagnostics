"use client";
/**
 * Consent- and route-gated third-party tags (audit 30 Nov 2026, QXL-010 / QXL-045).
 *
 *  - Nothing third-party loads until the visitor grants consent in <ConsentBanner />.
 *      analytics → GTM, GA4, Microsoft Clarity     marketing → GTM, Google Ads, OpenAI pixel
 *  - Nothing loads on a sensitive route (see src/lib/privacy.ts). If tags were already loaded on an
 *    earlier page, entering a sensitive route disables GA/Ads hits (ga-disable-*), denies consent,
 *    stops Clarity recording and pushes `qxl_sensitive_route` so GTM triggers can block other tags.
 *  - GTM-side: every Meta/Ads/other tag in container GTM-NFP66HTL must also add the blocking
 *    trigger "qxl_sensitive_route = true" and must not read page title / URL path into ad tags.
 */
import Script from "next/script";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { isSensitivePath, readConsent, type ConsentChoice } from "@/lib/privacy";

const GTM_ID = "GTM-NFP66HTL";
const GA4_ID = "G-S8YBD78451";
const ADS_ID = "AW-18394072893";
const EXTRA_GA_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
const CLARITY_ID = "y5shgsd4y7";
const OPENAI_PIXEL_ID = process.env.NEXT_PUBLIC_OPENAI_PIXEL_ID || "4zM4txkAYrYXzAtH8bTNp7";

type Win = Window & {
  gtag?: (...a: unknown[]) => void;
  dataLayer?: unknown[];
  clarity?: (...a: unknown[]) => void;
  [k: string]: unknown;
};

function setTracking(enabledAnalytics: boolean, enabledMarketing: boolean, sensitive: boolean) {
  const w = window as unknown as Win;
  w.dataLayer = w.dataLayer || [];
  if (!w.gtag) {
    // Standard gtag queue; gtag.js / GTM process it when (and only if) they load.
    w.gtag = function gtag() {
      // eslint-disable-next-line prefer-rest-params
      (w.dataLayer as unknown[]).push(arguments);
    };
  }
  const gtag = w.gtag;
  if (!w.__qxlConsentDefault) {
    gtag("consent", "default", {
      analytics_storage: "denied", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied",
      functionality_storage: "granted", security_storage: "granted",
    });
    gtag("set", "ads_data_redaction", true);
    gtag("set", "url_passthrough", false);
    gtag("js", new Date());
    w.__qxlConsentDefault = true;
  }
  for (const id of [GA4_ID, EXTRA_GA_ID].filter(Boolean) as string[]) w[`ga-disable-${id}`] = !enabledAnalytics;
  w[`ga-disable-${ADS_ID}`] = !enabledMarketing;
  gtag("consent", "update", {
    analytics_storage: enabledAnalytics ? "granted" : "denied",
    ad_storage: enabledMarketing ? "granted" : "denied",
    ad_user_data: enabledMarketing ? "granted" : "denied",
    ad_personalization: enabledMarketing ? "granted" : "denied",
  });
  if (enabledAnalytics && !w.__qxlGaConfigured) {
    for (const id of new Set([GA4_ID, EXTRA_GA_ID].filter(Boolean) as string[])) gtag("config", id);
    w.__qxlGaConfigured = true;
  }
  if (enabledMarketing && !w.__qxlAdsConfigured) {
    gtag("config", ADS_ID);
    w.__qxlAdsConfigured = true;
  }
  w.dataLayer.push({ event: "qxl_privacy_state", qxl_sensitive_route: sensitive });
  try {
    w.clarity?.(enabledAnalytics ? "start" : "stop");
  } catch {}
}

export default function ThirdPartyTags() {
  const pathname = usePathname();
  const sensitive = isSensitivePath(pathname);
  const [consent, setConsent] = useState<ConsentChoice | null>(null);
  // Tags are mounted only after the first non-sensitive page with consent, then stay mounted
  // across client navigation and are switched off/on by setTracking().
  const [mounted, setMounted] = useState({ analytics: false, marketing: false });

  useEffect(() => {
    setConsent(readConsent());
    const onChange = () => setConsent(readConsent());
    window.addEventListener("qxl:consent-changed", onChange);
    return () => window.removeEventListener("qxl:consent-changed", onChange);
  }, []);

  const analytics = !!consent?.analytics && !sensitive;
  const marketing = !!consent?.marketing && !sensitive;

  useEffect(() => {
    if (analytics || marketing) {
      setMounted((m) => ({ analytics: m.analytics || analytics, marketing: m.marketing || marketing }));
    }
    setTracking(analytics, marketing, sensitive);
  }, [analytics, marketing, sensitive]);

  if (!mounted.analytics && !mounted.marketing) return null;

  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA4_ID}`} strategy="afterInteractive" />
      <Script id="qxl-gtm" strategy="afterInteractive">
        {`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${GTM_ID}');`}
      </Script>
      {mounted.analytics && (
        <Script id="qxl-clarity" strategy="lazyOnload">
          {`(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script","${CLARITY_ID}");`}
        </Script>
      )}
      {mounted.marketing && (
        <Script id="qxl-openai-pixel" strategy="lazyOnload">
          {`!function(w,d,s,u){if(w.oaiq)return;var q=function(){q.q.push(arguments)};q.q=[];w.oaiq=q;var j=d.createElement(s);j.async=1;j.src=u;var f=d.getElementsByTagName(s)[0];f.parentNode.insertBefore(j,f)}(window,document,"script","https://bzrcdn.openai.com/sdk/oaiq.min.js");oaiq("init",{pixelId:"${OPENAI_PIXEL_ID}"});`}
        </Script>
      )}
    </>
  );
}
