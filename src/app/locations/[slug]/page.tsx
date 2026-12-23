import { resolveRedirect } from "@/lib/qxl/canonical";
import { DEFAULT_OG_IMAGE } from "@/lib/seo/ogImage";
import { requirePageMeta } from "@/lib/qxl/meta";
import { breadcrumbNode, faqNode, graph, homeCollectionServiceNode, labPageGraph, schemaIds } from "@/lib/qxl/schema";
import { JsonLd } from "@/components/qxl/JsonLd";
import { NapBlock } from "@/components/qxl/NapBlock";
import { CollectionPoint } from "@/components/qxl/CollectionPoint";
import { collectionCentreForPath, facts, formatHours, labById, telUrl, whatsappUrl } from "@/lib/qxl/facts";
import { LOCALITY_SERVICE_PAGES } from "@/content/locality-service-pages";
import { isIndexableArea } from "@/lib/seo/areaTiers";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MapPin, Phone, CheckCircle2, ShieldCheck, Activity, Clock, ChevronRight } from "lucide-react";
import {
  BUSINESS_NAME,
  ISO_STANDARD,
  LOCATIONS,
  NABL_CERTIFICATE,
  PHONE_DISPLAY,
  WHATSAPP_LINK,
} from "@/lib/businessInfo";
import { SEO_FAQS } from "@/lib/seo/schema";
import { homeCollectionAreas } from "@/lib/locationsData";
import { allAccreditations } from "@/lib/accreditation";
import { SERVICEABILITY_MASTER } from "@/lib/serviceabilityMaster";
import { fitDescription } from "@/lib/seo/description";

/**
 * Each laboratory uses its own NABL record (the same records that feed the centre
 * directory), so a lab page can never show the other site's certificate number.
 */
function accreditationFor(facilitySlug: string) {
  return allAccreditations.find((a) => a.facilityId === facilitySlug);
}
function certificateFor(facilitySlug: string): string {
  return accreditationFor(facilitySlug)?.certificateNumber ?? NABL_CERTIFICATE;
}
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
function displayDate(iso?: string | null): string | null {
  if (!iso) return null;
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}
/** Processing laboratory for a home-collection area, from the serviceability master. */
function processingLabFor(areaSlug: string) {
  const hub = SERVICEABILITY_MASTER.find((e) => e.slug === areaSlug)?.processing_hub ?? "";
  const facilityId = /north hub/i.test(hub) ? "yelahanka-north-hub" : "kengeri-main-lab";
  return { facilityId, certificate: certificateFor(facilityId), name: /north hub/i.test(hub) ? "North Hub, Yelahanka" : "Kengeri main laboratory" };
}

/** Accreditation sentence for one laboratory, built only from its own record. */
function accreditationStatement(facilitySlug: string, shortName: string): string {
  const record = accreditationFor(facilitySlug);
  if (!record) return `Accreditation details for ${shortName} are listed on our quality and accreditation page.`;
  const from = displayDate(record.validFrom);
  const until = displayDate(record.validUntil);
  const validity = from && until ? `, valid from ${from} to ${until}` : until ? `, valid until ${until}` : "";
  return `Yes. ${record.facility} is accredited by NABL to ISO 15189:2022 (medical testing) under Certificate ${record.certificateNumber}${validity}. Accreditation applies to the tests listed in this laboratory's approved scope, subject to continued compliance.`;
}

