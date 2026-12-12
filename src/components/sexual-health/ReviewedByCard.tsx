// Review card for the foot of every sexual-health page, just above the references block.
// It states a review only for pages approved, with a date, in src/data/review-register.json.
import Link from "next/link";
import { MedicalReviewByline } from "@/components/qxl/MedicalReviewByline";
import { PRIMARY_REFERENCE } from "@/lib/sexual-health/reviewers";

export default function ReviewedByCard({ path }: { path: string }) {
  return (
    <section
      aria-labelledby="medical-review-heading"
      className="my-10 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
    >
      <h2 id="medical-review-heading" className="text-lg font-semibold text-slate-900">
        Who is responsible for this page
      </h2>
      <MedicalReviewByline path={path} fallbackReviewer="pillai" className="mt-3" />
      <p className="mt-4 text-sm text-slate-600">
        Microbiology reference: <cite>{PRIMARY_REFERENCE.name}</cite> ({PRIMARY_REFERENCE.publisher},{" "}
        {PRIMARY_REFERENCE.year}), with CDC STI guidelines and NACO national guidance.{" "}
        <Link href="/sexual-health/medical-review-panel" className="text-blue-700 underline underline-offset-2">
          How we review sexual-health content
        </Link>
      </p>
      <p className="mt-2 text-xs text-slate-500">
        This page is health information, not a diagnosis. Please discuss your results with a doctor. Sexual-health
        testing at QXL is available only for people aged 18 and above.
      </p>
    </section>
  );
}
