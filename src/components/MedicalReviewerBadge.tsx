import { MedicalReviewByline } from '@/components/qxl/MedicalReviewByline';
import { DOCTORS, type DoctorId } from '@/lib/qxl/doctors';

interface Props {
  doctorName?: string;
  doctorSlug?: string;
  qualifications?: string;
  /** Page path used to look up the review register. */
  path: string;
}

/**
 * Shows "Medically reviewed by …" only when src/data/review-register.json holds an approved, dated
 * sign-off for this page; otherwise names the page's clinical lead and claims no review.
 */
export default function MedicalReviewerBadge({ doctorName, doctorSlug, path }: Props) {
  const match = (Object.keys(DOCTORS) as DoctorId[]).find(
    (id) => DOCTORS[id].name === doctorName || (doctorSlug && DOCTORS[id].path === `/${doctorSlug.replace(/^\//, '')}`),
  );
  return <MedicalReviewByline path={path} fallbackReviewer={match ?? 'muruda'} />;
}
