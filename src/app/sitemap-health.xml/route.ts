import { getAllSexualHealthSlugs } from "@/lib/sexual-health/landingPagesData";
import { CONDITIONS_DATA } from "@/lib/conditionsData";
import { pageChangedOn, urlsetXml, xmlResponse, type SitemapEntry } from "@/lib/qxl/sitemap";

const GENERAL_HEALTH_PAGES = [
  '/health/symptoms-causes',
  '/health/headache-causes',
  '/health/fever-causes',
  '/health/cough-causes',
  '/health/fatigue-tiredness',
  '/health/dizziness-causes',
  '/health/hair-loss-causes',
  '/health/unexplained-weight-loss',
  '/health/chest-pain-causes',
  '/health/shortness-of-breath-causes',
  '/health/stomach-abdominal-pain-causes',
  '/health/nausea-vomiting-causes',
  '/health/diarrhoea-loose-motion-causes',
  '/health/joint-pain-causes',
  '/health/body-pain-muscle-aches-causes',
  '/health/swelling-feet-ankles-face-causes',
  '/health/frequent-urination-excessive-thirst-causes',
  '/health/numbness-tingling-causes',
  '/health/skin-rash-itching-causes',
  '/health/recurrent-infections-causes',
  '/health/bloating-after-eating-food-sensitivity',
  '/health/chronic-stress-fertility-blood-tests',
  '/health-hub/hiv-test-window-period',
  '/health-hub/after-unprotected-sex',
  '/health-hub/genital-sores-causes',
  '/sexual-health',
  '/sexual-health/packages',
  '/sexual-health/faq',
  '/sexual-health/symptoms',
  '/sexual-health/sti-testing-after-oral-sex',
  '/sexual-health/symptoms/private-part-itching',
  '/sexual-health/symptoms/burning-urination-after-sex',
  '/sexual-health/symptoms/watery-discharge-after-sex',
  '/sexual-health/symptoms/penile-discharge',
  '/sexual-health/symptoms/vaginal-discharge-odor',
  '/sexual-health/symptoms/genital-blisters',
  '/sexual-health/symptoms/genital-boils-bumps',
  '/sexual-health/symptoms/genital-ulcers-sores',
  '/sexual-health/symptoms/genital-rash-spots-marks',
  '/sexual-health/symptoms/pain-during-after-sex',
  '/sexual-health/symptoms/lower-abdominal-pelvic-pain',
  '/sexual-health/symptoms/testicular-pain-swelling',
  '/sexual-health/symptoms/mouth-throat-after-oral-sex',
  '/sexual-health/symptoms/anal-itching-discharge-pain',
  '/sexual-health/symptoms/bleeding-after-sex',
  '/sexual-health/symptoms/urine-frequency-after-sex',
  '/sexual-health/symptoms/genital-warts-skin-tags',
  '/sexual-health/symptoms/no-symptoms-after-unprotected-sex',
  '/sexual-health/hiv-reactive-result-meaning',
  '/sexual-health/vdrl-rpr-reactive-result-meaning',
  '/sexual-health/hbsag-positive-result-meaning',
  '/sexual-health/chancroid-lgv-donovanosis',
  '/sexual-health/medical-review-panel',
];

// lastmod only where src/data/page-changes.json records a real content change; one date stamped
// on every URL makes search engines ignore the field.
export async function GET() {
  const entries: SitemapEntry[] = [
    ...GENERAL_HEALTH_PAGES,
    "/conditions",
    ...Object.keys(CONDITIONS_DATA).map((slug) => `/conditions/${slug}`),
    ...getAllSexualHealthSlugs().map((slug) => `/sexual-health/${slug}`),
  ].map((path) => ({ path, lastModified: pageChangedOn(path) }));
  return xmlResponse(urlsetXml(entries));
}
