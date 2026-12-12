import type { Metadata } from "next";
import { requirePageMeta } from "@/lib/qxl/meta";
import SeoLandingPage from "@/components/seo/SeoLandingPage";
import { diagnosticLabBangalore } from "@/lib/seoPages/data/diagnosticLabBangalore";

export const metadata: Metadata = {
  title: requirePageMeta("/diagnostic-lab-bangalore").title,
  description: requirePageMeta("/diagnostic-lab-bangalore").description,
  alternates: {
    canonical: "https://qxldiagnostics.com/diagnostic-lab-bangalore",
  },
};

export default function Page() {
  return <SeoLandingPage data={diagnosticLabBangalore} />;
}
