import { JsonLd } from "./JsonLd";

const ORIGIN = "https://qxldiagnostics.com";

/** BreadcrumbList for a hand-written page: Home > (parents) > this page. Safe in client components. */
type Crumb = { name: string; path: string };

export function BreadcrumbLd({ path, name, parents = [], home = { name: "Home", path: "/" } }: Crumb & { parents?: Crumb[]; home?: Crumb }) {
  const items = [home, ...parents, { name, path }];
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "@id": `${ORIGIN}${path}#breadcrumb`,
        itemListElement: items.map((item, i) => ({ "@type": "ListItem", position: i + 1, name: item.name, item: `${ORIGIN}${item.path}` })),
      }}
    />
  );
}
