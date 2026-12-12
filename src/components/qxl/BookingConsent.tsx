'use client';
/**
 * Consent checkboxes for the booking form (DPDP Act notice and consent, plus HIV/STI steps).
 *
 * Usage:
 *   const req = sexualHealthRequirements(cartPaths);
 *   <BookingConsent adultOnly={req.adultOnly} hivConsent={req.hivConsent} onChange={setConsent} />
 *   Disable submit until consent.valid is true, and send consent.record with the booking
 *   so the server can store who agreed to what, and when.
 */
import { useCallback, useEffect, useId, useState, type ChangeEvent } from 'react';

/** Bump this when the Privacy Policy or Terms change, so stored consents can be matched to a version. */
export const CONSENT_VERSION = '2026-12-11';

export interface ConsentRecord {
  version: string;
  acceptedAt: string;
  items: string[];
}

export interface ConsentState {
  valid: boolean;
  record: ConsentRecord | null;
}

interface Checks {
  terms: boolean;
  adult: boolean;
  hiv: boolean;
}

export interface BookingConsentProps {
  adultOnly?: boolean;
  hivConsent?: boolean;
  onChange: (state: ConsentState) => void;
  privacyHref?: string;
  termsHref?: string;
}

export function BookingConsent({
  adultOnly = false,
  hivConsent = false,
  onChange,
  privacyHref = '/privacy-policy',
  termsHref = '/terms',
}: BookingConsentProps) {
  const id = useId();
  const [checks, setChecks] = useState<Checks>({ terms: false, adult: false, hiv: false });

  const emit = useCallback(
    (c: Checks) => {
      const valid = c.terms && (!adultOnly || c.adult) && (!hivConsent || c.hiv);
      const items = ['terms_privacy_health_data'];
      if (adultOnly) items.push('adult_own_name');
      if (hivConsent) items.push('hiv_consent_counselling');
      onChange({ valid, record: valid ? { version: CONSENT_VERSION, acceptedAt: new Date().toISOString(), items } : null });
    },
    [adultOnly, hivConsent, onChange],
  );

  // Re-checks validity when the cart changes, e.g. an HIV test added after the boxes were ticked.
  useEffect(() => {
    emit(checks);
  }, [emit, checks]);

  // Reports straight from the click, so the submit button never lags a tick behind.
  const toggle = (key: keyof Checks) => (e: ChangeEvent<HTMLInputElement>) => {
    const next = { ...checks, [key]: e.target.checked };
    setChecks(next);
    emit(next);
  };
  const { terms, adult, hiv } = checks;

  return (
    <fieldset className="qxl-consent">
      <legend>Consent</legend>
      <label htmlFor={`${id}-terms`}>
        <input id={`${id}-terms`} type="checkbox" checked={terms} onChange={toggle('terms')} required />
        <span>
          I agree to the <a href={termsHref}>Terms of Use</a> and <a href={privacyHref}>Privacy Policy</a>, and I consent to
          QXL Diagnostics using my health information to collect, test and report this sample.
        </span>
      </label>
      {adultOnly ? (
        <label htmlFor={`${id}-adult`}>
          <input id={`${id}-adult`} type="checkbox" checked={adult} onChange={toggle('adult')} required />
          <span>The patient is 18 or older, and this booking is in the patient&apos;s own name.</span>
        </label>
      ) : null}
      {hivConsent ? (
        <label htmlFor={`${id}-hiv`}>
          <input id={`${id}-hiv`} type="checkbox" checked={hiv} onChange={toggle('hiv')} required />
          <span>
            I understand that before an HIV test the patient signs a written consent form and receives pre-test
            counselling from a QXL doctor.
          </span>
        </label>
      ) : null}
    </fieldset>
  );
}
