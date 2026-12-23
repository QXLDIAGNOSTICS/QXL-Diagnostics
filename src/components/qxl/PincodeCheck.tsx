'use client';
/**
 * Pincode serviceability check for home collection, replacing the locality-only dropdown.
 * Rules live in data/serviceable-pincodes.json: every pincode starting with a listed prefix
 * (560 = all of Bengaluru) is served; named pincodes add an area name to the reply.
 */
import { useId, useState } from 'react';
import pinData from '../../data/serviceable-pincodes.json';
import { facts, formatHours, telUrl } from '../../lib/qxl/facts';
import { pushEvent } from '../../lib/qxl/analytics';

const DATA = pinData as { prefixes?: string[]; pincodes: Record<string, string> };
const PINCODES = DATA.pincodes;
const PREFIXES = DATA.prefixes ?? [];

export function isServiceablePincode(pin: string): boolean {
  const p = pin.trim();
  if (!/^\d{6}$/.test(p)) return false;
  return Object.prototype.hasOwnProperty.call(PINCODES, p) || PREFIXES.some((pre) => p.startsWith(pre));
}

export interface PincodeCheckProps {
  onResult?: (pincode: string, serviceable: boolean) => void;
}

export function PincodeCheck({ onResult }: PincodeCheckProps) {
  const id = useId();
  const [pin, setPin] = useState('');
  const [result, setResult] = useState<null | { ok: boolean; area?: string }>(null);
  const valid = /^\d{6}$/.test(pin);

  function check(value = pin) {
    if (!/^\d{6}$/.test(value)) return;
    const ok = isServiceablePincode(value);
    setResult({ ok, area: PINCODES[value] });
    pushEvent({ event: 'pincode_check', serviceable: ok });
    onResult?.(value, ok);
  }

  return (
    <div className="qxl-pincode">
      <label htmlFor={`${id}-pin`}>Pincode for home collection</label>
      <div className="qxl-pincode__row">
        <input
          id={`${id}-pin`}
          inputMode="numeric"
          autoComplete="postal-code"
          maxLength={6}
          pattern="\d{6}"
          value={pin}
          onChange={(e) => {
            const next = e.target.value.replace(/\D/g, '').slice(0, 6);
            setPin(next);
            setResult(null);
            // A full PIN is checked as soon as it's typed; anything shorter clears it.
            if (next.length === 6) check(next);
            else onResult?.('', false);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              check();
            }
          }}
          aria-describedby={`${id}-msg`}
        />
        <button type="button" onClick={() => check()} disabled={!valid}>
          Check
        </button>
      </div>
      <p id={`${id}-msg`} role="status" className="qxl-pincode__msg">
        {result === null
          ? `Home collection runs ${formatHours(facts.homeCollection)}.`
          : result.ok
            ? `Yes, we collect at home in ${result.area ?? 'your area of Bengaluru'}, ${formatHours(facts.homeCollection)}.`
            : pin.startsWith('562')
              ? 'Some areas on the edge of Bengaluru use this pincode. Call or WhatsApp us and we will confirm whether we collect there.'
              : 'This pincode looks outside Bengaluru. Call or WhatsApp us and we will confirm.'}
        {result && !result.ok ? (
          <>
            {' '}
            <a href={telUrl()}>{facts.contact.phoneDisplay}</a>
          </>
        ) : null}
      </p>
    </div>
  );
}
