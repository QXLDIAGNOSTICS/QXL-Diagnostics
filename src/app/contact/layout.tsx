import { DEFAULT_OG_IMAGE } from "@/lib/seo/ogImage";
import type { Metadata } from "next";

export const metadata: Metadata = {
  // Audit B12: the title was just "Contact Us".
  title: { absolute: "Contact QXL Diagnostics | Kengeri & Yelahanka Labs, Bengaluru" },
  description:
    "Call or WhatsApp +91 9964 639 639, email info@qxldiagnostics.com, or visit our labs in Kengeri (Mysore Road) and Yelahanka. Walk-in 7 AM–9 PM, every day.",
  alternates: { canonical: "/contact" },
  openGraph: { images: [DEFAULT_OG_IMAGE],
    title: "Contact QXL Diagnostics",
    description: "Get in touch for lab test bookings, home sample collection, or support.",
    url: "https://qxldiagnostics.com/contact",
  },
};

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return children;
}
