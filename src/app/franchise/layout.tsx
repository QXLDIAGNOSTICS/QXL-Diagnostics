import { DEFAULT_OG_IMAGE } from "@/lib/seo/ogImage";
import type { Metadata } from "next";

const TITLE = "Diagnostic Lab Franchise & Collection Centre | QXL Diagnostics";
const DESCRIPTION =
  "Partner with QXL Diagnostics in Bengaluru: lab franchise, collection centres, hospital laboratory management and lab-to-lab referral testing. Enquire online.";
const URL = "https://qxldiagnostics.com/franchise";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: URL },
  openGraph: { images: [DEFAULT_OG_IMAGE], title: TITLE, description: DESCRIPTION, url: URL, siteName: "QXL Diagnostics", locale: "en_IN", type: "website" },
};

export default function FranchiseLayout({ children }: { children: React.ReactNode }) {
  return children;
}
