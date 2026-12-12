/**
 * Replaces every "Doctor review in progress" / "Not yet clinically signed off" banner.
 *
 * Approved page (signed off, with a date):
 *   Medically reviewed by Dr. Ajitha Pillai, MD (Microbiology), Senior Consultant Microbiologist
 *   Reviewed 4 Dec 2026 · Approved by Dr. Shantakumar Muruda
 * Page still waiting for sign-off:
 *   Clinical lead: Dr. Ajitha Pillai, MD (Microbiology), Senior Consultant Microbiologist
 *
 * The byline switches to "Medically reviewed by" automatically when the page is marked
 * approved with a date in data/review-register.json. It never claims a review that has not happened.
 */
import { APPROVER_ID, doctor, type DoctorId } from '../../lib/qxl/doctors';
import { getReviewRecord, isMedicallyReviewed, type ReviewRecord } from '../../lib/qxl/review';

const TEXT = {
  en: {
    reviewedBy: 'Medically reviewed by',
    reviewed: 'Reviewed',
    approvedBy: 'Approved by',
    clinicalLead: 'Clinical lead:',
    aria: 'Medical review',
  },
  kn: {
    reviewedBy: 'ವೈದ್ಯಕೀಯ ಪರಿಶೀಲನೆ:',
    reviewed: 'ಪರಿಶೀಲಿಸಿದ ದಿನಾಂಕ',
    approvedBy: 'ಅನುಮೋದನೆ:',
    clinicalLead: 'ಕ್ಲಿನಿಕಲ್ ಮುಖ್ಯಸ್ಥರು:',
    aria: 'ವೈದ್ಯಕೀಯ ಪರಿಶೀಲನೆ',
  },
} as const;

function formatDate(iso: string, locale: 'en' | 'kn'): string {
  const d = new Date(`${iso}T00:00:00+05:30`);
  return new Intl.DateTimeFormat(locale === 'kn' ? 'kn-IN' : 'en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  }).format(d);
}

export interface MedicalReviewBylineProps {
  /** The page path, e.g. "/hba1c". */
  path: string;
  locale?: 'en' | 'kn';
  /** For a new page not yet in the register: the doctor who will review it. */
  fallbackReviewer?: DoctorId;
  className?: string;
}

export function MedicalReviewByline({ path, locale = 'en', fallbackReviewer, className }: MedicalReviewBylineProps) {
  let rec: ReviewRecord | null = getReviewRecord(path);
  if (!rec && fallbackReviewer) {
    rec = { department: '', reviewer: fallbackReviewer, approver: APPROVER_ID, status: 'pending', reviewedOn: '' };
  }
  if (!rec) return null;

  const t = TEXT[locale];
  const reviewer = doctor(rec.reviewer);
  const approver = doctor(rec.approver);
  const cls = ['qxl-review', className].filter(Boolean).join(' ');

  if (isMedicallyReviewed(rec)) {
    return (
      <aside className={`${cls} qxl-review--approved`} aria-label={t.aria}>
        <p className="qxl-review__who">
          {t.reviewedBy} <a href={reviewer.path}>{reviewer.name}</a>, {reviewer.credentials}, {reviewer.role}
        </p>
        <p className="qxl-review__when">
          {t.reviewed} <time dateTime={rec.reviewedOn}>{formatDate(rec.reviewedOn, locale)}</time>
          {approver.id !== reviewer.id ? (
            <>
              {' · '}
              {t.approvedBy} <a href={approver.path}>{approver.name}</a>
            </>
          ) : null}
        </p>
      </aside>
    );
  }

  return (
    <aside className={`${cls} qxl-review--lead`} aria-label={t.aria}>
      <p className="qxl-review__who">
        {t.clinicalLead} <a href={reviewer.path}>{reviewer.name}</a>, {reviewer.credentials}, {reviewer.role}
      </p>
    </aside>
  );
}
