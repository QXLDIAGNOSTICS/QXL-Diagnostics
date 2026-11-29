import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Lab Test Directory | Individual Blood & Diagnostic Tests",
  description:
    "Every QXL lab test in Bangalore with price, sample, preparation and report time. NABL-accredited lab with free home sample collection.",
  alternates: { canonical: "/tests" },
  openGraph: {
    title: "Lab Test Directory | QXL Diagnostics",
    description: "Browse individual lab tests with prices, preparation instructions, and turnaround times.",
    url: "https://qxldiagnostics.com/tests",
  },
};

export default function TestsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
