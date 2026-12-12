/**
 * QXL facts: single source of truth for names, addresses, hours,
 * phone numbers, NABL certificates and doctors.
 */
import { facts, labById } from './qxl/facts';

export const SITE_URL = 'https://qxldiagnostics.com';
export const FACTS_UPDATED = facts.asOf;

export type DayOfWeek =
  | 'Monday'
  | 'Tuesday'
  | 'Wednesday'
  | 'Thursday'
  | 'Friday'
  | 'Saturday'
  | 'Sunday';

export const EVERY_DAY: readonly DayOfWeek[] = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

export type Hours = { days: readonly DayOfWeek[]; opens: string; closes: string };

export const ORG = {
  brandName: 'QXL Diagnostics',
  alternateNames: [
    'QXL Diagnostics Super Speciality Lab',
    'QXL Diagnostics Super Speciality Laboratory',
  ],
  legalName: facts.brand.legalName,
  cin: 'U85320KA2020PTC140145',
  description:
    'Doctor-led, NABL-accredited medical laboratory in Bengaluru offering routine and super-speciality testing, home sample collection, B2B reference testing and hospital laboratory management.',
  url: SITE_URL,
  logoUrl: facts.brand.logoUrl,
  email: 'info@qxldiagnostics.com',
  phoneE164: '+919964639639',
  phoneDisplay: '+91 9964 639 639',
  whatsappUrl: 'https://wa.me/919964639639',
  supportHours: { days: EVERY_DAY, opens: '00:00', closes: '23:59' } as Hours,
  languages: ['English', 'Kannada'],
  testsOffered: '300+',
  socialProfiles: [
    'https://www.facebook.com/qxldiagnostics',
    'https://www.instagram.com/qxldiagnostics',
    'https://www.linkedin.com/company/qxl-diagnostics',
  ],
  wikidata: { company: '', brand: '', founder: '' },
  catalogueApi: `${SITE_URL}/api/tests-catalogue`,
};

export type LabId = 'kengeri' | 'yelahanka';

export type Lab = {
  id: LabId;
  name: string;
  shortName: string;
  areaSlug: string;
  pageUrl: string;
  address: {
    streetAddress: string;
    addressLocality: string;
    addressRegion: string;
    postalCode: string;
    addressCountry: 'IN';
  };
  geo: { latitude: number; longitude: number };
  phoneE164: string;
  walkInHours: Hours;
  processing24x7: boolean;
  nabl: {
    certificate: string;
    standard: string;
    issued: string;
    validUntil: string;
    certificateImage: string;
  };
  googlePlaceId: string;
};

export const LABS: readonly Lab[] = [
  {
    id: 'kengeri',
    name: 'QXL Diagnostics Super Speciality Lab, Kengeri',
    shortName: 'Kengeri main lab',
    areaSlug: 'kengeri',
    pageUrl: `${SITE_URL}/locations/kengeri-main-lab`,
    address: {
      streetAddress: labById('kengeri').streetAddress,
      addressLocality: 'Bengaluru',
      addressRegion: 'Karnataka',
      postalCode: '560060',
      addressCountry: 'IN',
    },
    geo: { latitude: 12.9113827, longitude: 77.4850301 },
    phoneE164: '+919964639639',
    walkInHours: { days: EVERY_DAY, opens: labById('kengeri').walkIn.opens, closes: labById('kengeri').walkIn.closes },
    processing24x7: true,
    nabl: {
      certificate: 'NABLM1126KA10694',
      standard: 'ISO 15189:2022',
      issued: '2026-11-23',
      validUntil: '2030-11-22',
      certificateImage: `${SITE_URL}/certificates/nabl-kengeri-NABLM1126KA10694.jpeg`,
    },
    googlePlaceId: 'ChIJqzBVNqA_rjsRL9YoK31hoS4',
  },
  {
    id: 'yelahanka',
    name: 'QXL Diagnostics North Hub, Yelahanka',
    shortName: 'Yelahanka North Hub',
    areaSlug: 'yelahanka',
    pageUrl: `${SITE_URL}/locations/yelahanka-north-hub`,
    address: {
      streetAddress: labById('yelahanka').streetAddress,
      addressLocality: 'Bengaluru',
      addressRegion: 'Karnataka',
      postalCode: '560064',
      addressCountry: 'IN',
    },
    geo: { latitude: 13.0948532, longitude: 77.5941602 },
    phoneE164: '+919964639639',
    walkInHours: { days: EVERY_DAY, opens: labById('yelahanka').walkIn.opens, closes: labById('yelahanka').walkIn.closes },
    processing24x7: false,
    nabl: {
      certificate: 'MC-10025',
      standard: 'ISO 15189:2022',
      issued: '2026-04-02',
      validUntil: '2030-04-01',
      certificateImage: `${SITE_URL}/certificates/nabl-north-hub-MC-10025.jpeg`,
    },
    googlePlaceId: 'ChIJPYGTLBUZrjsRfahUkms9wHs',
  },
];

export function getLab(id: LabId): Lab {
  const lab = LABS.find((l) => l.id === id);
  if (!lab) throw new Error(`Unknown lab: ${id}`);
  return lab;
}

export const HOME_COLLECTION = {
  hours: { days: EVERY_DAY, opens: facts.homeCollection.opens, closes: facts.homeCollection.closes } as Hours,
  areaCheckUrl: `${SITE_URL}/home-blood-collection-bangalore`,
  hubs: [
    { name: 'Jayanagar hub', covers: 'Jayanagar, JP Nagar, Banashankari and South Bengaluru' },
    { name: 'Indiranagar hub', covers: 'Indiranagar, HAL 2nd Stage, Domlur and Central Bengaluru' },
    { name: 'Whitefield hub', covers: 'Whitefield, ITPL, Kadugodi, Hope Farm, Brookefield and EPIP Zone' },
  ],
};

