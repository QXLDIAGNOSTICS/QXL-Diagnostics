import { DEFAULT_OG_IMAGE } from "@/lib/seo/ogImage";
import type { Metadata } from "next";
import { enAlternates } from "@/content/kn/common";

export const metadata: Metadata = {
  title: "Our Specialities | Super Speciality Diagnostic Panels",
  description:
    "Super speciality tests at QXL Diagnostics, Bengaluru: autoimmune, allergy, PCR, histopathology, neurology, haematology, cardiology, endocrinology and more.",
  alternates: enAlternates("/specialities"),
  openGraph: { images: [DEFAULT_OG_IMAGE],
    title: "Our Specialities | QXL Diagnostics",
    description: "Super speciality diagnostic panels reviewed by expert consultants in Bengaluru.",
    url: "https://qxldiagnostics.com/specialities",
  },
};

export default function SpecialitiesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
