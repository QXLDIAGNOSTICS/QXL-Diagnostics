"use client";

import React, { useState, useEffect, useRef } from "react";
import { BookingConsent, type ConsentState } from "@/components/qxl/BookingConsent";
import { HivTestingSafeguards } from "@/components/qxl/HivTestingSafeguards";
import { PincodeCheck } from "@/components/qxl/PincodeCheck";
import { facts } from "@/lib/qxl/facts";
import { pushEvent } from "@/lib/qxl/analytics";
import Link from "next/link";
import { MASTER_CATALOGUE, matchMasterItem } from "@/lib/masterCatalogue";
import { api, ApiError, type CreateOrderResponse } from "@/lib/api";
import { useAuth } from "@/lib/useAuth";
import { openRazorpayCheckout } from "@/lib/razorpay";
import { detectIncluded, noticeText, type IncludedNotice } from "@/lib/cart/overlap";

import {
  Sparkles,
  Stethoscope,
  Activity,
  Heart,
  Sun,
  Thermometer,
  FlaskConical,
  AlertTriangle,
  Clock,
  ShoppingCart,
  FileText,
  Search,
  CreditCard,
  Banknote,
  Droplets,
  Flower2,
  CheckCircle2,
  ShieldCheck,
  Building2,
  Calendar,
  X,
  Bot,
  SlidersHorizontal,
  Filter,
  ArrowUpDown,
  RotateCcw,
  Check
} from "lucide-react";

export interface TestItem {
  id: string;
  name: string;
  cat: string;
  params: number;
  price: number;
  mrp: number;
  fasting: boolean;
  tat: string;
  icon: string;
  keys: string;
  popular?: boolean;
  badge?: string;
  idealFor?: string;
  benefits?: string[];
  includes?: string;
  savings?: number;
  doctorRecommended?: boolean;
}

export const SPECIALITY_PACKAGES: TestItem[] = [
  {
    id: "q-quick-fit",
    badge: "QUICK",
    name: "Quick Fit Package",
    idealFor: "Working professionals with limited time wanting a quick basic checkup. (18+ Years, Male / Female)",
    benefits: [
      "Quick overall health snapshot",
      "Check basic organ functions",
      "Assess immunity & vitamins"
    ],
    includes: "FBS, HbA1c, eAG, Insulin, HOMA IR, Lipid Profile, Liver Function Tests, Kidney Function Tests (Creatinine, Urea, BUN, Uric Acid), TSH, Vitamin D, CBC, ESR, Urine Routine & Microscopy.",
    mrp: 4696,
    price: 1770,
    savings: 2926,
    doctorRecommended: true,
    params: 80,
    fasting: true,
    tat: "12 Hours (Same Day)",
    icon: "body",
    cat: "fullbody",
    keys: "quick fit basic checkup working professional organ immunity vitamin d hba1c lipid lft kft cbc tsh",
    popular: true
  },
  {
    id: "q-screen-diabetes",
    badge: "DIABETES",
    name: "Q-Screen Diabetes Package",
    idealFor: "Diabetics, pre-diabetics, or those with a family history of diabetes. (25+ Years, Male / Female)",
    benefits: [
      "Early diabetes detection",
      "Monitor blood sugar control",
      "Assess kidney impact from diabetes"
    ],
    includes: "FBS, HbA1c, eAG, Urine Microalbumin, Protein/Creatinine Ratio, C-Peptide, Lipid Profile, Liver Function Test, Kidney Function Test (Creatinine, Urea, BUN, Sodium, Potassium, Chloride), TSH, CBC, ESR, Urine Routine & Microscopy.",
    mrp: 4960,
    price: 1900,
    savings: 3060,
    doctorRecommended: true,
    params: 62,
    fasting: true,
    tat: "12 Hours (Same Day)",
    icon: "drop",
    cat: "diabetes",
    keys: "diabetes q-screen sugar fbs hba1c c-peptide microalbumin kidney impact lipid lft kft tsh cbc",
    popular: true
  },
  {
    id: "q-master-health-pro",
    badge: "PRO",
    name: "Q-Master Health Pro Package",
    idealFor: "Adults seeking a comprehensive annual full-body screening. (30+ Years, Male / Female)",
    benefits: [
      "Complete systemic evaluation",
      "Heart risk assessment",
      "Extensive vitamin & thyroid checks"
    ],
    includes: "FBS, HbA1c, eAG, Insulin, HOMA IR, Lipid Profile, Apo A-1, Apo-B, Apo B/A1 Ratio, Liver Function Tests, Kidney Screen (Creatinine, Urea, BUN, Uric Acid, Sodium, Potassium, Chloride), Thyroid Function Tests (T3, T4, TSH), Vitamin D, Vitamin B12, CBC, ESR, Urine Routine & Microscopy, Gastritis Screen (H. pylori IgG Antibodies), hs-CRP.",
    mrp: 9600,
    price: 4600,
    savings: 5000,
    doctorRecommended: true,
    params: 92,
    fasting: true,
    tat: "12 Hours (Same Day)",
    icon: "body",
    cat: "fullbody",
    keys: "master health pro annual full body screening apo a1 apo b homa ir gastritis h pylori hs-crp vitamin b12 d",
    popular: true
  },
  {
    id: "q-advanced-arthritis",
    badge: "ARTHRITIS",
    name: "Q-Advanced Arthritis and Autoimmune Panel",
    idealFor: "Individuals experiencing joint pain, stiffness, or suspected autoimmune conditions. (35+ Years, Male / Female)",
    benefits: [
      "Diagnose joint pain causes",
      "Assess autoimmune markers",
      "Comprehensive bone health check"
    ],
    includes: "FBS, HbA1c, eAG, Lipid Profile, hs-CRP, Liver Function Tests, Kidney Function Tests, Thyroid Screen (T3, T4, TSH), Iron Studies (Iron, TIBC, Transferrin), Bone Health (Calcium, Phosphorus), Vitamin B12, Vitamin D, Autoimmune Tests (RF, Anti-CCP, ANA), DHEA-S, Cortisol, CBC, ESR, Urine Routine & Microscopy.",
    mrp: 12660,
    price: 6900,
    savings: 5760,
    doctorRecommended: true,
    params: 30,
    fasting: false,
    tat: "24 Hours",
    icon: "body",
    cat: "fullbody",
    keys: "arthritis autoimmune joint pain rf anti ccp ana dhea-s cortisol bone health calcium vitamin d b12",
    popular: true
  },
  {
    id: "q-oncoscreen",
    badge: "ONCOSCREEN",
    name: "Q-Oncoscreen Package",
    idealFor: "Individuals with a family history of cancer or those advised by an oncologist. (40+ Years, Male / Female)",
    benefits: [
      "Physician-directed tumor marker evaluation",
      "Monitor specific oncology biomarkers",
      "Assess gastrointestinal health markers"
    ],
    includes: "Cancer Markers (Alpha Fetoprotein AFP, Carcinoembryonic Antigen (CEA), Beta HCG, Prostate-Specific Antigen (PSA) - Male, CA-125 (Ovarian Cancer Marker) - Female, CA-19.9 (Pancreatic Cancer Marker)), CBC, ESR, Urine Routine & Microscopy, Calprotectin in Stool, Fecal Occult Blood Test (FOBT), Protein Electrophoresis.",
    mrp: 13600,
    price: 7900,
    savings: 5700,
    doctorRecommended: true,
    params: 15,
    fasting: false,
    tat: "24–48 Hours",
    icon: "vial",
    cat: "fullbody",
    keys: "oncoscreen cancer tumor markers afp cea psa ca125 ca199 fobt calprotectin protein electrophoresis",
    popular: true
  },
  {
    id: "q-hypertension-cardiac",
    badge: "CARDIAC",
    name: "Q-Hypertension and Cardiovascular Risk Assessment Package",
    idealFor: "Individuals with high blood pressure, family history of heart disease, or high stress levels. (40+ Years, Male / Female)",
    benefits: [
      "In-depth heart risk assessment",
      "Detect hidden cardiovascular threats",
      "Advanced lipid and stress markers"
    ],
    includes: "CBC, Lipid Profile, Kidney Screen (BUN, Urea, Creatinine, Sodium, Potassium, Chloride), Urine Routine & Microscopy, FBS, Apo A1, Apo B, Apo B/A1 Ratio, hs-CRP, Lipoprotein(a), Fibrinogen, Homocysteine, NT-proBNP, Insulin, C-Peptide, Thyroid Screen (T3, T4, TSH), Cortisol Level, Serum Magnesium.",
    mrp: 18900,
    price: 9000,
    savings: 9900,
    doctorRecommended: true,
    params: 26,
    fasting: true,
    tat: "24 Hours",
    icon: "heart",
    cat: "heart",
    keys: "hypertension cardiac cardiovascular heart risk nt-probnp homocysteine lipoprotein a apo b fibrinogen cortisol",
    popular: true
  }
];

const SPECIALITY_PACKAGE_IDS = new Set(SPECIALITY_PACKAGES.map((p) => p.id));

const INITIAL_TESTS: TestItem[] = [
  ...SPECIALITY_PACKAGES,
  { id: "fb1", name: "Full Body Checkup – Essential", cat: "fullbody", params: 65, price: 1199, mrp: 2400, fasting: true, tat: "12 Hours (Same Day)", icon: "body", keys: "annual master health complete cbc sugar lipid liver kidney thyroid urine", popular: true },
  { id: "fb2", name: "Full Body Checkup – Advanced", cat: "fullbody", params: 92, price: 2499, mrp: 4999, fasting: true, tat: "12 Hours (Same Day)", icon: "body", keys: "annual master health complete vitamin d b12 hba1c iron hs-crp", popular: true },
  { id: "sr1", name: "Senior Citizen Health Check", cat: "fullbody", params: 78, price: 2199, mrp: 4200, fasting: true, tat: "12 Hours (Same Day)", icon: "body", keys: "elderly parents 60 plus" },
  { id: "wm1", name: "Women's Wellness Panel", cat: "women", params: 55, price: 1899, mrp: 3600, fasting: true, tat: "12 Hours (Same Day)", icon: "women", keys: "female cbc thyroid vitamin iron calcium", popular: true },
  { id: "wm2", name: "PCOS Profile", cat: "women", params: 8, price: 1999, mrp: 3400, fasting: true, tat: "24 Hours", icon: "women", keys: "pcod hormone lh fsh prolactin testosterone insulin" },
  { id: "ss1", name: "GAD-65 Antibody (Type 1 Diabetes)", cat: "super", params: 1, price: 6400, mrp: 6400, fasting: false, tat: "3–5 Days", icon: "dna", keys: "autoantibody islet type 1 super speciality" }
];

const CATS = [
  { id: "all", label: "All Tests" },
  { id: "fullbody", label: "Full Body" },
  { id: "diabetes", label: "Diabetes" },
  { id: "thyroid", label: "Thyroid" },
  { id: "heart", label: "Heart" },
  { id: "women", label: "Women's" },
  { id: "vitamins", label: "Vitamins" },
  { id: "fever", label: "Fever" },
  { id: "organ", label: "Liver/Kidney" }
];

function CategoryPillIcon({ id, className = "w-3.5 h-3.5" }: { id: string; className?: string }) {
  switch (id) {
    case "all": return <Sparkles className={className} />;
    case "fullbody": return <Stethoscope className={className} />;
    case "diabetes": return <Droplets className={className} />;
    case "thyroid": return <Activity className={className} />;
    case "heart": return <Heart className={className} />;
    case "women": return <Flower2 className={className} />;
    case "vitamins": return <Sun className={className} />;
    case "fever": return <Thermometer className={className} />;
    case "organ": return <FlaskConical className={className} />;
    default: return <Sparkles className={className} />;
  }
}

