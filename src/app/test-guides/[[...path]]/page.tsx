import { DEFAULT_OG_IMAGE } from "@/lib/seo/ogImage";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/qxl/JsonLd";
import { GuideSearch } from "@/components/test-guides/GuideSearch";
import { alternatesFor } from "@/lib/qxl/alternates";
import { getTestGuide, testGuidePaths } from "@/lib/testGuides";
import "@/components/test-guides/guides.css";

type Props = { params: Promise<{ path?: string[] }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return testGuidePaths().map((p) => ({ path: p.split("/").slice(2) }));
}

const toPath = (segments: string[] = []) => ["/test-guides", ...segments].join("/");

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const path = toPath((await params).path);
  const guide = getTestGuide(path);
  if (!guide) return {};
  const { title, description } = guide;
  const alternates = alternatesFor(path);
  return {
    title: { absolute: title },
    description,
    alternates,
    openGraph: { images: [DEFAULT_OG_IMAGE], title, description, url: alternates.canonical, siteName: "QXL Diagnostics", locale: "en_IN", type: "article" },
    twitter: { card: "summary", title, description },
  };
}

export default async function TestGuidePage({ params }: Props) {
  const guide = getTestGuide(toPath((await params).path));
  if (!guide) notFound();
  return (
    <>
      <JsonLd data={guide.graph} />
      <div className="qxl-guide" dangerouslySetInnerHTML={{ __html: guide.html }} />
      <GuideSearch />
    </>
  );
}
