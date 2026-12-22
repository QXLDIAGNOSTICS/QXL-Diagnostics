import { urlsetXml, xmlResponse } from "@/lib/qxl/sitemap";
import { TEST_GUIDES_UPDATED, testGuidePaths } from "@/lib/testGuides";

export async function GET() {
  return xmlResponse(urlsetXml(testGuidePaths().map((path) => ({ path, lastModified: TEST_GUIDES_UPDATED }))));
}
