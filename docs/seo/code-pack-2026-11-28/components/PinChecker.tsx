"use client";
/**
 * components/PinChecker.tsx
 * PIN serviceability check (D12, and the Apollo booking-experience gap).
 * Calls /api/serviceability, which reads data/pincodes.json — the ONLY list of PINs shown anywhere.
 */
import { useState } from "react";

type Result =
  | { serviceable: true; pin: string; area: string; hub: string; firstSlot: string; reportHours: number }
  | { serviceable: false; pin: string; reason: string };

export function PinChecker() {
  const [pin, setPin] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);

  async function check(e: React.FormEvent) {
    e.preventDefault();
    if (!/^\d{6}$/.test(pin)) {
      setResult({ serviceable: false, pin, reason: "Enter a 6-digit PIN code." });
      return;
    }
    setBusy(true);
    try {
      const res = await fetch(`/api/serviceability?pin=${pin}`);
      setResult(await res.json());
    } catch {
      setResult({ serviceable: false, pin, reason: "Could not check right now. Call or WhatsApp +91 9964 639 639." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={check} className="pin-checker" aria-label="Check home collection by PIN code">
      <label htmlFor="pin">Check home collection at your PIN code</label>
      <input id="pin" inputMode="numeric" autoComplete="postal-code" maxLength={6} value={pin}
        onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))} placeholder="5600xx" />
      <button type="submit" disabled={busy}>{busy ? "Checking…" : "Check"}</button>
      <p role="status" aria-live="polite">
        {result?.serviceable === true &&
          `Yes, we collect in ${result.area} (${result.pin}) from our ${result.hub} hub. Earliest slot ${result.firstSlot}; report in about ${result.reportHours} hours.`}
        {result?.serviceable === false && result.reason}
      </p>
    </form>
  );
}
