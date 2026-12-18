"use client";

/**
 * ZoneFinder — searchable, collapsible list of Bengaluru coverage zones on /locations.
 * Every zone and locality is in the server-rendered HTML (good for search engines and
 * AI crawlers); typing only hides and shows. Localities that have their own page link to it.
 */

import { useMemo, useState } from "react";
import Link from "next/link";
import type { Zone } from "@/content/home-collection-bengaluru";

const hubLabel: Record<Zone["hub"], string> = {
  kengeri: "Supported by Kengeri Main Lab",
  yelahanka: "Supported by Yelahanka North Hub",
  both: "Supported by both labs",
};

const normalise = (s: string) =>
  s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]/g, "");

export default function ZoneFinder({
  zones,
  notListed,
  localityLinks,
}: {
  zones: Zone[];
  notListed: string;
  /** Locality name → page path, for localities with a dedicated page. */
  localityLinks: Record<string, { href: string; label?: string }>;
}) {
  const [query, setQuery] = useState("");
  const q = normalise(query);

  const results = useMemo(() => {
    if (!q) return zones.map((z) => ({ zone: z, matches: [] as string[] }));
    return zones
      .map((z) => ({
        zone: z,
        matches: z.localities.filter((l) => normalise(l).includes(q)),
        zoneHit: normalise(z.name).includes(q),
      }))
      .filter((r) => r.zoneHit || r.matches.length > 0);
  }, [q, zones]);

  return (
    <div>
      <label htmlFor="area-search" className="block text-sm font-extrabold text-[#0f2d5e] mb-2">
        Find your area
      </label>
      <input
        id="area-search"
        type="search"
        className="w-full md:max-w-md border border-slate-300 rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-[#2563eb]"
        placeholder="e.g. Jayanagar, Whitefield, Yelahanka"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        autoComplete="off"
      />

      <p className="text-sm font-bold text-emerald-700 mt-3 min-h-[1.25rem]" role="status">
        {q && results.length === 1 && "Yes — we collect in your area."}
        {q && results.length > 1 && `Found in ${results.length} zones.`}
        {q && results.length === 0 && notListed}
      </p>

      <div className="grid gap-3 mt-4">
        {results.map(({ zone, matches }) => (
          <details
            key={zone.id}
            id={zone.id}
            className="bg-white border border-slate-200 rounded-2xl p-4 open:shadow-md"
            open={q.length > 0}
          >
            <summary className="cursor-pointer flex flex-wrap items-center justify-between gap-2 min-h-[44px]">
              <span className="font-extrabold text-[#0f2d5e]">{zone.name}</span>
              <span className="text-[11px] font-bold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-full">
                {hubLabel[zone.hub]}
              </span>
            </summary>
            <p className="text-sm text-slate-600 mt-3">{zone.note}</p>
            <ul className="flex flex-wrap gap-2 mt-3">
              {zone.localities.map((l) => {
                const hit = matches.includes(l);
                const link = localityLinks[l];
                const cls = `text-xs font-semibold px-2.5 py-1 rounded-lg ${
                  hit ? "bg-amber-100 text-amber-900" : "bg-slate-100 text-slate-700"
                }`;
                return (
                  <li key={l}>
                    {link ? (
                      <Link href={link.href} className={`${cls} inline-block underline decoration-dotted hover:text-[#2563eb] focus-visible:ring-2 focus-visible:ring-[#2563eb]`}>
                        {link.label ?? l}
                      </Link>
                    ) : (
                      <span className={`${cls} inline-block`}>{l}</span>
                    )}
                  </li>
                );
              })}
            </ul>
          </details>
        ))}
      </div>
    </div>
  );
}
