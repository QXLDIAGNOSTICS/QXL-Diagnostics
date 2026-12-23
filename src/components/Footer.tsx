"use client";
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Phone, Mail, MapPin, ArrowRight } from 'lucide-react';
import { cmsStore } from '../lib/cmsStore';
import { useAuth } from '../lib/useAuth';
import { SOCIAL_LINKS, ISO_STANDARD, BUSINESS_HOURS } from '../lib/businessInfo';
import { optimizeCloudinaryUrl } from '../lib/cloudinary';
import { ConsentSettingsLink } from './ConsentBanner';

const FALLBACK_LOGO =
  "https://res.cloudinary.com/btjglif5/image/upload/f_auto,q_auto,w_400/v1784150021/Assets-QXL/legacy-assets/image/Logo_1.png";

const specialities = [
  { label: "Cardiology Biomarkers", href: "/specialities/cardiology" },
  { label: "Endocrinology", href: "/specialities/endocrinology" },
  { label: "Neurology Tests", href: "/specialities/neurology" },
  { label: "Oncology Markers", href: "/specialities/oncology" },
  { label: "Women's Health", href: "/specialities/womens-health" },
  { label: "Infectious Diseases", href: "/specialities/infectious-diseases" },
  { label: "Sexual Health & STIs", href: "/sexual-health" },
  { label: "Gastroenterology", href: "/specialities/gastroenterology" },
  { label: "Haematology", href: "/specialities/hematology" },
  { label: "Bone Disorders", href: "/specialities/bone-disorders" },
  { label: "Urology", href: "/specialities/urology" },
];

/** Deep navy base + frosted glass panels matching QXL design mockup. */
const moreServices = [
  { label: "Corporate Health Packages", href: "/corporate-health-packages" },
  { label: "24x7 Lab Testing", href: "/24x7-lab-testing-bangalore" },
  { label: "Doctor-Led Diagnostics", href: "/doctor-led-diagnostics" },
  { label: "Precision Medicine", href: "/precision-medicine" },
  { label: "Insights", href: "/insights" },
];

const BASE = "#082142";
const GLASS = "rgba(255, 255, 255, 0.04)";
const GLASS_BORDER = "1px solid rgba(255, 255, 255, 0.08)";
const GLASS_SOFT = "rgba(148, 163, 184, 0.06)";

