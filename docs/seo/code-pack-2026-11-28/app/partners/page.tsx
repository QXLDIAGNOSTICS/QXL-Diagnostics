/**
 * app/partners/page.tsx
 * Local medical partnerships (the Anand Diagnostic gap). Lists hospitals and clinics where QXL runs the
 * lab or a collection point. GET WRITTEN CONSENT from each partner before publishing its name.
 */
import type { Metadata } from "next";
import { JsonLd } from "@/components/JsonLd";
import { graph, partnerList } from "@/lib/schema";

export const metadata: Metadata = {
  title: "Partner Hospitals and Clinics in Bengaluru",
  description: "Hospitals and clinics in Bengaluru where QXL Diagnostics runs the laboratory or a sample collection point.",
  alternates: { canonical: "/partners" },
};

// From /centers. CONFIRM consent and relationship wording for each.
const PARTNERS = [
  { name: "Spandana Hospital", locality: "Nayandahalli", relationship: "QXL sample collection point" },
  { name: "Astrio Multispeciality Hospital", locality: "Nagarabhavi", relationship: "QXL sample collection point" },
  { name: "Nandi Diagnostics", locality: "Chandra Layout", relationship: "QXL sample collection point" },
  { name: "Shushrusha Hospital", locality: "Yelahanka Old Town", relationship: "QXL sample collection point" },
  { name: "Nisarga Diagnostics", locality: "Sanjaynagar", relationship: "Co-branded laboratory with QXL" },
  { name: "Dr. Abhi Kollur's Clinic", locality: "Vidyaranyapura", relationship: "QXL sample collection point" },
  { name: "North City Specialities", locality: "Yelahanka New Town", relationship: "Home of the QXL North Hub lab" },
];

export default function PartnersPage() {
  return (
    <main id="main">
      <JsonLd data={graph(partnerList(PARTNERS))} />
      <h1>Partner hospitals and clinics in Bengaluru</h1>
      <table>
        <thead><tr><th>Partner</th><th>Area</th><th>With QXL</th></tr></thead>
        <tbody>{PARTNERS.map((p) => <tr key={p.name}><td>{p.name}</td><td>{p.locality}</td><td>{p.relationship}</td></tr>)}</tbody>
      </table>
    </main>
  );
}
