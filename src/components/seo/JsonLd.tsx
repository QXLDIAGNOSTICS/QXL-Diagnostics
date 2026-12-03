/**
 * Prints one JSON-LD block. Use once per page with a single @graph.
 * Project path: components/JsonLd.tsx
 *
 *   import siteGraph from '@/lib/seo/schema/site-graph.json';
 *   <JsonLd data={siteGraph} />
 */
export function JsonLd({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      // Escape "<" so text such as "</script>" inside a value can't end the tag early.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }}
    />
  );
}