export const PARTNER_CENTRE_HOURS: Hours = { days: EVERY_DAY, opens: '07:00', closes: '20:00' };

export const PARTNER_COLLECTION_CENTRES = [
  { name: 'Spandana Hospital, powered by QXL Diagnostics', area: 'Nayandahalli (Mysore Road)', postalCode: '560039' },
  { name: 'Astrio Multispeciality Hospital, powered by QXL Diagnostics', area: 'Nagarabhavi', postalCode: '560072' },
  { name: 'Nandi Diagnostics, powered by QXL Diagnostics', area: 'Chandra Layout', postalCode: '560040' },
  { name: 'Shushrusha Hospital, powered by QXL Diagnostics', area: 'Yelahanka Old Town', postalCode: '560064' },
  { name: 'Nisarga Diagnostics, powered by QXL Diagnostics', area: 'Sanjaynagar', postalCode: '560094' },
  { name: "Dr. Abhi Kollur's Clinic, powered by QXL Diagnostics", area: 'Vidyaranyapura', postalCode: '560097' },
];

export type Doctor = {
  slug: string;
  name: string;
  givenName?: string;
  familyName?: string;
  jobTitle: string;
  profileUrl: string;
  qualifications: { name: string; awardedBy?: string }[];
  knowsAbout: string[];
  sameAs: string[];
};

export const FOUNDER: Doctor = {
  slug: 'dr-shantakumar-muruda',
  name: 'Dr. Shantakumar Muruda',
  givenName: 'Shantakumar',
  familyName: 'Muruda',
  jobTitle: 'Founder & CEO, Consultant Clinical Biochemist',
  profileUrl: `${SITE_URL}/dr-shantakumar-muruda`,
  qualifications: [
    { name: 'MD (Medical Biochemistry)', awardedBy: 'Rajiv Gandhi University of Health Sciences' },
    {
      name: 'NABL Lead Assessor, ISO 15189:2022 (150+ assessments)',
      awardedBy: 'National Accreditation Board for Testing and Calibration Laboratories',
    },
    { name: 'Post Graduate Diploma in Diabetes Management', awardedBy: 'Public Health Foundation of India' },
  ],
  knowsAbout: [
    'Clinical biochemistry',
    'Laboratory quality management',
    'ISO 15189 accreditation',
    'Diabetology',
    'Hospital laboratory management',
  ],
  sameAs: [],
};

export const CONSULTANTS: Doctor[] = [
  {
    slug: 'dr-pritilata-rout',
    name: 'Dr. Pritilata Rout',
    givenName: 'Pritilata',
    familyName: 'Rout',
    jobTitle: 'Senior Consultant Histopathologist',
    profileUrl: `${SITE_URL}/dr-pritilata-rout`,
    qualifications: [
      { name: 'MD (Pathology)' },
      { name: 'PDF (Neuropathology)', awardedBy: 'NIMHANS' },
    ],
    knowsAbout: ['Histopathology', 'Neuropathology', 'Epilepsy pathology', 'Oncopathology'],
    sameAs: [],
  },
  {
    slug: 'dr-ajitha-pillai',
    name: 'Dr. Ajitha Pillai',
    givenName: 'Ajitha',
    familyName: 'Pillai',
    jobTitle: 'Senior Consultant Microbiologist',
    profileUrl: `${SITE_URL}/dr-ajitha-pillai`,
    qualifications: [{ name: 'MD (Microbiology)' }],
    knowsAbout: ['Clinical microbiology', 'Infectious diseases', 'Molecular diagnostics', 'Autoimmune & Allergy'],
    sameAs: [],
  },
  {
    slug: 'dr-naveen-kumar-n',
    name: 'Dr. Naveen Kumar N',
    jobTitle: 'Consultant Pathologist',
    profileUrl: `${SITE_URL}/dr-naveen-kumar-n`,
    qualifications: [{ name: 'DCP' }, { name: 'DNB (Pathology)' }],
    knowsAbout: ['Haematology', 'Coagulation', 'Pathology', 'Laboratory quality management'],
    sameAs: [],
  },
  {
    slug: 'dr-suhas-b-n',
    name: 'Dr. Suhas B N',
    jobTitle: 'Consultant Pathologist',
    profileUrl: `${SITE_URL}/dr-suhas-b-n`,
    qualifications: [{ name: 'MD (Pathology)' }],
    knowsAbout: ['Clinical pathology', 'Cytology', 'Pap smear / LBC', 'FNAC'],
    sameAs: [],
  },
];

export function formatTime(t: string): string {
  const [h, m] = t.split(':').map(Number);
  const suffix = h < 12 ? 'AM' : 'PM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return m === 0 ? `${h12} ${suffix}` : `${h12}:${String(m).padStart(2, '0')} ${suffix}`;
}

export function formatHours(h: Hours): string {
  const days = h.days.length === 7 ? 'daily' : h.days.join(', ');
  return `${formatTime(h.opens)} to ${formatTime(h.closes)}, ${days}`;
}

export function formatDate(isoDate: string): string {
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  }).format(new Date(`${isoDate}T12:00:00+05:30`));
}

export const telHref = (e164: string) => `tel:${e164}`;

export const titleFromSlug = (slug: string) =>
  slug
    .split('-')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');

