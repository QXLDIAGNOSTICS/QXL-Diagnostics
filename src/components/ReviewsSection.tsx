"use client";
import React, { useEffect, useState } from "react";
import { Star, Quote } from "lucide-react";
import { api, type ReviewItem } from "../lib/api";

export default function ReviewsSection({ decorativeHeading = false }: { decorativeHeading?: boolean }) {
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const Heading = decorativeHeading ? 'p' : 'h2';

  useEffect(() => {
    // Only reviews published from the admin panel; the section stays hidden when there are none.
    let cancelled = false;
    api.reviews
      .list(50, 0)
      .then(({ items }) => {
        if (cancelled || !items?.length) return;
        setReviews(items);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  if (reviews.length === 0) return null;

  return (
    <section className="py-16 bg-white border-t border-gray-100">
      <div className="max-w-[1260px] mx-auto px-4 w-full">
        <div className="text-center mb-10">
          <span className="inline-block bg-blue-50 text-[#2563eb] text-[10px] font-extrabold px-3 py-1 rounded-full uppercase tracking-widest mb-2">
            Patient Reviews
          </span>
          <Heading className="text-[#0f2d5e] text-3xl font-extrabold mb-3">What Our Patients Say</Heading>
        </div>

        <style dangerouslySetInnerHTML={{ __html: `
          @keyframes slide-left {
            0% { transform: translateX(0); }
            100% { transform: translateX(-50%); }
          }
          .animate-marquee {
            animation: slide-left 90s linear infinite;
          }
          .marquee-container:hover .animate-marquee {
            animation-play-state: paused;
          }
        `}} />
        
        <div className="flex overflow-hidden marquee-container w-full relative py-2">
          {/* Fading Edges */}
          <div className="absolute left-0 top-0 bottom-0 w-16 md:w-32 bg-gradient-to-r from-white to-transparent z-10 pointer-events-none"></div>
          <div className="absolute right-0 top-0 bottom-0 w-16 md:w-32 bg-gradient-to-l from-white to-transparent z-10 pointer-events-none"></div>
          
          {/* Single track: original + duplicate side-by-side for seamless loop */}
          <div className="flex gap-5 animate-marquee" style={{ width: 'max-content' }}>
            {[...reviews, ...reviews].map((r, idx) => (
              <div key={`${r.id}-${idx}`} className="w-[300px] sm:w-[350px] bg-[#f8faff] rounded-2xl border border-gray-100 p-6 relative flex-shrink-0 whitespace-normal hover:shadow-md transition-shadow">
                <Quote className="w-6 h-6 text-blue-200 absolute top-5 right-5" />
                <div className="flex items-center gap-1 mb-3">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <Star
                      key={i}
                      className={`w-3.5 h-3.5 ${i <= r.rating ? "fill-amber-400 text-amber-400" : "text-gray-300"}`}
                    />
                  ))}
                </div>
                <p className="text-slate-600 text-[13px] sm:text-sm leading-relaxed mb-4">&ldquo;{r.content}&rdquo;</p>
                <div className="mt-auto">
                  <p className="font-extrabold text-[#0f2d5e] text-sm">{r.author_name}</p>
                  {r.source && <p className="text-slate-600 text-xs mt-0.5">via {r.source}</p>}
                </div>
              </div>
            ))}
          </div>

          {/* Hidden — replaced by inline duplicate above */}
          <div className="hidden" aria-hidden="true">
            {null /* content moved to combined array above */}
          </div>
        </div>
      </div>
    </section>
  );
}
