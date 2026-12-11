"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight, ArrowRight, ShieldAlert } from "lucide-react";

interface NipahSlide {
  src: string;
  title: string;
  alt: string;
}

const NIPAH_SLIDES: NipahSlide[] = [
  {
    src: "/images/nipah/nipah-awareness-1.webp",
    title: "Nipah Virus: Awareness, Not Panic — Signs, Prevention & Care",
    alt: "QXL Diagnostics Nipah Virus public health awareness infographic covering spread, early symptoms, emergency warning signs, and prevention.",
  },
  {
    src: "/images/nipah/nipah-awareness-2.webp",
    title: "Nipah Virus (NiV) Public Health Guide & Dec 2026 Update",
    alt: "Nipah Virus (NiV) Public Health Guide showing transmission pathways, clinical severity, prevention protocols, and diagnosis.",
  },
  {
    src: "/images/nipah/nipah-awareness-3.webp",
    title: "Nipah Virus: Symptoms, Prevention & RT-PCR Referral Guidance",
    alt: "QXL Diagnostics 4-column Nipah Virus guide detailing symptoms, preventive hygiene, and designated RT-PCR laboratory referral.",
  },
  {
    src: "/images/nipah/nipah-awareness-4.webp",
    title: "Community Action & Protection Guide: Myths vs. Facts",
    alt: "Nipah Virus Community Action and Protection Guide covering isolation steps, orchard safety, myths vs facts, and caregiver protocols.",
  },
  {
    src: "/images/nipah/nipah-awareness-5.webp",
    title: "Evidence-Based Infection Control & Care Advisory",
    alt: "Nipah Virus awareness infographic detailing early symptoms, transmission routes, prevention steps, and hospital assessment advisory.",
  },
  {
    src: "/images/nipah/nipah-awareness-6.webp",
    title: "Nipah Virus: Karnataka Health Advisory",
    alt: "Nipah Virus Karnataka Health Advisory outlining key facts, transmission routes, warning symptoms, and precautions.",
  },
];

export default function NipahAwarenessSlider({
  variant = "homepage",
  lang = "en-IN",
}: {
  variant?: "homepage" | "article";
  lang?: "en-IN" | "kn-IN";
}) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const id = setInterval(() => {
      setActive((prev) => (prev + 1) % NIPAH_SLIDES.length);
    }, 5500);
    return () => clearInterval(id);
  }, [paused]);

  const prev = () => setActive((p) => (p - 1 + NIPAH_SLIDES.length) % NIPAH_SLIDES.length);
  const next = () => setActive((p) => (p + 1) % NIPAH_SLIDES.length);

  const isKn = lang === "kn-IN";

  return (
    <section
      aria-label={isKn ? "ನಿಫಾ ವೈರಸ್ ಸಾರ್ವಜನಿಕ ಆರೋಗ್ಯ ಮಾರ್ಗದರ್ಶಿ ಸ್ಲೈಡ್‌ಗಳು" : "Nipah Virus Public Health Awareness Slides"}
      className={variant === "homepage" ? "py-6 sm:py-8 bg-[#f8fafc]" : "mt-8"}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className={variant === "homepage" ? "max-w-[1260px] mx-auto px-4 w-full" : "w-full"}>
        <div className="rounded-3xl border border-slate-200/80 bg-white p-4 sm:p-6 shadow-sm">
          {/* Header Row */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
            <div className="flex items-start sm:items-center gap-2.5">
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700 border border-teal-200/70">
                <ShieldAlert className="h-4 w-4" aria-hidden />
              </span>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                  {isKn ? "ಸಾರ್ವಜನಿಕ ಆರೋಗ್ಯ ಜಾಗೃತಿ" : "Public Health Awareness · Dec 2026"}
                </p>
                <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 leading-tight">
                  {isKn
                    ? "ನಿಫಾ ವೈರಸ್ (NiV) — ಲಕ್ಷಣಗಳು, ತಡೆಗಟ್ಟುವಿಕೆ ಮತ್ತು ತುರ್ತು ಮಾರ್ಗದರ್ಶಿ"
                    : "Nipah Virus (NiV) — Symptoms, Prevention & Medical Advisory"}
                </h2>
              </div>
            </div>

            <div className="flex items-center gap-2 self-end sm:self-auto">
              <span className="text-xs font-semibold text-slate-500 mr-1">
                {active + 1} / {NIPAH_SLIDES.length}
              </span>
              <button
                type="button"
                onClick={prev}
                aria-label="Previous Nipah slide"
                className="h-8 w-8 rounded-full border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={next}
                aria-label="Next Nipah slide"
                className="h-8 w-8 rounded-full border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Main 16:9 Slide Frame */}
          <div className="relative w-full aspect-[16/9] rounded-2xl overflow-hidden bg-slate-100 border border-slate-200/70">
            {NIPAH_SLIDES.map((slide, idx) => (
              <div
                key={slide.src}
                className={`absolute inset-0 transition-opacity duration-500 ${
                  idx === active ? "opacity-100 z-10" : "opacity-0 pointer-events-none z-0"
                }`}
              >
                <Image
                  src={slide.src}
                  alt={slide.alt}
                  fill
                  sizes={variant === "homepage" ? "(max-width: 1260px) 100vw, 1200px" : "(max-width: 768px) 100vw, 768px"}
                  className="object-contain bg-white"
                  priority={idx === 0}
                />
              </div>
            ))}
          </div>

          {/* Caption + Thumbnails + Optional Blog Link */}
          <div className="mt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-1.5 flex-wrap">
              {NIPAH_SLIDES.map((slide, idx) => (
                <button
                  key={slide.src}
                  type="button"
                  onClick={() => setActive(idx)}
                  aria-label={`View slide ${idx + 1}: ${slide.title}`}
                  className={`h-2 rounded-full transition-all cursor-pointer ${
                    idx === active ? "w-7 bg-[#075e91]" : "w-2 bg-slate-300 hover:bg-slate-400"
                  }`}
                />
              ))}
              <span className="ml-2 text-xs font-medium text-slate-600 line-clamp-1">
                {NIPAH_SLIDES[active].title}
              </span>
            </div>

            {variant === "homepage" && (
              <Link
                href="/blog/nipah-virus-symptoms-diagnosis-prevention"
                className="inline-flex items-center gap-1.5 text-sm font-bold text-[#075e91] hover:underline shrink-0"
              >
                Read Full Nipah Guide
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

