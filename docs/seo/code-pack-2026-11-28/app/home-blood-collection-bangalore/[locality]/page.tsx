/**
 * app/home-blood-collection-bangalore/[locality]/page.tsx
 * e.g. /home-blood-collection-bangalore/kengeri
 * Bilingual (English + Kannada name), real PINs from data/pincodes.json, hub, slot and TAT.
 */
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { PinChecker } from "@/components/PinChecker";
import { breadcrumbs, graph, homeCollectionService } from "@/lib/schema";
import { LOCATIONS, ORG } from "@/lib/site-facts";
import { LOCALITIES, isPublishable } from "@/data/localities";

export const dynamicParams = false; // only localities with complete facts exist

export function generateStaticParams() {
  return LOCALITIES.filter(isPublishable).map((l) => ({ locality: l.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ locality: string }> }): Promise<Metadata> {
  const { locality } = await params;
  const l = LOCALITIES.find((x) => x.slug === locality);
  if (!l) return {};
  return {
    title: `Home Blood Test in ${l.name}, Bangalore | Free Sample Collection`,
    description: `Free home blood sample collection in ${l.name} (${l.pins.join(", ")}) from ${l.firstSlot}. NABL-accredited QXL lab, reports in about ${l.typicalReportHours} hours.`.slice(0, 155),
    alternates: { canonical: `/home-blood-collection-bangalore/${l.slug}` },
  };
}

export default async function LocalityPage({ params }: { params: Promise<{ locality: string }> }) {
  const { locality } = await params;
  const l = LOCALITIES.find((x) => x.slug === locality);
  if (!l || !isPublishable(l)) notFound();
  const hub = LOCATIONS.find((x) => x.slug === l.hubSlug);
  const centre = LOCATIONS.find((x) => x.slug === l.nearestCentreSlug);

  return (
    <main id="main">
      <JsonLd data={graph(
        homeCollectionService([l.name]),
        breadcrumbs([
          { name: "Home", path: "/" },
          { name: "Home collection", path: "/home-blood-collection-bangalore" },
          { name: l.name, path: `/home-blood-collection-bangalore/${l.slug}` },
        ]),
      )} />
      <h1>Home Blood Test in {l.name}, Bangalore <span lang="kn">({l.nameKn})</span></h1>
      <p className="answer-block">
        QXL Diagnostics collects blood and urine samples at home in {l.name} ({l.pins.join(", ")}) from {l.firstSlot}, free of charge.
        Samples go to our NABL-accredited lab and most reports arrive in about {l.typicalReportHours} hours. Book online or WhatsApp {ORG.phoneDisplay}.
      </p>
      <PinChecker />
      <ul>
        {hub && <li>Dispatched from: {hub.name}</li>}
        {centre && <li>Nearest walk-in: <Link href={`/centers/${centre.slug}`}>{centre.name}</Link></li>}
        <li>Travel: {l.travelNote}</li>
        <li>Landmarks: {l.landmarks.join("; ")}</li>
        {l.partnerFacilities.length > 0 && <li>Partner facilities nearby: {l.partnerFacilities.join(", ")}</li>}
      </ul>
      <p>{l.localNote}</p>
    </main>
  );
}
