/**
 * "Free tools for this test" block for lab-test pages (server component).
 * Plain <a> links: /health-tools pages are static HTML outside the React app.
 */
import { healthToolsForTest } from "@/lib/seo/healthToolLinks";

export default function RelatedHealthTools({ testSlug }: { testSlug: string }) {
  const tools = healthToolsForTest(testSlug);
  if (!tools.length) return null;
  return (
    <section aria-labelledby="related-health-tools" className="bg-white border border-gray-200 rounded-3xl p-6 shadow-sm">
      <h2 id="related-health-tools" className="text-lg font-black text-[#0f2d5e] mb-1">
        Free tools to understand this test
      </h2>
      <p className="text-xs text-slate-500 mb-4">
        Educational calculators from QXL Smart Health, medically reviewed. Nothing you enter leaves your device.
      </p>
      <ul className="grid gap-3 sm:grid-cols-3">
        {tools.map((t) => (
          <li key={t.slug} className="border border-blue-100 rounded-2xl p-4 bg-[#f8faff]">
            <a href={t.href} className="font-extrabold text-sm text-[#1d4ed8] hover:underline">
              {t.title}
            </a>
            <p className="text-[12px] text-slate-600 mt-1 leading-relaxed line-clamp-3">{t.description}</p>
          </li>
        ))}
      </ul>
      <p className="text-xs mt-4">
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- static HTML route, not a Next page */}
        <a href="/health-tools" className="font-bold text-[#1d4ed8] hover:underline">
          See all 45 free health tools →
        </a>
      </p>
    </section>
  );
}
