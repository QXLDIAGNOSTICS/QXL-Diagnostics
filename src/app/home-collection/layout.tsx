import { fitDescription } from "@/lib/seo/description";
import { DEFAULT_OG_IMAGE } from "@/lib/seo/ogImage";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Home Sample Collection | Blood Test at Your Doorstep",
  description:
    fitDescription("Book a home sample collection (free above ₹1,000) with QXL Diagnostics in Bengaluru. Trained phlebotomy specialists, sterile equipment, cold-chain logistics, and same-day digital reports."),
  alternates: { canonical: "/home-collection" },
  openGraph: { images: [DEFAULT_OG_IMAGE],
    title: "Home Sample Collection | QXL Diagnostics",
    description: "Home sample collection (free above ₹1,000) in Bengaluru with trained phlebotomy specialists and same-day reports.",
    url: "https://qxldiagnostics.com/home-collection",
  },
};

export default function HomeCollectionLayout({ children }: { children: React.ReactNode }) {
  return children;
}
