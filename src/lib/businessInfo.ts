// Centralized NAP (Name / Address / Phone) and business facts.
//
// SEO/Local-SEO requires the exact same name, address, and phone number
// everywhere the business is mentioned (site footer, header, structured
// data, Google Business Profile, directory listings, etc.). Import these
// constants instead of hardcoding phone/address strings in components.
//
// Contact info (phone, WhatsApp) is now admin-configurable via the backend
// SiteSettings API. These functions fetch from the CMS store which is
// synchronized with the backend.

import { cmsStore } from './cmsStore';
import { MAIN_LAB_ACCREDITATION } from './accreditationMaster';
import { facts, formatAddress, labById } from './qxl/facts';

// Address, hours and phone come from src/data/facts.json (one source of truth).
const KENGERI = labById('kengeri');
const YELAHANKA = labById('yelahanka');
const clock = (t: string) => {
  const [h, m] = t.split(':').map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
};
const span = (h: { opens: string; closes: string }) => `${clock(h.opens)} – ${clock(h.closes)} (Mon–Sun)`;

export const BUSINESS_NAME = "QXL Diagnostics";
export const BUSINESS_LEGAL_NAME = "QXL Diagnostics Super Speciality Lab";
export const BUSINESS_PARENT_COMPANY = facts.brand.legalName;

export const SITE_URL = "https://qxldiagnostics.com";

/** Absolute URL for structured data / Open Graph: site-relative paths
 * ("/images/x.jpg") get the site origin; full URLs (e.g. Cloudinary) are
 * returned as-is. */
export const absoluteImageUrl = (url: string): string =>
  /^https?:\/\//i.test(url) ? url : `${SITE_URL}${url.startsWith("/") ? "" : "/"}${url}`;

// Contact info — dynamically fetched from admin settings (SiteSettings API)
export const getPhoneDisplay = (): string => {
  const settings = cmsStore.getSettings();
  return settings?.phone_display || "+91 9964 639 639";
};

export const getPhoneE164 = (): string => {
  const settings = cmsStore.getSettings();
  return settings?.phone_e164 || "+919964639639";
};

export const getWhatsAppNumber = (): string => {
  const settings = cmsStore.getSettings();
  return settings?.whatsapp_number || "919964639639";
};

export const getWhatsAppLink = (): string => {
  return `https://wa.me/${getWhatsAppNumber()}`;
};

// Fallback constants for static contexts (structured data, pre-render)
export const PHONE_DISPLAY = "+91 9964 639 639";
export const PHONE_E164 = "+919964639639";
export const WHATSAPP_NUMBER = "919964639639";
export const WHATSAPP_LINK = `https://wa.me/${WHATSAPP_NUMBER}`;

export const EMAIL = "info@qxldiagnostics.com";

import { NABL_CERTIFICATE as CONFIG_NABL_CERT, ISO_STANDARD as CONFIG_ISO, NABL_ACCREDITATION_TEXT as CONFIG_TEXT } from '@/config/accreditation';

export const NABL_CERTIFICATE = CONFIG_NABL_CERT; // NABL Certificate NABLM1126KA10694
export const NABL_ACCREDITATION_TEXT = CONFIG_TEXT;
export const ISO_STANDARD = CONFIG_ISO;

/** Centralized Business Hours specification to differentiate physical walk-ins vs lab processing vs home collection vs support */
export const BUSINESS_HOURS = {
  walkInHours: {
    kengeri: {
      display: `Walk-in: ${span(KENGERI.walkIn)} | 24×7 Emergency & Central Lab Processing`,
      opens: KENGERI.walkIn.opens,
      closes: KENGERI.walkIn.closes,
      days: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
    },
    yelahanka: {
      display: `Walk-in: ${span(YELAHANKA.walkIn)}`,
      opens: YELAHANKA.walkIn.opens,
      closes: YELAHANKA.walkIn.closes,
      days: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
    },
  },
  labProcessingHours: {
    display: "24×7 Central NABL Laboratory Sample Processing",
    hours: "24x7",
  },
  homeCollectionHours: {
    display: `Doorstep Visits: ${span(facts.homeCollection)}`,
    opens: facts.homeCollection.opens,
    closes: facts.homeCollection.closes,
    days: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
  },
  supportHours: {
    display: "24×7 Online Booking & Phone Support (+91 9964 639 639)",
    hours: "24x7",
  },

  // Legacy mappings for backwards compatibility
  kengeri: {
    display: `Walk-in: ${span(KENGERI.walkIn)} | 24×7 Emergency & Central Lab Processing`,
    opens: KENGERI.walkIn.opens,
    closes: KENGERI.walkIn.closes,
    sunOpens: KENGERI.walkIn.opens,
    sunCloses: KENGERI.walkIn.closes,
  },
  yelahanka: {
    display: `Walk-in: ${span(YELAHANKA.walkIn)}`,
    opens: YELAHANKA.walkIn.opens,
    closes: YELAHANKA.walkIn.closes,
    sunOpens: YELAHANKA.walkIn.opens,
    sunCloses: YELAHANKA.walkIn.closes,
  },
  phone_support: {
    display: "24×7 Online Booking & Phone Support (+91 9964 639 639)",
    hours: "24x7",
  },
  home_collection: {
    display: `Doorstep Visits: ${span(facts.homeCollection)}`,
    opens: facts.homeCollection.opens,
    closes: facts.homeCollection.closes,
  },
  lab_processing: {
    display: "24×7 Central NABL Laboratory Sample Processing",
    hours: "24x7",
  }
};

