import Image from 'next/image';
import Link from 'next/link';
import { published, pathFor } from '@/lib/qxl-health/config';

export default function Hub() {
  const all = published();
  if (!all.length) return null;

  return (
    <section className="my-10 space-y-6" id="qxl-knowledge-hub">
      <header className="space-y-2">
        <Image
          src="/qxl/logo.jpg"
          alt="QXL Diagnostics Super Speciality Lab"
          width={544}
          height={198}
          className="h-auto max-w-full w-64"
        />
        <h2 className="text-2xl font-black text-[#0f2d5e]">
          QXL Smart Health: Laboratory Medicine Knowledge Hub
        </h2>
        <p className="text-sm text-slate-600">
          Understand your laboratory results with evidence-based educational guides.
        </p>
      </header>

      {(['tool', 'result'] as const).map((kind) => (
        <section key={kind} id={kind === 'result' ? 'lab-results' : 'lab-calculators'} className="space-y-3">
          <h3 className="text-lg font-extrabold text-[#0f2d5e]">
            {kind === 'tool' ? 'Laboratory calculator guides' : 'Understand your lab report'}
          </h3>
          {kind === 'result' && (
            <p lang="kn" className="text-sm text-slate-600">
              ನಿಮ್ಮ ಲ್ಯಾಬ್ ವರದಿಯನ್ನು ಅರ್ಥಮಾಡಿಕೊಳ್ಳಿ
            </p>
          )}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {all
              .filter((g) => g.kind === kind)
              .map((g) => (
                <Link
                  key={g.slug}
                  href={pathFor(g)}
                  className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs hover:border-blue-300 transition-colors"
                >
                  <h4 className="font-bold text-sm text-[#1d4ed8]">{g.name}</h4>
                  <p className="mt-1 text-xs text-slate-600 leading-relaxed">{g.description}</p>
                </Link>
              ))}
          </div>
        </section>
      ))}

      <div>
        <Link href="/tests" className="text-sm font-bold text-[#1d4ed8] hover:underline">
          Browse laboratory test catalogue →
        </Link>
      </div>
    </section>
  );
}
