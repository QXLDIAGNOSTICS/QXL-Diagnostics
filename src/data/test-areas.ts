import type { LabId } from '@/lib/qxl-facts';

export type TestArea = {
  slug: string;
  name: string;
  nearestLab: LabId;
  nearbyAreaSlugs: string[];
  updatedAt: string;
};

export const TEST_AREAS: TestArea[] = [
  {
    slug: 'kengeri',
    name: 'Kengeri',
    nearestLab: 'kengeri',
    nearbyAreaSlugs: ['rajarajeshwari-nagar', 'nagarabhavi', 'mysore-road', 'uttarahalli', 'kumbalgodu', 'nayandahalli'],
    updatedAt: '2026-12-03',
  },
  {
    slug: 'yelahanka',
    name: 'Yelahanka',
    nearestLab: 'yelahanka',
    nearbyAreaSlugs: ['yelahanka-old-town', 'vidyaranyapura', 'sahakara-nagar', 'jalahalli', 'hebbal', 'devanahalli'],
    updatedAt: '2026-12-03',
  },
];