const ADDR_PRESETS = [
  "Bangalore",
  "Kengeri",
  "Yelahanka",
  "Nayandahalli",
  "Nagarabhavi",
  "Chandra Layout",
  "Yelahanka Old Town",
  "Sanjaynagar",
  "Vidyaranyapura",
  "Jayanagar",
  "Whitefield",
  "Indiranagar",
  "Koramangala"
];

const SLOTS = ["6:00 – 8:00 AM", "8:00 – 10:00 AM", "10:00 AM – 12:00 PM", "12:00 – 2:00 PM", "2:00 – 4:00 PM", "4:00 – 6:00 PM", "6:00 – 9:00 PM"];
const NOW_SLOT = "Next 60 Minutes (Urgent)";
/** When each SLOTS entry ends, in minutes after midnight IST. */
const SLOT_END_MIN = [8 * 60, 10 * 60, 12 * 60, 14 * 60, 16 * 60, 18 * 60, 21 * 60];
/** A same-day slot is offered only if at least this many minutes of it are still ahead. */
const SLOT_LEAD_MIN = 60;
/** Urgent collection must finish inside home-collection hours (06:00–21:00). */
const URGENT_FROM_MIN = 6 * 60;
const URGENT_UNTIL_MIN = 20 * 60;
/** Current time in Bengaluru, in minutes after midnight, whatever the device's time zone. */
function istMinutesNow(): number {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date());
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0);
  return get("hour") * 60 + get("minute");
}
const COLLECT_FEE = facts.homeCollection.chargeInr ?? 220;
/** Home collection is free only when the order is above this amount (facts.json). */
const FREE_ABOVE = facts.homeCollection.freeAboveInr ?? 1000;
const GENDERS = ["Female", "Male", "Other"];

/** Cart items carry names, not page paths, so HIV and STI tests are recognised by name. */
const STI_ITEM = /\b(hiv|sti|std|vdrl|rpr|tpha|syphilis|chlamydia|gonorrh?(?:ea|oea)|trichomonas|hsv|herpes)\b/i;
const HIV_ITEM = /\b(hiv|sti|std)\b/i;

const POPULAR_TAGS = ["Full Body", "HbA1c", "Thyroid", "Vitamin D", "CBC", "Lipid Profile"];

function CatIconSvg({ name, size = 18 }: { name: string; size?: number }) {
  const sw = 1.8;
  switch (name) {
    case "body":
      return <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="7" r="3.2" /><path d="M5 20c0-3.9 3.1-7 7-7s7 3.1 7 7" /></svg>;
    case "drop":
      return <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round"><path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z" /></svg>;
    case "thyroid":
      return <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round"><path d="M12 6v12" /><path d="M12 8c-2-3-6-2-6 2 0 4 3 6 6 7" /><path d="M12 8c2-3 6-2 6 2 0 4-3 6-6 7" /></svg>;
    case "heart":
      return <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" /></svg>;
    case "women":
      return <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="9" r="5" /><path d="M12 14v7M9 18h6" /></svg>;
    case "sun":
      return <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="4" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1" /></svg>;
    case "thermo":
      return <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round"><path d="M10 4a2 2 0 0 1 4 0v9.5a4 4 0 1 1-4 0z" /><path d="M12 9v6" /></svg>;
    default:
      return <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round"><path d="M8 3h8" /><path d="M9 3v11a3 3 0 0 0 6 0V3" /><path d="M9 10h6" /></svg>;
  }
}

interface OrderDetails {
  id: string;
  items: TestItem[];
  date: { label: string; sub: string; iso: string };
  slot: string;
  addr: string;
  total: number;
  name: string;
  phone: string;
  paymentMethod?: "online" | "cod";
  paymentStatus?: string;
  /** The 4-digit code the patient tells the collector at the door. */
  visitCode?: string | null;
}

/** Full years from an ISO date of birth to today; null if the date isn't usable. */
function ageFromDob(iso: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const born = new Date(y, mo - 1, d);
  const now = new Date();
  if (born.getFullYear() !== y || born.getMonth() !== mo - 1 || born > now || y < 1900) return null;
  let age = now.getFullYear() - y;
  if (now.getMonth() < mo - 1 || (now.getMonth() === mo - 1 && now.getDate() < d)) age -= 1;
  return age;
}