/** Areas that also host a QXL laboratory get a title reflecting both services. */
const AREA_TITLE_OVERRIDES: Record<string, string> = {
  yelahanka: "Diagnostic Lab & Home Blood Collection in Yelahanka | QXL",
  bengaluru: "Blood Test at Home in Bengaluru | Home Sample Collection | QXL",
};

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  const labSlugs = LOCATIONS.map((l) => ({ slug: l.slug }));
  const areaSlugs = homeCollectionAreas.map((a) => ({ slug: a.slug }));
  return [...labSlugs, ...areaSlugs];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  
  // 1. Check if physical lab
  const loc = LOCATIONS.find((l) => l.slug === slug);
  if (loc) {
    const { title, description } = requirePageMeta(`/locations/${loc.slug}`);
    return {
      title: { absolute: title },
      description,
      alternates: { canonical: `https://qxldiagnostics.com/locations/${loc.slug}` },
      openGraph: { images: [DEFAULT_OG_IMAGE],
        title,
        description,
        url: `https://qxldiagnostics.com/locations/${loc.slug}`,
        locale: "en_IN",
        type: "website",
      },
      keywords: [
        `diagnostic lab ${loc.shortName}`,
        `pathology lab ${loc.addressLocality}`,
        `blood test near ${loc.shortName}`,
        `home collection ${loc.shortName}`,
        `NABL lab ${loc.postalCode}`,
        BUSINESS_NAME,
      ],
    };
  }

  // 2. Check if home collection area
  const areaLoc = homeCollectionAreas.find((loc) => loc.slug === slug);
  if (areaLoc) {
    const svc = LOCALITY_SERVICE_PAGES[areaLoc.slug];
    const title = svc?.title ?? AREA_TITLE_OVERRIDES[areaLoc.slug] ?? `Blood Test at Home in ${areaLoc.name}, Bengaluru | QXL`;
    return {
      title: { absolute: title },
      description: svc?.description ?? fitDescription(`Book blood test with home collection (free above ₹1,000) in ${areaLoc.name}, Bengaluru. NABL Accredited lab, CBC, HbA1c, thyroid, lipid & full body checkup packages with same-day reports.`),
      alternates: {
        canonical: `https://qxldiagnostics.com/locations/${slug}`,
      },
      ...(isIndexableArea(slug) ? {} : { robots: { index: false, follow: true } }),
      openGraph: { images: [DEFAULT_OG_IMAGE],
        title,
        description: svc?.description ?? `Home sample collection (free above ₹1,000) in ${areaLoc.name}, Bengaluru. NABL Accredited lab, same-day reports.`,
        url: `https://qxldiagnostics.com/locations/${slug}`,
        locale: "en_IN",
        type: "website",
      },
      keywords: [
        `blood test at home ${areaLoc.name}`,
        `diagnostic lab ${areaLoc.name}`,
        `home collection blood test ${areaLoc.name}`,
        `pathology lab near ${areaLoc.name}`,
        `full body checkup ${areaLoc.name}`,
        `QXL Diagnostics ${areaLoc.name}`
      ]
    };
  }

  return { title: { absolute: "Location not found | QXL Diagnostics" } };
}

