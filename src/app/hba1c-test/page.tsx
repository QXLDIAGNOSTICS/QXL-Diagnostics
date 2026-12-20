import type { Metadata } from "next";
import SeoLandingPage from "@/components/seo/SeoLandingPage";
import { hba1cTest } from "@/lib/seoPages/data/hba1cTest";
import { alternatesFor } from "@/lib/qxl/alternates";

export const metadata: Metadata = {
  title: "HbA1c Test in Bangalore | No Fasting | QXL Diagnostics",
  description: "HbA1c test in Bangalore — your average blood sugar over 2-3 months. No fasting required, home collection (free above ₹1,000), same-day report from our NABL lab.",
  alternates: alternatesFor("/hba1c-test-bangalore"),
  openGraph: {
    title: "HbA1c Test in Bangalore | No Fasting | QXL Diagnostics",
    description: "HbA1c test in Bangalore — your average blood sugar over 2-3 months. No fasting required, home collection (free above ₹1,000), same-day report from our NABL lab.",
    url: "https://qxldiagnostics.com/hba1c-test-bangalore",
    siteName: "QXL Diagnostics",
    locale: "en_IN",
    type: "website",
    images: [
      {
        url: "https://res.cloudinary.com/btjglif5/image/upload/c_fill,w_1200,h_630,f_auto,q_auto/v1784150719/Assets-QXL/legacy-assets/images/banners/qxl_hero_1_1781507207090.jpg",
        width: 1200,
        height: 630,
        alt: "HbA1c Test in Bangalore — QXL Diagnostics",
      },
    ],
  },
};

export default function Page() {
  return <SeoLandingPage data={hba1cTest} />;
}
