import { fitTitle } from "@/lib/seo/title";
import { JsonLd } from "@/components/qxl/JsonLd";
import { faqNode, medicalPageGraph } from "@/lib/qxl/schema";
import { DEFAULT_OG_IMAGE } from "@/lib/seo/ogImage";
import type { Metadata } from "next";
import Link from "next/link";
import { enAlternates } from "@/content/kn/common";
import { notFound } from "next/navigation";
import { loadSpecialities } from "@/lib/specialities";
import { SITE_URL } from "@/lib/businessInfo";
import SpecialityView from "./SpecialityView";
import { fitDescription } from "@/lib/seo/description";

// New content from the admin panel shows up within five minutes.
export const revalidate = 300;

const LOGO_URL =
  "https://res.cloudinary.com/btjglif5/image/upload/f_auto,q_auto/v1784150021/Assets-QXL/legacy-assets/image/Logo_1.png";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  return (await loadSpecialities()).map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const spec = (await loadSpecialities()).find((s) => s.slug === slug);
  if (!spec) return { title: "Speciality not found" };
  const title = fitTitle(spec.seo_title || `${spec.name} Testing in Bengaluru`);
  const description = fitDescription(spec.seo_description || spec.hero_description) || undefined;
  const url = `${SITE_URL}/specialities/${spec.slug}`;
  return {
    title,
    description,
    alternates: enAlternates(`/specialities/${spec.slug}`, url),
    openGraph: { images: [DEFAULT_OG_IMAGE], title, description, url },
  };
}

export default async function SpecialityPage({ params }: Props) {
  const { slug } = await params;
  const all = await loadSpecialities();
  const spec = all.find((s) => s.slug === slug);
  if (!spec) notFound();
  const path = `/specialities/${spec.slug}`;
  const schema = medicalPageGraph(
    {
      path,
      title: spec.hero_title || spec.name,
      description: fitDescription(spec.seo_description || spec.hero_description) || undefined,
      breadcrumbs: [{ name: "Home", path: "/" }, { name: "Specialities", path: "/specialities" }, { name: spec.name, path }],
    },
    spec.faqs.length ? [faqNode(path, spec.faqs.map((f) => ({ question: f.q, answer: f.a })))] : [],
  );
  return (
    <>
      <JsonLd data={schema} />
      <SpecialityView
        speciality={spec}
        others={[...all]
          .sort((a, b) => (a.directory?.order ?? a.sort_order) - (b.directory?.order ?? b.sort_order))
          .map(({ name, slug: s }) => ({ name, slug: s }))}
        logoUrl={LOGO_URL}
      />
    </>
  );
}
