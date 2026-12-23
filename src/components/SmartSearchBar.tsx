"use client";

import { pushEvent } from "@/lib/qxl/analytics";
import React, { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Search,
  FileText,
  ArrowLeft,
  X,
  Clock,
  TrendingUp,
  Activity,
  Plus,
  Check,
  Trash2,
  ChevronRight,
  Sparkles,
} from "lucide-react";
import { parseCartItems, addItemToCart } from "@/lib/cart";
import { motion, AnimatePresence } from "framer-motion";
import { searchTests, type SearchHit } from "@/lib/search/testSearch";

interface SmartSearchBarProps {
  placeholder?: string;
  isMobile?: boolean;
}

interface TestMatch {
  id?: string;
  name: string;
  category: string;
  price: number;
  oldPrice?: number;
  fasting: string;
  tat: string;
  parameters: string;
  keywords: string[];
}

const POPULAR_SEARCHES = ["CBC", "Thyroid", "HbA1c", "Vitamin D", "Lipid Profile"];

// Search runs over the master catalogue (src/lib/masterCatalogue.ts), so the price shown here is the
// same as on test pages, /book and the cart. The old hand-typed list here had its own prices
// (Lipid ₹699, KFT ₹799) that disagreed with the rest of the site (audit A02, 19 Dec 2026).
function toTestMatch(hit: SearchHit): TestMatch {
  const m = hit.item.entry;
  return {
    id: m.id,
    name: m.name,
    category: m.category,
    price: m.price,
    oldPrice: m.mrp > m.price ? m.mrp : undefined,
    fasting: m.fastingInstruction || (m.fasting ? "Fasting required" : "No Fasting"),
    tat: m.tat,
    parameters: m.paramText,
    keywords: hit.item.aliases,
  };
}

