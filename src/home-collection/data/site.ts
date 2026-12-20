/**
 * QXL facts used on every home-collection page.
 * Everything here is shown to patients and read by Google / AI assistants, so values come from
 * the site's single facts file (src/data/facts.json) instead of being typed in again.
 * A block is hidden when its value is null.
 */
import { facts, labById } from '@/lib/qxl/facts';

const kengeri = labById('kengeri');
const yelahanka = labById('yelahanka');
const hc = facts.homeCollection;
const hhmm = (t: string) => {
  const [h, m] = t.split(':').map(Number);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return m ? `${h12}:${String(m).padStart(2, '0')} ${suffix}` : `${h12} ${suffix}`;
};

const hhmmFull = (t: string) => {
  const [h, m] = t.split(':').map(Number);
  return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
};

export const SITE = {
  baseUrl: facts.origin, // https://qxldiagnostics.com (apex, matches canonicals)
  brand: 'QXL Diagnostics',
  legalName: facts.brand.legalName,
  descriptor: 'Super Speciality Lab',
  city: 'Bengaluru',
  cityAlt: 'Bangalore',
  phone: facts.contact.phoneE164 as string | null,
  whatsapp: `+${facts.contact.whatsappE164}` as string | null,
  bookingUrl: '/book',

  homeCollection: {
    opens: hc.opens,
    closes: hc.closes,
    days: 'Monday to Sunday',
    label: `${hhmm(hc.opens)} to ${hhmm(hc.closes)}, all 7 days`,
    labelKn: 'ಬೆಳಿಗ್ಗೆ 6 ರಿಂದ ರಾತ್ರಿ 9 ರವರೆಗೆ, ವಾರದ 7 ದಿನವೂ',
    earliestSlot: hhmmFull(hc.opens), // '6:00 AM'
    freeAbove: hc.freeAboveInr ?? 1000, // ₹ - home collection is free for orders above this value
    collectionFee: (hc.chargeInr ?? null) as number | null, // ₹ charge at or below the free threshold
    /** Promise shown in hero. Keep null unless operations can meet it every day. */
    arrivalPromise: null as string | null,
    sameDaySlots: true,
  },

  labs: [
    {
      id: 'kengeri',
      name: 'QXL Diagnostics Super Speciality Lab, Kengeri',
      area: 'Kengeri, Mysore Road',
      street: kengeri.streetAddress as string | null,
      postalCode: kengeri.postalCode as string | null,
      // Coordinates are shown only once confirmed against the Google Business Profile pin.
      lat: (kengeri.geo && !kengeri.geo.confirm ? kengeri.geo.lat : null) as number | null,
      lng: (kengeri.geo && !kengeri.geo.confirm ? kengeri.geo.lng : null) as number | null,
      nabl: kengeri.nabl.certificate,
      walkIn: `open ${hhmm(kengeri.walkIn.opens)} to ${hhmm(kengeri.walkIn.closes)} every day (lab processing 24x7)`,
      open24h: false,
    },
    {
      id: 'yelahanka',
      name: 'QXL Diagnostics North Hub, Yelahanka',
      area: 'Yelahanka',
      street: (yelahanka.businessStreetAddress ?? yelahanka.streetAddress) as string | null,
      postalCode: yelahanka.postalCode as string | null,
      lat: (yelahanka.geo && !yelahanka.geo.confirm ? yelahanka.geo.lat : null) as number | null,
      lng: (yelahanka.geo && !yelahanka.geo.confirm ? yelahanka.geo.lng : null) as number | null,
      nabl: yelahanka.nabl.certificate,
      walkIn: `open ${hhmm(yelahanka.walkIn.opens)} to ${hhmm(yelahanka.walkIn.closes)} every day`,
      open24h: false,
    },
  ],

  accreditation: 'NABL accredited (ISO 15189:2022)',
  platform: 'Roche cobas c702 / e801 and Sysmex XN analysers',
  /** Report turnaround for routine tests. null = per-test time from the catalogue, else "shown when you book". */
  routineReportTat: null as string | null,
  reportsBy: ['WhatsApp', 'email', 'online report download'],
  reviewedBy: 'Dr. Shantakumar Muruda, MD (Biochemistry)',
  reviewedByName: 'Dr. Shantakumar Muruda',
  reviewedByCredential: 'MD (Biochemistry)',
  lastReviewedLabel: '19 December 2026',
  lastReviewed: '2026-12-19',
} as const;

export const LAB_BY_ID = Object.fromEntries(SITE.labs.map((l) => [l.id, l]));
