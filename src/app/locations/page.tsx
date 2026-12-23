import { fitDescription } from "@/lib/seo/description";
import { DEFAULT_OG_IMAGE } from "@/lib/seo/ogImage";
import { resolveRedirect } from "@/lib/qxl/canonical";
import type { Metadata } from "next";
import Link from "next/link";
import { LOCATIONS } from "@/lib/businessInfo";
import { homeCollectionAreas } from "@/lib/locationsData";
import { MapPin, Phone, ShieldCheck } from "lucide-react";
import { JsonLd } from "@/components/qxl/JsonLd";
import { breadcrumbNode, graph, homeCollectionServiceNode } from "@/lib/qxl/schema";
import ZoneFinder from "@/components/locations/ZoneFinder";
import {
  QXL,
  hero,
  howItWorks,
  prepNotes,
  coverage,
  factsBlock,
  pageMeta,
} from "@/content/home-collection-bengaluru";

export const metadata: Metadata = {
  title: pageMeta.title,
  description: fitDescription(pageMeta.description),
  alternates: { canonical: QXL.pageUrl },
  openGraph: { images: [DEFAULT_OG_IMAGE],
    title: pageMeta.title,
    description: fitDescription(pageMeta.description),
    url: QXL.pageUrl,
    siteName: QXL.brand,
    locale: "en_IN",
    type: "website",
  },
};

/** Area pages that sell home collection (the citywide "bengaluru" page is linked separately). */
const areaPages = homeCollectionAreas.filter((a) => a.slug !== "bengaluru");

/** Locality-page anchor text agreed for target queries. Keep it out of footers and keyword lists. */
const AREA_LINK_TEXT: Record<string, string> = {
  jayanagar: "Home sample collection in Jayanagar, Bengaluru",
};

/** Zone-list spellings that differ from the area page's name. */
const ZONE_NAME_ALIASES: Record<string, string> = {
  nagarbhavi: "nagarabhavi",
  sahakarnagar: "sahakara-nagar",
  malleswaram: "malleshwaram",
  shanthinagar: "shantinagar",
  pulakeshinagar: "frazer-town",
};

const norm = (s: string) => s.toLowerCase().replace(/\(.*?\)/g, "").replace(/[^a-z0-9]/g, "");

function buildLocalityLinks(): Record<string, { href: string; label?: string }> {
  const bySlug = new Map(areaPages.map((a) => [a.slug, a]));
  const byName = new Map(areaPages.map((a) => [norm(a.name), a]));
  const links: Record<string, { href: string; label?: string }> = {};
  for (const zone of coverage.zones) {
    for (const locality of zone.localities) {
      const key = norm(locality);
      const area = byName.get(key) ?? bySlug.get(ZONE_NAME_ALIASES[key] ?? "");
      if (area) links[locality] = { href: resolveRedirect(`/locations/${area.slug}`), label: AREA_LINK_TEXT[area.slug] };
    }
  }
  return links;
}

