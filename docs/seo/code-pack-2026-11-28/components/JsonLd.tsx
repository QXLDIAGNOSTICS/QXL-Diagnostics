/**
 * components/JsonLd.tsx
 * Server component. Renders one JSON-LD block. Escapes "<" so a value can never close the script tag.
 *
 * Usage:  <JsonLd data={graph(location(kengeri), breadcrumbs([...]))} />
 */
export function JsonLd({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
