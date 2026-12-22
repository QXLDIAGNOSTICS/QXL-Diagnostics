import { TestGuideInsert } from "@/components/test-guides/TestGuideInsert";
import type { Metadata } from "next";
import SeoLandingPage from "@/components/seo/SeoLandingPage";
import { kidneyFunctionTest } from "@/lib/seoPages/data/kidneyFunctionTest";

export const metadata: Metadata = {
  title: "Kidney Function Test (KFT) in Bangalore | QXL Diagnostics",
  description: "Kidney function test in Bangalore — creatinine, urea, eGFR, uric acid & electrolytes. Diabetes & BP kidney protection. Home collection (free above ₹1,000).",
  alternates: {
    canonical: "https://qxldiagnostics.com/kidney-function-test",
  },
};

export default function Page() {
  return (
    <>
      <SeoLandingPage data={kidneyFunctionTest} />
      <TestGuideInsert path="/kidney-function-test" />
    </>
  );
}
