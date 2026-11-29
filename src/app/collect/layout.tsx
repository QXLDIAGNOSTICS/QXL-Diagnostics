import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'QXL Collect – Home Blood Collection Service | Bengaluru',
  description:
    'Book home blood collection in Bengaluru with QXL Collect: pick a slot, see the collection charge and track your sample from doorstep to report.',
  alternates: {
    canonical: 'https://qxldiagnostics.com/collect'
  },
  robots: {
    index: true,
    follow: true
  }
};

export default function CollectLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-screen bg-[#f8faff]">{children}</div>;
}

