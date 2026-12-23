import { DEFAULT_OG_IMAGE } from "@/lib/seo/ogImage";
import type { Metadata } from "next";

const TITLE = "Blood Test & Home Collection FAQs | QXL Diagnostics Bengaluru";
const DESCRIPTION =
  "Answers on fasting, home sample collection, charges, report times, NABL accreditation, packages and privacy from QXL Diagnostics, Bengaluru.";
const URL = "https://qxldiagnostics.com/faq";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: URL },
  openGraph: { images: [DEFAULT_OG_IMAGE], title: TITLE, description: DESCRIPTION, url: URL, siteName: "QXL Diagnostics", locale: "en_IN", type: "website" },
};

export default function FaqLayout({ children }: { children: React.ReactNode }) {
  return children;
}
