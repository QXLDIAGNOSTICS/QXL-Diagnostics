import Link from 'next/link';
import { guides } from '@/lib/qxl-health/content';
import { approved, visible, tests, pathFor, REVIEWER } from '@/lib/qxl-health/config';
import { guideSchema } from '@/lib/qxl-health/seo';

export default function GuideContent({
  slug,
  interactive = false,
  emitSchema = false,
}: {
  slug: string;
  interactive?: boolean;
  emitSchema?: boolean;
}) {
  const g = guides[slug];
  if (!g || !visible(g)) return null;
  const schema = emitSchema ? guideSchema(g, interactive) : null;
  const Heading = g.kind === 'result' ? 'h1' : 'h2';

  return (
    <article
      className="mx-auto max-w-4xl space-y-6 py-8 text-slate-800"
      aria-label={`${g.name} clinical guide`}
    >
      {schema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(schema).replace(/</g, '\\u003c'),
          }}
        />
      )}
      <Heading className="text-2xl sm:text-3xl font-black text-[#0f2d5e]">
        {g.name}
        {g.kind === 'tool' ? ': understanding your result' : ''}
      </Heading>

      {approved(g) ? (
        <aside className="rounded-2xl border border-blue-100 bg-[#f8faff] p-4 text-sm text-slate-700">
          <p className="font-semibold text-[#0f2d5e]">
            Medically reviewed by{' '}
            <Link href={REVIEWER.path} className="text-[#1d4ed8] hover:underline">
              {REVIEWER.name}
            </Link>{' '}
            — {REVIEWER.degree}
          </p>
          <p className="text-xs text-slate-600 mt-0.5">{REVIEWER.role}</p>
          <p className="text-xs text-slate-500 mt-1">
            Reviewed <time dateTime={g.review!.date}>{g.review!.date}</time> · version {g.version}
          </p>
        </aside>
      ) : (
        <p
          role="status"
          className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-900"
        >
          Protected staging draft — medical approval pending.
        </p>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-2">
        <h2 className="text-lg font-extrabold text-[#0f2d5e]">Calculation and worked example</h2>
        <p className="font-bold text-slate-900">{g.formula}</p>
        <p className="text-sm text-slate-700">{g.example}</p>
      </section>

      {g.sections.map((s) => (
        <section key={s.heading} className="space-y-2">
          <h2 className="text-xl font-extrabold text-[#0f2d5e]">{s.heading}</h2>
          <p className="leading-relaxed text-slate-700">{s.body}</p>
        </section>
      ))}

      <section className="space-y-3">
        <h2 className="text-xl font-extrabold text-[#0f2d5e]">Frequently asked questions</h2>
        {g.faqs.map((f) => (
          <details key={f.q} className="my-2 rounded-xl border border-slate-200 bg-white p-4">
            <summary className="cursor-pointer font-bold text-[#0f2d5e]">{f.q}</summary>
            <p className="mt-2 text-sm leading-relaxed text-slate-700">{f.a}</p>
          </details>
        ))}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
        <h2 className="text-lg font-extrabold text-[#0f2d5e]">Related laboratory investigations</h2>
        <p className="text-sm text-slate-600">
          Discuss clinically appropriate tests with your healthcare professional.
        </p>
        <ul className="list-disc pl-5 space-y-1 text-sm">
          {g.tests.map((id) => {
            const t = tests[id];
            return t ? (
              <li key={id}>
                {t.path ? (
                  <Link href={t.path} className="font-semibold text-[#1d4ed8] hover:underline">
                    {t.name}
                  </Link>
                ) : (
                  <span>{t.name}</span>
                )}
              </li>
            ) : null;
          })}
        </ul>
        <Link href="/tests" className="inline-block text-sm font-bold text-[#1d4ed8] hover:underline">
          Explore QXL test catalogue →
        </Link>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-extrabold text-[#0f2d5e]">Related guides</h2>
        <ul className="list-disc pl-5 space-y-1 text-sm">
          {Object.values(guides)
            .filter(
              (x) =>
                x.slug !== slug &&
                approved(x) &&
                (g.related.includes(x.slug) || x.tests.some((t) => g.tests.includes(t)))
            )
            .map((x) => (
              <li key={x.slug}>
                <Link href={pathFor(x)} className="font-semibold text-[#1d4ed8] hover:underline">
                  {x.name}
                </Link>
              </li>
            ))}
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-extrabold text-[#0f2d5e]">Medical references</h2>
        <ul className="list-disc pl-5 space-y-1 text-sm">
          {g.references.map((r) => (
            <li key={r.url}>
              <a
                href={r.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#1d4ed8] hover:underline"
              >
                {r.name}
              </a>
            </li>
          ))}
        </ul>
      </section>

      <aside className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
        Educational information only. This guide does not diagnose disease or replace medical advice.
        Do not delay urgent care.
      </aside>

      <div>
        <Link href="/health-tools" className="text-sm font-bold text-[#1d4ed8] hover:underline">
          ← All health tools
        </Link>
      </div>
    </article>
  );
}
