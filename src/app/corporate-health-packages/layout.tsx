import { DEFAULT_OG_IMAGE } from "@/lib/seo/ogImage";
import type { Metadata } from "next";

const TITLE = "Corporate Health Packages in Bengaluru | QXL Diagnostics";
const DESCRIPTION =
  "Employee health check packages in Bengaluru from QXL Diagnostics, a doctor-led, NABL-accredited laboratory. Contact us to plan a programme for your team.";
const URL = "https://qxldiagnostics.com/corporate-health-packages";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: URL },
  openGraph: { images: [DEFAULT_OG_IMAGE], title: TITLE, description: DESCRIPTION, url: URL, siteName: "QXL Diagnostics", locale: "en_IN", type: "website" },
};

export default function CorporateHealthPackagesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
