"use client";
/**
 * Cookie / tracking consent (audit 30 Nov 2026, QXL-010 / QXL-011; from add-on
 * qxl-website-fixes/08-analytics/ConsentBanner.tsx).
 *
 * - Analytics and marketing stay OFF until the visitor chooses. "Only necessary" is as easy as
 *   "Accept all"; no pre-ticked boxes. The choice can be changed any time via <ConsentSettingsLink />.
 * - The choice is stored in this browser only (localStorage). Record consent server-side as well
 *   if it is later tied to a logged-in account.
 * - Legal: the notice text and a reviewed Kannada version must be approved by counsel (QXL-011).
 *   Showing this banner is not, by itself, DPDP compliance.
 */
import Link from "next/link";
import { useEffect, useState } from "react";
import { CONSENT_STORAGE_KEY, readConsent, type ConsentChoice } from "@/lib/privacy";

const TEXT = {
  title: "Your privacy",
  body:
    "We use necessary cookies to run bookings and reports. With your permission we also use analytics cookies to improve the site and marketing cookies to measure ads. We never share test names or health details with analytics or advertising partners, and tracking is always off on login, report, prescription and booking pages.",
  accept: "Accept all",
  necessary: "Only necessary",
  choose: "Choose",
  save: "Save choices",
  analytics: "Analytics (Google Analytics, Microsoft Clarity)",
  marketing: "Marketing (Google Ads, OpenAI ads measurement)",
  policy: "Privacy Policy",
};

function save(c: Pick<ConsentChoice, "analytics" | "marketing">) {
  const full: ConsentChoice = { ...c, at: new Date().toISOString() };
  try {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(full));
  } catch {
    /* storage blocked: nothing loads, which is the safe default */
  }
  window.dispatchEvent(new Event("qxl:consent-changed"));
}

export default function ConsentBanner() {
  const [open, setOpen] = useState(false);
  const [custom, setCustom] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [marketing, setMarketing] = useState(false);

  useEffect(() => {
    if (!readConsent()) setOpen(true);
    const reopen = () => {
      const c = readConsent();
      setAnalytics(c?.analytics ?? false);
      setMarketing(c?.marketing ?? false);
      setCustom(true);
      setOpen(true);
    };
    window.addEventListener("qxl:open-consent", reopen);
    return () => window.removeEventListener("qxl:open-consent", reopen);
  }, []);

  if (!open) return null;

  const done = (c: { analytics: boolean; marketing: boolean }) => {
    save(c);
    setOpen(false);
  };

  const btn =
    "min-h-[44px] px-4 rounded-full text-sm font-bold border transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563eb]";

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-labelledby="qxl-consent-title"
      aria-describedby="qxl-consent-body"
      className="fixed bottom-3 left-3 right-3 sm:right-auto sm:max-w-md z-[100001] bg-white border border-slate-200 shadow-2xl rounded-2xl p-4 text-slate-700"
    >
      <p id="qxl-consent-title" className="font-black text-slate-900">{TEXT.title}</p>
      <p id="qxl-consent-body" className="text-xs leading-relaxed mt-1">
        {TEXT.body}{" "}
        <Link href="/privacy-policy" className="text-blue-700 underline">{TEXT.policy}</Link>
      </p>
      {custom && (
        <fieldset className="mt-3 space-y-2 text-sm">
          <legend className="sr-only">Choose cookie categories</legend>
          <label className="flex items-center gap-2 min-h-[32px]">
            <input type="checkbox" checked disabled className="w-4 h-4" /> Necessary (always on)
          </label>
          <label className="flex items-center gap-2 min-h-[32px]">
            <input type="checkbox" checked={analytics} onChange={(e) => setAnalytics(e.target.checked)} className="w-4 h-4" /> {TEXT.analytics}
          </label>
          <label className="flex items-center gap-2 min-h-[32px]">
            <input type="checkbox" checked={marketing} onChange={(e) => setMarketing(e.target.checked)} className="w-4 h-4" /> {TEXT.marketing}
          </label>
        </fieldset>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className={`${btn} border-slate-300 bg-white text-slate-800 hover:bg-slate-50`} onClick={() => done({ analytics: false, marketing: false })}>
          {TEXT.necessary}
        </button>
        {custom ? (
          <button type="button" className={`${btn} border-slate-300 bg-white text-slate-800 hover:bg-slate-50`} onClick={() => done({ analytics, marketing })}>
            {TEXT.save}
          </button>
        ) : (
          <button type="button" className={`${btn} border-slate-300 bg-white text-slate-800 hover:bg-slate-50`} onClick={() => setCustom(true)}>
            {TEXT.choose}
          </button>
        )}
        <button type="button" className={`${btn} border-[#2563eb] bg-[#2563eb] text-white hover:bg-blue-700`} onClick={() => done({ analytics: true, marketing: true })}>
          {TEXT.accept}
        </button>
      </div>
    </div>
  );
}

export function ConsentSettingsLink({ className }: { className?: string }) {
  return (
    <button type="button" className={className ?? "underline"} onClick={() => window.dispatchEvent(new Event("qxl:open-consent"))}>
      Cookie settings
    </button>
  );
}
