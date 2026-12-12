/**
 * Name, address, phone and hours for both labs, from data/facts.json.
 * Use it in the footer, /centers, /contact and the lab pages so every page shows the same
 * spelling ("Mysore Road"), the same Yelahanka address and the same hours.
 */
import { facts, formatAddress, formatHours, telUrl, whatsappUrl } from '../../lib/qxl/facts';

export function NapBlock({ labIds, headingLevel = 3 }: { labIds?: string[]; headingLevel?: 2 | 3 | 4 }) {
  const labs = labIds ? facts.labs.filter((l) => labIds.includes(l.id)) : facts.labs;
  const H = `h${headingLevel}` as 'h2' | 'h3' | 'h4';
  return (
    <div className="qxl-nap">
      {labs.map((lab) => (
        <address key={lab.id} className="qxl-nap__lab">
          <H>
            <a href={lab.path}>{lab.name}</a>
          </H>
          <p>{formatAddress(lab)}</p>
          <p>
            Walk-in: {formatHours(lab.walkIn)}
            {lab.labProcessing247 ? '. Laboratory processing 24x7.' : ''}
          </p>
          <p>
            NABL {lab.nabl.standard} · Certificate {lab.nabl.certificate}
          </p>
          <p>
            <a href={telUrl()}>{facts.contact.phoneDisplay}</a> ·{' '}
            <a href={whatsappUrl()} rel="noopener">
              WhatsApp
            </a>{' '}
            · <a href={`mailto:${facts.contact.email}`}>{facts.contact.email}</a>
          </p>
        </address>
      ))}
      <p className="qxl-nap__home">Home sample collection: {formatHours(facts.homeCollection)}.</p>
    </div>
  );
}
