import { DEFAULT_OG_IMAGE } from "@/lib/seo/ogImage";
import type { Metadata } from "next";
import { requirePageMeta } from "@/lib/qxl/meta";
import { alternatesFor } from "@/lib/qxl/alternates";

export const metadata: Metadata = {
  title: requirePageMeta("/packages").title,
  description: requirePageMeta("/packages").description,
  alternates: alternatesFor("/packages"),
  openGraph: { images: [DEFAULT_OG_IMAGE],
    title: "Health Checkup Packages | QXL Diagnostics",
    description: "Full body checkup and speciality health packages with home sample collection in Bengaluru.",
    url: "https://qxldiagnostics.com/packages",
  },
};

export default function PackagesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
