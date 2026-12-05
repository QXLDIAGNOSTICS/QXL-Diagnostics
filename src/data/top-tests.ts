export type TopTest = {
  slug: string;
  name: string;
  alternateNames: string[];
  testPagePath: string;
  catalogueName: string;
  whatItChecks: string;
  usedToDiagnose: string[];
  price: number | null;
  reportTime: string | null;
  sampleType: string | null;
  preparation: string | null;
  homeCollection: boolean;
  updatedAt: string;
};

export const TOP_TESTS: TopTest[] = [
  {
    slug: 'hba1c-test',
    name: 'HbA1c test',
    alternateNames: ['Glycated haemoglobin', 'Glycosylated haemoglobin', 'A1c test'],
    testPagePath: '/hba1c-test-bangalore',
    catalogueName: 'HbA1c',
    whatItChecks:
      'Shows your average blood sugar over the past two to three months; used to diagnose and monitor diabetes.',
    usedToDiagnose: ['Diabetes mellitus', 'Prediabetes'],
    price: 380,
    reportTime: '6 hours (same day)',
    sampleType: 'EDTA whole blood (2 mL)',
    preparation: 'No fasting required',
    homeCollection: true,
    updatedAt: '2026-12-03',
  },
  {
    slug: 'cbc-test',
    name: 'CBC test (complete blood count)',
    alternateNames: ['Complete blood count', 'Haemogram'],
    testPagePath: '/cbc-test-bangalore',
    catalogueName: 'Complete Blood Count (CBC)',
    whatItChecks:
      'Counts red cells, white cells and platelets and measures haemoglobin, to check for anaemia, infection and other blood disorders.',
    usedToDiagnose: ['Anaemia', 'Infection'],
    price: 250,
    reportTime: null,
    sampleType: null,
    preparation: null,
    homeCollection: true,
    updatedAt: '2026-12-03',
  },
  {
    slug: 'thyroid-profile-test',
    name: 'Thyroid profile test (T3, T4, TSH)',
    alternateNames: ['Thyroid function test', 'TFT', 'T3 T4 TSH'],
    testPagePath: '/thyroid-test',
    catalogueName: 'Thyroid Profile Total',
    whatItChecks: 'Measures T3, T4 and TSH to check how well the thyroid gland is working.',
    usedToDiagnose: ['Hypothyroidism', 'Hyperthyroidism'],
    price: 350,
    reportTime: null,
    sampleType: null,
    preparation: null,
    homeCollection: true,
    updatedAt: '2026-12-03',
  },
];

export function isPublishable(t: TopTest): boolean {
  return t.price != null && !!t.reportTime && !!t.sampleType && !!t.preparation;
}

