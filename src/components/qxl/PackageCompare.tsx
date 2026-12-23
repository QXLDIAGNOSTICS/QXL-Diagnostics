"use client";
import { useState } from "react";
import Link from "next/link";
import { addItemToCart } from "@/lib/cart";
import type { PackageItem } from "@/lib/packagesCatalogue";
import { formatINR } from "@/lib/formatINR";

const MAX = 3;

/**
 * Side-by-side package facts (pack item T11). Inclusions are shown as each package's own list,
 * not as ticks: packages name the same test differently, and a wrong "not included" would mislead.
 */
export default function PackageCompare({ packages }: { packages: PackageItem[] }) {
  const priced = packages.filter((p) => p.price && !p.contactForPrice);
  const [selected, setSelected] = useState(() => priced.slice(0, 2).map((p) => p.id));
  const [added, setAdded] = useState<string[]>([]);
  const add = (p: PackageItem) => {
    addItemToCart({ id: p.id, name: p.name, price: p.price!, fasting: p.fastingHours, tat: p.tat });
    setAdded((a) => [...a, p.id]);
  };
  if (priced.length < 2) return null;
  const chosen = priced.filter((p) => selected.includes(p.id));
  const toggle = (id: string) =>
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : s.length < MAX ? [...s, id] : s));
  const rows: [string, (p: PackageItem) => string][] = [
    ["Price", (p) => formatINR(p.price!)],
    ["Parameters", (p) => (p.parametersCount ? String(p.parametersCount) : p.parametersLabel)],
    ["Tests included", (p) => p.includes],
    ["Fasting", (p) => p.fastingHours || "Ask when booking"],
    ["Sample", (p) => p.sampleType || "Ask when booking"],
    ["Report time", (p) => p.tat || "Ask when booking"],
  ];
  return (
    <section aria-labelledby="compare-packages" className="max-w-[1200px] mx-auto px-4 mt-8">
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6">
        <h2 id="compare-packages" className="text-xl font-extrabold text-[#0f2d5e]">Compare health packages</h2>
        <fieldset className="mt-3">
          <legend className="text-sm text-slate-600">Choose up to {MAX} packages ({selected.length} chosen)</legend>
          <div className="flex flex-wrap gap-2 mt-2">
            {priced.map((p) => {
              const on = selected.includes(p.id);
              return (
                <label key={p.id} className={`flex items-center gap-2 border rounded-xl px-3 min-h-11 text-sm font-semibold cursor-pointer has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[#2563EB] has-[:disabled]:opacity-50 has-[:disabled]:cursor-not-allowed ${on ? "border-[#2563EB] bg-blue-50 text-[#0f2d5e]" : "border-slate-200 text-slate-700"}`}>
                  <input type="checkbox" checked={on} disabled={!on && selected.length >= MAX} onChange={() => toggle(p.id)} />
                  {p.name}
                </label>
              );
            })}
          </div>
        </fieldset>
        {chosen.length > 0 && (
          <div className="overflow-x-auto mt-4" role="region" aria-label="Package comparison" tabIndex={0}>
            <table className="w-full min-w-[560px] text-sm text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200">
                  <th scope="col" className="py-2 pr-3 w-32"><span className="sr-only">Detail</span></th>
                  {chosen.map((p) => <th key={p.id} scope="col" className="py-2 pr-3 text-[#0f2d5e]">{p.name}</th>)}
                </tr>
              </thead>
              <tbody>
                {rows.map(([label, value]) => (
                  <tr key={label} className="border-b border-slate-100 align-top">
                    <th scope="row" className="py-2 pr-3 font-bold text-slate-600">{label}</th>
                    {chosen.map((p) => <td key={p.id} className="py-2 pr-3 text-slate-800">{value(p)}</td>)}
                  </tr>
                ))}
                <tr className="align-top">
                  <th scope="row" className="py-3 pr-3"><span className="sr-only">Book</span></th>
                  {chosen.map((p) => (
                    <td key={p.id} className="py-3 pr-3">
                      <div className="flex flex-wrap items-center gap-2">
                        {added.includes(p.id) ? (
                          <Link href="/book" className="inline-flex min-h-11 items-center rounded-xl bg-emerald-600 px-4 font-bold text-white">
                            Added. Go to booking
                          </Link>
                        ) : (
                          <button type="button" onClick={() => add(p)} aria-label={`Add ${p.name} to cart`} className="min-h-11 rounded-xl bg-[#2563EB] px-4 font-bold text-white hover:bg-[#1D4ED8] cursor-pointer">
                            Add to cart
                          </button>
                        )}
                        {p.pagePath && (
                          <Link href={p.pagePath} aria-label={`${p.name} details`} className="inline-flex min-h-11 items-center font-bold text-[#2563EB] underline">
                            Details
                          </Link>
                        )}
                      </div>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
