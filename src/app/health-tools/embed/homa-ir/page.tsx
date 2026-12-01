import { notFound } from 'next/navigation';
import { guides } from '@/lib/qxl-health/content';
import { approved } from '@/lib/qxl-health/config';
import HomaWidget from '@/components/qxl-health/HomaWidget';

export const metadata = {
  title: 'QXL HOMA1-IR widget',
  robots: { index: false, follow: false },
};

export default function Page() {
  if (!approved(guides['homa-ir'])) notFound();
  return (
    <main className="p-4 bg-white">
      <HomaWidget />
    </main>
  );
}

