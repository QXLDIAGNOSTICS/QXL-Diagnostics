/**
 * /about/facts — "QXL Diagnostics at a glance".
 * One citable page of official facts for search engines, AI assistants and journalists
 * (audit 28 Nov 2026, AI search plan item 1). Every value is read from the existing
 * masters — never type a fact here:
 *   - businessInfo.ts       (name, legal entity, phone, email, hours, Kengeri address)
 *   - accreditationMaster.ts (per-facility NABL certificate, validity, certificate-backed address)
 *   - doctorMaster.ts        (medical leadership)
 */
import { DEFAULT_OG_IMAGE } from "@/lib/seo/ogImage";
import type { Metadata } from "next";
import Link from "next/link";
import {
  BUSINESS_NAME,
  BUSINESS_LEGAL_NAME,
  BUSINESS_PARENT_COMPANY,
  BUSINESS_HOURS,
  EMAIL,
  LOCATIONS,
  PHONE_DISPLAY,
  PHONE_E164,
  SITE_URL,
  WHATSAPP_LINK,
} from "@/lib/businessInfo";
import { MAIN_LAB_ACCREDITATION, NORTH_HUB_ACCREDITATION } from "@/lib/accreditationMaster";
import { getAllDoctors } from "@/lib/doctorMaster";
import { formatDateOnly } from "@/lib/dateUtils";

const PAGE_PATH = "/about/facts";
const LAST_UPDATED = "2026-12-21";

export const metadata: Metadata = {
  title: { absolute: "QXL Diagnostics at a Glance: Official Facts & NABL Accreditation" },
  description:
    "Official facts about QXL Diagnostics, Bengaluru: legal entity, NABL certificates for Kengeri and North Hub, lab addresses, hours, contact and medical leadership.",
  alternates: { canonical: `${SITE_URL}${PAGE_PATH}` },
  openGraph: { images: [DEFAULT_OG_IMAGE],
    title: "QXL Diagnostics at a Glance: Official Facts",
    description: "Legal entity, NABL certificates, lab addresses, hours and medical leadership of QXL Diagnostics, Bengaluru.",
    url: `${SITE_URL}${PAGE_PATH}`,
    type: "website",
  },
};

// Date-only formatting: never parse certificate dates through local-time Date (audit QXL-001).
const formatDate = formatDateOnly;

const kengeri = LOCATIONS.find((l) => l.slug === "kengeri-main-lab")!;

const LABS = [
  {
    label: "Kengeri main laboratory",
    address: kengeri.displayAddress,
    hours: BUSINESS_HOURS.walkInHours.kengeri.display,
    cert: MAIN_LAB_ACCREDITATION,
  },
  {
    label: "North Hub, Yelahanka",
    // Address exactly as on NABL certificate MC-10025.
    address: "QXL Diagnostics – Super Speciality Lab North Hub at North City Specialities, 1st Floor, Yelahanka New Town, Bengaluru — NABL MC-10025",
    hours: BUSINESS_HOURS.walkInHours.yelahanka.display,
    cert: NORTH_HUB_ACCREDITATION,
  },
];