export default function SmartSearchBar({
  placeholder = "Search tests, checkups or health concerns",
  isMobile = false,
}: SmartSearchBarProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [addedItems, setAddedItems] = useState<string[]>([]);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      const cart = parseCartItems(localStorage.getItem("qxl_cart"));
      setAddedItems(cart.map((i) => i.name));
      const recent = JSON.parse(localStorage.getItem("qxl_recent_searches") || '["Full Body Checkup", "CBC"]');
      setRecentSearches(recent);
    } catch {}

    const handleCartChange = () => {
      try {
        const cart = parseCartItems(localStorage.getItem("qxl_cart"));
        setAddedItems(cart.map((i) => i.name));
      } catch {}
    };

    window.addEventListener("cartChange", handleCartChange);
    return () => window.removeEventListener("cartChange", handleCartChange);
  }, []);

  const saveRecentSearch = (term: string) => {
    if (!term.trim()) return;
    const cleanTerm = term.trim();
    const updated = [cleanTerm, ...recentSearches.filter((t) => t.toLowerCase() !== cleanTerm.toLowerCase())].slice(0, 5);
    setRecentSearches(updated);
    try {
      localStorage.setItem("qxl_recent_searches", JSON.stringify(updated));
    } catch {}
  };

  const handleClearHistory = () => {
    setRecentSearches([]);
    try {
      localStorage.removeItem("qxl_recent_searches");
    } catch {}
  };

  const handleAddToCart = (test: TestMatch, e: React.MouseEvent) => {
    e.stopPropagation();
    addItemToCart({
      id: test.id || test.name.toLowerCase().replace(/\s+/g, "-"),
      name: test.name,
      price: test.price,
      fasting: test.fasting,
      tat: test.tat,
    });
    setAddedItems((prev) => [...prev.filter((n) => n.toLowerCase() !== test.name.toLowerCase()), test.name]);
  };

  // Perform intelligent search query evaluation
  const searchResult = query.trim() ? searchTests(query) : null;
  const matchedResults: TestMatch[] = searchResult ? searchResult.hits.map(toTestMatch) : [];

  // One event per settled query; the words typed are never sent.
  const resultCount = matchedResults.length;
  useEffect(() => {
    if (query.trim().length < 3) return;
    const id = window.setTimeout(() => pushEvent({ event: "search", result_count: resultCount }), 1200);
    return () => window.clearTimeout(id);
  }, [query, resultCount]);

  const handleSelectSearch = (term: string) => {
    setQuery(term);
    saveRecentSearch(term);
  };

  const [placeholderIdx, setPlaceholderIdx] = useState(0);

  const searchPrompts = [
    placeholder,
    "Search CBC, HbA1c, Thyroid or blood tests...",
    "Search symptoms like fever, fatigue, joint pain...",
    "Search packages like Full Body Checkup...",
    "Search Vitamin D, B12, Lipid or Liver tests..."
  ];

  useEffect(() => {
    const timer = setInterval(() => {
      setPlaceholderIdx(prev => (prev + 1) % searchPrompts.length);
    }, 3200);
    return () => clearInterval(timer);
  }, [searchPrompts.length]);

  return (
    <>
      {/* ── Standard Inline Search Bar Component with Animations ── */}
      <div
        onClick={() => {
          setIsOpen(true);
          setTimeout(() => inputRef.current?.focus(), 100);
        }}
        className={`group relative flex items-center w-full bg-white transition-all duration-300 cursor-pointer overflow-hidden ${
          isMobile
            ? "rounded-2xl border border-slate-200 hover:border-[#2563EB] px-3.5 py-2.5 gap-2.5 shadow-2xs hover:shadow-[0_4px_20px_rgba(37, 99, 235,0.18)]"
            : "rounded-xl border border-slate-200 hover:border-[#2563EB] py-3 px-3.5 gap-2.5 shadow-2xs hover:shadow-[0_4px_20px_rgba(37, 99, 235,0.18)]"
        }`}
      >
        {/* Subtle animated glowing background highlight on hover */}
        <div className="absolute inset-0 bg-gradient-to-r from-amber-400/0 via-amber-400/10 to-sky-400/0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />

        {/* Animated Search Icon */}
        <Search className="w-4 h-4 text-slate-400 group-hover:text-[#2563EB] group-hover:scale-110 transition-all duration-300 shrink-0" />

        {/* Cycling Text Animation */}
        <div className="flex-1 overflow-hidden h-5 relative flex items-center">
          <AnimatePresence mode="wait">
            <motion.span
              key={placeholderIdx}
              initial={{ opacity: 0, y: 7 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -7 }}
              transition={{ duration: 0.28, ease: "easeOut" }}
              className={`absolute inset-x-0 text-slate-400 select-none truncate ${
                isMobile ? "text-[13px] font-medium" : "text-[14px] font-medium"
              }`}
            >
              {query || searchPrompts[placeholderIdx]}
            </motion.span>
          </AnimatePresence>
        </div>

        {/* Upload Prescription Rx Icon Button */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            window.dispatchEvent(new CustomEvent("openPrescriptionModal"));
          }}
          className="relative flex items-center justify-center p-1.5 hover:bg-amber-50 rounded-xl transition-all cursor-pointer shrink-0 border-l border-slate-200/80 pl-2 group/rx z-10"
          title="Upload Prescription" aria-label="Upload prescription"
        >
          <FileText className="w-5 h-5 text-[#0f2d5e] group-hover/rx:text-[#2563EB] group-hover/rx:scale-110 transition-all duration-200" strokeWidth={1.8} />
          <span className="absolute -bottom-1 -right-1.5 w-3.5 h-3.5 bg-rose-500 rounded-full border border-white flex items-center justify-center shadow-2xs group-hover/rx:scale-110 transition-transform">
            <Plus className="w-2.5 h-2.5 text-white" strokeWidth={3.5} />
          </span>
        </button>
      </div>

      {/* ── DEDICATED SEARCH SCREEN (P0 Full-Screen Search Interface) ── */}
      {isOpen && (
        <div className="fixed inset-0 z-[100005] bg-white flex flex-col overflow-hidden animate-in fade-in duration-200">
          {/* Top Search Input Header */}
          <div className="bg-white border-b border-slate-200 p-3 sm:p-4 flex items-center gap-3 shrink-0 shadow-xs">
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center text-slate-700 hover:bg-slate-200 transition-colors shrink-0 cursor-pointer"
              aria-label="Close search"
            >
              <ArrowLeft className="w-5 h-5 text-[#0f2d5e]" />
            </button>

            <div className="flex-1 flex items-center bg-slate-50 border border-slate-200 focus-within:border-[#2563EB] rounded-2xl px-3.5 py-2.5 gap-2.5 shadow-inner">
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && query.trim()) {
                    saveRecentSearch(query);
                  }
                }}
                placeholder={placeholder}
                className="flex-1 bg-transparent border-none text-[#0f2d5e] placeholder-slate-400 text-sm font-bold focus:outline-none min-w-0"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="w-5 h-5 rounded-full bg-slate-300 flex items-center justify-center text-slate-700 shrink-0 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            {/* Prescription Rx Button */}
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                window.dispatchEvent(new CustomEvent("openPrescriptionModal"));
              }}
              className="w-9 h-9 rounded-full bg-amber-50 border border-[#BFDBFE] flex items-center justify-center text-[#2563EB] shrink-0 cursor-pointer"
              title="Upload Prescription" aria-label="Upload prescription"
            >
              <FileText className="w-4 h-4 text-[#2563EB]" />
            </button>
          </div>

          {/* Search Content Body */}
          <div className="flex-1 overflow-y-auto p-4 space-y-6">
            {/* If Query is Empty -> Show Recent Searches & Popular Searches */}
            {!query.trim() ? (
              <>
                {/* 1. Recent Searches */}
                {recentSearches.length > 0 && (
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-1.5">
                        <Clock className="w-4 h-4 text-slate-400" />
                        <h3 className="font-extrabold text-[#0f2d5e] text-xs uppercase tracking-wider">
                          Recent Searches
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={handleClearHistory}
                        className="text-[11px] font-extrabold text-red-500 hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" /> Clear
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {recentSearches.map((term) => (
                        <button
                          key={term}
                          type="button"
                          onClick={() => handleSelectSearch(term)}
                          className="px-3.5 py-1.5 bg-slate-100 hover:bg-amber-50 border border-slate-200 hover:border-[#BFDBFE] text-[#0f2d5e] font-bold text-xs rounded-xl transition-all cursor-pointer flex items-center gap-1.5 active:scale-95"
                        >
                          <span>{term}</span>
                          <ChevronRight className="w-3 h-3 text-slate-400" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* 2. Popular Searches (P0 Exact Requirement List) */}
                <div>
                  <div className="flex items-center gap-1.5 mb-3">
                    <TrendingUp className="w-4 h-4 text-[#2563EB]" />
                    <h3 className="font-extrabold text-[#0f2d5e] text-xs uppercase tracking-wider">
                      Popular Searches
                    </h3>
                  </div>

                  <div className="flex flex-wrap gap-2.5">
                    {POPULAR_SEARCHES.map((term) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => handleSelectSearch(term)}
                        className="px-4 py-2 bg-[#EFF6FF] hover:bg-[#FFF2D6] border border-[#BFDBFE] hover:border-[#2563EB] text-[#0f2d5e] font-black text-xs rounded-xl shadow-2xs transition-all cursor-pointer flex items-center gap-2 active:scale-95"
                      >
                        <span className="w-2 h-2 rounded-full bg-[#2563EB]" />
                        <span>{term}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              /* If User is Typing -> Intelligent Live Results */
              <div className="space-y-4" role="status" aria-live="polite">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <div className="flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-[#2563EB]" />
                    <span className="text-xs font-black text-slate-600 uppercase tracking-wider">
                      Intelligent Search Results ({matchedResults.length})
                    </span>
                  </div>
                  <span className="text-[11px] font-bold text-emerald-700">✓ Home Collection (free above ₹1,000)</span>
                </div>

                {matchedResults.length === 0 ? (
                  <div className="py-12 text-center space-y-3">
                    <p className="text-slate-500 font-extrabold text-sm">No exact test matches found for "{query}"</p>
                    <p className="text-slate-400 text-xs max-w-xs mx-auto font-medium">
                      {searchResult?.help?.message ||
                        "Try searching by medical abbreviation (e.g. CBC, LFT, KFT), symptom (e.g. fever, fatigue), or health package name."}
                    </p>
                    <div className="flex flex-wrap justify-center gap-2 text-xs font-bold">
                      <Link href="/upload-prescription" onClick={() => setIsOpen(false)} className="text-[#2563EB] underline">Upload prescription</Link>
                      <span className="text-slate-300">·</span>
                      <a href="https://wa.me/919964639639" target="_blank" rel="noopener noreferrer" className="text-[#2563EB] underline">Ask us on WhatsApp</a>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setIsOpen(false);
                        router.push("/book");
                      }}
                      className="inline-flex items-center gap-2 bg-[#2563EB] hover:bg-[#1D4ED8] !text-white font-black px-5 py-2.5 rounded-xl text-xs uppercase tracking-wider shadow-sm transition-all cursor-pointer"
                      style={{ color: "#ffffff" }}
                    >
                      <span className="!text-white font-black" style={{ color: "#ffffff" }}>Proceed to Custom Booking</span>
                      <ChevronRight className="w-4 h-4 text-white" />
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {matchedResults.map((test, idx) => {
                      const isAdded = addedItems.includes(test.name);
                      return (
                        <div
                          key={idx}
                          onClick={() => {
                            saveRecentSearch(test.name);
                            setIsOpen(false);
                            router.push(`/book?tests=${encodeURIComponent(test.name)}`);
                          }}
                          className="bg-white border border-slate-200 hover:border-[#2563EB] rounded-2xl p-3.5 flex items-center justify-between gap-3 shadow-2xs hover:shadow-xs transition-all cursor-pointer"
                        >
                          <div className="flex flex-col gap-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="bg-amber-50 text-[#2563EB] border border-[#BFDBFE] text-[9.5px] font-black px-2 py-0.5 rounded-full uppercase shrink-0">
                                {test.category}
                              </span>
                              <span className="font-extrabold text-[#0f2d5e] text-xs sm:text-sm leading-snug truncate">
                                {test.name}
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 text-[10.5px] text-slate-500 font-semibold mt-0.5">
                              <span>{test.parameters}</span>
                              <span>•</span>
                              <span className="text-emerald-700 font-bold">⏳ {test.fasting}</span>
                              <span>•</span>
                              <span className="text-sky-700 font-bold">⚡ {test.tat}</span>
                            </div>
                          </div>

                          <div className="flex items-center gap-3 shrink-0">
                            <div className="text-right">
                              <span className="font-black text-[#0f2d5e] text-sm block">₹{test.price}</span>
                              {test.oldPrice && (
                                <span className="text-[11px] text-slate-400 line-through font-bold block">₹{test.oldPrice}</span>
                              )}
                            </div>

                            <button
                              type="button"
                              onClick={(e) => handleAddToCart(test, e)}
                              className={`px-3.5 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer ${
                                isAdded
                                  ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                                  : "bg-[#2563EB] hover:bg-[#1D4ED8] !text-white shadow-xs active:scale-95"
                              }`}
                              style={!isAdded ? { color: "#ffffff" } : undefined}
                            >
                              {isAdded ? (
                                <>
                                  <Check className="w-3.5 h-3.5 text-emerald-700" />
                                  <span>Added</span>
                                </>
                              ) : (
                                <>
                                  <Plus className="w-3.5 h-3.5 text-white" />
                                  <span className="!text-white font-black" style={{ color: "#ffffff" }}>Add</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
