/**
 * "Sample collection centre in <locality>" block for the locality pages that host a partner centre.
 * Name, PIN code and hours come from src/data/facts.json.
 */
import Link from 'next/link';
import { Clock, MapPin, Phone } from 'lucide-react';
import { facts, formatHours, telUrl, type CollectionCentre } from '@/lib/qxl/facts';
import { collectionPointNode, graph } from '@/lib/qxl/schema';
import { JsonLd } from './JsonLd';

export function CollectionPoint({ centre }: { centre: CollectionCentre }) {
  const address = `${centre.host}, ${centre.area}, Bengaluru ${centre.postalCode}`;
  const headingId = `collection-point-${centre.id}`;
  const button = 'inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 rounded-full text-sm font-bold transition-colors';
  return (
    <section aria-labelledby={headingId} className="bg-white rounded-3xl p-6 sm:p-8 border border-blue-200 shadow-sm">
      <JsonLd data={graph([collectionPointNode(centre)])} />
      <h2 id={headingId} className="text-2xl font-extrabold text-[#0f2d5e] mb-4">
        QXL sample collection centre in {centre.area}
      </h2>
      <div className="space-y-2.5 text-sm text-slate-700 leading-relaxed">
        <p className="flex items-start gap-2">
          <MapPin className="w-4 h-4 mt-1 shrink-0 text-[#2563eb]" aria-hidden="true" />
          <span>Walk in at <strong>{centre.host}</strong>, {centre.area}, Bengaluru {centre.postalCode}</span>
        </p>
        <p className="flex items-start gap-2">
          <Clock className="w-4 h-4 mt-1 shrink-0 text-[#2563eb]" aria-hidden="true" />
          <span>{formatHours(facts.collectionCentreHours)}</span>
        </p>
        <p>
          Samples are tested at QXL&apos;s NABL-accredited laboratories ({facts.labs.map((l) => `${l.shortName}: ${l.nabl.certificate}`).join('; ')}).
          Home collection is also available, {formatHours(facts.homeCollection)}.
        </p>
      </div>
      <div className="flex flex-wrap gap-3 mt-5">
        <Link href={`/book?center=${encodeURIComponent(centre.host)}`} className={`${button} bg-[#2563eb] hover:bg-[#1d4ed8] text-white`}>
          Book a test
        </Link>
        <a
          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`}
          target="_blank"
          rel="noopener noreferrer"
          className={`${button} border border-slate-300 text-[#0f2d5e] hover:bg-slate-50`}
        >
          Get directions
        </a>
        <a href={telUrl()} data-placement="collection-point" className={`${button} gap-2 border border-slate-300 text-[#0f2d5e] hover:bg-slate-50`}>
          <Phone className="w-4 h-4" aria-hidden="true" /> {facts.contact.phoneDisplay}
        </a>
      </div>
    </section>
  );
}
