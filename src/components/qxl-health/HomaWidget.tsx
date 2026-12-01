'use client';

import { useState } from 'react';

export default function HomaWidget() {
  const [g, setG] = useState('');
  const [i, setI] = useState('');
  const a = Number(g);
  const b = Number(i);
  const r = (a * b) / 405;
  const ok =
    g.trim() !== '' &&
    i.trim() !== '' &&
    a > 0 &&
    b > 0 &&
    Number.isFinite(r) &&
    r > 0;

  return (
    <section
      aria-labelledby="qxl-homa-title"
      className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4 font-sans text-slate-800"
    >
      <h1 id="qxl-homa-title" className="text-xl font-black text-[#0f2d5e]">
        HOMA1-IR calculator
      </h1>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1">
          <label htmlFor="qxl-g" className="block text-xs font-bold text-slate-700">
            Fasting glucose (mg/dL)
          </label>
          <input
            id="qxl-g"
            type="number"
            min="0"
            step="any"
            value={g}
            onChange={(e) => setG(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-[#1d4ed8] focus:outline-hidden"
          />
        </div>
        <div className="space-y-1">
          <label htmlFor="qxl-i" className="block text-xs font-bold text-slate-700">
            Fasting insulin (µIU/mL)
          </label>
          <input
            id="qxl-i"
            type="number"
            min="0"
            step="any"
            value={i}
            onChange={(e) => setI(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-[#1d4ed8] focus:outline-hidden"
          />
        </div>
      </div>
      <p
        aria-live="polite"
        className="rounded-xl bg-[#f8faff] border border-blue-100 px-4 py-3 text-base font-bold text-[#0f2d5e]"
      >
        {ok ? r.toFixed(2) : 'Enter valid positive fasting values.'}
      </p>
      <p className="text-xs text-slate-600">
        No universal diagnostic cut-off. Educational use only.
      </p>
      <a
        href="https://qxldiagnostics.com/health-tools/homa-ir"
        target="_blank"
        rel="noopener noreferrer"
        className="inline-block text-xs font-bold text-[#1d4ed8] hover:underline"
      >
        QXL full guide →
      </a>
    </section>
  );
}
