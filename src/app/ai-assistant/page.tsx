import type { Metadata } from "next";
import Link from "next/link";
import { PHONE_DISPLAY, WHATSAPP_LINK } from "@/lib/businessInfo";

export const metadata: Metadata = {
  title: "QXL Test & Booking Assistance | QXL Diagnostics",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <div className="container mx-auto px-4 py-16 max-w-3xl text-center space-y-6">
      <h1 className="text-3xl sm:text-4xl font-extrabold text-[#0f2d5e]">
        QXL Test &amp; Booking Assistance
      </h1>
      <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
        Find the right blood test, check fasting preparation, or book 6:00 AM – 9:00 PM home sample collection across Bengaluru.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <Link
          href="/book"
          className="bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-bold px-6 py-3 rounded-xl text-sm transition-colors"
        >
          Book a Test Online
        </Link>
        <Link
          href="/faq"
          className="bg-white border border-slate-200 hover:bg-slate-50 text-[#0f2d5e] font-bold px-6 py-3 rounded-xl text-sm transition-colors"
        >
          Read 174 Verified FAQs
        </Link>
        <a
          href={WHATSAPP_LINK}
          target="_blank"
          rel="noopener noreferrer"
          className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-6 py-3 rounded-xl text-sm transition-colors"
        >
          WhatsApp ({PHONE_DISPLAY})
        </a>
      </div>
    </div>
  );
}
