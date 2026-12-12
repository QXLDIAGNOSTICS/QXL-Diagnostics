import type { Metadata } from "next";
import Script from "next/script";
import "./globals.css";
import { Suspense } from "react";
import InitializeApp from "@/components/InitializeApp";
import ChatGPTTracker from "@/components/ChatGPTTracker";
import ThirdPartyTags from "@/components/ThirdPartyTags";
import ConsentBanner from "@/components/ConsentBanner";
import WebVitalsReporter from "@/components/WebVitalsReporter";
import AiChat from "@/components/AiChat";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ClientLayoutWrapper from "@/components/ClientLayoutWrapper";
import { JsonLd } from "@/components/qxl/JsonLd";
import { SensitivePageGuard } from "@/components/qxl/SensitivePageGuard";
import { ContactClickTracking } from "@/components/qxl/ContactClickTracking";
import { siteGraph } from "@/lib/qxl/schema";
import { facts } from "@/lib/qxl/facts";
import { requirePageMeta } from "@/lib/qxl/meta";
import "@/components/qxl/qxl.css";

const geistSans = { variable: "font-sans" };
const geistMono = { variable: "font-mono" };


export const viewport = {
  themeColor: "#2563eb",
};

const HOME = requirePageMeta("/");

export const metadata: Metadata = {
  metadataBase: new URL("https://qxldiagnostics.com"),
  icons: {
    icon: "/icon.png",
    shortcut: "/icon.png",
    apple: "/icon.png",
  },
  title: {
    default: HOME.title,
    template: "%s",
  },
  alternates: {
    // "./" resolves to each page's own path, so pages without an explicit canonical
    // self-canonicalise instead of all pointing at the homepage.
    canonical: "./",
    types: { "application/rss+xml": [{ url: "/blog/feed.xml", title: "QXL Diagnostics Health Articles" }] },
  },
  description: HOME.description,
  manifest: "/manifest.json",
  authors: [{ name: "QXL Diagnostics" }],
  creator: "QXL Diagnostics",
  publisher: facts.brand.legalName,
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: "https://qxldiagnostics.com",
    siteName: "QXL Diagnostics",
    title: HOME.title,
    description: HOME.description,
    images: [
      {
        url: "https://res.cloudinary.com/btjglif5/image/upload/c_fill,w_1200,h_630,f_auto,q_auto/v1784150719/Assets-QXL/legacy-assets/images/banners/qxl_hero_1_1781507207090.jpg",
        width: 1200,
        height: 630,
        alt: "QXL Diagnostics Lab Bengaluru",
      },
    ],
  },

  twitter: {
    card: "summary_large_image",
    title: HOME.title,
    description: HOME.description,
    images: [
      "https://res.cloudinary.com/btjglif5/image/upload/c_fill,w_1200,h_630,f_auto,q_auto/v1784150719/Assets-QXL/legacy-assets/images/banners/qxl_hero_1_1781507207090.jpg",
    ],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  other: {
    "geo.region": "IN-KA",
    "geo.placename": "Bengaluru",
    "dc.coverage": "Bengaluru, Karnataka, India",
    "nabl-accreditation": "NABLM1126KA10694",
    "lab-iso-standard": "ISO 15189:2022",
  },
  // Tokens come from Google Search Console and Bing Webmaster Tools; nothing is printed until they are set.
  verification: {
    ...(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION ? { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION } : {}),
    ...(process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION ? { other: { "msvalidate.01": process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION } } : {}),
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en-IN"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <Script id="pwa-init">
          {`
            window.deferredPWAInstallPrompt = null;
            window.addEventListener('beforeinstallprompt', (e) => {
              e.preventDefault();
              window.deferredPWAInstallPrompt = e;
            });
          `}
        </Script>
        {/* ── Google Translate: define init callback BEFORE the script loads ── */}
        <Script id="google-translate-init">
          {`
            window.googleTranslateElementInit = function() {
              try {
                new window.google.translate.TranslateElement(
                  {
                    pageLanguage: 'en',
                    includedLanguages: 'en,hi,kn,ta,te,ml',
                    layout: window.google.translate.TranslateElement.InlineLayout.SIMPLE,
                    autoDisplay: false,
                    multilanguagePage: false,
                  },
                  'google_translate_element'
                );
                // Apply the stored language preference
                var saved = '';
                try { saved = localStorage.getItem('qxl_language') || 'en'; } catch(e){}
                if (saved && saved !== 'en') {
                  var apply = function(retries) {
                    var sel = document.querySelector('.goog-te-combo');
                    if (sel) {
                      sel.value = saved;
                      sel.dispatchEvent(new Event('change'));
                    } else if (retries > 0) {
                      setTimeout(function(){ apply(retries - 1); }, 250);
                    }
                  };
                  setTimeout(function(){ apply(12); }, 400);
                }
              } catch(e) { console.warn('Google Translate init failed', e); }
            };
          `}
        </Script>
        {/* ── Load Google Translate widget ── */}
        <Script
          id="google-translate-script"
          src="https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit"
          strategy="lazyOnload"
        />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://res.cloudinary.com" />
        <link rel="dns-prefetch" href="https://res.cloudinary.com" />
        <link rel="dns-prefetch" href="https://bzrcdn.openai.com" />
        <link rel="dns-prefetch" href="https://www.googletagmanager.com" />
        <link
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;600;700;800&family=Inter:wght@400;600;700&family=Noto+Sans:wght@400;600;700&display=swap"
          rel="stylesheet"
        />
        {/* One sitewide graph: organisation, website, both labs, five doctors (src/data/facts.json). */}
        <JsonLd data={siteGraph()} />
        {/* Third-party tags are consent- and route-gated: see <ThirdPartyTags /> (audit QXL-010). */}
      </head>
      <body className="min-h-full flex flex-col relative selection:bg-sky-200 selection:text-blue-900">
        <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-[100000] focus:px-4 focus:py-2 focus:bg-[#2563eb] focus:text-white focus:font-extrabold focus:rounded-lg shadow-lg">
          Skip to main content
        </a>
         {/* Global Pure White Background */}
         <div className="fixed inset-0 -z-50 pointer-events-none bg-white" />

        {/* Hidden Google Translate mount point — must be first in body */}
        <div
          id="google_translate_element"
          style={{ position: "absolute", top: "-9999px", left: "-9999px", visibility: "hidden" }}
          aria-hidden="true"
        />
        <InitializeApp />
        <WebVitalsReporter />
        <Suspense fallback={null}>
          <ChatGPTTracker />
        </Suspense>
        <SensitivePageGuard />
        <ContactClickTracking />
        <ThirdPartyTags />
        <ConsentBanner />
        <ClientLayoutWrapper>{children}</ClientLayoutWrapper>
        <Script src="/main.js" strategy="lazyOnload" />
      </body>
    </html>
  );
}

