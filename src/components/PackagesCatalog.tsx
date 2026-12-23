import { serverApi } from '@/lib/serverApi';
import { CANONICAL_PACKAGES, type PackageItem } from '@/lib/packagesCatalogue';
import { isPublicPackage, toPackageItem } from '@/lib/packageMapper';
import { isPublishablePackage, packagePath } from '@/lib/qxl/packagePages';
import PopularPackagesGrid from './PopularPackagesGrid';
import PackageCompare from './qxl/PackageCompare';

const SITE = 'https://qxldiagnostics.com';

/** ItemList of the packages rendered in the grid (audit B13: /packages had no list schema).
 *  Built from the same array as the grid, so schema never lists a package the page does not show. */
function packageListJsonLd(packages: PackageItem[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Health checkup packages in Bengaluru',
    numberOfItems: packages.length,
    itemListElement: packages.map((p, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: p.name,
      url: p.pagePath ? `${SITE}${p.pagePath}` : `${SITE}/packages#${p.slug || p.id}`,
    })),
  };
}

/** The public package grid, fed by the CMS (admin → Packages). The bundled
 *  catalogue is only a safety net for when the API can't be reached. */
export default async function PackagesCatalog({ headingLevel }: { headingLevel?: "h1" | "h2" }) {
  const live = (await serverApi.packages.list()).filter(isPublicPackage).map((p) => ({
    ...toPackageItem(p),
    pagePath: isPublishablePackage(p) ? packagePath(p.slug) : undefined,
  }));
  const packages = live.length > 0 ? live : CANONICAL_PACKAGES;
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(packageListJsonLd(packages)).replace(/</g, '\\u003c') }}
      />
      <PopularPackagesGrid packages={packages} headingLevel={headingLevel} />
      <PackageCompare packages={packages} />
    </>
  );
}