export default function FactsPage() {
  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "AboutPage",
        "@id": `${SITE_URL}${PAGE_PATH}#webpage`,
        url: `${SITE_URL}${PAGE_PATH}`,
        name: "QXL Diagnostics at a glance",
        dateModified: LAST_UPDATED,
        about: { "@id": `${SITE_URL}/#organization` },
        inLanguage: "en-IN",
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "About", item: `${SITE_URL}/about` },
          { "@type": "ListItem", position: 3, name: "Facts", item: `${SITE_URL}${PAGE_PATH}` },
        ],
      },
    ],
  };

  const th = "text-left align-top font-bold text-slate-900 py-3 pr-4 w-1/3";
  const td = "align-top text-slate-700 py-3";

  return (
    <main id="main" className="max-w-4xl mx-auto px-4 py-10 md:py-14">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }}
      />
      <nav aria-label="Breadcrumb" className="text-sm text-slate-500 mb-4">
        <Link href="/" className="hover:underline">Home</Link> ›{" "}
        <Link href="/about" className="hover:underline">About</Link> › Facts
      </nav>

      <h1 className="text-3xl md:text-4xl font-black text-slate-900 mb-3">QXL Diagnostics at a glance</h1>
      <p className="text-slate-600 mb-8">
        Last updated <time dateTime={LAST_UPDATED}>{formatDate(LAST_UPDATED)}</time>. These are the official
        facts about {BUSINESS_NAME}. If another website differs from this page, this page is correct.
      </p>

      <table className="w-full border-t border-slate-200 text-sm md:text-base">
        <caption className="sr-only">Official facts about QXL Diagnostics</caption>
        <tbody className="divide-y divide-slate-200">
          <tr><th scope="row" className={th}>Name</th><td className={td}>{BUSINESS_NAME} ({BUSINESS_LEGAL_NAME}), Bengaluru</td></tr>
          <tr><th scope="row" className={th}>Legal entity</th><td className={td}>{BUSINESS_PARENT_COMPANY}</td></tr>
          <tr><th scope="row" className={th}>What we are</th><td className={td}>A doctor-led medical laboratory offering routine and super-speciality testing, home sample collection, B2B reference testing and hospital laboratory management in Bengaluru.</td></tr>
          {LABS.map((lab) => (
            <tr key={lab.cert.certificate_number}>
              <th scope="row" className={th}>{lab.label}</th>
              <td className={td}>
                {lab.address}
                <br />
                {lab.hours}
                <br />
                NABL certificate <strong>{lab.cert.certificate_number}</strong> ({lab.cert.standard}), issued{" "}
                {formatDate(lab.cert.issue_date)}, valid until {formatDate(lab.cert.valid_until)}.{" "}
                <a href={lab.cert.certificate_url} className="text-blue-700 underline" target="_blank" rel="noopener">View certificate</a>
              </td>
            </tr>
          ))}
          <tr><th scope="row" className={th}>Home sample collection</th><td className={td}>{BUSINESS_HOURS.homeCollectionHours.display}, across serviceable Bengaluru PIN codes. <Link href="/home-blood-collection-bangalore" className="text-blue-700 underline">Check your area</Link></td></tr>
          <tr><th scope="row" className={th}>Phone and WhatsApp</th><td className={td}><a href={`tel:${PHONE_E164}`} className="text-blue-700 underline">{PHONE_DISPLAY}</a> · <a href={WHATSAPP_LINK} className="text-blue-700 underline">WhatsApp</a></td></tr>
          <tr><th scope="row" className={th}>Email</th><td className={td}><a href={`mailto:${EMAIL}`} className="text-blue-700 underline">{EMAIL}</a></td></tr>
          <tr><th scope="row" className={th}>Website</th><td className={td}>{SITE_URL}</td></tr>
        </tbody>
      </table>

      <h2 className="text-2xl font-black text-slate-900 mt-10 mb-3">Medical leadership</h2>
      <ul className="list-disc pl-5 space-y-1 text-slate-700">
        {getAllDoctors().map((d) => (
          <li key={d.slug}>
            <Link href={d.slug} className="text-blue-700 underline">{d.name}</Link>, {d.qualification} — {d.role}
          </li>
        ))}
      </ul>

      <h2 className="text-2xl font-black text-slate-900 mt-10 mb-3">Accreditation scope</h2>
      <p className="text-slate-700">
        NABL accreditation applies only to the examinations listed in each facility&apos;s accredited scope. Certificate
        {" "}{MAIN_LAB_ACCREDITATION.certificate_number} replaced the Kengeri laboratory&apos;s earlier certificate.
        See <Link href="/quality-accreditation" className="text-blue-700 underline">Quality &amp; accreditation</Link> for
        certificate copies and how to verify scope.
      </p>
    </main>
  );
}
