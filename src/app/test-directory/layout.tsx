import { DEFAULT_OG_IMAGE } from "@/lib/seo/ogImage";
import type { Metadata } from "next";

// Audit B12 (19 Dec 2026): /test-directory is a client page and was inheriting the homepage <title>.
const URL = "https://qxldiagnostics.com/test-directory";
const TITLE = "A–Z Lab Test Directory | Prices, Sample & Report Time | QXL Bengaluru";
const DESCRIPTION =
  "Every blood and urine test offered by QXL Diagnostics, Bengaluru, from A to Z, with price, sample type, fasting and report time. Home collection 6 AM–9 PM.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: URL },
  openGraph: { images: [DEFAULT_OG_IMAGE], title: TITLE, description: DESCRIPTION, url: URL, siteName: "QXL Diagnostics", locale: "en_IN", type: "website" },
};

export default function TestDirectoryLayout({ children }: { children: React.ReactNode }) {
  return children;
}
