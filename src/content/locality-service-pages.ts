/**
 * Locality service pages with approved, query-targeted copy.
 *
 * An entry here replaces the generic hero, routine-test links and adds a "Before your
 * home visit" section on /locations/<slug>, while keeping the page's packages, cart,
 * locality navigation and footer. Areas without an entry render the generic template.
 *
 * Jayanagar: developer handoff of 18 Dec 2026, target query
 * "home sample collection in Jayanagar Bengaluru". Hours, phone, fee threshold and
 * certificate number are read from facts.json at render time, not typed here.
 */

export interface LocalityServicePage {
  title: string;
  description: string;
  h1: string;
  /** Rendered before the fee sentence. Plain text; PIN codes and hours are added by the page. */
  intro: string;
  whatsappMessage: string;
  testsHeading: string;
  testsIntro: string;
  tests: { label: string; href: string }[];
  questions: { q: string; a: string; link?: { label: string; href: string } }[];
}

export const LOCALITY_SERVICE_PAGES: Record<string, LocalityServicePage> = {
  jayanagar: {
    title: "Home Sample Collection in Jayanagar, Bengaluru | QXL Diagnostics",
    description:
      "Book a home blood test in Jayanagar, Bengaluru. Check coverage for PINs 560011, 560041 and 560069. Daily collection 6 AM–9 PM. Free collection above ₹1,000.",
    h1: "Home sample collection in Jayanagar, Bengaluru",
    intro: "Book a blood test at home in Jayanagar’s 1st to 9th Blocks.",
    whatsappMessage: "Hello QXL, I would like to check a home collection slot in Jayanagar.",
    testsHeading: "Which blood test do you need?",
    testsIntro: "Check the test details and preparation instructions before booking.",
    tests: [
      { label: "Complete blood count (CBC)", href: "/cbc-test-bangalore" },
      { label: "HbA1c test", href: "/hba1c" },
      { label: "Thyroid profile", href: "/thyroid-profile" },
      { label: "Lipid profile", href: "/lipid-profile" },
      { label: "Browse the test directory", href: "/tests" },
    ],
    questions: [
      {
        q: "Can I book a collection for my address?",
        a: "Give the booking team your block and PIN code. They can confirm whether your requested tests can be collected at home and which slots are available.",
      },
      {
        q: "Should I fast?",
        a: "Preparation depends on the tests you book. Ask for the instructions for your full order when you confirm the appointment.",
      },
      {
        q: "When will I receive my report?",
        a: "Many routine investigations have same-day digital reports. Ask for the reporting time for each test when you book, especially for specialised investigations.",
      },
      {
        q: "Which lab processes my sample?",
        a: "QXL routes samples according to the investigation and specimen requirements. The Kengeri laboratory holds NABL certificate {kengeriCertificate} under {standard} for examinations in its approved scope. Ask which facility will perform your specific test.",
        link: { label: "View QXL’s laboratory certificates and scope information", href: "/quality-accreditation" },
      },
    ],
  },
};
