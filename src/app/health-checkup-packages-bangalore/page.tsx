import { fitDescription } from "@/lib/seo/description";
import type { Metadata } from "next";
import SeoLandingPage from "@/components/seo/SeoLandingPage";
import { healthCheckupPackagesBangalore } from "@/lib/seoPages/data/healthCheckupPackagesBangalore";

export const metadata: Metadata = {
  title: "Health Checkup Packages by Age & Need, Bangalore | QXL",
  description: fitDescription("Doctor-curated health checkup packages in Bangalore — executive, senior citizen, women's, men's, diabetes & heart panels. Home collection (free above ₹1,000), NABL lab."),
  alternates: {
    canonical: "https://qxldiagnostics.com/health-checkup-packages-bangalore",
  },
};

export default function Page() {
  return <SeoLandingPage data={healthCheckupPackagesBangalore} />;
}
