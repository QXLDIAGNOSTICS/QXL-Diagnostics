import kitRules from "./redirects.json";
import testMap from "../data/test-url-map.json";

export interface RedirectRule {
  source: string;
  destination: string;
  permanent: boolean;
  [key: string]: unknown;
}

const strip = (p: string) => (p.length > 1 ? p.replace(/\/$/, "") : p);

/**
 * Merge the canonical-URL redirects (src/config/redirects.json) into the older hand-written rules.
 *  - the kit's rule wins when both define the same source;
 *  - an old rule that redirects a canonical test page away is dropped (it would loop);
 *  - destinations are followed to the end, so no visitor or crawler meets a redirect chain.
 * Rules with `has` (hosts) stay first and are left untouched.
 */
export function mergeRedirects(existing: RedirectRule[]): RedirectRule[] {
  const kit: RedirectRule[] = (kitRules as RedirectRule[]).map(({ source, destination, permanent }) => ({ source, destination, permanent }));
  const kitSources = new Set(kit.map((r) => strip(r.source)));
  const canonicals = new Set((testMap as { canonical: string }[]).map((t) => strip(t.canonical)));

  const hostRules = existing.filter((r) => r.has);
  const seen = new Set<string>();
  const legacy = existing.filter((r) => {
    if (r.has) return false;
    const key = strip(r.source);
    if (kitSources.has(key) || canonicals.has(key) || seen.has(r.source)) return false;
    seen.add(r.source);
    return true;
  });

  const rules = [...kit, ...legacy];
  const literal = new Map<string, string>();
  for (const r of rules) {
    const key = strip(r.source);
    if (!/[:*(]/.test(key) && !literal.has(key)) literal.set(key, r.destination);
  }
  const follow = (dest: string): string => {
    const visited = new Set<string>();
    let current = dest;
    while (literal.has(strip(current)) && !visited.has(strip(current))) {
      visited.add(strip(current));
      current = literal.get(strip(current))!;
    }
    return current;
  };

  return [...hostRules, ...rules.map((r) => ({ ...r, destination: follow(r.destination) })).filter((r) => strip(r.source) !== strip(r.destination))];
}
