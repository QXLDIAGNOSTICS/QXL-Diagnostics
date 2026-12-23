import { resolveRedirect } from '@/lib/qxl/canonical';

/** One place for every generated URL, so links, canonicals and sitemap agree. */
export const routes = {
  cityHub: () => '/blood-test-at-home',
  locality: (loc: string) => `/blood-test-at-home/${loc}`,
  testLocality: (loc: string, test: string) => `/blood-test-at-home/${loc}/${test}`,
  faqHub: () => '/faq',
  faqCategory: (cat: string) => `/faq/${cat}`,
  /** Most of these pages now redirect to the main test page, so link straight there. */
  testCity: (test: string) => resolveRedirect(`/home-test-price/${test}`),
};