export default async function CombinedLocationPage({ params }: Props) {
  const { slug } = await params;

  // 1. Render physical lab if matches
  const loc = LOCATIONS.find((l) => l.slug === slug);
  if (loc) {
    const meta = requirePageMeta(`/locations/${loc.slug}`);
    const labId = loc.slug.startsWith("kengeri") ? "kengeri" : "yelahanka";
    // Organisation-wide NABL FAQs quote the Kengeri certificate, so a lab page replaces
    // them with one answer built from this laboratory's own record.
    const areaFaqs = [
      { q: `Is ${loc.shortName} NABL accredited?`, a: accreditationStatement(loc.slug, loc.shortName) },
      ...SEO_FAQS.filter((f) => {
        const q = f.q.toLowerCase();
        return !q.includes("nabl") && (q.includes("located") || q.includes("home") || q.includes("book"));
      }),
    ];

    return (
      <main className="bg-[#f8faff] min-h-screen">
        <JsonLd data={labPageGraph(labId, meta.title)} />
        <section className="bg-gradient-to-br from-[#0d2e42] to-[#1e4a6e] text-white py-14 px-4">
          <div className="max-w-[900px] mx-auto">
            <p className="text-blue-200 text-[11px] font-extrabold uppercase tracking-widest mb-2">
              QXL Laboratory · {loc.addressLocality} · {loc.postalCode}
            </p>
            <h1 className="text-3xl md:text-4xl font-extrabold mb-3 leading-tight !text-white" style={{ color: '#ffffff' }}>{meta.h1}</h1>
            <p className="text-blue-100 text-sm md:text-base max-w-2xl leading-relaxed">
              NABL Accredited ({certificateFor(loc.slug)}) · {ISO_STANDARD} · Home sample collection near{" "}
              {loc.shortName}. Same-day digital reports for most routine tests.
            </p>
            <div className="flex flex-wrap gap-3 mt-6">
              <Link
                href="/book"
                className="bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-bold px-6 py-2.5 rounded-full text-sm"
              >
                Book a Test
              </Link>
              <a
                href={WHATSAPP_LINK}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-white/10 border border-white/30 hover:bg-white/20 text-white font-bold px-6 py-2.5 rounded-full text-sm"
              >
                WhatsApp {PHONE_DISPLAY}
              </a>
              <a
                href={loc.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-white/10 border border-white/30 hover:bg-white/20 text-white font-bold px-6 py-2.5 rounded-full text-sm"
              >
                Get Directions
              </a>
            </div>
          </div>
        </section>

        <article className="max-w-[900px] mx-auto px-4 py-12 space-y-8 text-slate-700 text-[15px] leading-relaxed">
          <section>
            <h2 className="text-[#0f2d5e] text-2xl font-extrabold mb-3">
              Address, hours and phone
            </h2>
            <NapBlock labIds={[labId]} headingLevel={3} />
            <p className="mt-3">
              Popular bookings from this catchment include CBC, fasting blood sugar / HbA1c, thyroid
              profile, lipid profile, liver &amp; kidney function tests, vitamin B12 / D, fertility
              hormones (AMH, FSH, LH), and preventive full body checkup packages. Samples collected at
              home near {loc.shortName} are transported under cold-chain protocols to our NABL
              laboratory for processing and consultant review.
            </p>
          </section>

          <section>
            <h2 className="text-[#0f2d5e] text-2xl font-extrabold mb-3">
              Accreditation and quality
            </h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>NABL certificate {certificateFor(loc.slug)} (accreditation applies to the tests in this laboratory&apos;s approved scope)</li>
              <li>Medical lab quality system aligned to {ISO_STANDARD}</li>
              <li>Doctor-driven reporting (biochemistry, pathology, microbiology)</li>
              <li>Secure online booking and Razorpay payments</li>
              <li>WhatsApp / email digital report delivery</li>
            </ul>
          </section>

          <section>
            <h2 className="text-[#0f2d5e] text-2xl font-extrabold mb-3">
              How to reach &amp; book from {loc.shortName}
            </h2>
            <ol className="list-decimal pl-5 space-y-2">
              <li>
                Book online at{" "}
                <Link href="/book" className="text-[#2563eb] font-bold hover:underline">
                  /book
                </Link>{" "}
                or WhatsApp {PHONE_DISPLAY}.
              </li>
              <li>Choose home collection near {loc.shortName} or walk in to the centre.</li>
              <li>Complete payment securely; receive digital reports when ready.</li>
            </ol>
          </section>

          <section>
            <h2 className="text-[#0f2d5e] text-2xl font-extrabold mb-3">Local FAQs</h2>
            <div className="space-y-3">
              {areaFaqs.map((faq) => (
                <div key={faq.q} className="bg-white border border-blue-100 rounded-2xl p-4">
                  <h3 className="text-[#0f2d5e] font-extrabold text-sm mb-1">{faq.q}</h3>
                  <p className="text-slate-600 text-sm">{faq.a}</p>
                </div>
              ))}
            </div>
          </section>

          <p className="text-sm text-slate-500">
            Also see{" "}
            {LOCATIONS.filter((l) => l.slug !== loc.slug).map((l) => (
              <Link key={l.slug} href={`/locations/${l.slug}`} className="text-[#2563eb] font-bold hover:underline mr-2">
                {l.shortName}
              </Link>
            ))}
            ·{" "}
            <Link href="/centers" className="text-[#2563eb] font-bold hover:underline">
              All centres
            </Link>{" "}
            ·{" "}
            <Link href="/specialities" className="text-[#2563eb] font-bold hover:underline">
              Specialities
            </Link>
          </p>
        </article>
      </main>
    );
  }

  // 2. Render home collection area if matches
  const areaLoc = homeCollectionAreas.find((loc) => loc.slug === slug);
  if (areaLoc) {
    const svc = LOCALITY_SERVICE_PAGES[areaLoc.slug];
    const areaPath = `/locations/${areaLoc.slug}`;
    const kengeriNabl = labById("kengeri").nabl;
    const answerText = (a: string) =>
      a.replace("{kengeriCertificate}", kengeriNabl.certificate).replace("{standard}", kengeriNabl.standard);
    const freeAbove = `₹${(facts.homeCollection.freeAboveInr ?? 1000).toLocaleString("en-IN")}`;
    const collectionHours = formatHours(facts.homeCollection).replace(/:00/g, "").replace(/, every day$/, "");
    const pinList = areaLoc.pincodes.length > 1
      ? `${areaLoc.pincodes.slice(0, -1).join(", ")} and ${areaLoc.pincodes[areaLoc.pincodes.length - 1]}`
      : areaLoc.pincodes[0];
    const cta = (action: "book" | "call" | "whatsapp") =>
      svc ? { "data-qxl-action": action, "data-qxl-locality": areaLoc.slug } : {};
    const areaBreadcrumb = breadcrumbNode(areaPath, [
      { name: "Home", path: "/" },
      { name: "Locations", path: "/locations" },
      { name: areaLoc.name, path: areaPath },
    ]);
    const serviceSchema = svc
      ? graph([
          homeCollectionServiceNode({
            path: areaPath,
            name: svc.h1,
            areaServed: [`${areaLoc.name}, Bengaluru, Karnataka, India`],
          }),
          areaBreadcrumb,
          // Same questions and answers as the visible "Before your home visit" section.
          faqNode(areaPath, svc.questions.map((item) => ({ question: item.q, answer: answerText(item.a) }))),
        ])
      : null;
    const serviceAreaSchema = {
      "@context": "https://schema.org",
      "@type": "Service",
      "serviceType": "Diagnostic Test Home Sample Collection",
      "name": `QXL Diagnostics Home Sample Collection — ${areaLoc.name}`,
      "description": areaLoc.description,
      "url": `https://qxldiagnostics.com/locations/${slug}`,
      "provider": { "@id": schemaIds.organization },
      "areaServed": {
        "@type": "Place",
        "name": `${areaLoc.name}, Bengaluru`,
        "address": {
          "@type": "PostalAddress",
          "addressLocality": areaLoc.name,
          "addressRegion": "Karnataka",
          "addressCountry": "IN"
        }
      }
    };

    const collectionCentre = collectionCentreForPath(`/locations/${areaLoc.slug}`);
    const otherAreas = homeCollectionAreas
      .filter((a) => a.slug !== areaLoc.slug)
      .slice(0, 12);

    return (
      <div className="bg-[#f8fafc] min-h-screen pb-20">
        {serviceSchema ? (
          <JsonLd data={serviceSchema} />
        ) : (
          <>
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(serviceAreaSchema) }} />
            <JsonLd data={graph([areaBreadcrumb])} />
          </>
        )}
        
        {/* Hero Section */}
        <section className="bg-gradient-to-br from-[#0d2e42] via-[#164263] to-[#0f2d5e] text-white py-12 lg:py-16 border-b border-sky-900">
          <div className="max-w-[1260px] mx-auto px-4 w-full">
            {svc ? (
            <section aria-labelledby={`${areaLoc.slug}-home-collection`} className="max-w-3xl">
              <span className="inline-block bg-[#FF9933] text-white text-[10px] font-extrabold px-3 py-1.5 rounded-full uppercase tracking-widest mb-4 shadow-sm">
                Home collection · {areaLoc.name}
              </span>
              <h1 id={`${areaLoc.slug}-home-collection`} className="text-3xl md:text-5xl font-extrabold mb-4 leading-tight !text-white drop-shadow-sm" style={{ color: '#ffffff' }}>
                {svc.h1}
              </h1>
              <p className="text-blue-100 font-medium text-sm md:text-base leading-relaxed mb-3">
                {svc.intro} QXL offers doorstep collection daily from <strong className="text-white">{collectionHours}</strong> in serviceable parts of <strong className="text-white">{pinList}</strong>. Confirm your address, test and available slot before the visit.
              </p>
              <p className="text-blue-100 font-medium text-sm md:text-base leading-relaxed mb-6">
                Home collection is free for orders <strong className="text-white">above {freeAbove}</strong>. For orders of {freeAbove} or less, check the collection charge before confirming.
              </p>
              <nav aria-label={`Book a ${areaLoc.name} home collection`} className="flex flex-wrap items-center gap-3">
                <Link href="/book" {...cta("book")} className="bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-extrabold px-8 py-3.5 rounded-full transition-all shadow-lg text-sm min-h-[44px] inline-flex items-center focus-visible:ring-4 focus-visible:ring-blue-300">
                  Book home collection
                </Link>
                <a href={whatsappUrl(svc.whatsappMessage)} {...cta("whatsapp")} data-placement="locality_hero" target="_blank" rel="noopener noreferrer" className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold px-7 py-3.5 rounded-full transition-all shadow-md text-sm min-h-[44px] inline-flex items-center gap-2 focus-visible:ring-4 focus-visible:ring-emerald-300">
                  Check a slot on WhatsApp
                </a>
                <a href={telUrl()} {...cta("call")} data-placement="locality_hero" className="bg-white/10 border border-white/40 hover:bg-white/20 text-white font-extrabold px-7 py-3.5 rounded-full text-sm min-h-[44px] inline-flex items-center gap-2 focus-visible:ring-4 focus-visible:ring-white/50">
                  <Phone className="w-4 h-4" /> Call {facts.contact.phoneDisplay}
                </a>
              </nav>
            </section>
            ) : (
            <div className="max-w-3xl">
              <span className="inline-block bg-[#FF9933] text-white text-[10px] font-extrabold px-3 py-1.5 rounded-full uppercase tracking-widest mb-4 shadow-sm">
                HOME COLLECTION (FREE above ₹1,000) · {areaLoc.name.toUpperCase()}
              </span>
              <h1 className="text-3xl md:text-5xl font-extrabold mb-4 leading-tight !text-white drop-shadow-sm" style={{ color: '#ffffff' }}>
                Blood Test at Home in {areaLoc.name}
              </h1>
              <p className="text-blue-100 font-medium text-sm md:text-base leading-relaxed mb-6">
                {areaLoc.description}
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <Link href="/book" className="bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-extrabold px-8 py-3.5 rounded-full transition-all shadow-lg text-sm uppercase tracking-wide">
                  Book Home Collection →
                </Link>
                <a href="https://api.whatsapp.com/send?phone=919964639639" target="_blank" rel="noreferrer" className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold px-7 py-3.5 rounded-full transition-all shadow-md text-sm flex items-center gap-2">
                  <Phone className="w-4 h-4" /> WhatsApp Booking
                </a>
              </div>
            </div>
            )}
          </div>
        </section>

        <section className="py-12">
          <div className="max-w-[1260px] mx-auto px-4 w-full flex flex-col lg:flex-row gap-10">
            
            {/* Left Main Content */}
            <div className="flex-1 space-y-8">
              
              {collectionCentre && <CollectionPoint centre={collectionCentre} />}

              {/* Trust Badges Grid */}
              <div className="bg-white rounded-3xl p-8 border border-gray-200 shadow-sm">
                <h2 className="text-2xl font-extrabold text-[#0f2d5e] mb-6 border-b border-gray-100 pb-4">
                  Why Choose QXL Diagnostics in {areaLoc.name}?
                </h2>
                
                <div className="grid sm:grid-cols-2 gap-6">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 bg-sky-50 text-[#2563eb] rounded-2xl flex items-center justify-center flex-shrink-0">
                      <ShieldCheck className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="font-extrabold text-slate-800 text-sm mb-1">NABL Accredited ({processingLabFor(areaLoc.slug).certificate})</h3>
                      <p className="text-slate-600 text-xs font-medium leading-relaxed">Processed at our {processingLabFor(areaLoc.slug).name}, NABL-accredited to ISO 15189:2022 for the tests in its approved scope, under strict quality control and specialist review.</p>
                    </div>
                  </div>
                  
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 bg-sky-50 text-[#2563eb] rounded-2xl flex items-center justify-center flex-shrink-0">
                      <MapPin className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="font-extrabold text-slate-800 text-sm mb-1">Cold-Chain Transportation</h3>
                      <p className="text-slate-600 text-xs font-medium leading-relaxed">Samples collected in {areaLoc.name} are preserved in temperature-controlled cooler kits to support specimen stability during transit.</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 bg-sky-50 text-[#2563eb] rounded-2xl flex items-center justify-center flex-shrink-0">
                      <Clock className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="font-extrabold text-slate-800 text-sm mb-1">Same-Day Digital Reports</h3>
                      <p className="text-slate-600 text-xs font-medium leading-relaxed">Same-day reporting is available for many routine investigations. Specialised investigations have test-specific turnaround times shown at booking.</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 bg-sky-50 text-[#2563eb] rounded-2xl flex items-center justify-center flex-shrink-0">
                      <Activity className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="font-extrabold text-slate-800 text-sm mb-1">120+ Medical Tests Available</h3>
                      <p className="text-slate-600 text-xs font-medium leading-relaxed">Full Body Checkups, CBC, HbA1c, Lipid, Liver, Kidney, Thyroid, Hormone, Vitamin D3 & B12 tests.</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Popular Packages */}
              <div className="bg-white rounded-3xl p-8 border border-gray-200 shadow-sm">
                <h2 className="text-2xl font-extrabold text-[#0f2d5e] mb-6">Most Booked Packages in {areaLoc.name}</h2>
                <div className="grid sm:grid-cols-2 gap-4">
                  
                  <div className="border border-sky-200 bg-sky-50/40 p-5 rounded-2xl flex flex-col justify-between">
                    <div>
                      <span className="bg-[#2563eb] text-white text-[9px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider">MOST BOOKED</span>
                      <h3 className="font-black text-[#0f2d5e] text-base mt-2">Quick Fit Package</h3>
                      <p className="text-xs text-slate-600 font-medium mt-1 leading-relaxed">80 Parameters (14 Core Panels) including Fasting Sugar, HbA1c, Lipid Profile, LFT, KFT, Vitamin D &amp; CBC.</p>
                      <div className="mt-3 flex items-baseline gap-2">
                        <span className="text-xl font-black text-emerald-600">₹1,770</span>
                        <span className="text-xs text-slate-400 line-through">₹4,696</span>
                        <span className="text-[10px] bg-emerald-100 text-emerald-800 font-extrabold px-2 py-0.5 rounded-full">62% OFF</span>
                      </div>
                    </div>
                    <Link href="/book?package=q-quick-fit" className="mt-4 bg-[#2563eb] text-white text-xs font-extrabold px-4 py-2.5 rounded-xl hover:bg-blue-700 transition-colors text-center uppercase tracking-wide">
                      Book Quick Fit →
                    </Link>
                  </div>

                  <div className="border border-sky-200 bg-sky-50/40 p-5 rounded-2xl flex flex-col justify-between">
                    <div>
                      <span className="bg-[#2563eb] text-white text-[9px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider">FULL BODY</span>
                      <h3 className="font-black text-[#0f2d5e] text-base mt-2">Executive Health Package</h3>
                      <p className="text-xs text-slate-600 font-medium mt-1 leading-relaxed">Comprehensive head-to-toe checkup including Vitamin D3, B12, HbA1c &amp; Cardiac markers.</p>
                      <div className="mt-3 flex items-baseline gap-2">
                        <span className="text-xl font-black text-emerald-600">₹1,999</span>
                        <span className="text-xs text-slate-400 line-through">₹8,500</span>
                        <span className="text-[10px] bg-emerald-100 text-emerald-800 font-extrabold px-2 py-0.5 rounded-full">76% OFF</span>
                      </div>
                    </div>
                    <Link href="/book?package=Executive%20Health%20Package" className="mt-4 bg-[#2563eb] text-white text-xs font-extrabold px-4 py-2.5 rounded-xl hover:bg-blue-700 transition-colors text-center uppercase tracking-wide">
                      Book Executive →
                    </Link>
                  </div>

                </div>
              </div>

              {/* Before your home visit (approved locality copy) */}
              {svc && (
                <section aria-labelledby="before-visit" className="bg-white rounded-3xl p-8 border border-gray-200 shadow-sm">
                  <h2 id="before-visit" className="text-2xl font-extrabold text-[#0f2d5e] mb-4">Before your home visit</h2>
                  <div className="space-y-4">
                    {svc.questions.map((item) => (
                      <div key={item.q}>
                        <h3 className="font-extrabold text-slate-800 text-base mb-1">{item.q}</h3>
                        <p className="text-slate-600 text-sm leading-relaxed">
                          {answerText(item.a)}
                          {item.link && (
                            <>
                              {" "}
                              <Link href={item.link.href} className="text-[#2563eb] font-bold underline">
                                {item.link.label}
                              </Link>
                              .
                            </>
                          )}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Routine tests: approved test links for service pages */}
              {svc && (
                <section aria-labelledby="which-test" className="bg-white rounded-3xl p-8 border border-gray-200 shadow-sm">
                  <h2 id="which-test" className="text-xl font-extrabold text-[#0f2d5e] mb-2">{svc.testsHeading}</h2>
                  <p className="text-slate-600 text-sm mb-4">{svc.testsIntro}</p>
                  <ul className="flex flex-wrap gap-2.5">
                    {svc.tests.map((t) => (
                      <li key={t.href}>
                        <Link
                          href={t.href}
                          className="bg-slate-50 border border-slate-200 text-slate-800 font-bold text-xs px-4 py-2.5 rounded-xl hover:bg-blue-50 hover:border-blue-300 hover:text-[#2563eb] transition-all inline-flex items-center gap-1.5 min-h-[44px] focus-visible:ring-2 focus-visible:ring-[#2563eb]"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                          {t.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {/* Popular Routine Tests */}
              {!svc && areaLoc.popularTests && areaLoc.popularTests.length > 0 && (
                <div className="bg-white rounded-3xl p-8 border border-gray-200 shadow-sm">
                  <h2 className="text-xl font-extrabold text-[#0f2d5e] mb-4">
                    Popular Routine Blood Tests in {areaLoc.name}
                  </h2>
                  <div className="flex flex-wrap gap-2.5">
                    {areaLoc.popularTests.map((t) => (
                      <Link
                        key={t}
                        href="/book"
                        className="bg-slate-50 border border-slate-200 text-slate-800 font-bold text-xs px-4 py-2.5 rounded-xl hover:bg-blue-50 hover:border-blue-300 hover:text-[#2563eb] transition-all flex items-center gap-1.5"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                        {t}
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* Nearby Bengaluru Localities */}
              <div className="bg-white rounded-3xl p-8 border border-gray-200 shadow-sm">
                <h2 className="text-xl font-extrabold text-[#0f2d5e] mb-4">
                  Home Blood Collection Nearby Localities in Bengaluru
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {otherAreas.map((a) => (
                    <Link
                      key={a.slug}
                      href={resolveRedirect(`/locations/${a.slug}`)}
                      className="text-xs font-semibold text-slate-700 hover:text-[#2563eb] flex items-center gap-1 bg-slate-50 p-2.5 rounded-xl border border-slate-100 hover:border-blue-200 transition-all"
                    >
                      <ChevronRight className="w-3 h-3 text-[#2563eb]" />
                      <span className="truncate">{a.name}</span>
                    </Link>
                  ))}
                </div>
              </div>

            </div>
            
            {/* Sidebar */}
            <div className="w-full lg:w-[350px] space-y-6">
              <div className="bg-gradient-to-br from-[#eff6ff] via-[#f0f7ff] to-[#dbeafe] border border-blue-200 text-slate-800 rounded-3xl p-7 shadow-md relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-[#2563eb]/10 rounded-full blur-2xl"></div>
                <h3 className="text-lg font-black text-[#0B2545] mb-4 border-b border-blue-200/80 pb-4">Area Coverage Details</h3>
                
                <div className="space-y-4">
                  <div>
                    <span className="text-[10px] text-[#0284c7] uppercase font-extrabold tracking-wider block mb-1">Locality</span>
                    <span className="font-extrabold text-base text-[#0B2545]">{areaLoc.name}, Bengaluru</span>
                  </div>
                  
                  <div>
                    <span className="text-[10px] text-[#0284c7] uppercase font-extrabold tracking-wider block mb-1">Pincodes Covered</span>
                    <div className="flex flex-wrap gap-2 mt-1">
                      {areaLoc.pincodes.map(pin => (
                        <span key={pin} className="bg-white border border-blue-200 text-[#0284c7] px-2.5 py-1 rounded-lg text-xs font-bold shadow-2xs">{pin}</span>
                      ))}
                    </div>
                  </div>

                  <div>
                    <span className="text-[10px] text-[#0284c7] uppercase font-extrabold tracking-wider block mb-1">Doorstep Hours</span>
                    <span className="font-bold text-sm text-slate-700">{formatHours(facts.homeCollection)}</span>
                  </div>

                  {!svc && <div>
                    <span className="text-[10px] text-[#0284c7] uppercase font-extrabold tracking-wider block mb-1">Laboratory Processing</span>
                    <p className="font-semibold text-xs text-slate-700 leading-relaxed">
                      Home collection available in {areaLoc.name}. Samples are processed at the appropriate QXL laboratory facility based on the investigation and specimen requirements.
                    </p>
                  </div>}
                </div>

                <div className="mt-8 pt-6 border-t border-blue-200/80">
                  <a href={telUrl()} {...cta("call")} data-placement="locality_sidebar" className="flex items-center gap-3 text-[#0B2545] hover:text-[#0284c7] transition-colors">
                    <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-[#2563EB]">
                      <Phone className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold tracking-wider block">Helpline Booking</span>
                      <span className="font-extrabold text-base">{facts.contact.phoneDisplay}</span>
                    </div>
                  </a>
                </div>
              </div>
            </div>

          </div>
        </section>
      </div>
    );
  }

  notFound();
}