const todayIso = () => {
  const n = new Date();
  return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, "0")}-${String(n.getDate()).padStart(2, "0")}`;
};

/** Audit A03: warn when a test is already part of a package in the cart. Never auto-removes. */
function IncludedNotices({ notices, onRemove, compact = false }: { notices: IncludedNotice[]; onRemove: (id: string) => void; compact?: boolean }) {
  if (notices.length === 0) return null;
  return (
    <div role="status" aria-live="polite" className={`space-y-1.5 rounded-xl border border-amber-300 bg-amber-50 ${compact ? "p-2" : "p-3"}`}>
      {notices.map((n) => (
        <div key={n.lineId} className={`flex items-start justify-between gap-2 font-semibold text-amber-900 ${compact ? "text-[10px]" : "text-xs"}`}>
          <span>{noticeText(n)}</span>
          <button
            type="button"
            onClick={() => onRemove(n.lineId)}
            className="shrink-0 rounded-lg border border-amber-400 bg-white px-2 py-0.5 font-black text-amber-900 hover:bg-amber-100 cursor-pointer"
          >
            Remove
          </button>
        </div>
      ))}
    </div>
  );
}

const normName = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
/** Ways one test name can be written: whole, without its bracketed part, and each bracketed part alone. */
const nameForms = (name: string) =>
  [name, name.replace(/\s*[([][^()[\]]*[)\]]/g, ""), ...[...name.matchAll(/[([]([^()[\]]+)[)\]]/g)].map((m) => m[1])]
    .map(normName)
    .filter((f) => f.length > 2);

export default function BookPage() {
  const [screen, setScreen] = useState<"catalog" | "confirmed">("catalog");
  const [selectedCat, setSelectedCat] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [mobileCheckoutOpen, setMobileCheckoutOpen] = useState(false);

  const [allTests, setAllTests] = useState<TestItem[]>(INITIAL_TESTS);
  const [cartIds, setCartIds] = useState<string[]>([]);

  const [addrIndex, setAddrIndex] = useState(0);
  const [customAddress, setCustomAddress] = useState("");
  const [dateIndex, setDateIndex] = useState(0);
  const [slot, setSlot] = useState(SLOTS[0]);
  /** IST minutes since midnight, set after mount so server and client render the same HTML. */
  const [nowMin, setNowMin] = useState<number | null>(null);

  const [patientName, setPatientName] = useState("");
  const [patientPhone, setPatientPhone] = useState("");
  const [patientDob, setPatientDob] = useState("");
  const [patientGender, setPatientGender] = useState("");
  const [detailsError, setDetailsError] = useState("");
  const [pincode, setPincode] = useState("");
  // The sidebar form and the mobile drawer each hold their own consent boxes.
  const [sidebarConsent, setSidebarConsent] = useState<ConsentState>({ valid: false, record: null });
  const [drawerConsent, setDrawerConsent] = useState<ConsentState>({ valid: false, record: null });
  const [nameError, setNameError] = useState("");
  const [phoneError, setPhoneError] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"online" | "cod">("online");

  const [order, setOrder] = useState<OrderDetails | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Signed in: start from the account's own details (still editable for a family member).
  const { user } = useAuth();
  const prefilledFor = useRef<string | null>(null);
  useEffect(() => {
    if (!user || prefilledFor.current === user.id) return;
    prefilledFor.current = user.id;
    if (user.name) setPatientName((v) => v || user.name || "");
    const ten = (user.phone || "").replace(/\D/g, "").slice(-10);
    if (ten.length === 10) setPatientPhone((v) => v || ten);
    if (user.date_of_birth) setPatientDob((v) => v || user.date_of_birth || "");
  }, [user]);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Advanced Filter & Sort State
  const [sortBy, setSortBy] = useState<"recommended" | "price-asc" | "price-desc" | "params-desc">("recommended");
  const [typeFilter, setTypeFilter] = useState<"all" | "packages" | "singles">("all");
  const [fastingFilter, setFastingFilter] = useState<"all" | "fasting" | "no-fasting">("all");
  const [priceFilter, setPriceFilter] = useState<"all" | "under1k" | "1k-3k" | "3k-6k" | "above6k">("all");
  const [doctorRecOnly, setDoctorRecOnly] = useState(false);
  const [showFilterDrawer, setShowFilterDrawer] = useState(false);

  const [dynamicDates, setDynamicDates] = useState<{ label: string; sub: string; iso: string }[]>([]);
  const savedBookingsRef = useRef<{ key: string; byItem: Record<string, string> }>({ key: "", byItem: {} });

  useEffect(() => {
    const dates = [];
    const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const now = new Date();

    for (let i = 0; i < 4; i++) {
      const d = new Date(now);
      d.setDate(d.getDate() + i);
      const label = i === 0 ? "Today" : i === 1 ? "Tomorrow" : days[d.getDay()];
      const sub = `${d.getDate()} ${months[d.getMonth()]}`;
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      dates.push({ label, sub, iso });
    }
    setDynamicDates(dates);
  }, []);

  // Hydrate with Master Catalogue
  useEffect(() => {
    const masterItems: TestItem[] = MASTER_CATALOGUE.map((m) => ({
      id: m.id,
      name: m.name,
      cat: m.category ? m.category.toLowerCase() : "fullbody",
      params: m.parametersCount || 1,
      price: m.price,
      mrp: m.mrp,
      fasting: m.fasting,
      tat: m.tat,
      icon: m.icon === "🩸" ? "drop" : m.icon === "🦋" ? "thyroid" : m.icon === "☀️" ? "sun" : m.icon === "❤️" ? "heart" : "vial",
      keys: (m.aliases || []).join(" ") + " " + m.name.toLowerCase(),
      popular: m.popular
    }));

    setAllTests((prev) => {
      const existingIds = new Set(prev.map((t) => t.id.toLowerCase()));
      const existingNames = new Set(prev.map((t) => t.name.toLowerCase().trim()));
      const fresh = masterItems.filter(
        (i) => !existingIds.has(i.id.toLowerCase()) && !existingNames.has(i.name.toLowerCase().trim())
      );
      return [...prev, ...fresh];
    });

    // The backend catalog (managed in the admin panel) decides what can be
    // booked and at what price: bundled items it doesn't know are hidden,
    // prices follow it, and tests/packages the admin added appear too.
    let cancelled = false;
    const names = Array.from(new Set([...INITIAL_TESTS, ...masterItems].map((t) => t.name)));
    Promise.all([api.catalog.resolve(names), api.tests.list(), api.packages.list()])
      .then(([{ results }, apiTests, apiPackages]) => {
        if (cancelled) return;
        const byName = new Map<string, number>();
        const matchedIds = new Set<string>();
        results.forEach((match, i) => {
          if (!match) return;
          byName.set(names[i], match.price ?? 0);
          matchedIds.add(match.id);
        });
        const tatLabel = (hours?: number | null) => (hours ? (hours >= 24 ? `${Math.round(hours / 24)} Day` : `${hours} hrs`) : "Same Day");
        const extras: TestItem[] = [
          ...apiTests
            .filter((t) => t.price && t.price > 0 && !matchedIds.has(t.id))
            .map((t) => ({
              id: `api-${t.id}`,
              name: t.name,
              cat: (t.category || "fullbody").toLowerCase(),
              params: 1,
              price: t.price as number,
              mrp: t.price as number,
              fasting: /fast/i.test(t.preparation || "") && !/no fast/i.test(t.preparation || ""),
              tat: tatLabel(t.turnaround_hours),
              icon: "vial",
              keys: `${t.name} ${t.category || ""}`.toLowerCase(),
            })),
          ...apiPackages
            .filter((p) => !p.contact_for_price && p.price > 0 && !matchedIds.has(p.id))
            .map((p) => ({
              id: `api-${p.id}`,
              name: p.name,
              cat: (p.category || "fullbody").toLowerCase(),
              params: Number(p.details?.parameters_count) || 2,
              price: p.price,
              mrp: Math.max(p.old_price ?? p.price, p.price),
              fasting: /fast/i.test(p.details?.fasting_hours || ""),
              tat: p.details?.tat || "Same Day",
              icon: "vial",
              keys: `${p.name} ${p.includes || ""}`.toLowerCase(),
              includes: p.includes || undefined,
            })),
        ];
        setAllTests((prev) => {
          const kept = prev
            .filter((t) => byName.has(t.name))
            .map((t) => {
              const price = byName.get(t.name);
              return price && price !== t.price ? { ...t, price, mrp: Math.max(t.mrp, price), listPrice: t.price } : { ...t, listPrice: t.price };
            });
          // The admin panel sometimes holds a second entry for a test the site already lists
          // ("Beta Human Chorionic Gonadotropin (Beta-hCG)" beside "Quantitative Beta Human
          // Chorionic Gonadotropin"). Show each test once. When the two entries differ in price,
          // the one that agrees with the site's own price list is the one sold.
          const rowByForm = new Map<string, number>();
          kept.forEach((t, i) => {
            const m = MASTER_CATALOGUE.find((x) => x.id === t.id);
            const forms = [...nameForms(t.name), ...(m ? [...nameForms(m.shortName), ...m.aliases.map(normName)] : [])];
            for (const f of forms) if (f.length > 2 && !rowByForm.has(f)) rowByForm.set(f, i);
          });
          const fresh: TestItem[] = [];
          for (const e of extras) {
            const i = nameForms(e.name).map((f) => rowByForm.get(f)).find((x) => x !== undefined);
            const row = i === undefined ? undefined : kept[i];
            const differentTest = !row || / with /i.test(e.name) || /\bfree\b/i.test(e.name) !== /\bfree\b/i.test(row.name);
            if (differentTest) fresh.push(e);
            else if (e.price !== row.price && e.price === row.listPrice) kept[i!] = { ...row, name: e.name, price: e.price, mrp: Math.max(row.mrp, e.price) };
          }
          // A package the admin renamed ("Q-Oncoscreen Package" for the site's
          // "Q-Oncology Biomarker Panel") is the same offering when both its
          // price and MRP match a bundled discounted item - don't list it twice.
          const seen = new Set(kept.filter((t) => t.mrp > t.price).map((t) => `${t.price}/${t.mrp}`));
          const seenNames = new Set<string>();
          return [
            ...kept.map(({ listPrice: _listPrice, ...t }) => t),
            ...fresh.filter((t) => {
              const n = normName(t.name);
              if (seenNames.has(n) || (t.mrp > t.price && seen.has(`${t.price}/${t.mrp}`))) return false;
              seenNames.add(n);
              return true;
            }),
          ];
        });
      })
      .catch(() => {
        // Backend unreachable: keep the bundled list; orders are priced server-side.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Package & test slug alias normalization table
  const PACKAGE_ALIASES: Record<string, string> = {
    "pkg-fit": "q-quick-fit",
    "pkg-1770": "q-quick-fit",
    "quick-fit": "q-quick-fit",
    "quick fit": "q-quick-fit",
    "quick fit package": "q-quick-fit",
    "q-quick-fit": "q-quick-fit",
    "q-diabetes-screen": "q-screen-diabetes",
    "q-screen-diabetes": "q-screen-diabetes",
    "diabetes-screen": "q-screen-diabetes",
    "pkg-diabetes": "q-screen-diabetes",
    "pkg-diabetes-screen": "q-screen-diabetes",
    "q-screen": "q-screen-diabetes",
    "q-diabetes": "q-screen-diabetes",
    "q-master-pro": "q-master-health-pro",
    "q-master-health-pro": "q-master-health-pro",
    "master-pro": "q-master-health-pro",
    "pkg-master-pro": "q-master-health-pro",
    "pkg-3": "q-master-health-pro",
    "pkg-4600": "q-master-health-pro",
    "q-cardio-risk": "q-hypertension-cardiac",
    "cardio-risk": "q-hypertension-cardiac",
    "q-hypertension-cardiac": "q-hypertension-cardiac",
    "pkg-cardiac": "q-hypertension-cardiac",
    "q-arthritis-autoimmune": "q-advanced-arthritis",
    "arthritis-autoimmune": "q-advanced-arthritis",
    "q-advanced-arthritis": "q-advanced-arthritis",
    "pkg-arthritis": "q-advanced-arthritis",
    "q-onco-screen": "q-oncoscreen",
    "onco-screen": "q-oncoscreen",
    "q-oncoscreen": "q-oncoscreen",
    "pkg-oncoscreen": "q-oncoscreen",

    // Canonical single test aliases
    "cbc": "cbc",
    "cbc-test": "cbc",
    "complete-blood-count": "cbc",
    "fv2": "cbc",

    "hba1c": "hba1c",
    "hba1c-test": "hba1c",
    "db2": "hba1c",

    "fbs": "fbs",
    "fasting-blood-sugar": "fbs",
    "fasting-plasma-glucose": "fbs",

    "ppbs": "ppbs",
    "postprandial-blood-glucose": "ppbs",

    "thyroid": "thyroid-profile",
    "thyroid-profile": "thyroid-profile",
    "thyroid-test": "thyroid-profile",
    "th1": "thyroid-profile",

    "vitamin-d": "vitamin-d",
    "vitamin-d-test": "vitamin-d",
    "vt1": "vitamin-d",

    "vitamin-b12": "vitamin-b12",
    "vitamin-b12-test": "vitamin-b12",
    "vt2": "vitamin-b12",

    "lipid-profile": "lipid-profile",
    "lipid-profile-test": "lipid-profile",
    "ht2": "lipid-profile",

    "lft": "lft",
    "liver-function-test": "lft",
    "og1": "lft",

    "kft": "kft",
    "kidney-function-test": "kft",
    "og2": "kft",

    "iron-profile": "iron-profile",
    "iron-profile-test": "iron-profile",
    "vt3": "iron-profile",

    "apob": "apob",
    "apob-test": "apob",
    "apolipoprotein-b": "apob"
  };

  const resolveItemId = (queryStr: string): string | null => {
    if (!queryStr) return null;
    const clean = queryStr.toLowerCase().trim();
    if (PACKAGE_ALIASES[clean]) return PACKAGE_ALIASES[clean];

    const match = matchMasterItem(queryStr);
    if (match) {
      if (PACKAGE_ALIASES[match.id]) return PACKAGE_ALIASES[match.id];
      return match.id;
    }

    const found = INITIAL_TESTS.find(
      (t) => t.id === queryStr || t.name.toLowerCase().includes(clean) || (t.keys && t.keys.includes(clean))
    );
    return found ? found.id : null;
  };

  // Parse URL query params and hydrate from localStorage
  useEffect(() => {
    if (typeof window === "undefined") return;

    const params = new URLSearchParams(window.location.search);
    const rawWanted = [
      ...params.getAll("tests"),
      params.get("test") || "",
      params.get("package") || "",
      params.get("pkg") || ""
    ].filter(Boolean);

    const initialMatched: string[] = [];
    for (const w of rawWanted) {
      const id = resolveItemId(w);
      if (id) initialMatched.push(id);
    }

    try {
      const raw = localStorage.getItem("qxl_cart");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          for (const item of parsed) {
            const rawIdentifier = typeof item === "string" ? item : (item.id || item.name || "");
            const id = resolveItemId(rawIdentifier);
            if (id) initialMatched.push(id);
          }
        }
      }
    } catch {
      // ignore
    }

    if (initialMatched.length > 0) {
      setCartIds((prev) => Array.from(new Set([...prev, ...initialMatched])));
    }
  }, []);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2800);
  };

  const toggleCart = (id: string) => {
    if (!cartIds.includes(id)) pushEvent({ event: "add_to_cart" });
    setCartIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const getTestById = (id: string): TestItem => {
    return allTests.find((t) => t.id === id) || {
      id,
      name: id,
      cat: "fullbody",
      params: 1,
      price: 499,
      mrp: 999,
      fasting: false,
      tat: "Reports same day",
      icon: "drop",
      keys: ""
    };
  };

  // Keep localStorage synchronized whenever cartIds change
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const items = cartIds.map(getTestById);
      localStorage.setItem("qxl_cart", JSON.stringify(items));
      window.dispatchEvent(new Event("cart-updated"));
    } catch {
      // ignore
    }
  }, [cartIds, allTests]);

  const cartItems = cartIds.map(getTestById);
  const includedNotices = detectIncluded(cartItems);
  const subtotal = cartItems.reduce((sum, item) => sum + item.price, 0);
  const collectFee = subtotal > FREE_ABOVE || subtotal === 0 ? 0 : COLLECT_FEE;
  const grandTotal = subtotal + collectFee;
  const canPay = cartItems.length > 0 && grandTotal > 0;
  const hivInCart = cartItems.some((item) => HIV_ITEM.test(item.name));
  const adultOnly = hivInCart || cartItems.some((item) => STI_ITEM.test(item.name));

  const handlePincode = (pin: string, ok: boolean) => setPincode(ok ? pin : "");

  // Today shows only slots that are still ahead; "Urgent" is offered last, never pre-selected.
  const getSlotsForDate = (idx: number): string[] => {
    if (idx !== 0 || nowMin === null) return SLOTS;
    const future = SLOTS.filter((_, k) => SLOT_END_MIN[k] - SLOT_LEAD_MIN > nowMin);
    const urgentOk = nowMin >= URGENT_FROM_MIN && nowMin <= URGENT_UNTIL_MIN;
    return urgentOk ? [...future, NOW_SLOT] : future;
  };

  useEffect(() => {
    const tick = () => setNowMin(istMinutesNow());
    tick();
    const id = window.setInterval(tick, 60_000);
    return () => window.clearInterval(id);
  }, []);

  // After the last slot of the day, move to tomorrow. Keep the chosen slot valid for the chosen day.
  useEffect(() => {
    if (nowMin === null) return;
    if (dateIndex === 0 && getSlotsForDate(0).every((s) => s === NOW_SLOT)) {
      setDateIndex(1);
      return;
    }
    const available = getSlotsForDate(dateIndex).filter((s) => s !== NOW_SLOT);
    if (!getSlotsForDate(dateIndex).includes(slot)) setSlot(available[0] ?? SLOTS[0]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nowMin, dateIndex]);

  const handleBookSubmit = async (consent: ConsentState) => {
    if (!canPay) {
      showToast("Please add at least one test or package with a valid price to proceed.");
      return;
    }

    let valid = true;
    if (!patientName.trim()) {
      setNameError("Please enter patient's full name");
      valid = false;
    } else {
      setNameError("");
    }

    if (!/^[6-9]\d{9}$/.test(patientPhone.trim())) {
      setPhoneError("Please enter a valid 10-digit mobile number");
      valid = false;
    } else {
      setPhoneError("");
    }

    const age = ageFromDob(patientDob);
    if (age === null || age > 120 || !patientGender) {
      setDetailsError(
        patientDob && age === null
          ? "Please enter a valid date of birth"
          : "Please enter the patient's date of birth and sex"
      );
      valid = false;
    } else if (adultOnly && age < facts.hivTestingPolicy.minimumAge) {
      setDetailsError(`HIV and STI tests are for patients aged ${facts.hivTestingPolicy.minimumAge} and over`);
      valid = false;
    } else {
      setDetailsError("");
    }

    pushEvent({ event: "begin_checkout", test_count: cartItems.length });
    if (!valid) return;
    if (!customAddress.trim()) {
      showToast("Please enter your house number and street so the collector can find you.");
      return;
    }
    if (!pincode) {
      showToast("Please enter a Bengaluru PIN code for home collection.");
      return;
    }
    if (!consent.valid || !consent.record) {
      showToast("Please tick the consent boxes to continue.");
      return;
    }
    const consentNote = `Consent v${consent.record.version} at ${consent.record.acceptedAt}: ${consent.record.items.join(", ")}`;

    const finalName = patientName.trim() || `Patient (${patientPhone.trim()})`;

    setIsSubmitting(true);
    const selectedDate = dynamicDates[dateIndex] || dynamicDates[0];
    if (!selectedDate) {
      setIsSubmitting(false);
      showToast("Please pick a collection date.");
      return;
    }
    // The chosen area chip (other than plain "Bangalore") names the locality.
    const area = addrIndex > 0 ? ADDR_PRESETS[addrIndex] : "";
    const street = customAddress.trim();
    const withArea = area && !street.toLowerCase().includes(area.toLowerCase()) ? `${street}, ${area}` : street;
    const finalAddr = `${withArea}, Bengaluru - ${pincode}`;

    // Save one booking per cart item. Items already saved by an earlier
    // attempt with the same details are reused, so retrying after a failure
    // (or after closing the payment window) never creates duplicates.
    const attemptKey = [finalName, patientPhone.trim(), patientDob, patientGender, selectedDate.iso, slot, finalAddr, paymentMethod].join("|");
    if (savedBookingsRef.current.key !== attemptKey) savedBookingsRef.current = { key: attemptKey, byItem: {} };
    const saved = savedBookingsRef.current.byItem;

    const failures: string[] = [];
    let visitCode: string | null = null;
    let visitReference: string | null = null;
    for (const item of cartItems) {
      if (saved[item.id]) continue;
      try {
        const booking = await api.bookings.create({
          patient_name: finalName,
          patient_phone: patientPhone.trim(),
          patient_age: age,
          patient_dob: patientDob,
          patient_gender: patientGender,
          test_name: item.name,
          collection_type: "home",
          collection_address: finalAddr,
          preferred_date: selectedDate.iso,
          preferred_time: slot,
          is_urgent: slot === NOW_SLOT,
          notes: consentNote,
          payment_mode: paymentMethod === "cod" ? "pay_on_visit" : "online",
        });
        saved[item.id] = booking.id;
        visitCode = booking.visit_code ?? visitCode;
        visitReference = booking.visit_reference ?? visitReference;
      } catch (err) {
        failures.push(`${item.name}: ${err instanceof ApiError ? err.message : "could not be booked"}`);
      }
    }
    if (failures.length > 0) {
      setIsSubmitting(false);
      showToast(failures.join(" "));
      return;
    }
    pushEvent({ event: "booking_submit", test_count: cartItems.length, sensitive_booking: adultOnly, ...(adultOnly ? {} : { value: grandTotal }), collection: "home" });
    const createdBookingIds = cartItems.map((item) => saved[item.id]);

    const newOrder: OrderDetails = {
      id: visitReference ?? "QXL-" + createdBookingIds[0].slice(0, 8).toUpperCase(),
      visitCode,
      items: cartItems,
      date: selectedDate,
      slot,
      addr: finalAddr,
      total: grandTotal,
      name: finalName,
      phone: patientPhone.trim(),
      paymentMethod,
      paymentStatus: paymentMethod === "online" ? "Paid Online" : "Pay Cash/UPI on Collection"
    };

    if (paymentMethod === "cod") {
      pushEvent({ event: "purchase", test_count: cartItems.length, payment: "on_collection" });
      savedBookingsRef.current = { key: "", byItem: {} };
      setIsSubmitting(false);
      setMobileCheckoutOpen(false);
      setOrder(newOrder);
      setScreen("confirmed");
      return;
    }

    let razorpayOrder: CreateOrderResponse;
    try {
      razorpayOrder = await api.payments.createOrder(createdBookingIds, { applyHomeCollectionFee: true });
    } catch (err) {
      setIsSubmitting(false);
      showToast(
        err instanceof ApiError
          ? `Could not start payment: ${err.message}`
          : "Could not start payment. Please try again or choose Pay on Collection."
      );
      return;
    }
    // The server-computed amount is what's actually charged.
    const paidTotal = Math.round(razorpayOrder.amount / 100);

    try {
      await openRazorpayCheckout({
        order: { ...razorpayOrder, description: `${cartItems.length} Diagnostic Test(s) Booking` },
        prefill: {
          name: finalName,
          contact: patientPhone.trim()
        },
        onSuccess: async (payload) => {
          pushEvent({ event: "purchase", test_count: cartItems.length, payment: "online" });
          let verified = false;
          try {
            await api.payments.verify(payload);
            verified = true;
          } catch {
            // Payment was taken by Razorpay; the webhook confirms it server-side.
          }
          savedBookingsRef.current = { key: "", byItem: {} };
          setIsSubmitting(false);
          setMobileCheckoutOpen(false);
          setOrder({
            ...newOrder,
            total: paidTotal,
            paymentMethod: "online",
            paymentStatus: verified
              ? `Paid Online via Razorpay (${payload.razorpay_payment_id})`
              : `Payment received (${payload.razorpay_payment_id}) — confirmation in progress`
          });
          setScreen("confirmed");
          showToast(verified ? "Payment Successful via Razorpay!" : "Payment received — we're confirming it now.");
        },
        onFailure: (msg) => {
          pushEvent({ event: "payment_failed" });
          setIsSubmitting(false);
          showToast(msg || "Payment cancelled. You can try again or choose Cash on Collection.");
        },
        onDismiss: () => {
          setIsSubmitting(false);
        }
      });
    } catch (checkoutErr) {
      setIsSubmitting(false);
      showToast(
        checkoutErr instanceof Error
          ? checkoutErr.message
          : "Could not open the payment window. Please try again or choose Pay on Collection."
      );
    }
  };

  const patientDetails = (
    <div>
      <div className="grid grid-cols-2 gap-2">
        <label className="block text-[10px] font-bold text-slate-700 uppercase tracking-wider">
          Date of birth <span className="text-red-500">*</span>
          <input
            type="date"
            name="bday"
            autoComplete="bday"
            required
            min="1900-01-01"
            max={todayIso()}
            value={patientDob}
            onChange={(e) => setPatientDob(e.target.value)}
            className="mt-0.5 w-full bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5 text-xs font-extrabold outline-none focus:border-amber-400"
          />
        </label>
        <label className="block text-[10px] font-bold text-slate-700 uppercase tracking-wider">
          Sex <span className="text-red-500">*</span>
          <select
            name="sex"
            required
            value={patientGender}
            onChange={(e) => setPatientGender(e.target.value)}
            className="mt-0.5 w-full bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5 text-xs font-bold outline-none focus:border-amber-400"
          >
            <option value="">Select</option>
            {GENDERS.map((g) => (
              <option key={g} value={g}>{g}</option>
            ))}
          </select>
        </label>
      </div>
      {detailsError ? (
        <p className="text-red-500 text-[10px] font-bold mt-0.5">{detailsError}</p>
      ) : (
        <p className="text-slate-500 text-[10px] font-medium mt-0.5">The collector checks it with the patient at the door.</p>
      )}
    </div>
  );

  const collectionNote =
    collectFee > 0 ? (
      <p className="text-[10.5px] text-slate-500 font-medium">
        Home collection is ₹{COLLECT_FEE} on this order, and free above ₹{FREE_ABOVE.toLocaleString("en-IN")}.
      </p>
    ) : null;

  const consentFields = (onChange: (state: ConsentState) => void) => (
    <div className="space-y-2">
      {adultOnly && <HivTestingSafeguards variant={hivInCart ? "hiv" : "sti"} />}
      <BookingConsent adultOnly={adultOnly} hivConsent={hivInCart} onChange={onChange} />
    </div>
  );

  const isPackageItem = (t: TestItem) => {
    return (
      t.params > 1 ||
      t.cat === "fullbody" ||
      t.name.toLowerCase().includes("checkup") ||
      t.name.toLowerCase().includes("panel") ||
      t.name.toLowerCase().includes("profile") ||
      t.name.toLowerCase().includes("package")
    );
  };

  const activeFilterCount =
    (typeFilter !== "all" ? 1 : 0) +
    (fastingFilter !== "all" ? 1 : 0) +
    (priceFilter !== "all" ? 1 : 0) +
    (doctorRecOnly ? 1 : 0) +
    (selectedCat !== "all" ? 1 : 0) +
    (sortBy !== "recommended" ? 1 : 0);

  const resetFilters = () => {
    setSelectedCat("all");
    setSearchQuery("");
    setSortBy("recommended");
    setTypeFilter("all");
    setFastingFilter("all");
    setPriceFilter("all");
    setDoctorRecOnly(false);
  };

  const filteredTests = allTests.filter((t) => {
    const matchesCat = selectedCat === "all" || t.cat === selectedCat;
    const q = searchQuery.trim().toLowerCase();
    const matchesQuery =
      !q ||
      (t.name + " " + (t.keys || "") + " " + (t.includes || "") + " " + (t.idealFor || "")).toLowerCase().includes(q);

    const isPkg = isPackageItem(t);
    const matchesType =
      typeFilter === "all" ? true :
      typeFilter === "packages" ? isPkg :
      typeFilter === "singles" ? !isPkg : true;

    const matchesFasting =
      fastingFilter === "all" ? true :
      fastingFilter === "fasting" ? t.fasting === true :
      fastingFilter === "no-fasting" ? t.fasting === false : true;

    let matchesPrice = true;
    if (priceFilter === "under1k") matchesPrice = t.price < 1000;
    else if (priceFilter === "1k-3k") matchesPrice = t.price >= 1000 && t.price <= 3000;
    else if (priceFilter === "3k-6k") matchesPrice = t.price > 3000 && t.price <= 6000;
    else if (priceFilter === "above6k") matchesPrice = t.price > 6000;

    const matchesDoctorRec = !doctorRecOnly || t.doctorRecommended === true;

    return matchesCat && matchesQuery && matchesType && matchesFasting && matchesPrice && matchesDoctorRec;
  });

  const sortedFilteredTests = [...filteredTests].sort((a, b) => {
    if (sortBy === "price-asc") {
      return a.price - b.price;
    }
    if (sortBy === "price-desc") {
      return b.price - a.price;
    }
    if (sortBy === "params-desc") {
      return b.params - a.params;
    }

    const aRec = a.doctorRecommended ? 1 : 0;
    const bRec = b.doctorRecommended ? 1 : 0;
    if (aRec !== bRec) return bRec - aRec;

    const aPkg = isPackageItem(a) ? 1 : 0;
    const bPkg = isPackageItem(b) ? 1 : 0;
    if (aPkg !== bPkg) return bPkg - aPkg;

    return b.params - a.params;
  });

  return (
    <div className="bg-slate-50 min-h-screen font-sans text-slate-900 antialiased flex flex-col w-full pb-28 lg:pb-16">
      {/* Toast Popup */}
      {toastMsg && (
        <div className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 bg-[#0284c7] text-white text-xs md:text-sm font-extrabold px-6 py-3 rounded-full shadow-2xl border border-sky-300 animate-in fade-in zoom-in duration-200">
          {toastMsg}
        </div>
      )}

      {/* ── ADVANCED FILTER DRAWER MODAL ── */}
      {showFilterDrawer && (
        <div className="fixed inset-0 z-[100000] bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full max-h-[78vh] sm:max-h-[88vh] flex flex-col shadow-2xl border border-slate-100 relative animate-in zoom-in-95 duration-200 overflow-hidden my-auto">
            {/* Drawer Header */}
            <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-blue-50 text-[#2563EB] border border-blue-200 flex items-center justify-center">
                  <SlidersHorizontal className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-black text-[#0B2545]">Filter &amp; Sort Diagnostic Tests</h3>
                  <p className="text-[11px] text-slate-500 font-semibold">Refine diagnostic packages &amp; blood tests</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowFilterDrawer(false)}
                className="text-slate-400 hover:text-slate-600 w-8 h-8 rounded-full bg-slate-100 grid place-items-center font-bold text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Drawer Body - Scrollable */}
            <div className="p-4 sm:p-5 overflow-y-auto space-y-5 text-xs font-semibold text-slate-700 flex-1">
              {/* 1. Category */}
              <div>
                <label className="block text-[11px] font-black text-[#0B2545] uppercase tracking-wider mb-2">
                  Health Category
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {CATS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setSelectedCat(c.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer flex items-center gap-1 border ${
                        selectedCat === c.id
                          ? "bg-[#2563EB] text-white border-[#2563EB]"
                          : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      <CategoryPillIcon id={c.id} className="w-3 h-3" />
                      <span>{c.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* 2. Format / Type */}
              <div>
                <label className="block text-[11px] font-black text-[#0B2545] uppercase tracking-wider mb-2">
                  Test Format &amp; Packages
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: "all", label: "All Formats" },
                    { id: "packages", label: "Packages & Panels" },
                    { id: "singles", label: "Single Tests" }
                  ].map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTypeFilter(t.id as any)}
                      className={`py-2 px-2.5 rounded-xl text-xs font-extrabold text-center transition-all border cursor-pointer ${
                        typeFilter === t.id
                          ? "bg-[#2563EB] text-white border-[#2563EB] shadow-2xs"
                          : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 3. Fasting Requirement */}
              <div>
                <label className="block text-[11px] font-black text-[#0B2545] uppercase tracking-wider mb-2">
                  Fasting Requirement
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: "all", label: "All Statuses" },
                    { id: "fasting", label: "Fasting Required" },
                    { id: "no-fasting", label: "No Fasting" }
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setFastingFilter(f.id as any)}
                      className={`py-2 px-2 rounded-xl text-xs font-extrabold text-center transition-all border cursor-pointer ${
                        fastingFilter === f.id
                          ? "bg-[#2563EB] text-white border-[#2563EB]"
                          : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 4. Price Filter */}
              <div>
                <label className="block text-[11px] font-black text-[#0B2545] uppercase tracking-wider mb-2">
                  Price Range Filter
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: "all", label: "All Prices" },
                    { id: "under1k", label: "Under ₹1,000" },
                    { id: "1k-3k", label: "₹1,000 - ₹3,000" },
                    { id: "3k-6k", label: "₹3,000 - ₹6,000" },
                    { id: "above6k", label: "Above ₹6,000" }
                  ].map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setPriceFilter(p.id as any)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all border cursor-pointer ${
                        priceFilter === p.id
                          ? "bg-[#2563EB] text-white border-[#2563EB]"
                          : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 5. Doctor Recommended Toggle */}
              <div className="bg-[#EFF6FF] border border-[#BFDBFE] rounded-2xl p-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-[#2563EB] shrink-0" />
                  <div>
                    <div className="text-xs font-black text-[#0B2545]">Doctor Recommended Only</div>
                    <div className="text-[10.5px] text-slate-600 font-medium">Show health packages recommended by clinicians</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDoctorRecOnly(!doctorRecOnly)}
                  className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer ${
                    doctorRecOnly ? "bg-[#2563EB]" : "bg-slate-300"
                  }`}
                >
                  <span
                    className={`block w-4 h-4 bg-white rounded-full transition-transform transform absolute top-1 left-1 ${
                      doctorRecOnly ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>

              {/* 6. Sort Selection */}
              <div>
                <label className="block text-[11px] font-black text-[#0B2545] uppercase tracking-wider mb-2">
                  Sort Order
                </label>
                <select
                  aria-label="Sort tests" value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-extrabold outline-none focus:border-[#0B2545]"
                >
                  <option value="recommended">Doctor Recommended &amp; Popular First</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                  <option value="params-desc">Parameters: High to Low</option>
                </select>
              </div>
            </div>

            {/* Drawer Footer */}
            <div className="p-4 border-t border-slate-100 flex items-center justify-between gap-3 bg-slate-50/80">
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs font-extrabold text-slate-600 hover:text-slate-900 flex items-center gap-1.5 cursor-pointer px-3 py-2"
              >
                <RotateCcw className="w-3.5 h-3.5 text-slate-400" />
                <span>Reset All</span>
              </button>

              <button
                type="button"
                onClick={() => setShowFilterDrawer(false)}
                className="bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-black text-xs px-6 py-2.5 rounded-xl uppercase tracking-wider transition-all cursor-pointer shadow-md"
              >
                Apply Filters ({sortedFilteredTests.length})
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── CATALOG SCREEN ── */}
      {screen === "catalog" && (
        <main className="w-full max-w-[1280px] mx-auto px-3 sm:px-5 py-4 sm:py-6 flex-1">
          <h1 className="text-lg sm:text-2xl font-black text-[#0B2545] mb-2">Book a blood test or health package</h1>
          {/* SLEEK COMPACT CONTROL STRIP */}
          <div className="space-y-1.5 mb-3">
            {/* 1. CATEGORY PILLS BAR (COMPACT ON MOBILE) */}
            <div className="overflow-x-auto pb-0.5 no-scrollbar">
              <div className="flex items-center gap-1 min-w-max">
                {CATS.map((c) => {
                  const active = selectedCat === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setSelectedCat(c.id)}
                      className={`px-2 py-0.5 sm:px-2.5 sm:py-1 rounded text-[10px] sm:text-[11px] font-extrabold transition-all cursor-pointer flex items-center gap-1 border ${
                        active
                          ? "bg-[#2563EB] text-white border-[#2563EB] shadow-2xs"
                          : "bg-white text-slate-700 border-slate-200/90 hover:bg-slate-100"
                      }`}
                    >
                      <CategoryPillIcon id={c.id} className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                      <span>{c.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. QUICK FILTER & SORT TOOLBAR (ULTRA COMPACT ON MOBILE) */}
            <div className="bg-white rounded-lg sm:rounded-xl border border-slate-200/90 px-2 py-1 sm:px-3 sm:py-1.5 shadow-2xs flex items-center justify-between gap-1.5 sm:gap-2">
              {/* Left: Filter Trigger Button & Active Filter Chips */}
              <div className="flex items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={() => setShowFilterDrawer(true)}
                  className={`px-2 py-1 sm:px-3 sm:py-1.5 rounded-md sm:rounded-lg text-[10.5px] sm:text-xs font-black transition-all cursor-pointer flex items-center gap-1 sm:gap-1.5 border shadow-2xs ${
                    activeFilterCount > 0
                      ? "bg-[#2563EB] text-white border-[#2563EB]"
                      : "bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-200"
                  }`}
                >
                  <SlidersHorizontal className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                  <span>Filters</span>
                  {activeFilterCount > 0 ? (
                    <span className="bg-amber-400 text-slate-950 text-[8.5px] sm:text-[9px] font-black px-1 sm:px-1.5 py-0.1 rounded-full inline-flex items-center justify-center">
                      {activeFilterCount}
                    </span>
                  ) : null}
                </button>

                {/* Reset Filters button if any filter is active */}
                {(activeFilterCount > 0 || searchQuery) && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="px-1.5 py-0.5 sm:px-2 sm:py-1 text-[9.5px] sm:text-[11px] font-extrabold text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-md sm:rounded-lg border border-rose-200 flex items-center gap-0.5 sm:gap-1 transition-all cursor-pointer"
                  >
                    <RotateCcw className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                    <span>Clear</span>
                  </button>
                )}

                {/* Desktop-Only Quick Filter Pills (Hidden on Mobile for Ultra-Clean Layout) */}
                <div className="hidden lg:flex items-center gap-1.5 ml-1">
                  {/* Upload Prescription Button */}
                  <Link
                    href="/upload-prescription"
                    className="px-2.5 py-1 rounded-md text-[10.5px] font-black transition-all cursor-pointer flex items-center gap-1 bg-[#EFF6FF] hover:bg-blue-100 text-[#0B2545] border border-[#BFDBFE] shadow-2xs"
                    title="Upload Doctor Prescription"
                  >
                    <FileText className="w-3 h-3 text-[#2563EB]" />
                    <span>Upload Rx</span>
                  </Link>

                  {/* Desktop WhatsApp Support Pill */}
                  <a
                    href="https://wa.me/919964639639"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2.5 py-1 rounded-md text-[10.5px] font-black transition-all cursor-pointer inline-flex items-center gap-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-300 shadow-2xs"
                    title="Chat on WhatsApp"
                  >
                    <Bot className="w-3 h-3 text-emerald-600" />
                    <span>WhatsApp</span>
                  </a>

                  {/* Desktop Ask AI Assistant Pill */}
                  <button
                    type="button"
                    onClick={() => window.dispatchEvent(new CustomEvent('openAiChat'))}
                    className="px-2.5 py-1 rounded-md text-[10.5px] font-black transition-all cursor-pointer inline-flex items-center gap-1 bg-blue-50 hover:bg-blue-100 text-blue-950 border border-blue-300 shadow-2xs"
                    title="Ask QXL AI Assistant"
                  >
                    <Sparkles className="w-3 h-3 text-blue-600" />
                    <span>Ask AI</span>
                  </button>

                  {/* Quick Filter Pill: Doctor Recommended */}
                  <button
                    type="button"
                    onClick={() => setDoctorRecOnly(!doctorRecOnly)}
                    className={`px-2.5 py-1 rounded-md text-[10.5px] font-extrabold transition-all cursor-pointer flex items-center gap-1 border ${
                      doctorRecOnly
                        ? "bg-[#EFF6FF] text-[#2563EB] border-[#BFDBFE] shadow-2xs"
                        : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <ShieldCheck className="w-3 h-3 text-[#2563EB]" />
                    <span>Doctor Rec</span>
                  </button>

                  {/* Quick Filter Pill: Packages */}
                  <button
                    type="button"
                    onClick={() => setTypeFilter(typeFilter === "packages" ? "all" : "packages")}
                    className={`px-2.5 py-1 rounded-md text-[10.5px] font-extrabold transition-all cursor-pointer flex items-center gap-1 border ${
                      typeFilter === "packages"
                        ? "bg-[#2563EB] text-white border-[#2563EB]"
                        : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <span>Packages Only</span>
                  </button>

                  {/* Quick Filter Pill: Fasting */}
                  <button
                    type="button"
                    onClick={() => setFastingFilter(fastingFilter === "fasting" ? "all" : "fasting")}
                    className={`px-2.5 py-1 rounded-md text-[10.5px] font-extrabold transition-all cursor-pointer flex items-center gap-1 border ${
                      fastingFilter === "fasting"
                        ? "bg-[#EFF6FF] text-[#2563EB] border-[#BFDBFE]"
                        : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <AlertTriangle className="w-3 h-3 text-[#2563EB]" />
                    <span>Fasting</span>
                  </button>

                  {/* Quick Filter Pill: Under ₹1000 */}
                  <button
                    type="button"
                    onClick={() => setPriceFilter(priceFilter === "under1k" ? "all" : "under1k")}
                    className={`px-2.5 py-1 rounded-md text-[10.5px] font-extrabold transition-all cursor-pointer flex items-center gap-1 border ${
                      priceFilter === "under1k"
                        ? "bg-[#2563EB] text-white border-[#2563EB]"
                        : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <span>Under ₹1k</span>
                  </button>
                </div>
              </div>

              {/* Right: Sort Dropdown */}
              <div className="flex items-center gap-1 shrink-0 ml-auto">
                <ArrowUpDown className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-slate-400 shrink-0" />
                <select
                  aria-label="Sort tests" value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  className="bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md sm:rounded-lg px-1.5 py-0.5 sm:px-2 sm:py-1 text-[10.5px] sm:text-xs font-extrabold text-slate-700 outline-none cursor-pointer"
                >
                  <option value="recommended">Sort: Recommended</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                  <option value="params-desc">Parameters: High to Low</option>
                </select>
              </div>
            </div>
          </div>

          {/* MAIN CATALOG & SIDEBAR GRID */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 xl:gap-5 items-start">
            {/* TEST CARDS COLUMN */}
            <div className="lg:col-span-8 xl:col-span-9 space-y-4 sm:space-y-5">

              {/* ── 1. DOCTOR RECOMMENDED SPECIALITY PACKAGES (NON-SCROLLABLE VERTICAL LIST) ── */}
              {(!searchQuery || searchQuery.trim().length === 0) && selectedCat === "all" && activeFilterCount === 0 && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="bg-[#EFF6FF] border border-[#BFDBFE] text-[#2563EB] text-[9px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider inline-flex items-center gap-1 shadow-2xs">
                        <ShieldCheck className="w-3 h-3 text-[#2563EB]" />
                        <span>DOCTOR RECOMMENDED PACKAGES</span>
                      </span>
                      <h2 className="text-xs sm:text-sm font-black text-[#0B2545] mt-1 tracking-tight">
                        Speciality Health Packages
                      </h2>
                    </div>
                    <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded-full shrink-0">
                      {allTests.filter((t) => SPECIALITY_PACKAGE_IDS.has(t.id)).length} Packages
                    </span>
                  </div>

                  {/* Vertical List of Speciality Packages */}
                  <div className="space-y-3">
                    {allTests.filter((t) => SPECIALITY_PACKAGE_IDS.has(t.id)).map((pkg) => {
                      const isAdded = cartIds.includes(pkg.id);
                      const discountPercent = Math.round(((pkg.mrp - pkg.price) / pkg.mrp) * 100);

                      return (
                        <div
                          key={pkg.id}
                          className={`bg-white rounded-2xl border p-3.5 sm:p-4 shadow-2xs hover:shadow-md transition-all relative flex flex-col justify-between gap-3 ${
                            isAdded
                              ? "border-emerald-500 ring-2 ring-emerald-500/20 bg-emerald-50/10"
                              : "border-amber-200/90 hover:border-[#2563EB] bg-gradient-to-br from-white via-white to-amber-50/15"
                          }`}
                        >
                          {/* Header Badges Row */}
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="bg-[#2563EB] text-white text-[9px] font-black px-2.5 py-0.5 rounded-md uppercase tracking-wider">
                                {pkg.badge}
                              </span>
                              <span className="bg-[#EFF6FF] text-[#2563EB] border border-[#BFDBFE] text-[9px] font-black px-2.5 py-0.5 rounded-md flex items-center gap-1">
                                <ShieldCheck className="w-3 h-3 text-[#2563EB]" />
                                <span>Doctor Rec</span>
                              </span>
                              <span className="text-[10px] text-slate-500 font-bold flex items-center gap-1">
                                <Clock className="w-3 h-3 text-slate-400" />
                                <span>{pkg.tat}</span>
                              </span>
                            </div>

                            <span className="text-[10px] font-black text-[#2563EB] bg-[#EFF6FF] border border-[#BFDBFE] px-2.5 py-0.5 rounded-full shadow-2xs">
                              {pkg.params} Parameters Included
                            </span>
                          </div>

                          {/* Title & Ideal For */}
                          <div>
                            <h3 className="text-sm sm:text-base font-black text-[#0B2545] leading-snug">
                              {pkg.name}
                            </h3>

                            {pkg.idealFor && (
                              <p className="text-[10.5px] sm:text-[11px] text-slate-600 font-medium leading-relaxed bg-slate-50 border border-slate-200/80 p-2 rounded-xl mt-1.5">
                                <strong className="text-[#0B2545] font-extrabold">Ideal For:</strong> {pkg.idealFor}
                              </p>
                            )}
                          </div>

                          {/* Key Benefits Grid */}
                          {pkg.benefits && (
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 py-0.5">
                              {pkg.benefits.map((b, i) => (
                                <div key={i} className="flex items-start gap-1.5 text-[10.5px] font-bold text-slate-700">
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                                  <span>{b}</span>
                                </div>
                              ))}
                            </div>
                          )}

                          {/* Includes Parameters Box */}
                          {pkg.includes && (
                            <div className="text-[10.5px] text-slate-700 font-medium leading-relaxed bg-[#eaf2ff] border border-blue-100/70 p-2.5 rounded-xl space-y-0.5">
                              <span className="font-black text-[#2563EB] block text-[11px]">
                                Includes ({pkg.params} Parameters):
                              </span>
                              <p className="text-slate-600 line-clamp-2">{pkg.includes}</p>
                            </div>
                          )}

                          {/* Price & Action Button Bar */}
                          <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-3 mt-1">
                            <div>
                              <div className="flex items-baseline gap-2">
                                <span className="text-base sm:text-lg font-black text-[#0B2545]">₹{pkg.price}</span>
                                <span className="text-xs text-slate-400 line-through font-semibold">₹{pkg.mrp}</span>
                                <span className="text-[9px] font-black text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded-md border border-emerald-200">
                                  {discountPercent}% OFF
                                </span>
                              </div>
                              {pkg.savings && (
                                <span className="text-[10px] font-extrabold text-emerald-600 block">
                                  Save ₹{pkg.savings} on this package
                                </span>
                              )}
                            </div>

                            <button
                              type="button"
                              onClick={() => toggleCart(pkg.id)}
                              className={`px-4 sm:px-5 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1.5 shadow-2xs whitespace-nowrap active:scale-95 ${
                                isAdded
                                  ? "bg-emerald-600 text-white"
                                  : "bg-[#2563EB] hover:bg-[#1D4ED8] text-white"
                              }`}
                            >
                              {isAdded ? (
                                <>
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  <span>Added</span>
                                </>
                              ) : (
                                <span>+ Book Now</span>
                              )}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* ── 2. OTHER DIAGNOSTIC TESTS & PANELS ── */}
              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between border-t border-slate-200/80 pt-3">
                  <h3 className="text-xs font-black text-[#0B2545] uppercase tracking-wider flex items-center gap-1.5">
                    <span>{activeFilterCount > 0 || searchQuery ? "Filtered Diagnostic Tests" : "All Diagnostic Tests & Speciality Panels"}</span>
                  </h3>
                  <span className="text-[11px] font-extrabold text-[#0B2545] bg-[#EFF6FF] border border-[#BFDBFE] px-2.5 py-0.5 rounded-full">
                    {sortedFilteredTests.length} Tests Available
                  </span>
                </div>

                {sortedFilteredTests.length === 0 ? (
                  <div className="bg-white rounded-3xl p-8 text-center border border-slate-200 shadow-2xs space-y-3">
                    <div className="w-12 h-12 rounded-2xl bg-sky-50 text-[#2563EB] border border-sky-200 flex items-center justify-center mx-auto">
                      <Filter className="w-6 h-6" />
                    </div>
                    <h3 className="text-sm sm:text-base font-extrabold text-slate-800">
                      No tests found matching your selected filters {searchQuery ? `or "${searchQuery}"` : ""}
                    </h3>
                    <p className="text-xs text-slate-500 font-medium max-w-sm mx-auto">
                      Try clearing some filters or searching for specific test names like HbA1c, Vitamin D, Thyroid, CBC.
                    </p>
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="px-5 py-2.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-black text-xs uppercase tracking-wider rounded-xl cursor-pointer shadow-md transition-all inline-flex items-center gap-2"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>Clear All Filters</span>
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {sortedFilteredTests.map((t) => {
                      const isAdded = cartIds.includes(t.id);
                      const discountPercent = Math.round(((t.mrp - t.price) / t.mrp) * 100);
                      const isPkg = isPackageItem(t);

                      return (
                        <div
                          key={t.id}
                          className={`bg-white rounded-2xl border p-3.5 flex flex-col justify-between transition-all relative ${
                            isAdded
                              ? "border-emerald-500 ring-2 ring-emerald-500/20 bg-emerald-50/15"
                              : isPkg
                              ? "border-sky-200/90 shadow-2xs hover:border-[#2563EB]"
                              : "border-slate-200"
                          }`}
                        >
                          <div>
                            {/* Badges */}
                            <div className="flex items-center justify-between gap-1 mb-2">
                              <span className={`text-[9.5px] font-black px-2 py-0.5 rounded-md uppercase tracking-wider border ${
                                isPkg
                                  ? "bg-[#EFF6FF] text-[#2563EB] border-[#BFDBFE]"
                                  : "bg-sky-50 text-sky-900 border-sky-200"
                              }`}>
                                {isPkg ? "Package • " : ""}{t.params} {t.params === 1 ? "Parameter" : "Parameters"}
                              </span>
                              {t.fasting ? (
                                <span className="bg-sky-100 text-sky-900 text-[9.5px] font-extrabold px-1.5 py-0.5 rounded-md flex items-center gap-1 border border-sky-200">
                                  <AlertTriangle className="w-3 h-3 text-[#2563EB] shrink-0" />
                                  <span>Fasting</span>
                                </span>
                              ) : (
                                <span className="bg-emerald-50 text-emerald-800 text-[9.5px] font-bold px-1.5 py-0.5 rounded-md flex items-center gap-1">
                                  <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
                                  <span>No Fasting</span>
                                </span>
                              )}
                            </div>

                            {/* Icon & Title */}
                            <div className="flex items-start gap-2.5 my-1.5">
                              <div className="w-8 h-8 rounded-lg bg-slate-100 text-[#0B2545] flex items-center justify-center shrink-0">
                                <CatIconSvg name={t.icon} size={18} />
                              </div>
                              <div className="min-w-0 flex-1">
                                <h4 className="text-xs sm:text-sm font-extrabold text-slate-900 leading-snug line-clamp-2">
                                  {t.name}
                                </h4>
                                <p className="text-[10.5px] text-slate-500 font-medium mt-0.5 flex items-center gap-1">
                                  <Clock className="w-3 h-3 text-slate-400 shrink-0" />
                                  <span>{t.tat}</span>
                                </p>
                              </div>
                            </div>
                          </div>

                          {/* Price & Add Button */}
                          <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2 mt-2">
                            <div>
                              <div className="flex items-baseline gap-1">
                                <span className="text-sm sm:text-base font-black text-slate-900">₹{t.price}</span>
                                {t.mrp > t.price && (
                                  <span className="text-[11px] text-slate-400 line-through font-semibold">₹{t.mrp}</span>
                                )}
                              </div>
                              {discountPercent > 0 && (
                                <span className="text-[9.5px] font-black text-emerald-700 bg-emerald-50 px-1 py-0.2 rounded">
                                  {discountPercent}% OFF
                                </span>
                              )}
                            </div>

                            <button
                              type="button"
                              onClick={() => toggleCart(t.id)}
                              className={`px-3.5 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1 ${
                                isAdded
                                  ? "bg-emerald-600 text-white shadow-xs"
                                  : "bg-[#2563EB] text-white hover:bg-[#1D4ED8]"
                              }`}
                            >
                              {isAdded ? (
                                <>
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  <span>Added</span>
                                </>
                              ) : (
                                <span>+ Add</span>
                              )}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* DESKTOP SIDEBAR BOOKING FORM (Smaller, Ultra-Compact Right Side) */}
            <div className="hidden lg:block lg:col-span-4 xl:col-span-3 max-w-[280px] xl:max-w-[295px] w-full ml-auto sticky top-20">
              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-3 space-y-2.5">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <h3 className="text-[11px] font-black text-[#0B2545] uppercase tracking-wider flex items-center gap-1.5">
                    <ShoppingCart className="w-3.5 h-3.5 text-[#0B2545]" />
                    <span>Cart Summary</span>
                    <span className="bg-amber-400 text-slate-950 px-1.5 py-0.2 rounded-full text-[9.5px] font-black">
                      {cartItems.length}
                    </span>
                  </h3>
                  {cartItems.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setCartIds([])}
                      className="text-[10.5px] font-bold text-red-600 hover:underline cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>

                {cartItems.length === 0 ? (
                  <div className="text-center py-3.5 px-2 bg-slate-50/80 rounded-xl border border-dashed border-slate-200">
                    <Droplets className="w-5 h-5 text-slate-300 mx-auto mb-0.5" />
                    <p className="text-[11px] font-bold text-slate-700">Select Add to continue.</p>
                    <p className="text-[9.5px] text-slate-400 font-medium mt-0.5">
                      Your cart is currently empty. Click &quot;+ Add&quot; on any diagnostic test or package above.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-1 max-h-32 overflow-y-auto pr-1 divide-y divide-slate-100">
                    {cartItems.map((item) => (
                      <div key={item.id} className="pt-1 first:pt-0 flex items-center justify-between gap-1.5">
                        <div className="min-w-0 flex-1">
                          <h5 className="text-[11px] font-bold text-slate-900 truncate">{item.name}</h5>
                          <span className="text-[9.5px] text-slate-500 font-semibold">₹{item.price}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleCart(item.id)}
                          className="text-slate-400 hover:text-red-500 text-xs font-bold p-0.5 cursor-pointer"
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <IncludedNotices notices={includedNotices} onRemove={toggleCart} compact />

                {/* FORM FIELDS */}
                <div className="space-y-2 pt-1 border-t border-slate-100">
                  <div>
                    <label htmlFor="d-patient-name" className="block text-[9.5px] font-bold text-slate-700 uppercase tracking-wider mb-0.5">
                      Patient Full Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="d-patient-name"
                      name="name"
                      autoComplete="name"
                      required
                      aria-invalid={Boolean(nameError)}
                      type="text"
                      placeholder="e.g. Ramesh Kumar"
                      value={patientName}
                      onChange={(e) => {
                        setPatientName(e.target.value);
                        if (e.target.value.trim()) setNameError("");
                      }}
                      className={`w-full bg-slate-50 border rounded-lg px-2.5 py-1 text-[11px] font-extrabold outline-none ${
                        nameError ? "border-red-500 bg-red-50" : "border-slate-200 focus:border-amber-400"
                      }`}
                    />
                    {nameError && <p className="text-red-500 text-[9px] font-bold mt-0.5">{nameError}</p>}
                  </div>

                  <div>
                    <label htmlFor="d-patient-phone" className="block text-[9.5px] font-bold text-slate-700 uppercase tracking-wider mb-0.5">
                      Mobile Number (WhatsApp) <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="d-patient-phone"
                      name="tel"
                      autoComplete="tel-national"
                      inputMode="numeric"
                      required
                      aria-invalid={Boolean(phoneError)}
                      type="tel"
                      maxLength={10}
                      placeholder="10-digit mobile number"
                      value={patientPhone}
                      onChange={(e) => {
                        const val = e.target.value.replace(/\D/g, "").slice(0, 10);
                        setPatientPhone(val);
                        if (/^[6-9]\d{9}$/.test(val)) setPhoneError("");
                      }}
                      className={`w-full bg-slate-50 border rounded-lg px-2.5 py-1 text-[11px] font-extrabold outline-none ${
                        phoneError ? "border-red-500 bg-red-50" : "border-slate-200 focus:border-amber-400"
                      }`}
                    />
                    {phoneError && <p className="text-red-500 text-[9px] font-bold mt-0.5">{phoneError}</p>}
                  </div>

                  {patientDetails}

                  <div>
                    <label className="block text-[9.5px] font-bold text-slate-700 uppercase tracking-wider mb-0.5">
                      Collection Date &amp; Slot
                    </label>
                    <div className="grid grid-cols-4 gap-1 mb-1">
                      {dynamicDates.map((d, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => {
                            setDateIndex(i);
                            if (i !== 0 && slot === NOW_SLOT) setSlot("8:00 – 10:00 AM");
                          }}
                          className={`py-0.5 px-0.5 rounded text-[8.5px] font-black cursor-pointer text-center ${
                            dateIndex === i ? "bg-[#2563EB] text-white" : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          <div className="truncate">{d.label}</div>
                        </button>
                      ))}
                    </div>
                    <select
                      name="slot"
                      aria-label="Collection time slot"
                      value={slot}
                      onChange={(e) => setSlot(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-[10.5px] font-bold text-slate-900 outline-none"
                    >
                      {getSlotsForDate(dateIndex).map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="d-address" className="block text-[9.5px] font-bold text-slate-700 uppercase tracking-wider mb-0.5">
                      Doorstep Address <span className="text-red-500">*</span>
                    </label>
                    {/* Horizontal Scrolling Address Presets */}
                    <div className="flex items-center gap-1 overflow-x-auto no-scrollbar whitespace-nowrap pb-1">
                      {ADDR_PRESETS.map((preset, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => setAddrIndex(i)}
                          className={`px-1.5 py-0.5 rounded text-[9px] font-bold cursor-pointer shrink-0 ${
                            addrIndex === i ? "bg-[#2563EB] text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                          }`}
                        >
                          {preset}
                        </button>
                      ))}
                    </div>
                    <textarea
                      id="d-address"
                      name="street-address"
                      autoComplete="street-address"
                      rows={2}
                      placeholder="Enter House No, Street, Landmark..."
                      value={customAddress}
                      onChange={(e) => setCustomAddress(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg p-1.5 text-[10.5px] font-semibold outline-none focus:border-amber-400 resize-none"
                    />
                  </div>

                  <PincodeCheck onResult={handlePincode} />

                  {/* PAYMENT METHOD SELECTOR */}
                  <div>
                    <label className="block text-[9.5px] font-bold text-slate-700 uppercase tracking-wider mb-0.5">
                      Payment Mode <span className="text-red-500">*</span>
                    </label>
                    <div className="grid grid-cols-2 gap-1">
                      <button
                        type="button"
                        onClick={() => setPaymentMethod("online")}
                        className={`p-1.5 rounded-lg border text-left flex flex-col justify-between transition-all cursor-pointer ${
                          paymentMethod === "online"
                            ? "border-emerald-500 bg-emerald-50/60 ring-1 ring-emerald-500/20"
                            : "border-slate-200 bg-slate-50 hover:bg-slate-100"
                        }`}
                      >
                        <div className="flex items-center justify-between w-full">
                          <span className="text-[10px] font-black text-slate-900 flex items-center gap-1">
                            <CreditCard className="w-2.5 h-2.5 text-[#0B2545] shrink-0" />
                            <span>Online</span>
                          </span>
                          <span className="text-[7.5px] font-black bg-sky-600 text-white px-1 py-0.1 rounded uppercase">INSTANT</span>
                        </div>
                        <span className="text-[8.5px] text-slate-500 font-medium mt-0.5">UPI, Cards</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setPaymentMethod("cod")}
                        className={`p-1.5 rounded-lg border text-left flex flex-col justify-between transition-all cursor-pointer ${
                          paymentMethod === "cod"
                            ? "border-emerald-500 bg-emerald-50/60 ring-1 ring-emerald-500/20"
                            : "border-slate-200 bg-slate-50 hover:bg-slate-100"
                        }`}
                      >
                        <div className="flex items-center justify-between w-full">
                          <span className="text-[10px] font-black text-slate-900 flex items-center gap-1">
                            <Banknote className="w-2.5 h-2.5 text-[#0B2545] shrink-0" />
                            <span>Pay Pickup</span>
                          </span>
                          <span className="text-[7.5px] font-black bg-amber-400 text-slate-950 px-1 py-0.1 rounded uppercase">COD</span>
                        </div>
                        <span className="text-[8.5px] text-slate-500 font-medium mt-0.5">At doorstep</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* PRICE BREAKDOWN */}
                <div className="space-y-0.5 text-[11px] font-semibold pt-1.5 border-t border-slate-100 text-slate-600">
                  <div className="flex justify-between text-[10.5px]">
                    <span>Tests Subtotal:</span>
                    <span className="font-bold text-slate-900">₹{subtotal}</span>
                  </div>
                  <div className="flex justify-between text-[10.5px]">
                    <span>Home Collection:</span>
                    <span className="text-emerald-700 font-black">
                      {subtotal === 0 ? "Free above ₹1,000" : collectFee > 0 ? `₹${collectFee}` : "FREE"}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs font-black text-slate-900 pt-1 border-t border-slate-200">
                    <span>Grand Total:</span>
                    <span className="text-emerald-700 font-black">₹{grandTotal}</span>
                  </div>
                  {collectionNote}
                </div>

                {consentFields(setSidebarConsent)}

                <button
                  type="button"
                  disabled={isSubmitting || !canPay || !sidebarConsent.valid}
                  aria-disabled={isSubmitting || !canPay || !sidebarConsent.valid}
                  onClick={() => handleBookSubmit(sidebarConsent)}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-black py-2.5 px-3 rounded-xl text-[11px] uppercase tracking-wider shadow-sm transition-all text-center cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSubmitting
                    ? "Processing..."
                    : !canPay
                    ? "Add a test or package to continue"
                    : paymentMethod === "online"
                    ? `Pay Now (₹${grandTotal}) →`
                    : `Confirm Collection (₹${grandTotal}) →`}
                </button>
              </div>
            </div>
          </div>
        </main>
      )}

      {/* STICKY FLOATING BOTTOM CART BAR (Mobile/Tablet only, hidden on Desktop where sidebar cart summary is visible) */}
      {screen === "catalog" && cartItems.length > 0 && (
        <div className="lg:hidden fixed bottom-[68px] left-3 right-3 z-[9990] bg-white text-slate-800 rounded-2xl p-3 sm:p-3.5 shadow-2xl border border-blue-200 flex items-center justify-between gap-3 animate-in slide-in-from-bottom duration-200">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-emerald-500 text-white flex items-center justify-center font-black text-sm shrink-0 shadow-xs">
              <ShoppingCart className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-black text-slate-900 truncate">
                  {cartItems.length} {cartItems.length === 1 ? "Test" : "Tests"} Selected
                </span>
                <span className="text-[9.5px] bg-amber-400 text-slate-950 font-black px-1.5 py-0.2 rounded-md uppercase tracking-wider">
                  Cart
                </span>
              </div>
              <div className="text-sm font-black text-emerald-400 flex items-center gap-1.5">
                <span>Total: ₹{grandTotal}</span>
                {subtotal === 0 ? (
                  <span className="text-[10px] text-sky-200 font-bold hidden sm:inline">• Free above ₹1,000</span>
                ) : collectFee === 0 ? (
                  <span className="text-[10px] text-sky-200 font-bold hidden sm:inline">• Collection FREE</span>
                ) : (
                  <span className="text-[10px] text-amber-200 font-bold hidden sm:inline">• Collection ₹{collectFee}</span>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setMobileCheckoutOpen(true)}
            className="bg-emerald-500 hover:bg-emerald-400 text-white font-black px-4 sm:px-5 py-2.5 rounded-xl text-xs uppercase tracking-wider shadow-md transition-all cursor-pointer flex items-center gap-1.5 shrink-0 active:scale-95"
          >
            <span>View Cart →</span>
          </button>
        </div>
      )}

      {/* CHECKOUT DRAWER / MODAL */}
      {mobileCheckoutOpen && (
        <div className="fixed inset-0 z-[100000] flex flex-col justify-end sm:items-center sm:justify-center p-0 sm:p-4">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs"
            onClick={() => setMobileCheckoutOpen(false)}
          />

          <div className="relative bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl w-full sm:max-w-lg max-h-[90vh] flex flex-col overflow-hidden z-10 animate-in slide-in-from-bottom duration-250">
            {/* Handle & Header */}
            <div className="w-full flex justify-center pt-2 pb-1 shrink-0 sm:hidden">
              <div className="w-10 h-1 bg-slate-200 rounded-full" />
            </div>

            <div className="flex items-center justify-between px-4 sm:px-6 py-3 border-b border-slate-100 shrink-0">
              <h3 className="font-black text-[#0B2545] text-sm sm:text-base flex items-center gap-1.5">
                <ShoppingCart className="w-4 h-4 text-[#0B2545]" />
                <span>Patient Details &amp; Slot</span>
                <span className="bg-amber-400 text-slate-950 px-2 py-0.5 rounded-full text-[10px] font-black">
                  {cartItems.length}
                </span>
              </h3>
              <button
                type="button"
                onClick={() => setMobileCheckoutOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 grid place-items-center text-slate-500 font-bold text-xs hover:bg-slate-200 transition-colors cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Scrollable Form Body */}
            <div className="p-4 space-y-4 overflow-y-auto max-h-[calc(90vh-120px)]">
              {/* Selected Tests Summary */}
              <div className="bg-slate-50 rounded-2xl p-3 border border-slate-200 space-y-1.5">
                <div className="text-[11px] font-black text-slate-500 uppercase tracking-wider">Selected Tests</div>
                <div className="space-y-1 max-h-28 overflow-y-auto divide-y divide-slate-200">
                  {cartItems.map((item) => (
                    <div key={item.id} className="pt-1 first:pt-0 flex justify-between text-xs font-bold text-slate-900">
                      <span className="truncate pr-2">{item.name}</span>
                      <span className="shrink-0 text-emerald-700">₹{item.price}</span>
                    </div>
                  ))}
                </div>
                <IncludedNotices notices={includedNotices} onRemove={toggleCart} />
              </div>

              {/* Patient Info */}
              <div className="space-y-2">
                <label htmlFor="m-patient-name" className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                  Patient Full Name <span className="text-red-500">*</span>
                </label>
                <input
                  id="m-patient-name"
                  name="name"
                  autoComplete="name"
                  required
                  aria-invalid={Boolean(nameError)}
                  type="text"
                  placeholder="e.g. Ramesh Kumar"
                  value={patientName}
                  onChange={(e) => {
                    setPatientName(e.target.value);
                    if (e.target.value.trim()) setNameError("");
                  }}
                  className={`w-full bg-slate-50 border rounded-xl px-3.5 py-2.5 text-xs font-extrabold outline-none ${
                    nameError ? "border-red-500 bg-red-50" : "border-slate-200"
                  }`}
                />
                {nameError && <p className="text-red-500 text-[10.5px] font-bold">{nameError}</p>}

                <label htmlFor="m-patient-phone" className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider pt-1">
                  Mobile Number (WhatsApp) <span className="text-red-500">*</span>
                </label>
                <input
                  id="m-patient-phone"
                  name="tel"
                  autoComplete="tel-national"
                  inputMode="numeric"
                  required
                  aria-invalid={Boolean(phoneError)}
                  type="tel"
                  maxLength={10}
                  placeholder="10-digit mobile number"
                  value={patientPhone}
                  onChange={(e) => {
                    const val = e.target.value.replace(/\D/g, "").slice(0, 10);
                    setPatientPhone(val);
                    if (/^[6-9]\d{9}$/.test(val)) setPhoneError("");
                  }}
                  className={`w-full bg-slate-50 border rounded-xl px-3.5 py-2.5 text-xs font-extrabold outline-none ${
                    phoneError ? "border-red-500 bg-red-50" : "border-slate-200"
                  }`}
                />
                {phoneError && <p className="text-red-500 text-[10.5px] font-bold">{phoneError}</p>}
              </div>

              {/* Date & Time Slot */}
              {patientDetails}

              <div className="space-y-2">
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                  Collection Date:
                </label>
                <div className="grid grid-cols-4 gap-1.5">
                  {dynamicDates.map((d, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => {
                        setDateIndex(i);
                        if (i !== 0 && slot === NOW_SLOT) setSlot("8:00 – 10:00 AM");
                      }}
                      className={`py-2 rounded-xl text-[11px] font-black cursor-pointer text-center ${
                        dateIndex === i ? "bg-[#2563EB] text-white" : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      <div>{d.label}</div>
                      <div className="text-[9px] opacity-75 font-normal">{d.sub}</div>
                    </button>
                  ))}
                </div>

                <label htmlFor="m-slot" className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider pt-1">
                  Time Slot:
                </label>
                <select
                  id="m-slot"
                  name="slot"
                  value={slot}
                  onChange={(e) => setSlot(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-extrabold text-slate-900 outline-none"
                >
                  {getSlotsForDate(dateIndex).map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>

              {/* Address */}
              <div className="space-y-2">
                <label htmlFor="m-address" className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                  Doorstep Address <span className="text-red-500">*</span>
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {ADDR_PRESETS.map((preset, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setAddrIndex(i)}
                      className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold ${
                        addrIndex === i ? "bg-[#2563EB] text-white" : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
                <textarea
                  id="m-address"
                  name="street-address"
                  autoComplete="street-address"
                  rows={2}
                  placeholder="House No, Street, Landmark..."
                  value={customAddress}
                  onChange={(e) => setCustomAddress(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-extrabold outline-none focus:border-amber-400 resize-none"
                />
              </div>

              {/* PAYMENT METHOD SELECTOR */}
              <PincodeCheck onResult={handlePincode} />

              <div className="space-y-2">
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                  Payment Mode:
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("online")}
                    className={`p-2.5 rounded-2xl border text-left flex flex-col justify-between transition-all cursor-pointer ${
                      paymentMethod === "online"
                        ? "border-emerald-500 bg-emerald-50/70 ring-2 ring-emerald-500/20"
                        : "border-slate-200 bg-slate-50"
                    }`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                        <CreditCard className="w-3.5 h-3.5 text-[#0B2545]" />
                        <span>Online Pay</span>
                      </span>
                      <span className="text-[8px] font-black bg-sky-600 text-white px-1.5 py-0.2 rounded uppercase">INSTANT</span>
                    </div>
                    <span className="text-[9.5px] text-slate-500 font-semibold mt-1">UPI, Cards, NetBanking</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod("cod")}
                    className={`p-2.5 rounded-2xl border text-left flex flex-col justify-between transition-all cursor-pointer ${
                      paymentMethod === "cod"
                        ? "border-emerald-500 bg-emerald-50/70 ring-2 ring-emerald-500/20"
                        : "border-slate-200 bg-slate-50"
                    }`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                        <Banknote className="w-3.5 h-3.5 text-[#0B2545]" />
                        <span>Pay on Pickup</span>
                      </span>
                      <span className="text-[8px] font-black bg-amber-400 text-slate-950 px-1.5 py-0.2 rounded uppercase">COD/UPI</span>
                    </div>
                    <span className="text-[9.5px] text-slate-500 font-semibold mt-1">Pay at doorstep</span>
                  </button>
                </div>
              </div>

              {/* Total Summary */}
              <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3 flex justify-between items-center text-xs font-bold text-emerald-950">
                <span>Total Amount:</span>
                <span className="text-base font-black text-emerald-700">₹{grandTotal}</span>
              </div>
              {collectionNote}
              {consentFields(setDrawerConsent)}
            </div>

            {/* Bottom Submit CTA */}
            <div className="p-3 border-t border-slate-100 bg-white shrink-0">
              <button
                type="button"
                disabled={isSubmitting || !canPay || !drawerConsent.valid}
                aria-disabled={isSubmitting || !canPay || !drawerConsent.valid}
                onClick={() => handleBookSubmit(drawerConsent)}
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-black py-3.5 rounded-2xl text-xs uppercase tracking-widest shadow-md transition-all text-center cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmitting
                  ? "Processing..."
                  : !canPay
                  ? "Add a test or package to continue"
                  : paymentMethod === "online"
                  ? `Pay Now (₹${grandTotal}) →`
                  : `Confirm Home Collection (₹${grandTotal}) →`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── CONFIRMED SCREEN ── */}
      {screen === "confirmed" && order && (
        <main className="max-w-md mx-auto px-4 py-8 flex-1 w-full text-center">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-xl p-6 space-y-5">
            <div className="w-16 h-16 rounded-full bg-emerald-600 text-white grid place-items-center mx-auto shadow-lg animate-in zoom-in duration-300">
              <CheckCircle2 className="w-8 h-8 text-white" />
            </div>

            <div>
              <h2 className="text-xl font-black text-slate-900 tracking-tight">
                Collection Booked Successfully!
              </h2>
              <p className="text-xs text-slate-500 font-semibold mt-1">
                Booking ID: <strong className="text-slate-900">{order.id}</strong> • Sent to WhatsApp ({order.phone})
              </p>
            </div>

            {order.visitCode && (
              <div className="rounded-2xl border-2 border-[#2563EB] bg-blue-50 p-4 text-left">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-extrabold text-[#0f2d5e]">Your visit code</div>
                    <p className="text-[10.5px] text-slate-600 font-medium mt-0.5">
                      Tell this code to the collector when they arrive. They check it before collecting.
                    </p>
                  </div>
                  <div
                    className="text-3xl font-black tracking-[0.25em] text-[#0f2d5e] tabular-nums"
                    aria-label={`Visit code ${order.visitCode.split("").join(" ")}`}
                  >
                    {order.visitCode}
                  </div>
                </div>
                <p className="text-[10.5px] text-slate-600 font-medium mt-2">
                  It&apos;s also in the QXL app and under My bookings here: sign in with {order.phone}.
                </p>
              </div>
            )}

            <div className="bg-slate-50 rounded-2xl border border-slate-200 p-4 text-left space-y-2 text-xs">
              <div className="flex justify-between border-b border-slate-200 pb-1.5">
                <span className="text-slate-500 font-medium">Patient:</span>
                <strong className="text-slate-900 font-extrabold">{order.name}</strong>
              </div>
              <div className="flex justify-between border-b border-slate-200 pb-1.5">
                <span className="text-slate-500 font-medium">Slot:</span>
                <strong className="text-slate-900 font-extrabold">{order.date.label} ({order.slot})</strong>
              </div>
              <div className="flex justify-between border-b border-slate-200 pb-1.5">
                <span className="text-slate-500 font-medium">Address:</span>
                <strong className="text-slate-900 font-extrabold truncate max-w-[180px]">{order.addr}</strong>
              </div>
              <div className="flex justify-between border-b border-slate-200 pb-1.5">
                <span className="text-slate-500 font-medium">Payment Mode:</span>
                <strong className="text-emerald-700 font-extrabold flex items-center gap-1">
                  {order.paymentMethod === "online" ? (
                    <>
                      <CreditCard className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                      <span>Paid Online (Razorpay)</span>
                    </>
                  ) : (
                    <>
                      <Banknote className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                      <span>Cash/UPI on Collection</span>
                    </>
                  )}
                </strong>
              </div>
              <div className="flex justify-between text-sm pt-1">
                <span className="text-slate-700 font-bold">Total:</span>
                <strong className="text-emerald-700 font-black text-base">₹{order.total}</strong>
              </div>
            </div>

            {order.paymentMethod === "online" && (
              <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-2xl p-3 text-xs text-left flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <div>
                  <div className="font-extrabold text-emerald-950">Razorpay Payment Verified</div>
                  <div className="text-[10.5px] text-emerald-800 font-medium">Transaction confirmed. Phlebotomist will bring sample collection kit.</div>
                </div>
              </div>
            )}

            <div className="bg-sky-50 border border-sky-200 text-sky-900 rounded-2xl p-3 text-xs text-left flex items-start gap-2">
              <FileText className="w-4 h-4 text-sky-700 shrink-0 mt-0.5" />
              <div>
                <div className="font-bold mb-0.5">Digital PDF Reports</div>
                <p className="text-[10.5px] text-sky-800 font-medium">
                  Reports will be sent directly to your WhatsApp ({order.phone}). Report time depends on the test and is shown with each one.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setCartIds([]);
                setOrder(null);
                setScreen("catalog");
              }}
              className="w-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-extrabold py-3 rounded-xl text-xs uppercase tracking-wider cursor-pointer shadow-xs transition-colors"
            >
              <span>Book More Tests</span>
            </button>
          </div>
        </main>
      )}
    </div>
  );
}
