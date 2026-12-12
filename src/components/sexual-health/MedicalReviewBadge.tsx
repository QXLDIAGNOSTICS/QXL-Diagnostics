import { MedicalReviewByline } from "@/components/qxl/MedicalReviewByline";

/** Review line at the top of a sexual-health page; driven by src/data/review-register.json. */
export default function MedicalReviewBadge({ path }: { path: string }) {
  return <MedicalReviewByline path={path} fallbackReviewer="pillai" />;
}
