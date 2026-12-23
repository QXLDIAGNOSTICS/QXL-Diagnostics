import { DEFAULT_OG_IMAGE } from "@/lib/seo/ogImage";
import type { Metadata } from "next";

const TITLE = "Precision Medicine Testing in Bengaluru | QXL Diagnostics";
const DESCRIPTION =
  "Precision medicine testing at QXL Diagnostics, a doctor-led, NABL-accredited laboratory in Bengaluru. Contact the lab team about test availability.";
const URL = "https://qxldiagnostics.com/precision-medicine";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: URL },
  openGraph: { images: [DEFAULT_OG_IMAGE], title: TITLE, description: DESCRIPTION, url: URL, siteName: "QXL Diagnostics", locale: "en_IN", type: "website" },
};

export default function PrecisionMedicineLayout({ children }: { children: React.ReactNode }) {
  return children;
}
