/**
 * app/page.tsx (homepage) — metadata + the missing H1. Merge the metadata export and add the H1
 * as the first heading in the hero. Keep only ONE <h1> on the page.
 */
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { absolute: "NABL Accredited Diagnostic Lab in Bangalore | QXL Diagnostics" }, // 61 chars
  description:
    "Doctor-led NABL-accredited lab in Kengeri and Yelahanka, Bengaluru. 300+ tests, free home sample collection, most reports the same day. Book online or WhatsApp.",
  alternates: {
    canonical: "/",
    languages: { "en-IN": "/", "kn-IN": "/kn", "x-default": "/" }, // CONFIRM the Kannada path
  },
  openGraph: {
    title: "NABL Accredited Diagnostic Lab in Bangalore | QXL Diagnostics",
    description: "Doctor-led super speciality lab in Bengaluru. Free home collection, same-day reports.",
    url: "/",
    images: [{ url: "/og/home.jpg", width: 1200, height: 630, alt: "QXL Diagnostics lab, Kengeri, Bengaluru" }],
  },
};

export default function Home() {
  return (
    <main id="main">
      <section className="hero">
        <h1>Doctor-Led, NABL-Accredited Diagnostic Lab in Bengaluru</h1>
        {/* existing hero content */}
      </section>
      {/* existing sections; their headings stay <h2> */}
    </main>
  );
}
