/**
 * app/centers/[slug]/page.tsx
 * One page per QXL lab / collection point (the Redcliffe and Dr Lal "centre page" gap).
 * Pair each page with its Google Business Profile: same name, address, phone, hours, pin.
 * Next.js 15+: params is a Promise.
 */
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { MapFacade } from "@/components/MapFacade";
import { breadcrumbs, faqPage, graph, location } from "@/lib/schema";
import { CITY, LOCATIONS, ORG, formatAddress, type Location } from "@/lib/site-facts";

const PUBLIC = (l: Location) => l.kind !== "dispatch-hub" && Boolean(l.street);

export function generateStaticParams() {
  return LOCATIONS.filter(PUBLIC).map((l) => ({ slug: l.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const loc = LOCATIONS.find((l) => l.slug === slug);
  if (!loc) return {};
  const title = loc.kind === "lab" ? `NABL Accredited Lab in ${loc.locality}, Bangalore` : `Blood Test Centre in ${loc.locality}, Bangalore`; // + " | QXL Diagnostics" from the layout template
  return {
    title,
    description: `${loc.name}: ${formatAddress(loc)}. Walk-in hours, home collection, tests and directions. Call ${ORG.phoneDisplay}.`.slice(0, 155),
    alternates: { canonical: `/centers/${loc.slug}` },
  };
}

function faqs(loc: Location) {
  const walkIn = loc.hours.find((h) => h.label?.toLowerCase().includes("walk"));
  return [
    { q: `Where is QXL Diagnostics in ${loc.locality}?`, a: `${loc.name}, ${formatAddress(loc)}.` },
    ...(walkIn ? [{ q: `What are the walk-in timings in ${loc.locality}?`, a: `${walkIn.opens} to ${walkIn.closes}, ${walkIn.days.length === 7 ? "all 7 days" : walkIn.days.join(", ")}.` }] : []),
    ...(loc.nabl ? [{ q: `Is the ${loc.locality} lab NABL accredited?`, a: `Yes. NABL certificate ${loc.nabl.number} (${loc.nabl.standard}), valid until ${loc.nabl.validUntil}. Accreditation covers the tests listed in the certificate's scope.` }] : []),
    { q: `Can I get a home sample collection near ${loc.locality}?`, a: `Yes, check your PIN code on our home collection page or WhatsApp ${ORG.phoneDisplay}.` },
  ];
}

export default async function CentrePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const loc = LOCATIONS.find((l) => l.slug === slug && PUBLIC(l));
  if (!loc) notFound();
  const qa = faqs(loc);

  return (
    <main id="main">
      <JsonLd data={graph(
        location(loc),
        breadcrumbs([{ name: "Home", path: "/" }, { name: "Centres", path: "/centers" }, { name: loc.locality, path: `/centers/${loc.slug}` }]),
        faqPage(`/centers/${loc.slug}`, qa),
      )} />
      <nav aria-label="Breadcrumb"><Link href="/">Home</Link> › <Link href="/centers">Centres</Link> › {loc.locality}</nav>

      <h1>{loc.name}</h1>
      <p>{formatAddress(loc)} · <a href={`tel:${ORG.phoneE164}`}>{ORG.phoneDisplay}</a> · <a href={ORG.whatsappUrl}>WhatsApp</a></p>

      {loc.hours.length > 0 && (
        <table>
          <caption>Timings</caption>
          <tbody>{loc.hours.map((h) => (
            <tr key={h.label ?? h.opens}><th scope="row">{h.label ?? "Open"}</th><td>{h.opens}–{h.closes}, {h.days.length === 7 ? "all days" : h.days.join(", ")}</td></tr>
          ))}</tbody>
        </table>
      )}

      {loc.nabl && <p>NABL accredited: certificate {loc.nabl.number}, {loc.nabl.standard}, valid until {loc.nabl.validUntil}.</p>}
      {loc.geo && <MapFacade lat={loc.geo.lat} lng={loc.geo.lng} label={loc.name} mapsUrl={loc.mapsUrl} />}

      {/* TODO per centre (unique content, not a template): parking, nearest BMTC stop / metro, landmark,
          tests run on site vs sent to Kengeri, the in-charge's name, 2-3 photos. */}

      <section>
        <h2>Questions about the {loc.locality} centre</h2>
        {qa.map(({ q, a }) => (<details key={q}><summary>{q}</summary><p>{a}</p></details>))}
      </section>
      <p><Link href="/home-blood-collection-bangalore">Home sample collection across {CITY.name}</Link></p>
    </main>
  );
}
