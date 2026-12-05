// Renders a JSON-LD <script> in the server HTML (visible to Google and AI crawlers).
// "<" is escaped so page text can never close the script tag.

export default function JsonLd({ data }: { data: unknown }) {
  if (!data) return null;
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
