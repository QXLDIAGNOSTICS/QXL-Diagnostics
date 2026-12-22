import { JsonLd } from "@/components/qxl/JsonLd";
import { getTestGuideInsert } from "@/lib/testGuides";
import "./guides.css";

/** Approved patient questions for an existing page. Renders nothing when the page has no section. */
export function TestGuideInsert({ path }: { path: string }) {
  const section = getTestGuideInsert(path);
  if (!section) return null;
  return (
    <>
      <JsonLd data={section.graph} />
      <div className="not-prose" dangerouslySetInnerHTML={{ __html: section.html }} />
    </>
  );
}