export interface BusinessLocation {
  slug: string;
  name: string;
  shortName: string;
  streetAddress: string;
  addressLocality: string;
  addressRegion: string;
  postalCode: string;
  addressCountry: string;
  /** Single-line formatted address for display. */
  displayAddress: string;
  phone: string;
  lat: number;
  lng: number;
  isNabl: boolean;
  hours: string;
  googleMapsUrl: string;
}

export const LOCATIONS: BusinessLocation[] = [
  {
    slug: "kengeri-main-lab",
    name: "QXL Diagnostics — Kengeri Main Lab",
    shortName: "Kengeri Main Lab",
    streetAddress: KENGERI.streetAddress,
    addressLocality: "Bengaluru",
    addressRegion: "Karnataka",
    postalCode: "560060",
    addressCountry: "IN",
    displayAddress: formatAddress(KENGERI),
    phone: PHONE_DISPLAY,
    lat: 12.9113827,
    lng: 77.4850301,
    isNabl: true,
    hours: `Walk-in: ${span(KENGERI.walkIn)} | 24×7 Emergency & Lab Processing`,
    googleMapsUrl: "https://www.google.com/maps/search/?api=1&query=QXL+Diagnostics+Kengeri+Bengaluru",
  },
  {
    slug: "yelahanka-north-hub",
    name: "QXL Diagnostics — Yelahanka North Hub",
    shortName: "Yelahanka North Hub",
    streetAddress: YELAHANKA.streetAddress,
    addressLocality: "Bengaluru",
    addressRegion: "Karnataka",
    postalCode: "560064",
    addressCountry: "IN",
    displayAddress: formatAddress(YELAHANKA),
    phone: PHONE_DISPLAY,
    lat: 13.1007,
    lng: 77.5963,
    isNabl: true,
    hours: `Walk-in: ${span(YELAHANKA.walkIn)}`,
    googleMapsUrl: YELAHANKA.googleBusinessProfileUrl,
  },
];

export const SOCIAL_LINKS = {
  facebook: "https://www.facebook.com/qxldiagnostics",
  linkedin: "https://www.linkedin.com/company/qxl-diagnostics",
  instagram: "https://www.instagram.com/qxldiagnostics",
};

/**
 * Authoritative Accreditation Master
 * Backed by verified official NABL public record (NABLM1126KA10694).
 */
export const ACCREDITATION_MASTER = {
  certificateNumber: NABL_CERTIFICATE, // NABLM1126KA10694
  isoStandard: ISO_STANDARD, // ISO 15189:2022
  discipline: "Medical Testing (Clinical Biochemistry, Clinical Pathology, Haematology, Microbiology)",
  accreditedLegalEntity: `${BUSINESS_NAME} (${BUSINESS_PARENT_COMPANY})`,
  accreditedFacility: "3rd Floor, SLN Complex, Mysore Road, Kengeri, Bengaluru 560060",
  // Synced with src/lib/accreditationMaster.ts (certificate issued 23 Nov 2026 in lieu of MC-6849).
  issueDate: MAIN_LAB_ACCREDITATION.issue_date,
  validityThrough: MAIN_LAB_ACCREDITATION.valid_until,
  status: "Active / Continuing under ISO 15189:2022 standard",
  issuingBodyName: "National Accreditation Board for Testing and Calibration Laboratories (NABL)",
  issuingBodyUrl: "https://nabl-india.org/",
  officialVerificationUrl: "https://nablwp.qci.org.in/Form11/CertificateNew?id=104100&u=9Hi+XB5yQjvylM5cpTB3EA%3D%3D",
};

