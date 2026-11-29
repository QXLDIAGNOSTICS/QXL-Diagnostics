/**
 * components/References.tsx  (server component)
 * Numbered, linked references. Perplexity and ChatGPT favour pages that cite primary sources.
 * Cite guidelines (ICMR, ADA, KDIGO, ATA...), peer-reviewed papers and the assay package insert.
 */
import type { Reference } from "@/lib/test-catalogue";

export function References({ items }: { items: Reference[] }) {
  if (!items.length) return null;
  return (
    <section aria-labelledby="refs">
      <h2 id="refs">References</h2>
      <ol className="references">
        {items.map((r) => (
          <li key={r.url}>
            <a href={r.url} rel="noopener" target="_blank">{r.title}</a>. {r.publisher}, {r.year}.
          </li>
        ))}
      </ol>
    </section>
  );
}