export default function Footer() {
  const pathname = usePathname();
  const logoSrc = /^\/kn(\/|$)/.test(pathname ?? "") ? "/images/qxl-logo-kn.svg" : "/images/qxl-logo.svg";
  const { user } = useAuth();
  const year = new Date().getFullYear();
  const [settings, setSettings] = useState<any>({
    siteName: "QXL Diagnostics",
    logoText: "QXL",
    logoImage: FALLBACK_LOGO,
    contactPhone: "+91 9964 639 639",
    supportEmail: "info@qxldiagnostics.com",
    hqAddress: "3rd Floor, SLN Complex, Mysore Road, Kengeri, Bengaluru – 560 060",
    northHubAddress: "North City Specialities L Square, BB Road, opposite RMZ Galleria Mall, Ambedkar Colony, Yelahanka, Bengaluru – 560 064",
    workingHours: `Walk-in: Kengeri 7 AM–9 PM (24×7 Lab Processing) · Yelahanka 7 AM–9 PM · Home Collection 6 AM–9 PM · 24×7 Support: +91 9964 639 639`,
    whatsappNumber: "+91 9964 639 639",
    copyrightText: `© ${year} QXL Diagnostics. All rights reserved.`,
    footerDesc: "QXL Diagnostics is a NABL Accredited super speciality diagnostic laboratory in Bengaluru offering advanced pathology, molecular diagnostics, histopathology, and AI-assisted precision diagnostics.",
    navItems: [
      {label: "Home", href: "/", visible: true},
      {label: "QXL Collect Portal", href: "/collect", visible: true},
      {label: "About Us", href: "/about", visible: true},
      {label: "QXL at a Glance", href: "/about/facts", visible: true},
      {label: "Symptoms & Causes", href: "/health/symptoms-causes", visible: true},
      {label: "Free Health Tools", href: "/health-tools", visible: true},
      {label: "Careers", href: "/careers", visible: true},
      {label: "Hospital Lab Management", href: "/hospital-laboratory-management", visible: true},
      {label: "Founder & Consultants", href: "/team", visible: true},
      {label: "Clinical Health Blog", href: "/blog", visible: true},
      {label: "Our Specialities", href: "/specialities", visible: true},
      {label: "Packages", href: "/packages", visible: true},
      {label: "Find Nearest Centre", href: "/centers", visible: true},
      {label: "Blood Test at Home", href: "/blood-test-at-home", visible: true},
      {label: "My Bookings", href: "/dashboard", visible: true},
      {label: "My Reports", href: "/report", visible: true},
    ]
  });


  useEffect(() => {
    const loadSettings = () => setSettings(cmsStore.getSettings());
    loadSettings();
    window.addEventListener("cms-update", loadSettings);
    
    return () => window.removeEventListener("cms-update", loadSettings);
  }, []);

  return (
    <footer className={`relative overflow-hidden ${pathname !== "/" ? "hidden lg:block" : ""}`} style={{ zIndex: 1, background: BASE }}>


      {/* Subtle glass skin — faint highlights only, no color wash */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background:
              'radial-gradient(ellipse 80% 50% at 20% 0%, rgba(255,255,255,0.045) 0%, transparent 55%), radial-gradient(ellipse 60% 40% at 90% 100%, rgba(255,255,255,0.03) 0%, transparent 50%)',
          }}
        />
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'linear-gradient(180deg, rgba(255,255,255,0.03) 0%, transparent 18%, transparent 100%)',
          }}
        />
      </div>

      {/* Book a Test — frosted glass strip */}
      <div
        className="relative z-10"
        style={{
          background: GLASS,
          backdropFilter: 'blur(24px) saturate(140%)',
          WebkitBackdropFilter: 'blur(24px) saturate(140%)',
          borderBottom: GLASS_BORDER,
          boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.06)',
        }}
      >
        <div className="max-w-[1260px] mx-auto px-4 py-5 flex flex-col md:flex-row items-center justify-between gap-4 text-center md:text-left">
          <div>
            <h3 className="!text-white font-black text-[#ffffff] text-lg sm:text-xl tracking-tight" style={{ color: '#ffffff' }}>Book a Test Today</h3>
            <p className="!text-white/90 text-xs sm:text-sm font-semibold mt-0.5" style={{ color: 'rgba(255, 255, 255, 0.9)' }}>Home sample collection (free above ₹1,000) · NABL Accredited · Same-day reports available for many routine investigations (test-specific turnaround times apply)</p>
          </div>
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 justify-center shrink-0">
            <a
              href="https://wa.me/919964639639?text=Hi%2C%20I%20want%20to%20book%20a%20test%20at%20QXL%20Diagnostics"
              target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-extrabold px-4 py-2 rounded-full text-xs uppercase tracking-wide transition-all hover:scale-105 text-white whitespace-nowrap"
              style={{ background: '#25D366', boxShadow: '0 4px 16px rgba(37,211,102,0.3)' }}
            >
              <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/><path d="M11.999 2C6.477 2 2 6.477 2 12c0 1.89.525 3.66 1.438 5.168L2 22l4.998-1.417A9.954 9.954 0 0012 22c5.523 0 10-4.477 10-10S17.523 2 12 2z" fillRule="evenodd" clipRule="evenodd"/></svg>
              WhatsApp
            </a>
            <Link
              href="/book"
              className="inline-flex items-center gap-1.5 font-extrabold px-4 py-2 rounded-full text-xs uppercase tracking-wide text-white transition-all hover:scale-105 whitespace-nowrap"
              style={{
                background: '#2563EB',
                boxShadow: '0 4px 16px rgba(37, 99, 235,0.3)',
              }}
            >
              Book Now <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link
              href="/careers"
              className="inline-flex items-center gap-1.5 font-extrabold px-4 py-2 rounded-full text-xs uppercase tracking-wide text-white transition-all hover:scale-105 whitespace-nowrap"
              style={{
                background: 'rgba(255, 255, 255, 0.15)',
                border: '1px solid rgba(255, 255, 255, 0.3)',
                boxShadow: '0 4px 16px rgba(0,0,0,0.2)',
              }}
            >
              Careers
            </Link>
          </div>
        </div>
      </div>

      {/* Main Footer */}
      <div className="relative z-10 max-w-[1260px] mx-auto px-4 py-10 sm:py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-[1.35fr_0.8fr_0.9fr_1.15fr] gap-8 lg:gap-10">

          {/* Brand & Accreditation Column */}
          <div className="flex flex-col items-start text-left space-y-4">
            {/* Logo & NABL Badge Side-by-Side (Equal Height Aligned Cards) */}
            <div className="w-full max-w-[420px] flex items-stretch gap-2.5">
              <div
                className="flex-[0.9] min-w-0 h-[72px] px-3 py-2 rounded-2xl bg-white shadow-sm flex items-center justify-center overflow-hidden"
                style={{ border: GLASS_BORDER }}
              >
                <img
                  src={logoSrc}
                  alt="QXL Diagnostics"
                  width={180} height={50}
                  className="max-h-10 sm:max-h-11 max-w-full w-auto object-contain"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                    const fb = e.currentTarget.parentElement?.querySelector('.logo-text-footer') as HTMLElement;
                    if (fb) fb.classList.remove('hidden');
                  }}
                />
              </div>
              <div
                className="flex-[1.2] min-w-0 h-[72px] px-3 py-2 rounded-2xl bg-white shadow-sm flex flex-col items-center justify-center text-center overflow-hidden"
                style={{ border: GLASS_BORDER }}
              >
                <span className="text-[9.5px] font-black tracking-wider text-[#0f2d5e] leading-none whitespace-nowrap">
                  NABL ACCREDITED
                </span>
                <span className="text-[10.5px] sm:text-[11px] font-black text-[#1d4ed8] leading-tight mt-1 whitespace-nowrap tracking-tight">
                  NABLM1126KA10694
                </span>
                <span className="text-[9px] font-bold text-slate-600 leading-none mt-1 whitespace-nowrap">
                  Kengeri · ISO 15189:2022
                </span>
              </div>
            </div>
            <span className="logo-text-footer font-black text-xl text-white block hidden">{settings.logoText || "QXL"}</span>
            <p className="text-slate-200 text-xs leading-relaxed font-medium max-w-sm">
              {settings.footerDesc}
            </p>
          </div>

          {/* Quick Links Column (2-Column Grid on Mobile) */}
          <div className="text-left">
            <p className="font-black text-[#2563EB] text-[11px] uppercase tracking-wider mb-3 pb-1 border-b border-sky-500/20">Quick Links</p>
            <ul className="grid grid-cols-2 md:grid-cols-1 gap-x-3 gap-y-2">
              {(settings.navItems || []).filter((l: any) => l.visible !== false).map((l: any) => {
                let label = l.label, href = l.href;
                if (!user && (l.label === "My Bookings" || l.label === "My Reports")) href = `/login?redirect=${encodeURIComponent(l.href)}`;
                if (String(l.label).toLowerCase() === "login") { label = user ? "Profile" : "Login"; href = user ? "/profile" : "/login"; }
                return (
                  <li key={label}>
                    <Link href={href} className="text-slate-200 hover:text-[#2563EB] text-xs font-semibold transition-all flex items-center gap-1.5 group">
                      <span className="w-1 h-1 rounded-full bg-[#2563EB]/60 flex-shrink-0" />
                      <span className="truncate">{label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Specialities Column (2-Column Grid on Mobile) */}
          <div className="text-left">
            <p className="font-black text-[#2563EB] text-[11px] uppercase tracking-wider mb-3 pb-1 border-b border-sky-500/20">Specialities</p>
            <ul className="grid grid-cols-2 md:grid-cols-1 gap-x-3 gap-y-2">
              {specialities.map((l) => (
                <li key={l.label}>
                  <Link href={l.href} className="text-slate-200 hover:text-[#2563EB] text-xs font-semibold transition-all flex items-center gap-1.5 group">
                    <span className="w-1 h-1 rounded-full bg-[#2563EB]/60 flex-shrink-0" />
                    <span className="truncate">{l.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact Us Column */}
          <div className="text-left">
            <p className="font-black text-[#2563EB] text-[11px] uppercase tracking-wider mb-3 pb-1 border-b border-sky-500/20">Contact Us</p>
            <ul className="space-y-3">
              <li className="flex items-start gap-2.5">
                <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5 bg-sky-500/10 border border-sky-500/20">
                  <MapPin className="w-3.5 h-3.5 text-[#2563EB]" />
                </div>
                <div>
                  <p className="text-white text-xs font-bold mb-0.5">Main Lab (Kengeri)</p>
                  <p className="text-slate-200 text-[11px] font-medium leading-relaxed">3rd Floor, SLN Complex, Mysore Road, Kengeri, Bengaluru – 560060</p>
                </div>
              </li>
              <li className="flex items-start gap-2.5">
                <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5 bg-sky-500/10 border border-sky-500/20">
                  <MapPin className="w-3.5 h-3.5 text-[#2563EB]" />
                </div>
                <div>
                  <p className="text-white text-xs font-bold mb-0.5">North Hub (Yelahanka)</p>
                  <p className="text-slate-200 text-[11px] font-medium leading-relaxed">North City Specialities L Square, BB Road, opposite RMZ Galleria Mall, Ambedkar Colony, Yelahanka, Bengaluru – 560064</p>
                </div>
              </li>
              <li className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 bg-sky-500/10 border border-sky-500/20">
                  <Phone className="w-3.5 h-3.5 text-[#2563EB]" />
                </div>
                <div>
                  <a href="tel:+919964639639" className="text-white text-xs font-extrabold hover:text-[#2563EB] transition-colors">
                    +91 9964 639 639
                  </a>
                  <span className="text-slate-300 text-[10px] font-semibold block">Walk-in 7 AM – 9 PM · 24×7 Support</span>
                </div>
              </li>
              <li className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 bg-sky-500/10 border border-sky-500/20">
                  <Mail className="w-3.5 h-3.5 text-[#2563EB]" />
                </div>
                <a href="mailto:info@qxldiagnostics.com" className="text-slate-200 text-xs font-medium hover:text-[#2563EB] transition-colors truncate">
                  info@qxldiagnostics.com
                </a>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* English Trust Identifier */}
      <div className="relative z-10 border-t border-white/10 bg-black/25 py-3 px-4 text-center">
        <div className="max-w-[1260px] mx-auto">
          <p className="text-slate-200 text-xs sm:text-[13px] font-bold tracking-wide">
            QXL Diagnostics — Doctor-Led NABL Accredited Diagnostic Laboratory in Bengaluru
          </p>
          <p className="text-slate-400 text-[11px] sm:text-xs mt-0.5 font-medium">
            Trusted pathology, clinical biochemistry, molecular diagnostics, and doorstep sample collection across Bengaluru.
          </p>
        </div>
      </div>

      {/* Service pages that no other page links to */}
      <nav aria-label="More services" className="relative z-10 max-w-[1260px] mx-auto px-4 pb-5 flex flex-wrap justify-center gap-x-5 gap-y-2 text-xs font-semibold">
        {moreServices.map((l) => (
          <Link key={l.href} href={l.href} className="text-slate-200 hover:text-white transition-colors py-1">{l.label}</Link>
        ))}
      </nav>

      {/* Bottom bar — with pb-20 on mobile to avoid overlapping fixed mobile nav bar */}
      <div
        className="relative z-10"
        style={{
          borderTop: GLASS_BORDER,
          background: 'rgba(0,0,0,0.35)',
          backdropFilter: 'blur(16px)',
        }}
      >
        <div className="max-w-[1260px] mx-auto px-4 pt-4 pb-20 lg:pb-5 flex flex-col md:flex-row items-center justify-between gap-3 text-center">
          <p className="text-slate-200 text-[11px] font-medium">
            {settings.copyrightText || `© ${year} QXL Diagnostics. All rights reserved.`}
          </p>
          <p className="text-slate-300 text-[11px] font-semibold text-center">
            NABL Accredited ({ISO_STANDARD}): Kengeri NABLM1126KA10694 · North Hub, Yelahanka MC-10025 · Bengaluru, Karnataka
          </p>
          <div className="flex items-center justify-center gap-3 flex-wrap my-1">
            <div className="flex items-center gap-2.5 shrink-0">
              {[
                { href: SOCIAL_LINKS.facebook, label: "Facebook", path: "M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" },
                { href: SOCIAL_LINKS.instagram, label: "Instagram", path: null, isInsta: true },
                { href: SOCIAL_LINKS.linkedin, label: "LinkedIn", path: null, isLi: true },
              ].map(s => (
                <Link key={s.label} href={s.href} target="_blank" rel="noopener noreferrer"
                  className="w-8 h-8 rounded-full flex items-center justify-center transition-all hover:scale-110"
                  style={{ background: GLASS, border: GLASS_BORDER }}
                  aria-label={s.label}>
                  {s.path && (
                    <svg className="w-4 h-4 text-white/60" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><path d={s.path} /></svg>
                  )}
                  {s.isInsta && (
                    <svg className="w-4 h-4 text-white/60" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><rect width="20" height="20" x="2" y="2" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/></svg>
                  )}
                  {s.isLi && (
                    <svg className="w-4 h-4 text-white/60" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/><rect width="4" height="12" x="2" y="9"/><circle cx="4" cy="4" r="2"/></svg>
                  )}
                </Link>
              ))}
            </div>
            <div className="w-px h-4 mx-1 bg-white/10 hidden sm:block shrink-0" />
            <div className="flex items-center gap-2.5 shrink-0 text-xs font-semibold whitespace-nowrap">
              <Link href="/careers" className="text-slate-200 hover:text-[#2563EB] transition-colors">Careers</Link>
              <span className="text-white/30 text-[10px]">•</span>
              <Link href="/privacy-policy" className="text-slate-200 hover:text-white transition-colors">Privacy Policy</Link>
              <span className="text-white/30 text-[10px]">•</span>
              <Link href="/terms" className="text-slate-200 hover:text-white transition-colors">Terms of Use</Link>
              <span className="text-white/30 text-[10px]">•</span>
              <Link href="/refund-and-cancellation-policy" className="text-slate-200 hover:text-white transition-colors">Refund &amp; Cancellation</Link>
              <span className="text-white/30 text-[10px]">•</span>
              <Link href="/editorial-policy" className="text-slate-200 hover:text-white transition-colors">Editorial Policy</Link>
              <span className="text-white/30 text-[10px]">•</span>
              <ConsentSettingsLink className="text-slate-200 hover:text-white transition-colors" />
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
