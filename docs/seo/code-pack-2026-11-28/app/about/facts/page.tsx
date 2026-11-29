/**
 * app/about/facts/page.tsx  ->  https://qxldiagnostics.com/about/facts
 * "QXL Diagnostics at a glance": the one URL AI engines and journalists can cite for facts.
 * Rendered entirely from lib/site-facts.ts. Link it from the footer and from llms.txt.
 */
import type { Metadata } from "next";
import { JsonLd } from "@/components/JsonLd";
import { graph, location, organization } from "@/lib/schema";
import { LOCATIONS, ORG, formatAddress } from "@/lib/site-facts";

export const metadata: Metadata = {
  title: { absolute: "QXL Diagnostics at a Glance: Facts and Accreditation" },
  description: "Official facts about QXL Diagnostics, Bengaluru: legal entity, NABL certificates, lab addresses, hours, contact and medical leadership.",
  alternates: { canonical: "/about/facts" },
};

const LEADERSHIP = [ // CONFIRM titles
  ["Dr. Shantakumar Muruda, MD (Biochemistry)", "Founder & CEO; Clinical Biochemistry", "/dr-shantakumar-muruda"],
  ["Dr. Ajitha Pillai", "Clinical Microbiology", "/dr-ajitha-pillai"],
  ["Dr. Pritilata Rout", "Histopathology", "/dr-pritilata-rout"],
  ["Dr. Naveen Kumar N", "Haematology", "/dr-naveen-kumar-n"],
];

export default function FactsPage() {
  const labs = LOCATIONS.filter((l) => l.kind === "lab");
  return (
    <main id="main">
      <JsonLd data={graph(organization(), labs.map(location))} />
      <h1>QXL Diagnostics at a glance</h1>
      <p>Last updated <time dateTime="2026-11-28">28 November 2026</time>. If another website differs from this page, this page is correct.</p>
      <table>
        <tbody>
          <tr><th scope="row">Name</th><td>{ORG.brand} ({ORG.fullName})</td></tr>
          <tr><th scope="row">Legal entity</th><td>{ORG.legalName}, CIN {ORG.cin}, incorporated {ORG.foundingYear}</td></tr>
          {labs.map((l) => (
            <tr key={l.slug}>
              <th scope="row">{l.locality} lab</th>
              <td>{formatAddress(l)}{l.nabl && <> · NABL certificate {l.nabl.number} ({l.nabl.standard}), valid until {l.nabl.validUntil}</>}</td>
            </tr>
          ))}
          <tr><th scope="row">Phone / WhatsApp</th><td>{ORG.phoneDisplay}</td></tr>
          <tr><th scope="row">Email</th><td>{ORG.email}</td></tr>
          <tr><th scope="row">Hospital lab operations</th><td>12 in Bengaluru (August 2026)</td></tr>
          <tr><th scope="row">Referral network</th><td>Specialised referrals from 190+ hospitals and laboratories</td></tr>
        </tbody>
      </table>
      <h2>Medical leadership</h2>
      <ul>{LEADERSHIP.map(([n, r, href]) => <li key={n}><a href={href}>{n}</a>, {r}</li>)}</ul>
      <p>NABL accreditation applies only to the tests listed in each certificate's scope.</p>
    </main>
  );
}
