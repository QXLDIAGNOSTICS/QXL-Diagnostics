import { DEFAULT_OG_IMAGE } from "@/lib/seo/ogImage";
import type { Metadata } from "next";

const TITLE = "Doctor Partnership with QXL Diagnostics, Bengaluru";
const DESCRIPTION =
  "Partner with QXL Diagnostics, a doctor-led, NABL-accredited laboratory in Bengaluru, for referral testing and home sample collection for your patients.";
const URL = "https://qxldiagnostics.com/doctor-partnership";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: URL },
  openGraph: { images: [DEFAULT_OG_IMAGE], title: TITLE, description: DESCRIPTION, url: URL, siteName: "QXL Diagnostics", locale: "en_IN", type: "website" },
};

export default function DoctorPartnershipLayout({ children }: { children: React.ReactNode }) {
  return children;
}
