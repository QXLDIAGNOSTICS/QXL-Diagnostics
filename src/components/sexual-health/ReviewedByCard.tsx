// Full review card for the foot of every sexual-health page, placed just above the
// existing "Clinical Evidence & Guideline References" block.
// Usage: <ReviewedByCard path="/sexual-health/hepatitis-c-testing" />

import Link from "next/link";
import { getReviewAssignment } from "@/lib/sexual-health/review-map";
import {
  REVIEWERS,
  APPROVER_ID,
  REVIEW_DATE,
  NEXT_REVIEW_DATE,
  PRIMARY_REFERENCE,
  formatReviewDate,
  type ReviewerId,
} from "@/lib/sexual-health/reviewers";

export default function ReviewedByCard({ path }: { path: string }) {
  const assignment = getReviewAssignment(path);
  if (!assignment) return null;

  const ids = Array.from(new Set<ReviewerId>([...assignment.reviewers, APPROVER_ID]));

  return (
    <section
      aria-labelledby="medical-review-heading"
      className="my-10 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
    >
      <h2 id="medical-review-heading" className="text-lg font-semibold text-slate-900">
        Medical review and approval
      </h2>
      <p className="mt-1 text-sm text-slate-600">
        Reviewed and approved on <time dateTime={REVIEW_DATE}>{formatReviewDate()}</time>. Next review due{" "}
        <time dateTime={NEXT_REVIEW_DATE}>{formatReviewDate(NEXT_REVIEW_DATE)}</time>.
      </p>

      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {ids.map((id) => {
          const r = REVIEWERS[id];
          const label = id === APPROVER_ID ? "Approved by" : "Reviewed by";
          return (
            <li key={id} className="rounded-xl bg-slate-50 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">{label}</p>
              <p className="mt-1 font-semibold text-slate-900">
                <Link href={r.profilePath} className="hover:underline">
                  {r.name}
                </Link>
              </p>
              <p className="text-sm text-slate-700">{r.qualification}</p>
              <p className="text-sm text-slate-600">{r.role}</p>
            </li>
          );
        })}
      </ul>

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
