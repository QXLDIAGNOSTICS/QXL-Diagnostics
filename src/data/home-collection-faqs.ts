// content/home-collection-faqs.ts — FAQ block for /home-blood-collection-bangalore
// (audit: page has no FAQ). Render on the page AND pass to faqSchema().
// Items marked CONFIRM depend on current policy — check before publishing.

import { ORG, HOME_COLLECTION, formatHours } from '@/lib/qxl-facts';
import { homeCollectionAreas } from '@/lib/locationsData';

export const HOME_COLLECTION_FAQS = [
  {
    q: 'Is home blood sample collection free in Bangalore?',
    a: 'Yes. QXL Diagnostics collects samples at home free of charge across Bengaluru. You pay only for the tests you book.',
  },
  {
    q: 'What time can the phlebotomist come?',
    a: `Home collection runs ${formatHours(HOME_COLLECTION.hours)}. For fasting tests such as glucose, lipid profile or HbA1c with fasting sugar, book an early-morning slot.`,
  },
  {
    q: 'Which areas of Bengaluru do you cover?',
    a: `We cover ${homeCollectionAreas.length}+ areas across Bengaluru, including Kengeri, RR Nagar, Jayanagar, JP Nagar, Koramangala, HSR Layout, Indiranagar, Whitefield, Hebbal and Yelahanka. See the full list on our locations page.`,
  },
  {
    q: 'Do I need to fast before a home blood test?',
    a: 'Only for some tests. Fasting glucose and lipid profile usually need 8–12 hours without food (water is fine). Most other tests, including CBC, thyroid and vitamin levels, do not need fasting. We confirm preparation when you book.',
  },
  {
    q: 'How is my sample kept safe on the way to the lab?',
    a: 'Samples are labelled at your doorstep and carried in a temperature-controlled cold-chain box to our NABL-accredited laboratory in Kengeri or Yelahanka.',
  },
  {
    q: 'When will I get my report?',
    a: 'For routine tests: same day (test-specific turnaround times apply). Specialised tests take longer; the expected time is shown on each test page. Reports are sent on WhatsApp and email.',
  },
  {
    q: 'How do I book?',
    a: `Book online, upload your prescription, or call or WhatsApp ${ORG.phoneDisplay}.`,
  },
];
