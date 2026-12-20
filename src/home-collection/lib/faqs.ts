/**
 * FAQ blocks. Each question is phrased the way people type it into Google or
 * ask ChatGPT / Gemini / Perplexity (see research/03-ai-chat-questions.md).
 * Answers lead with the direct answer in the first sentence - that sentence is
 * what AI assistants and Google's featured snippets lift.
 *
 * Every FAQ list here is rendered visibly on the page AND emitted as FAQPage
 * JSON-LD from the same array, so the two can never disagree.
 */
import { SITE, LAB_BY_ID } from '../data/site';
import type { Locality, Zone } from '../data/localities';
import type { LabTest } from '../data/tests';
import { inr, priceText, collectionFeeText, tatText, reportsByText } from './format';

export type Faq = { q: string; a: string };

const hc = SITE.homeCollection;
const nabl = SITE.labs.map((l) => `${l.area} (${l.nabl})`).join(' and ');

/** Questions every page shares (city hub shows all; others show a subset). */
export function coreFaqs(place = 'Bangalore'): Faq[] {
  return [
    {
      q: `What time does home sample collection start in ${place}?`,
      a: `QXL home collection runs ${hc.label}, starting at ${hc.earliestSlot}. Early-morning slots from 6 AM are meant for fasting tests, so you can give the sample before breakfast and before leaving for work.`,
    },
    {
      q: `Is home sample collection free?`,
      a: collectionFeeText(),
    },
    {
      q: `Is QXL Diagnostics NABL accredited?`,
      a: `Yes. QXL's labs are ${SITE.accreditation}: ${nabl}. You can check the certificate numbers on the NABL website.`,
    },
    {
      q: `How will I get my report?`,
      a: `Reports are sent by ${reportsByText()}. ${tatText()}.`,
    },
    {
      q: `Do I need a doctor's prescription for a blood test at home?`,
      a: `Not for most routine tests such as CBC, sugar, thyroid, cholesterol, liver, kidney and vitamin tests. A few tests need a doctor's request or a signed consent form, and we tell you at booking if yours does.`,
    },
  ];
}

export function prepFaqs(): Faq[] {
  return [
    {
      q: 'How many hours should I fast before a blood test at home?',
      a: 'For fasting sugar, a lipid profile or a full body checkup, fast 8 to 12 hours (10 to 12 hours for cholesterol and full body packages). Plain water is allowed and encouraged. Tests such as CBC, HbA1c, thyroid, vitamin D and CRP need no fasting. The easiest plan is to eat dinner by 9 PM and book a 6 AM to 8 AM slot.',
    },
    {
      q: 'Can I drink water or tea before a fasting blood test?',
      a: 'Plain water, yes - it makes the blood draw easier. Tea, coffee (even without sugar), juice, milk, chewing gum and smoking should wait until after the sample.',
    },
    {
      q: 'Should I take my regular medicines before the test?',
      a: 'Usually yes, with water. Two exceptions: thyroid tablets (give the sample first, unless your doctor says otherwise) and diabetes tablets or insulin on a fasting morning (ask your doctor how to time them, so your sugar does not drop). Always tell the phlebotomist what you take.',
    },
    {
      q: 'How do I prepare for the phlebotomist visit at home?',
      a: 'Wear a loose or short-sleeved top, keep a chair near a table with good light, keep your ID and doctor\'s note (if any) ready, and drink water. For urine tests, keep the first morning urine for the sterile container the phlebotomist brings.',
    },
    {
      q: 'Is a home-collected sample as accurate as one given at the lab?',
      a: 'Yes, when it is collected and transported correctly. The phlebotomist uses the same sealed tubes as the lab, labels them in front of you, and the samples are tested on the same analysers as walk-in samples. NABL accreditation audits this collection and transport process.',
    },
    {
      q: 'Which lab test is best for checking overall health?',
      a: 'No single test covers everything. A basic yearly check for adults is CBC, fasting sugar and HbA1c, lipid profile, liver and kidney function, TSH and urine routine; add vitamin D and B12 if you get little sun or eat vegetarian. A full body checkup package bundles these at one price.',
    },
  ];
}

export function chooseLabFaq(place = 'Bangalore'): Faq {
  return {
    q: `Which is the best lab for a blood test at home in ${place}?`,
    a: `Check four things: a NABL certificate number you can verify, whether the company runs its own lab or only books for other labs, the earliest collection slot (for fasting tests), and how reports reach you. QXL Diagnostics runs its own NABL-accredited labs at Kengeri and Yelahanka, collects at home ${hc.label}, and sends reports by ${reportsByText()}.`,
  };
}

export function localityFaqs(loc: Locality, zone: Zone, neighbours: Locality[]): Faq[] {
  const lab = LAB_BY_ID[zone.nearestLab];
  const near = neighbours.slice(0, 4).map((n) => n.name).join(', ');
  return [
    {
      q: `Can I get a blood test at home in ${loc.name} tomorrow morning?`,
      a: `Yes. Book online or on WhatsApp and pick a slot from ${hc.earliestSlot}. A QXL phlebotomist comes to your home in ${loc.name} and nearby ${near} at the time you choose, ${hc.days.toLowerCase()}.`,
    },
    {
      q: `What are the home collection timings in ${loc.name}?`,
      a: `${hc.label}. For fasting tests, choose 6 AM to 8 AM.`,
    },
    {
      q: `Where are samples from ${loc.name} tested?`,
      a: `At QXL's own NABL-accredited laboratory. The nearest QXL lab to ${loc.name} is ${lab.name} (NABL ${lab.nabl}), for walk-ins it is ${lab.walkIn}.`,
    },
    {
      q: `Is there a home collection charge in ${loc.name}?`,
      a: collectionFeeText(),
    },
    chooseLabFaq(loc.name),
  ];
}

export function testFaqs(t: LabTest, place: string): Faq[] {
  const price = t.price != null ? `The ${t.name} costs ${inr(t.price)} at QXL Diagnostics` : `The ${t.name} price is shown when you book`;
  return [
    {
      q: `What is the ${t.searchName} price in ${place}?`,
      a: `${price}, with home sample collection in ${place} from ${hc.earliestSlot} to 9 PM. ${collectionFeeText()}`,
    },
    {
      q: `Do I need to fast for the ${t.searchName}?`,
      a: `${t.fasting}.`,
    },
    {
      q: `Can the ${t.searchName} be done at home in ${place}?`,
      a: `Yes. A trained phlebotomist collects the sample (${t.sample.toLowerCase()}) at your home in ${place}, ${hc.label}, and it is tested at QXL's NABL-accredited lab.`,
    },
    {
      q: `When will I get my ${t.searchName} report?`,
      a: `${tatText(t)}. Reports are sent by ${reportsByText()}.`,
    },
    {
      q: `What does the ${t.searchName} check?`,
      a: t.checks,
    },
  ];
}

export function packageFaqs(t: LabTest, place: string): Faq[] {
  const inc = t.includes && t.includes.length ? `It includes ${t.includes.join(', ')}.` : 'The full test list is shown on the package page.';
  return [
    ...testFaqs(t, place).slice(0, 4),
    {
      q: `What is included in the ${t.searchName}?`,
      a: `${t.checks} ${inc}${t.parameters ? ` ${t.parameters} parameters in all.` : ''}`,
    },
    {
      q: `Is a ${t.searchName} worth it?`,
      a: `If you have not had routine tests in the last year, a package is usually cheaper than booking the same tests one by one, and needs one sample visit. If your doctor has asked for specific tests, book just those.`,
    },
  ];
}

export { priceText };
