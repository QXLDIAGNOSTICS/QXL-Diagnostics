/**
 * QXL Diagnostics: one source of truth for name, address, phone, hours and NABL details.
 * Every page, schema block, llms.txt and listing should read from data/facts.json.
 * Change a fact in that file once and it changes everywhere.
 */
import raw from '../../data/facts.json';

export interface OpeningHours {
  days: string; // "Mo-Su"
  opens: string; // "06:30"
  closes: string; // "20:00"
}

export interface NablCertificate {
  certificate: string;
  replaces: string | null;
  standard: string;
  field: string;
  issued: string; // YYYY-MM-DD
  validUntil: string; // YYYY-MM-DD
}

export interface Lab {
  id: string;
  name: string;
  shortName: string;
  /** Business name for schema/listings (no certificate suffix). Falls back to name. */
  displayName?: string;
  /** Street address as on the footer, llms.txt and Google Business Profile. Falls back to streetAddress (certificate wording). */
  businessStreetAddress?: string;
  path: string;
  streetAddress: string;
  locality: string;
  region: string;
  postalCode: string;
  country: string;
  geo: { lat: number; lng: number; confirm?: boolean } | null;
  walkIn: OpeningHours;
  labProcessing247: boolean;
  googleBusinessProfileUrl: string;
  nabl: NablCertificate;
}

export interface CollectionCentre {
  id: string;
  host: string;
  area: string;
  postalCode: string;
  areaPath: string;
}

export interface CollectionSlot {
  id: string;
  label: string;
  urgent?: boolean;
}

export interface Facts {
  asOf: string;
  origin: string;
  brand: {
    name: string;
    alternateNames: string[];
    legalName: string;
    cin: string;
    launched: string;
    description: string;
    logoUrl: string;
    defaultImageUrl: string;
  };
  contact: { phoneDisplay: string; phoneE164: string; whatsappE164: string; email: string };
  sameAs: string[];
  labs: Lab[];
  collectionCentres: CollectionCentre[];
  collectionCentreHours: OpeningHours;
  homeCollectionHubs: { id: string; name: string; coverage: string[] }[];
  /** fee is the charge when collection is free; freeAboveInr is the order value it must exceed. */
  /** chargeInr: the collection charge on orders of freeAboveInr or less (as applied at checkout). */
  homeCollection: OpeningHours & { fee: number; freeAboveInr?: number; chargeInr?: number; freeCondition: string; slots: CollectionSlot[] };
  hivTestingPolicy: {
    minimumAge: number;
    writtenConsent: boolean;
    preTestCounselling: string;
    postTestCounselling: string;
    bookingInOwnName: boolean;
    naatPcrTurnaroundDays: string;
  };
  accreditationBody: { name: string; url: string };
}

export const facts = raw as Facts;
export const ORIGIN = facts.origin.replace(/\/$/, '');

/** True when a value is still a placeholder that someone must fill in. */
export function isPlaceholder(value: string | null | undefined): boolean {
  return !value || value.includes('REPLACE');
}

export function absoluteUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  const clean = path.startsWith('/') ? path : `/${path}`;
  return clean === '/' ? `${ORIGIN}/` : `${ORIGIN}${clean}`;
}

export function labById(id: string): Lab {
  const lab = facts.labs.find((l) => l.id === id);
  if (!lab) throw new Error(`Unknown lab id: ${id}`);
  return lab;
}

/** The partner collection centre hosted in a locality, by its page path ("/locations/nayandahalli"). */
export function collectionCentreForPath(path: string): CollectionCentre | undefined {
  return facts.collectionCentres.find((c) => c.areaPath === path);
}

/** "3rd Floor, SLN Complex, Mysore Road, Kengeri, Bengaluru, Karnataka 560060" */
export function formatAddress(lab: Pick<Lab, 'streetAddress' | 'locality' | 'region' | 'postalCode'>): string {
  return `${lab.streetAddress}, ${lab.locality}, ${lab.region} ${lab.postalCode}`;
}

/** "7:00 AM to 9:00 PM, every day" */
export function formatHours(h: OpeningHours): string {
  const fmt = (t: string) => {
    const [hh, mm] = t.split(':').map(Number);
    const suffix = hh >= 12 ? 'PM' : 'AM';
    const h12 = hh % 12 === 0 ? 12 : hh % 12;
    return `${h12}:${String(mm).padStart(2, '0')} ${suffix}`;
  };
  const days = h.days === 'Mo-Su' ? 'every day' : h.days;
  return `${fmt(h.opens)} to ${fmt(h.closes)}, ${days}`;
}

export function whatsappUrl(message?: string): string {
  const base = `https://wa.me/${facts.contact.whatsappE164}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

export function telUrl(): string {
  return `tel:${facts.contact.phoneE164}`;
}
