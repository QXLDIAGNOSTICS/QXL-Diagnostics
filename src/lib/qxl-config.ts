/**
 * QXL Diagnostics — Central Site & Entity Configuration
 * Single Source of Truth for Legal Entity, Physical Labs, and Contact Details
 * 
 * Enforces unified brand NAP (Name, Address, Phone) across pages, schemas, and components.
 */

export const qxl = {
  brand: {
    name: "QXL Diagnostics",
    legalName: "Qualitify Healthtech Private Limited",
    tagline: "Doctor-Led Diagnostic Laboratory in Bengaluru",
    phoneDisplay: "+91 9964 639 639",
    phone: "+919964639639",
    whatsapp: "919964639639",
    email: "info@qxldiagnostics.com",
    website: "https://qxldiagnostics.com"
  },
  primaryLab: {
    id: "kengeri-main-lab",
    name: "QXL Diagnostics — Kengeri Main Laboratory",
    address1: "3rd Floor, SLN Complex, Mysore Road, Kengeri",
    city: "Bengaluru",
    state: "Karnataka",
    postalCode: "560060",
    country: "IN",
    walkInHours: "7:00 AM – 9:00 PM",
    laboratoryProcessing: "24×7",
    url: "/locations/kengeri-main-lab"
  },
  northHub: {
    id: "yelahanka-north-hub",
    name: "QXL Diagnostics — Yelahanka North Hub",
    address1: "North City Specialities L Square, R D, BB Rd, opposite RMZ Galleria Mall, Ambedkar Colony, Yelahanka",
    city: "Bengaluru",
    state: "Karnataka",
    postalCode: "560064",
    country: "IN",
    walkInHours: "7:00 AM – 9:00 PM",
    url: "/locations/yelahanka-north-hub"
  },
  homeCollection: {
    start: "06:00",
    end: "21:00",
    url: "/home-blood-collection-bangalore"
  }
} as const;

export default qxl;

