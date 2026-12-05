import { notFound } from 'next/navigation';
import { guides } from '@/lib/qxl-health/content';
import { visible } from '@/lib/qxl-health/config';
import { guideMetadata } from '@/lib/qxl-health/seo';
import GuideContent from '@/components/qxl-health/GuideContent';
import HealthResultUpgrade from '@/components/qxl-gi/HealthResultUpgrade';

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = true;

export function generateStaticParams() {
  return Object.values(guides)
    .filter((g) => g.kind === 'result' && visible(g))
    .map((g) => ({ slug: g.slug.slice(7) }));
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const g = guides['result-' + slug];
  return g ? guideMetadata(g, {}, true) : { robots: { index: false, follow: false } };
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const g = guides['result-' + slug];
  if (!g || !visible(g)) notFound();
  return (
    <main className="px-4">
      <GuideContent slug={g.slug} emitSchema />
      <HealthResultUpgrade slug={slug} />
    </main>
  );
}

