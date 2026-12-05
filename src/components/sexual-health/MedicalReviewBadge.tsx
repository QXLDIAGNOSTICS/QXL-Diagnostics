// REPLACES the "Doctor review in progress" and "Not yet clinically signed off" badges
// that currently appear on every sexual-health page.
// Usage (server component): <MedicalReviewBadge path="/sexual-health/syphilis-rpr-tpha-testing" />

import Link from "next/link";
import { getReviewAssignment } from "@/lib/sexual-health/review-map";
import { REVIEWERS, APPROVER_ID, REVIEW_DATE, formatReviewDate } from "@/lib/sexual-health/reviewers";

export default function MedicalReviewBadge({ path }: { path: string }) {
  const assignment = getReviewAssignment(path);
  if (!assignment) return null;

  const primary = REVIEWERS[assignment.reviewers[0]];
  const approver = REVIEWERS[APPROVER_ID];
  const isApproverPrimary = primary.id === approver.id;

  return (
    <div
      className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900"
      aria-label="Medical review status"
    >
      <span className="inline-flex items-center gap-1 font-semibold">
        <svg aria-hidden="true" viewBox="0 0 20 20" width="16" height="16" className="h-4 w-4 fill-current">
          <path d="M10 1.5l7 3v5.2c0 4.3-3 7.7-7 8.8-4-1.1-7-4.5-7-8.8V4.5l7-3zm-1 11.1l5.3-5.3-1.1-1.1L9 10.4 6.8 8.2 5.7 9.3 9 12.6z" />
        </svg>
        Medically reviewed
      </span>{" "}
      <span>
        by{" "}
        <Link href={primary.profilePath} className="font-medium underline underline-offset-2">
          {primary.name}
        </Link>
        , {primary.qualification}
      </span>{" "}
      {!isApproverPrimary && (
        <span>
          · Approved by{" "}
          <Link href={approver.profilePath} className="font-medium underline underline-offset-2">
            {approver.name}
          </Link>
        </span>
      )}{" "}
      <span>
        · <time dateTime={REVIEW_DATE}>{formatReviewDate()}</time>
      </span>
    </div>
  );
}
