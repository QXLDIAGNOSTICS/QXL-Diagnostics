import type { Metadata } from "next";
import Link from "next/link";
import { enAlternates } from "@/content/kn/common";
import { notFound } from "next/navigation";
import { serverApi } from "@/lib/serverApi";
import { SITE_URL } from "@/lib/businessInfo";
import type { Speciality } from "@/lib/api";
import fallbackSpecialities from "@/data/specialitiesFallback.json";
import SpecialityView from "./SpecialityView";
import { fitDescription } from "@/lib/seo/description";

// New content from the admin panel shows up within five minutes.
export const revalidate = 300;

const LOGO_URL =
  "https://res.cloudinary.com/btjglif5/image/upload/f_auto,q_auto/v1784150021/Assets-QXL/legacy-assets/image/Logo_1.png";

interface Props {
  params: Promise<{ slug: string }>;
}

/** Specialities come from the CMS; the bundled snapshot is used only if the API is unreachable. */
async function loadSpecialities(): Promise<Speciality[]> {
  const live = await serverApi.specialities.list();
  return live.length > 0 ? live : (fallbackSpecialities as unknown as Speciality[]);
}

export async function generateStaticParams() {
  return (await loadSpecialities()).map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const spec = (await loadSpecialities()).find((s) => s.slug === slug);
  if (!spec) return { title: "Speciality not found" };
  const title = spec.seo_title || `${spec.name} Testing in Bengaluru`;
  const description = fitDescription(spec.seo_description || spec.hero_description) || undefined;
  const url = `${SITE_URL}/specialities/${spec.slug}`;
  return {
    title,
    description,
    alternates: enAlternates(`/specialities/${spec.slug}`, url),
    openGraph: { title: `${title} | QXL Diagnostics`, description, url },
  };
}

export default async function SpecialityPage({ params }: Props) {
  const { slug } = await params;
  const all = await loadSpecialities();
  const spec = all.find((s) => s.slug === slug);
  if (!spec) notFound();
  return (
    <>
      <SpecialityView
        speciality={spec}
        others={[...all]
          .sort((a, b) => (a.directory?.order ?? a.sort_order) - (b.directory?.order ?? b.sort_order))
          .map(({ name, slug: s }) => ({ name, slug: s }))}
        logoUrl={LOGO_URL}
      />
      {slug === "infectious-diseases" && (
        <section className="max-w-[1260px] mx-auto px-4 pb-12">
          <div className="rounded-2xl border border-blue-100 bg-[#f8faff] p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <p className="text-xs font-black uppercase tracking-wider text-[#1d4ed8]">
                Medically Reviewed Public Health Guide
              </p>
              <h2 className="text-lg font-extrabold text-[#0f2d5e] mt-1">
                Nipah Virus: Symptoms, BSL-4 Diagnosis &amp; Prevention
              </h2>
              <p className="text-xs text-slate-600 mt-1">
                Reviewed by Dr. Ajitha Pillai, MD (Microbiology) · Available in English and Kannada.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0 text-xs font-bold">
              <Link
                href="/blog/nipah-virus-symptoms-diagnosis-prevention"
                className="rounded-xl bg-[#0f2d5e] text-white px-4 py-2.5 hover:bg-[#1d4ed8] transition-colors"
              >
                Read English Guide →
              </Link>
              <Link
                href="/kn/blog/nipah-virus-symptoms-diagnosis-prevention"
                lang="kn"
                className="rounded-xl border border-blue-200 bg-white text-[#0f2d5e] px-4 py-2.5 hover:bg-blue-50 transition-colors"
              >
                ಕನ್ನಡ ಮಾರ್ಗದರ್ಶಿ →
              </Link>
            </div>
          </div>
        </section>
      )}
    </>
  );
}
