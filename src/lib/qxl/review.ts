/**
 * Medical review register.
 *
 * Every medical page has an assigned reviewer (data/review-register.json, edited as
 * medical-review/review-register.csv). A page shows "Medically reviewed by <doctor> on <date>"
 * only when its status is "approved" and it has a real review date. Until then it shows
 * the doctor as the page's clinical lead, with no review claim.
 */
import register from '../../data/review-register.json';
import { APPROVER_ID, doctor, type DoctorId, isDoctorId } from './doctors';

export type ReviewStatus = 'approved' | 'pending';

export interface ReviewRecord {
  department: string;
  reviewer: DoctorId;
  approver: DoctorId;
  status: ReviewStatus;
  reviewedOn: string; // YYYY-MM-DD when approved, '' when pending
}

const REGISTER = register as Record<string, ReviewRecord>;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** "/HbA1c/?x=1#y" or "https://qxldiagnostics.com/hba1c/" becomes "/hba1c". */
export function normalizePath(pathOrUrl: string): string {
  let p = pathOrUrl.trim();
  p = p.replace(/^https?:\/\/[^/]+/i, '');
  p = p.split('#')[0].split('?')[0];
  if (!p.startsWith('/')) p = `/${p}`;
  if (p.length > 1) p = p.replace(/\/+$/, '');
  return p.toLowerCase();
}

export function getReviewRecord(pathOrUrl: string): ReviewRecord | null {
  const rec = REGISTER[normalizePath(pathOrUrl)];
  if (!rec || !isDoctorId(rec.reviewer)) return null;
  return { ...rec, approver: isDoctorId(rec.approver) ? rec.approver : APPROVER_ID };
}

/** The only test for showing "Medically reviewed by" or emitting reviewedBy/lastReviewed. */
export function isMedicallyReviewed(rec: ReviewRecord | null | undefined): rec is ReviewRecord {
  return Boolean(rec && rec.status === 'approved' && ISO_DATE.test(rec.reviewedOn));
}

/** Doctor to name on a page: the assigned reviewer, or the approving doctor for pages not in the register. */
export function clinicalLead(pathOrUrl: string) {
  return doctor(getReviewRecord(pathOrUrl)?.reviewer ?? APPROVER_ID);
}

export function allReviewPaths(): string[] {
  return Object.keys(REGISTER);
}
