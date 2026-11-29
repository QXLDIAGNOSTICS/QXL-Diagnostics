"use client";
/**
 * components/WebVitals.tsx  (D13: real-user Core Web Vitals)
 * Sends LCP, INP, CLS, FCP, TTFB from real visitors to GTM's dataLayer.
 * In GTM: a Custom Event trigger on "web_vitals" -> GA4 event tag with params metric_name, value, rating, page_path.
 * Mount once in app/layout.tsx.
 */
import { useReportWebVitals } from "next/web-vitals";

export function WebVitals() {
  useReportWebVitals((metric) => {
    const w = window as unknown as { dataLayer?: object[] };
    w.dataLayer = w.dataLayer || [];
    w.dataLayer.push({
      event: "web_vitals",
      metric_name: metric.name,
      metric_id: metric.id,
      value: Math.round(metric.name === "CLS" ? metric.value * 1000 : metric.value), // CLS x1000 to keep integers
      rating: metric.rating, // "good" | "needs-improvement" | "poor"
      page_path: window.location.pathname,
    });
  });
  return null;
}
