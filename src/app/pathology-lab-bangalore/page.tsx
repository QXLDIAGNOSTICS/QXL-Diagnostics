import type { Metadata } from "next";
import { requirePageMeta } from "@/lib/qxl/meta";
import SeoLandingPage from "@/components/seo/SeoLandingPage";
import { pathologyLabBangalore } from "@/lib/seoPages/data/pathologyLabBangalore";

export const metadata: Metadata = {
  title: requirePageMeta("/pathology-lab-bangalore").title,
  description: requirePageMeta("/pathology-lab-bangalore").description,
  alternates: {
    canonical: "https://qxldiagnostics.com/pathology-lab-bangalore",
  },
};

export default function Page() {
  return <SeoLandingPage data={pathologyLabBangalore} />;
}
