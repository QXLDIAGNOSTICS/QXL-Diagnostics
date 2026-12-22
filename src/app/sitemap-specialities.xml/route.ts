import { loadSpecialities } from "@/lib/specialities";
import { urlsetXml, xmlResponse, type SitemapEntry } from "@/lib/qxl/sitemap";

export async function GET() {
  // Landing pages always exist; the per-speciality pages come from the CMS.
  const specialities = await loadSpecialities();
  const entries: SitemapEntry[] = ["/specialities", "/speciality-tests", ...specialities.map((s) => `/specialities/${s.slug}`)].map((path) => ({ path }));
  return xmlResponse(urlsetXml(entries));
}
