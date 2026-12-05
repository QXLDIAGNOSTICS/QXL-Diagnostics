import { LABS, type LabId } from '@/lib/qxl-facts';

export const googleReviewUrl = (placeId: string) =>
  `https://search.google.com/local/writereview?placeid=${encodeURIComponent(placeId)}`;

export const REVIEW_LINKS = Object.fromEntries(
  LABS.map((lab) => [lab.id, googleReviewUrl(lab.googlePlaceId)])
) as Record<LabId, string>;

