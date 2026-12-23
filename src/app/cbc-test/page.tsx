import { DEFAULT_OG_IMAGE } from "@/lib/seo/ogImage";
import type { Metadata } from "next";
import SeoLandingPage from "@/components/seo/SeoLandingPage";
import { cbcTest } from "@/lib/seoPages/data/cbcTest";

export const metadata: Metadata = {
  title: "CBC Test in Bangalore — Complete Blood Count",
  description: "Book a CBC test in Bangalore — anaemia, infection & immunity screening. No fasting needed, home collection (free above ₹1,000), same-day NABL Accredited report.",
  alternates: {
    canonical: "https://qxldiagnostics.com/cbc-test-bangalore",
  },
  openGraph: { images: [DEFAULT_OG_IMAGE],
    title: "CBC Test in Bangalore — Complete Blood Count | QXL Diagnostics",
    description: "Book a CBC test in Bangalore — anaemia, infection & immunity screening. No fasting needed, home collection (free above ₹1,000), same-day NABL Accredited report.",
    url: "https://qxldiagnostics.com/cbc-test-bangalore",
    type: "website",
  },
};

export default function Page() {
  return <SeoLandingPage data={cbcTest} />;
}
