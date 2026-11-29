/**
 * app/for-doctors/ClinicianServices.tsx  (server component; render inside the existing /for-doctors page)
 * The Neuberg "reference lab" gap: original speciality knowledge + services a clinician can act on.
 * Replace the TODO values with real ones; every item here must be something QXL actually offers.
 */
import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { clinicianServicesPage, graph } from "@/lib/schema";
import { ORG } from "@/lib/site-facts";

const SERVICES = [
  { name: "Pathologist and biochemist consult", description: "Discuss an unexpected or borderline result with the reporting consultant. TODO: hours and booking method." },
  { name: "Test directory with sample requirements", description: "Container, volume, stability and transport for every assay, with the analyser and method used." },
  { name: "Critical value call-out", description: "Critical results are phoned to the referring doctor. TODO: state your policy and target time." },
  { name: "Scheduled sample pickup", description: "Logistics runners collect from hospitals and clinics on fixed routes with batch windows. TODO: windows." },
  { name: "Hospital Laboratory Management (HLM)", description: "QXL runs your onsite laboratory: staff, quality systems, LIS and reference testing." },
  { name: "Lab-to-lab referral", description: "Send super-speciality assays to QXL Kengeri with B2B pricing and fortnightly billing." },
];

export function ClinicianServices() {
  return (
    <section aria-labelledby="clin">
      <JsonLd data={graph(clinicianServicesPage("/for-doctors", SERVICES))} />
      <h2 id="clin">Services for doctors, hospitals and labs</h2>
      <ul>{SERVICES.map((s) => <li key={s.name}><strong>{s.name}.</strong> {s.description}</li>)}</ul>
      <p>
        <Link href="/tests">Full test directory</Link> · <Link href="/hospital-laboratory-management">Hospital Laboratory Management</Link> ·{" "}
        <a href={`${ORG.whatsappUrl}?text=${encodeURIComponent("Doctor enquiry: ")}`}>WhatsApp the pathologist desk</a>
      </p>
    </section>
  );
}
