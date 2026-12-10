"use client";

import { usePathname } from "next/navigation";
import dynamic from "next/dynamic";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { AuthProvider } from "@/lib/useAuth";
import { SiteSettingsProvider } from "@/lib/useSiteSettings";

import WhatsAppButton from "@/components/WhatsAppButton";
import { AiReferralTracker } from "@/components/AiReferralTracker";

const AiChat = dynamic(() => import("@/components/AiChat"), { ssr: false });

export default function ClientLayoutWrapper({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAdminRoute = pathname?.startsWith("/admin");
  const isEmbedRoute = pathname?.startsWith("/health-tools/embed");
  const isNoFooterRoute = pathname === "/login" || pathname === "/tests";
  // Nipah awareness article: no booking chat or WhatsApp prompt, so nothing reads as a Nipah test offer.
  const isNoBookingPromptRoute = pathname?.endsWith("/blog/nipah-virus-symptoms-diagnosis-prevention");

  if (isEmbedRoute) {
    return <>{children}</>;
  }

  return (
    <AuthProvider>
      <SiteSettingsProvider>
        {!isAdminRoute && <Header />}
        <main className={!isAdminRoute ? "pb-[60px] md:pb-0" : ""}>{children}</main>
        {!isAdminRoute && !isNoFooterRoute && <Footer />}
        {!isAdminRoute && !isNoFooterRoute && !isNoBookingPromptRoute && <AiChat />}
        {!isAdminRoute && !isNoBookingPromptRoute && <WhatsAppButton />}
        <AiReferralTracker />
      </SiteSettingsProvider>
    </AuthProvider>
  );
}