export default function LocationsIndexPage() {
  const allLocalities = coverage.zones.flatMap((z) => z.localities);
  const schema = graph([
    homeCollectionServiceNode({
      path: "/locations",
      name: "Home blood sample collection in Bengaluru",
      areaServed: ["Bengaluru, Karnataka, India", ...allLocalities.map((l) => `${l}, Bengaluru`)],
    }),
    breadcrumbNode("/locations", [
      { name: "Home", path: "/" },
      { name: "Locations", path: "/locations" },
    ]),
  ]);

  return (
    <main className="bg-[#f8fafc] min-h-screen pb-12">
      <JsonLd data={schema} />

      {/* 1. HERO */}
      <section aria-labelledby="hero-heading" className="bg-gradient-to-b from-[#eff6ff] to-[#f8fafc] pt-12 pb-10">
        <div className="max-w-[1260px] mx-auto px-4">
          <span className="inline-block bg-[#2563eb] text-white text-[10px] font-extrabold px-3 py-1.5 rounded-full uppercase tracking-widest mb-4 shadow-sm">
            {hero.eyebrow}
          </span>
          <h1 id="hero-heading" className="text-3xl md:text-5xl font-extrabold text-[#0f2d5e] mb-4 max-w-4xl leading-tight">
            {hero.headline}
          </h1>
          <p className="text-slate-700 text-base md:text-lg max-w-3xl mb-6">{hero.subheadline}</p>
          <div className="flex flex-wrap gap-3">
            <Link
              href={hero.primaryCta.href}
              className="bg-[#2563eb] hover:bg-blue-600 text-white font-extrabold px-7 py-3.5 rounded-full text-sm min-h-[44px] inline-flex items-center focus-visible:ring-4 focus-visible:ring-blue-300"
            >
              {hero.primaryCta.label}
            </Link>
            <a
              href={hero.secondaryCta.href}
              target="_blank"
              rel="noopener noreferrer"
              data-placement="locations_hero"
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold px-7 py-3.5 rounded-full text-sm min-h-[44px] inline-flex items-center focus-visible:ring-4 focus-visible:ring-emerald-300"
            >
              {hero.secondaryCta.label}
            </a>
            <a
              href={QXL.phoneHref}
              data-placement="locations_hero"
              className="bg-white border border-slate-300 hover:border-[#2563eb] text-[#0f2d5e] font-extrabold px-7 py-3.5 rounded-full text-sm min-h-[44px] inline-flex items-center gap-2 focus-visible:ring-4 focus-visible:ring-blue-300"
            >
              <Phone className="w-4 h-4" /> Call {QXL.phoneDisplay}
            </a>
          </div>
          <p className="text-sm font-bold text-slate-600 mt-4">{hero.trustLine}</p>
        </div>
      </section>

      <div className="max-w-[1260px] mx-auto px-4">
        {/* 2. HOW IT WORKS */}
        <section aria-labelledby="how-heading" className="mb-14">
          <h2 id="how-heading" className="text-2xl font-extrabold text-[#0f2d5e] mb-2">{howItWorks.heading}</h2>
          <p className="text-slate-600 text-sm mb-6">{howItWorks.intro}</p>
          <ol className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
            {howItWorks.steps.map((s, i) => (
              <li key={s.title} className="bg-white border border-slate-200 rounded-3xl p-6">
                <span aria-hidden="true" className="w-9 h-9 rounded-full bg-[#2563eb] text-white font-black flex items-center justify-center mb-3">
                  {i + 1}
                </span>
                <h3 className="font-extrabold text-[#0f2d5e] mb-2">{s.title}</h3>
                <p className="text-sm text-slate-600">{s.body}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* 3. LABS (existing) */}
        <section className="mb-14">
          <h2 className="text-2xl font-extrabold text-[#0f2d5e] mb-6 flex items-center gap-2">
            <MapPin className="w-6 h-6 text-[#2563eb]" /> Our NABL-accredited labs
          </h2>
          <div className="grid md:grid-cols-2 gap-6">
            {LOCATIONS.map((loc) => (
              <Link
                key={loc.slug}
                href={resolveRedirect(`/locations/${loc.slug}`)}
                className="block bg-white border border-blue-150 rounded-3xl p-6 hover:border-blue-400 hover:shadow-xl transition-all duration-300 group"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="bg-emerald-100 text-emerald-800 text-[10px] font-extrabold px-2.5 py-1 rounded-full uppercase tracking-wider">
                    NABL ACCREDITED
                  </span>
                  <span className="text-[#2563eb] text-xs font-bold group-hover:translate-x-1 transition-transform">
                    View Details →
                  </span>
                </div>
                <h3 className="font-extrabold text-[#0f2d5e] text-xl mb-2 group-hover:text-[#2563eb] transition-colors">
                  {loc.name}
                </h3>
                <p className="text-slate-600 text-sm mb-3 font-medium">{loc.displayAddress}</p>
                <div className="flex items-center gap-4 text-xs font-bold text-slate-500">
                  <span>⏰ {loc.hours}</span>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* 4. COVERAGE ZONES */}
        <section aria-labelledby="coverage-heading" className="mb-14">
          <h2 id="coverage-heading" className="text-2xl font-extrabold text-[#0f2d5e] mb-2 flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-[#2563eb]" /> {coverage.heading}
          </h2>
          <p className="text-slate-600 text-sm mb-6 max-w-3xl">{coverage.intro}</p>
          <ZoneFinder zones={coverage.zones} notListed={coverage.notListed} localityLinks={buildLocalityLinks()} />
          <p className="text-sm text-slate-600 mt-4">{coverage.notListed}</p>
        </section>

        {/* 5. AREA PAGES (existing) */}
        <section className="mb-14" aria-labelledby="area-pages-heading">
          <h2 id="area-pages-heading" className="text-2xl font-extrabold text-[#0f2d5e] mb-6">
            Home collection area pages ({areaPages.length})
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {areaPages.map((area) => (
              <Link
                key={area.slug}
                href={resolveRedirect(`/locations/${area.slug}`)}
                className="bg-white border border-slate-200 rounded-2xl p-4 hover:border-blue-400 hover:shadow-md transition-all group flex flex-col justify-between"
              >
                <div>
                  <h3 className="font-bold text-[#0f2d5e] text-sm group-hover:text-[#2563eb] transition-colors mb-1">
                    {area.name}
                  </h3>
                  <p className="text-emerald-700 text-[11px] font-bold mb-0.5">
                    Home collection available in {area.name}
                  </p>
                  <div className="flex flex-wrap gap-1 my-2">
                    {area.pincodes.slice(0, 3).map((pin) => (
                      <span key={pin} className="bg-slate-100 text-slate-600 text-[10px] font-medium px-2 py-0.5 rounded">
                        {pin}
                      </span>
                    ))}
                  </div>
                </div>
                <span className="text-[#2563eb] text-[11px] font-bold mt-2 inline-flex items-center gap-1 group-hover:underline">
                  {AREA_LINK_TEXT[area.slug] ?? `Book Blood Test in ${area.name.split(" ")[0]}`} →
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* 6. BEFORE YOUR COLLECTION */}
        <section aria-labelledby="prep-heading" className="mb-14 bg-white border border-slate-200 rounded-3xl p-6 md:p-8">
          <h2 id="prep-heading" className="text-2xl font-extrabold text-[#0f2d5e] mb-4">{prepNotes.heading}</h2>
          <ul className="list-disc pl-5 space-y-2 text-sm text-slate-700">
            {prepNotes.items.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
          <p className="text-xs font-bold text-slate-500 mt-4">{prepNotes.disclaimer}</p>
        </section>

        {/* 7. FACTS BLOCK */}
        <section id="qxl-facts" aria-labelledby="facts-heading" className="mb-14">
          <h2 id="facts-heading" className="text-2xl font-extrabold text-[#0f2d5e] mb-2">{factsBlock.heading}</h2>
          <p className="text-slate-600 text-sm mb-6">{factsBlock.intro}</p>
          <dl className="bg-white border border-slate-200 rounded-3xl divide-y divide-slate-100">
            {factsBlock.facts.map((f) => (
              <div key={f.label} className="grid md:grid-cols-[220px_1fr] gap-1 md:gap-4 p-4">
                <dt className="text-sm font-extrabold text-[#0f2d5e]">{f.label}</dt>
                <dd className="text-sm text-slate-700">{f.value}</dd>
              </div>
            ))}
          </dl>
          <p className="text-xs text-slate-500 mt-3">{factsBlock.citationNote}</p>
          <p className="text-sm text-slate-700 mt-4">
            Looking for your area or a test price?{" "}
            <Link href="/blood-test-at-home" className="text-[#2563eb] font-bold hover:underline">
              Blood test at home in every Bengaluru area, with test prices and slots
            </Link>
            .
          </p>
        </section>

        {/* 8. CLOSING CTA */}
        <div className="bg-gradient-to-br from-[#eff6ff] via-[#f0f7ff] to-[#dbeafe] border border-blue-200 text-slate-800 rounded-3xl p-8 text-center shadow-md">
          <h2 className="text-2xl font-black text-[#0B2545] mb-3">Ready when you are</h2>
          <p className="text-slate-600 text-sm max-w-xl mx-auto mb-6">
            Book a collection for yourself or a parent. Not sure we reach your street? Call or WhatsApp {QXL.phoneDisplay} with your PIN code.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link href={QXL.bookingHref} className="bg-[#2563eb] hover:bg-blue-600 text-white font-extrabold px-8 py-3 rounded-full text-sm min-h-[44px] inline-flex items-center">
              {hero.primaryCta.label}
            </Link>
            <a
              href={QXL.whatsappHref}
              target="_blank"
              rel="noreferrer"
              data-placement="locations_footer_cta"
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold px-8 py-3 rounded-full text-sm flex items-center gap-2 min-h-[44px]"
            >
              <Phone className="w-4 h-4" /> WhatsApp {QXL.phoneDisplay}
            </a>
          </div>
        </div>
      </div>
    </main>
  );
}
