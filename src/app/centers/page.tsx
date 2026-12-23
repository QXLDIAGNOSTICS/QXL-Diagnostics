"use client";

import { BreadcrumbLd } from "@/components/qxl/BreadcrumbLd";
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { MapPin, Phone, Clock, Shield, Search, Compass, AlertCircle, ExternalLink, Sparkles, Navigation, CheckCircle2, Building2 } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { api } from '../../lib/api';
import { PHONE_DISPLAY, PHONE_E164, EMAIL, NABL_CERTIFICATE } from '@/lib/businessInfo';
import { facts } from '@/lib/qxl/facts';

/** The site page for a centre. Matched on the name because CMS slugs differ from the bundled ones. */
function pageForCentre(name: string): string | null {
  const partner = facts.collectionCentres.find((c) => name.includes(c.host));
  if (partner) return partner.areaPath;
  if (name.includes("Kengeri")) return "/locations/kengeri-main-lab";
  if (name.includes("North City Specialities")) return "/locations/yelahanka-north-hub";
  return null;
}

function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371; // km
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) *
      Math.cos(lat2 * (Math.PI / 180)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Walk-in open/closed in IST (QXL-044). Parses the first "H:MM AM – H:MM PM" window in the hours
 * string, i.e. walk-in hours. "Lab Operations: 24x7" is processing, not walk-in, so it never makes a
 * centre "open now". Returns null when the hours can't be parsed (no badge is shown).
 */
function toMinutes(h: string, m: string | undefined, ap: string): number {
  let hour = Number(h) % 12;
  if (ap.toUpperCase() === "PM") hour += 12;
  return hour * 60 + Number(m || 0);
}

function isOpenNow(hoursString: string, now: Date = new Date()): boolean | null {
  const m = hoursString.match(/(\d{1,2})(?::(\d{2}))?\s*(AM|PM)\s*[–-]\s*(\d{1,2})(?::(\d{2}))?\s*(AM|PM)/i);
  if (!m) return null;
  const open = toMinutes(m[1], m[2], m[3]);
  const close = toMinutes(m[4], m[5], m[6]);
  const ist = new Date(now.getTime() + (330 + now.getTimezoneOffset()) * 60000);
  const mins = ist.getHours() * 60 + ist.getMinutes();
  return mins >= open && mins < close;
}

const DEFAULT_CENTERS = [
  {
    id: "center-1",
    name: "QXL Main Super Speciality Reference Laboratory (Kengeri)",
    slug: "kengeri-main-lab",
    pincode: "560060",
    locality: "Kengeri",
    address: "3rd Floor, SLN Complex, Mysore Road, Kengeri, Bengaluru – 560060",
    city: "Bengaluru",
    phone: PHONE_DISPLAY,
    hours: "Walk-in: 7:00 AM – 9:00 PM (Mon–Sun) | Lab Operations: 24x7",
    lat: 12.9113827,
    lng: 77.4850301,
    is_nabl: true,
    type: "physical_lab",
  },
  {
    id: "center-2",
    name: "QXL Diagnostics Super Speciality Lab – North Hub, Yelahanka",
    slug: "yelahanka-galleria-mall",
    pincode: "560064",
    locality: "Yelahanka",
    address: "North City Specialities L Square, BB Road, opposite RMZ Galleria Mall, Ambedkar Colony, Yelahanka, Bengaluru – 560064",
    city: "Bengaluru",
    phone: PHONE_DISPLAY,
    hours: "Walk-in: 7:00 AM – 9:00 PM (Mon–Sun)",
    lat: 13.0991,
    lng: 77.5968,
    is_nabl: true,
    type: "physical_lab",
  },
  {
    id: "center-3",
    name: "Nayandahalli (Mysore Road) – Spandana Hospital, Powered by QXL Diagnostics",
    slug: "nayandahalli-spandana-hospital",
    pincode: "560039",
    locality: "Nayandahalli",
    address: "Spandana Hospital, Mysore Road, Nayandahalli, Bengaluru – 560039",
    city: "Bengaluru",
    phone: PHONE_DISPLAY,
    hours: "Walk-in & Sample Collection: 7:00 AM – 8:00 PM (Mon–Sun)",
    lat: 12.9468,
    lng: 77.5255,
    is_nabl: false,
    type: "physical_centre",
  },
  {
    id: "center-4",
    name: "Nagarabhavi – Astrio Multispeciality Hospital, Powered by QXL Diagnostics",
    slug: "nagarabhavi-astrio-hospital",
    pincode: "560072",
    locality: "Nagarabhavi",
    address: "Astrio Multispeciality Hospital, Nagarabhavi, Bengaluru – 560072",
    city: "Bengaluru",
    phone: PHONE_DISPLAY,
    hours: "Walk-in & Sample Collection: 7:00 AM – 8:00 PM (Mon–Sun)",
    lat: 12.9616,
    lng: 77.5133,
    is_nabl: false,
    type: "physical_centre",
  },
  {
    id: "center-5",
    name: "Chandra Layout – Nandi Diagnostics, Powered by QXL Diagnostics",
    slug: "chandra-layout-nandi-diagnostics",
    pincode: "560040",
    locality: "Chandra Layout",
    address: "Nandi Diagnostics, Chandra Layout, Bengaluru – 560040",
    city: "Bengaluru",
    phone: PHONE_DISPLAY,
    hours: "Walk-in & Sample Collection: 7:00 AM – 8:00 PM (Mon–Sun)",
    lat: 12.9555,
    lng: 77.5292,
    is_nabl: false,
    type: "physical_centre",
  },
  {
    id: "center-6",
    name: "Yelahanka Old Town – Shushrusha Hospital, Powered by QXL Diagnostics",
    slug: "yelahanka-old-town-shushrusha",
    pincode: "560064",
    locality: "Yelahanka Old Town",
    address: "Shushrusha Hospital, Yelahanka Old Town, Bengaluru – 560064",
    city: "Bengaluru",
    phone: PHONE_DISPLAY,
    hours: "Walk-in & Sample Collection: 7:00 AM – 8:00 PM (Mon–Sun)",
    lat: 13.0942,
    lng: 77.5950,
    is_nabl: false,
    type: "physical_centre",
  },
  {
    id: "center-7",
    name: "Sanjaynagar – Nisarga Diagnostics, Powered by QXL Diagnostics",
    slug: "sanjaynagar-nisarga-diagnostics",
    pincode: "560094",
    locality: "Sanjaynagar",
    address: "Nisarga Diagnostics, Sanjaynagar, Bengaluru – 560094",
    city: "Bengaluru",
    phone: PHONE_DISPLAY,
    hours: "Walk-in & Sample Collection: 7:00 AM – 8:00 PM (Mon–Sun)",
    lat: 13.0416,
    lng: 77.5772,
    is_nabl: false,
    type: "physical_centre",
  },
  {
    id: "center-8",
    name: "Vidyaranyapura – Dr. Abhi Kollur's Clinic, Powered by QXL Diagnostics",
    slug: "vidyaranyapura-dr-abhi-kollur",
    pincode: "560097",
    locality: "Vidyaranyapura",
    address: "Dr. Abhi Kollur's Clinic, Vidyaranyapura, Bengaluru – 560097",
    city: "Bengaluru",
    phone: PHONE_DISPLAY,
    hours: "Walk-in & Sample Collection: 7:00 AM – 8:00 PM (Mon–Sun)",
    lat: 13.0805,
    lng: 77.5562,
    is_nabl: false,
    type: "physical_centre",
  },
  {
    id: "center-9",
    name: "QXL Home Blood Collection Service Hub (Jayanagar)",
    slug: "jayanagar-south-hub",
    pincode: "560041",
    locality: "Jayanagar",
    address: "Non-Walk-In Service Dispatch Hub (Coverage: Jayanagar, JP Nagar, Banashankari & South Bengaluru)",
    city: "Bengaluru",
    phone: PHONE_DISPLAY,
    hours: "Doorstep Home Collection: 6:00 AM – 9:00 PM (Mon–Sun)",
    lat: 12.9250,
    lng: 77.5838,
    is_nabl: false,
    type: "home_collection_service",
  },
  {
    id: "center-10",
    name: "QXL Home Blood Collection Service Hub (Indiranagar)",
    slug: "indiranagar-hub",
    pincode: "560038",
    locality: "Indiranagar",
    address: "Non-Walk-In Service Dispatch Hub (Coverage: Indiranagar, HAL 2nd Stage, Domlur & Central Bengaluru)",
    city: "Bengaluru",
    phone: PHONE_DISPLAY,
    hours: "Doorstep Home Collection: 6:00 AM – 9:00 PM (Mon–Sun)",
    lat: 12.9719,
    lng: 77.6412,
    is_nabl: false,
    type: "home_collection_service",
  },
  {
    id: "center-11",
    name: "QXL Home Blood Collection Service Hub (Whitefield)",
    slug: "whitefield-tech-hub",
    pincode: "560066",
    locality: "Whitefield",
    address: "Non-Walk-In Service Dispatch Hub (Coverage: Whitefield, ITPL, Kadugodi, Hope Farm, Brookefield & EPIP Zone)",
    city: "Bengaluru",
    phone: PHONE_DISPLAY,
    hours: "Doorstep Home Collection: 6:00 AM – 9:00 PM (Mon–Sun)",
    lat: 12.9863,
    lng: 77.7337,
    is_nabl: false,
    type: "home_collection_service",
  },
];

export default function CentersPage() {
  const [centers, setCenters] = useState<any[]>(DEFAULT_CENTERS);
  const [searchQuery, setSearchQuery] = useState("");
  // Open/closed is time-dependent: compute only in the browser after mount (no SSR mismatch).
  const [clock, setClock] = useState<Date | null>(null);
  useEffect(() => {
    setClock(new Date());
    const t = setInterval(() => setClock(new Date()), 60_000);
    return () => clearInterval(t);
  }, []);
  const [pincodeQuery, setPincodeQuery] = useState("");
  const [selectedLocality, setSelectedLocality] = useState("All Localities");
  const [selectedCenter, setSelectedCenter] = useState<any>(DEFAULT_CENTERS[0]);
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    api.centers
      .list()
      .then((data) => {
        if (cancelled) return;
        if (Array.isArray(data) && data.length > 0) {
          setCenters(data);
          setSelectedCenter(data[0]);
        }
      })
      .catch((err) => console.error("Failed to load backend centers, using defaults", err));
    return () => {
      cancelled = true;
    };
  }, []);

  const handleTrackLocation = () => {
    setLocating(true);
    setGpsError(null);
    if (!navigator.geolocation) {
      setGpsError("Geolocation is not supported by your browser.");
      setLocating(false);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setUserCoords({
          lat: position.coords.latitude,
          lng: position.coords.longitude
        });
        setLocating(false);
      },
      (error) => {
        console.error("GPS error:", error);
        setGpsError("Unable to access your location. Please check browser permissions.");
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const centersWithDistance = centers.map((center) => {
    let distance = null;
    if (userCoords && center.lat && center.lng) {
      distance = calculateDistance(userCoords.lat, userCoords.lng, center.lat, center.lng);
    }
    return { ...center, distance };
  });

  const filteredCenters = centersWithDistance
    .filter((center) => {
      const q = searchQuery.toLowerCase();
      const p = pincodeQuery.trim();

      const matchesSearch =
        !q ||
        center.name.toLowerCase().includes(q) ||
        center.address.toLowerCase().includes(q) ||
        (center.pincode && center.pincode.includes(q)) ||
        (center.locality && center.locality.toLowerCase().includes(q));

      const matchesPincode =
        !p || (center.pincode && center.pincode.includes(p)) || center.address.includes(p);

      const matchesLocality =
        selectedLocality === "All Localities" ||
        (center.locality && center.locality.toLowerCase() === selectedLocality.toLowerCase()) ||
        center.address.toLowerCase().includes(selectedLocality.toLowerCase());

      return matchesSearch && matchesPincode && matchesLocality;
    })
    .sort((a, b) => {
      if (a.distance !== null && b.distance !== null) {
        return a.distance - b.distance;
      }
      return 0;
    });

  const uniqueLocalities = Array.from(new Set(centers.map((c) => c.locality).filter(Boolean)));

  const getMapIframeSrc = (center: any) => {
    if (!center) return "";
    const q = center.lat && center.lng 
      ? `${center.lat},${center.lng}`
      : `${center.name} ${center.address}`;
    return `https://maps.google.com/maps?q=${encodeURIComponent(q)}&t=&z=15&ie=UTF8&iwloc=&output=embed`;
  };

  const centersJsonLd = {
    "@context": "https://schema.org",
    "@graph": centers.map((c) => ({
      "@type": ["MedicalClinic", "LocalBusiness"],
      "@id": `https://qxldiagnostics.com/centers#${c.slug || c.id}`,
      "name": c.name,
      "address": {
        "@type": "PostalAddress",
        "streetAddress": c.address,
        "addressLocality": c.locality || "Bengaluru",
        "addressRegion": "Karnataka",
        "postalCode": c.pincode || "560060",
        "addressCountry": "IN"
      },
      "telephone": PHONE_E164,
      "email": EMAIL,
      "parentOrganization": { "@id": "https://qxldiagnostics.com/#organization" }
    }))
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50/50">
      <BreadcrumbLd path="/centers" name="Labs & Collection Centres" />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(centersJsonLd) }} />

      {/* Page Hero */}
      <section className="py-6 sm:py-8 bg-white border-b border-slate-100 flex-shrink-0">
        <div className="max-w-[1260px] mx-auto px-3 sm:px-6 w-full">
          <div className="bg-[#F0F7FF] p-4 sm:p-8 rounded-2xl sm:rounded-3xl border border-[#BFDBFE] shadow-2xs flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="space-y-1.5 text-left">
              <span className="inline-block bg-[#EFF6FF] border border-[#BFDBFE] text-[#2563EB] text-[10px] font-black px-3.5 py-1 rounded-full uppercase tracking-wider shadow-2xs">
                Diagnostic Network
              </span>
              <h1 className="text-xl sm:text-3xl font-black text-[#0f2d5e] leading-tight">
                QXL labs and collection centres in Bengaluru
              </h1>
              <p className="text-slate-600 text-xs sm:text-sm font-medium max-w-xl">
                Locate QXL&apos;s two NABL-accredited laboratories (Kengeri {NABL_CERTIFICATE} and North Hub, Yelahanka MC-10025) and partner collection centres across Bengaluru. Search by 6-digit pincode, area, or GPS distance.
              </p>
            </div>

            <div className="flex flex-col items-start md:items-end gap-2 shrink-0">
              <button
                onClick={handleTrackLocation}
                disabled={locating}
                className="inline-flex items-center gap-2 bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-extrabold px-4 py-2.5 rounded-xl text-xs uppercase tracking-wider shadow-sm active:scale-95 transition-all cursor-pointer"
              >
                <Compass className={`w-4 h-4 ${locating ? 'animate-spin' : ''}`} />
                <span>{locating ? "Locating..." : "Find Nearest Lab to Me"}</span>
              </button>
              {userCoords && (
                <span className="text-[10.5px] text-emerald-700 font-extrabold bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1">
                  ✓ GPS Active. Sorted by distance.
                </span>
              )}
              {gpsError && (
                <span className="text-[10.5px] text-rose-600 font-bold bg-rose-50 border border-rose-200 rounded-lg px-2.5 py-1 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" /> {gpsError}
                </span>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Main split-screen section */}
      <section className="flex-1 w-full max-w-[1260px] mx-auto px-3 sm:px-6 py-4 sm:py-6 mb-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-full">
          
          {/* Left panel */}
          <div className="lg:col-span-5 flex flex-col gap-4">
            
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-3 text-left">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#2563EB]" />
                  <input
                    type="text"
                    aria-label="Search area or centre" placeholder="Search area or center..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#2563EB]"
                  />
                </div>

                <div className="relative">
                  <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-emerald-600" />
                  <input
                    type="text"
                    maxLength={6}
                    aria-label="PIN code" placeholder="6-digit Pincode (e.g. 560060)"
                    value={pincodeQuery}
                    onChange={(e) => setPincodeQuery(e.target.value.replace(/\D/g, ''))}
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 placeholder-slate-400 focus:outline-none focus:border-emerald-600"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5 pt-1">
                {["All Localities", ...uniqueLocalities].map((loc) => (
                  <button
                    key={loc}
                    onClick={() => setSelectedLocality(loc)}
                    className={`px-3 py-1 rounded-full text-[10.5px] font-extrabold transition-all cursor-pointer ${
                      selectedLocality === loc
                        ? "bg-[#2563EB] text-white shadow-2xs"
                        : "bg-slate-100 text-slate-600 hover:bg-amber-50 hover:text-[#2563EB]"
                    }`}
                  >
                    {loc}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto space-y-3.5 max-h-[60vh] lg:max-h-[680px] pr-1">
              {filteredCenters.length === 0 ? (
                <div className="bg-white p-6 rounded-2xl border border-slate-200 text-center text-slate-500 text-xs font-semibold">
                  No diagnostic centres match your search query or pincode.
                </div>
              ) : (
                filteredCenters.map((center, idx) => {
                  const isSelected = selectedCenter && selectedCenter.id === center.id;
                  const isClosest = userCoords && idx === 0;
                  const centrePage = pageForCentre(center.name);
                  const open = clock ? isOpenNow(center.hours || "", clock) : null;
                  
                  return (
                    <div
                      key={center.id || idx}
                      onClick={() => setSelectedCenter(center)}
                      className={`bg-white p-4 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between relative text-left shadow-2xs group ${
                        isSelected ? "border-[#2563EB] ring-2 ring-[#2563EB]/20" : "border-slate-200 hover:border-amber-300"
                      }`}
                    >
                      <div className="flex items-center gap-2 absolute top-3.5 right-3.5">
                        {open !== null && (
                          <span className={`text-[9.5px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider ${
                            open ? "bg-emerald-100 text-emerald-800 border border-emerald-300" : "bg-slate-100 text-slate-600"
                          }`}>
                            {open ? "● OPEN NOW (walk-in)" : "WALK-IN CLOSED NOW"}
                          </span>
                        )}
                        {isClosest && (
                          <span className="bg-blue-600 text-white text-[9.5px] font-black px-2 py-0.5 rounded-full shadow-2xs uppercase tracking-wider">
                            NEAREST
                          </span>
                        )}
                      </div>

                      <div>
                        {/* Facility Tier Badge */}
                        <div className="mb-1.5">
                          {center.type === "physical_lab" || center.slug?.includes("kengeri") ? (
                            <span className="bg-[#EFF6FF] border border-[#BFDBFE] text-[#2563EB] text-[9.5px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                              🔬 NABL-Accredited Laboratory
                            </span>
                          ) : center.type === "physical_centre" || center.slug?.includes("yelahanka") ? (
                            <span className="bg-sky-50 border border-sky-200 text-sky-800 text-[9.5px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                              🏢 Collection Centre
                            </span>
                          ) : (
                            <span className="bg-purple-50 border border-purple-200 text-purple-800 text-[9.5px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                              🛵 Home Collection Hub
                            </span>
                          )}
                        </div>

                        <h3 className="font-black text-[#0f2d5e] text-xs sm:text-sm mb-1.5 flex items-start gap-1.5 pr-28 leading-tight group-hover:text-[#2563EB] transition-colors">
                          <Shield className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
                          {centrePage ? (
                            <Link href={centrePage} onClick={(e) => e.stopPropagation()} className="hover:underline">
                              {center.name}
                            </Link>
                          ) : (
                            <span>{center.name}</span>
                          )}
                        </h3>

                        {center.distance !== null && (
                          <p className="text-[10.5px] text-emerald-700 font-extrabold mb-2">
                            📍 {center.distance.toFixed(1)} km away from your location
                          </p>
                        )}
                        
                        <div className="space-y-2 text-[11px] text-slate-600 font-medium">
                          <div className="flex items-start gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-[#2563EB] shrink-0 mt-0.5" />
                            <span className="leading-snug">{center.address}</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
                            <span>{center.hours || "Mon - Sat: 8:00 AM - 7:00 PM"}</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Phone className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
                            <a href={`tel:${PHONE_E164}`} className="hover:underline font-bold text-slate-700">{center.phone || PHONE_DISPLAY}</a>
                          </div>
                        </div>
                      </div>

                      <div className="flex gap-2 border-t border-slate-100 pt-3 mt-3">
                        <a
                          href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
                            center.name + " " + center.address
                          )}`}
                          target="_blank"
                          rel="noreferrer"
                          className="flex-1 text-center bg-slate-100 hover:bg-slate-200 text-[#0f2d5e] py-2 rounded-xl text-[10.5px] font-extrabold uppercase tracking-wider transition-colors flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <span>Directions</span> <ExternalLink className="w-3 h-3" />
                        </a>
                        <Link
                          href={`/book?center=${encodeURIComponent(center.name)}`}
                          className="flex-1 text-center bg-[#2563EB] hover:bg-[#1D4ED8] text-white py-2 rounded-xl text-[10.5px] font-black uppercase tracking-wider transition-all shadow-2xs active:scale-95"
                        >
                          Book Here
                        </Link>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Right panel: map */}
          <div className="lg:col-span-7 h-[360px] sm:h-[480px] lg:h-[760px] flex flex-col text-left">
            {selectedCenter ? (
              <div className="bg-white rounded-2xl sm:rounded-3xl p-3 border border-slate-200 shadow-sm flex flex-col h-full overflow-hidden">
                <div className="bg-[#F0F7FF] border-b border-[#BFDBFE] p-3 px-4 rounded-t-xl sm:rounded-t-2xl flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <MapPin className="w-4 h-4 text-[#2563EB] shrink-0" />
                    <span className="font-extrabold text-xs text-[#0f2d5e] truncate">
                      Map: {selectedCenter.name}
                    </span>
                  </div>
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                      selectedCenter.name + " " + selectedCenter.address
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[10px] text-[#2563EB] font-black uppercase tracking-wider flex items-center gap-1 hover:underline shrink-0"
                  >
                    <span>Open Map</span> <ExternalLink className="w-3 h-3" />
                  </a>
                </div>

                <div className="flex-1 w-full bg-slate-100 relative rounded-b-xl sm:rounded-b-2xl overflow-hidden mt-2">
                  <iframe
                    src={getMapIframeSrc(selectedCenter)}
                    width="100%"
                    height="100%"
                    style={{ border: 0 }}
                    allowFullScreen={true}
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    title={`Map for ${selectedCenter.name}`}
                  />
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-2xl sm:rounded-3xl flex flex-col items-center justify-center p-8 h-full text-slate-500 border border-slate-200">
                <MapPin className="w-10 h-10 mb-2 text-[#2563EB]" />
                <p className="font-bold text-xs sm:text-sm">Select a centre to view its location map</p>
              </div>
            )}
          </div>
          
        </div>
      </section>

    </div>
  );
}
