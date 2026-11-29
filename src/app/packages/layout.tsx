import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Health Checkup Packages | Full Body & Speciality Panels",
  description:
    "Full body checkup, diabetes, cardiac, women's health and speciality packages in Bangalore. NABL-accredited QXL lab, free home sample collection.",
  alternates: { canonical: "/packages" },
  openGraph: {
    title: "Health Checkup Packages | QXL Diagnostics",
    description: "Full body checkup and speciality health packages with home sample collection in Bengaluru.",
    url: "https://qxldiagnostics.com/packages",
  },
};

export default function PackagesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
