import type { Metadata } from "next";
import { requirePageMeta } from "@/lib/qxl/meta";
import { enAlternates } from "@/content/kn/common";

export const metadata: Metadata = {
  title: requirePageMeta("/centers").title,
  description: requirePageMeta("/centers").description,
  alternates: enAlternates("/centers"),
  openGraph: {
    title: "Find Nearest Diagnostic Centre | QXL Diagnostics",
    description: "Locate the nearest NABL Accredited QXL Diagnostics collection centre in Bengaluru.",
    url: "https://qxldiagnostics.com/centers",
  },
};

export default function CentersLayout({ children }: { children: React.ReactNode }) {
  return children;
}
