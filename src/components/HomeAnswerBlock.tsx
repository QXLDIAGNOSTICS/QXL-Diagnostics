import { ORG, HOME_COLLECTION, getLab, formatHours, telHref } from '@/lib/qxl-facts';

export function HomeAnswerBlock() {
  const kengeri = getLab('kengeri');
  const yelahanka = getLab('yelahanka');
  return (
    <section
      className="rounded-2xl border border-blue-100 bg-[#f8faff] p-5 text-sm text-slate-700 space-y-2"
      aria-label={`${ORG.brandName} at a glance`}
    >
      <p className="font-semibold text-[#0f2d5e]">
        {ORG.brandName} is a doctor-led, NABL-accredited laboratory in Bengaluru with labs at Kengeri (
        {kengeri.nabl.certificate}) and Yelahanka ({yelahanka.nabl.certificate}).
      </p>
      <ul className="list-disc pl-5 space-y-1">
        <li>
          Walk-in: Kengeri {formatHours(kengeri.walkInHours)}; Yelahanka {formatHours(yelahanka.walkInHours)}.
        </li>
        <li>Home sample collection: {formatHours(HOME_COLLECTION.hours)}, in serviceable Bengaluru PIN codes.</li>
        <li>Samples are processed 24x7 at the Kengeri lab.</li>
        <li>
          Call or WhatsApp{' '}
          <a href={telHref(ORG.phoneE164)} className="font-bold text-[#1d4ed8] hover:underline">
            {ORG.phoneDisplay}
          </a>
          .
        </li>
      </ul>
    </section>
  );
}

