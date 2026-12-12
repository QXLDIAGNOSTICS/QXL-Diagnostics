import { serverApi } from "@/lib/serverApi";
import fallbackSpecialities from "@/data/specialitiesFallback.json";
import { urlsetXml, xmlResponse, type SitemapEntry } from "@/lib/qxl/sitemap";

export async function GET() {
  // Landing pages always exist; the per-speciality pages come from the CMS.
  const live = await serverApi.specialities.list();
  const specialities = live.length > 0 ? live : fallbackSpecialities;
  const entries: SitemapEntry[] = ["/specialities", "/speciality-tests", ...specialities.map((s) => `/specialities/${s.slug}`)].map((path) => ({ path }));
  return xmlResponse(urlsetXml(entries));
}
