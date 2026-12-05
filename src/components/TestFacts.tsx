import {
  ORG,
  HOME_COLLECTION,
  formatHours,
  telHref,
  type Lab,
  type Doctor,
} from '@/lib/qxl-facts';

export type TestFactsProps = {
  testName: string;
  areaName?: string;
  price: number | null;
  reportTime: string | null;
  sampleType: string | null;
  preparation: string | null;
  homeCollection: boolean;
  lab: Lab;
  reviewer?: { doctor: Doctor; reviewedOn: string } | null;
};

const inr = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

export function answerSentence(p: TestFactsProps): string {
  const where = p.areaName ? `in ${p.areaName}, Bengaluru` : 'in Bengaluru';
  const lab = `a NABL-accredited lab (${p.lab.nabl.certificate})`;
  const sentences = [
    p.price != null
      ? `The ${p.testName} ${where} costs ${inr.format(p.price)} at ${ORG.brandName}, ${lab}.`
      : `${ORG.brandName}, ${lab}, offers the ${p.testName} ${where}.`,
    p.reportTime ? `Reports are ready in ${p.reportTime}.` : '',
    p.homeCollection ? `Home sample collection runs ${formatHours(HOME_COLLECTION.hours)}.` : '',
  ];
  return sentences.filter(Boolean).join(' ');
}

export function ReviewedBy({ doctor, reviewedOn }: { doctor: Doctor; reviewedOn: string }) {
  const label = new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  }).format(new Date(`${reviewedOn}T12:00:00+05:30`));
  const degree = doctor.qualifications[0]?.name;
  return (
    <p className="text-xs text-slate-600 mt-3">
      Medically reviewed by{' '}
      <a href={doctor.profileUrl} className="font-semibold text-[#1d4ed8] hover:underline">
        {doctor.name}
      </a>
      {degree ? `, ${degree}` : ''} · <time dateTime={reviewedOn}>{label}</time>
    </p>
  );
}

export function TestFacts(p: TestFactsProps) {
  return (
    <section
      className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 my-5 shadow-xs"
      aria-label={`${p.testName}: price and report time`}
    >
      <p className="text-base leading-relaxed text-slate-800 font-medium mb-4">
        {answerSentence(p)}
      </p>
      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 text-sm">
        {p.price != null && (
          <div className="flex justify-between sm:block border-b sm:border-b-0 border-slate-100 pb-1.5 sm:pb-0">
            <dt className="font-bold text-[#0f2d5e]">Price</dt>
            <dd className="text-slate-700 font-semibold">{inr.format(p.price)}</dd>
          </div>
        )}
        {p.reportTime && (
          <div className="flex justify-between sm:block border-b sm:border-b-0 border-slate-100 pb-1.5 sm:pb-0">
            <dt className="font-bold text-[#0f2d5e]">Report time</dt>
            <dd className="text-slate-700">{p.reportTime}</dd>
          </div>
        )}
        {p.sampleType && (
          <div className="flex justify-between sm:block border-b sm:border-b-0 border-slate-100 pb-1.5 sm:pb-0">
            <dt className="font-bold text-[#0f2d5e]">Sample</dt>
            <dd className="text-slate-700">{p.sampleType}</dd>
          </div>
        )}
        {p.preparation && (
          <div className="flex justify-between sm:block border-b sm:border-b-0 border-slate-100 pb-1.5 sm:pb-0">
            <dt className="font-bold text-[#0f2d5e]">Preparation</dt>
            <dd className="text-slate-700">{p.preparation}</dd>
          </div>
        )}
        <div>
          <dt className="font-bold text-[#0f2d5e]">Walk-in</dt>
          <dd className="text-slate-700">
            {p.lab.shortName}: {formatHours(p.lab.walkInHours)}
          </dd>
        </div>
        {p.homeCollection && (
          <div>
            <dt className="font-bold text-[#0f2d5e]">Home collection</dt>
            <dd className="text-slate-700">{formatHours(HOME_COLLECTION.hours)}</dd>
          </div>
        )}
        <div>
          <dt className="font-bold text-[#0f2d5e]">Accreditation</dt>
          <dd className="text-slate-700">
            NABL {p.lab.nabl.certificate} ({p.lab.nabl.standard})
          </dd>
        </div>
        <div>
          <dt className="font-bold text-[#0f2d5e]">Book</dt>
          <dd className="text-slate-700">
            <a href={telHref(ORG.phoneE164)} className="font-semibold text-[#1d4ed8] hover:underline">
              {ORG.phoneDisplay}
            </a>{' '}
            ·{' '}
            <a href={ORG.whatsappUrl} className="font-semibold text-[#1d4ed8] hover:underline">
              WhatsApp
            </a>
          </dd>
        </div>
      </dl>
      {p.reviewer && <ReviewedBy doctor={p.reviewer.doctor} reviewedOn={p.reviewer.reviewedOn} />}
    </section>
  );
}

