import Link from 'next/link';
import { published, pathFor } from '@/lib/qxl-health/config';

export default function RelatedTestGuide({ testId }: { testId: string }) {
  const items = published().filter((g) => g.tests.includes(testId));
  if (!items.length) return null;

  return (
    <aside className="my-6 rounded-2xl border border-blue-100 bg-[#f8faff] p-5 space-y-2">
      <h2 className="text-base font-extrabold text-[#0f2d5e]">
        Understand your laboratory results
      </h2>
      <ul className="list-disc pl-5 space-y-1 text-sm">
        {items.map((g) => (
          <li key={g.slug}>
            <Link href={pathFor(g)} className="font-semibold text-[#1d4ed8] hover:underline">
              {g.name}
            </Link>
          </li>
        ))}
      </ul>
    </aside>
  );
}
