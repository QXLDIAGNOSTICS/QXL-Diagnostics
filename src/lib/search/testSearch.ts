/**
 * Typo-tolerant, synonym-aware test search over the master catalogue.
 * Ported from the QXL-Website-Transformation-2027 package (06-Test-Catalogue/lib/search.ts) and
 * adapted to MASTER_CATALOGUE, so search shows the same price as every other surface (audit A02).
 *
 * Fixes from the 19 Dec 2026 audit of the live header search (B01):
 *   "allergy" -> 0 results         -> Allergy profile
 *   "ana"     -> 0 results         -> ANA tests (not anaemia)
 *   "pcod"    -> 0 results         -> hormone tests used in PCOS work-up
 *   "tb test" -> Thyroid + Malaria -> no match + "upload prescription / ask us" help
 *   "hba1"    -> CBC above HbA1c   -> HbA1c first
 * Kept from the old search: haemogram, thyriod, cholestrol, vit d, sugar test, symptom words.
 */
import { MASTER_CATALOGUE, type MasterCatalogEntry } from "@/lib/masterCatalogue";

export interface SearchableItem {
  id: string;
  name: string;
  /** Names a patient might type for this exact item. */
  aliases: string[];
  /** Looser hints (symptoms, organs). Matched as whole words only. */
  hints: string[];
  kind: "test" | "package";
  price: number;
  entry: MasterCatalogEntry;
}

export interface SearchHit {
  item: SearchableItem;
  score: number;
  matchedOn: string;
}

export interface SearchResult {
  query: string;
  hits: SearchHit[];
  /** Shown when nothing matched, or when the query names a test that is not bookable online. */
  help?: { message: string; notListed: boolean };
}

/** British/Indian spellings -> one form. Applied to queries and item text. */
const SPELLING: Array<[RegExp, string]> = [
  [/haem/g, "hem"],
  [/anaem/g, "anem"],
  [/oestr/g, "estr"],
  [/coeliac/g, "celiac"],
  [/tumour/g, "tumor"],
  [/foet/g, "fet"],
  [/\bvit\b/g, "vitamin"],
  [/\bd3\b/g, "d"],
];

/**
 * Patient phrases -> master catalogue ids. Extend from Search Console queries and
 * zero-result searches. Medical team: please review the PCOS mapping.
 */
export const SYNONYMS: Record<string, string[]> = {
  sugar: ["hba1c", "fbs", "ppbs"],
  diabetes: ["hba1c", "fbs", "ppbs", "q-diabetes-screen"],
  cholesterol: ["lipid-profile"],
  allergy: ["allergy-profile", "ige-total"],
  allergies: ["allergy-profile", "ige-total"],
  ana: ["ana-screen", "ana-profile", "ana-ifa"],
  lupus: ["ana-profile", "anti-dsdna"],
  autoimmune: ["ana-profile", "q-arthritis-autoimmune"],
  pcod: ["amh", "lh", "fsh", "testosterone-total", "prolactin", "insulin-serum"],
  pcos: ["amh", "lh", "fsh", "testosterone-total", "prolactin", "insulin-serum"],
  kidney: ["kft", "creatinine"],
  renal: ["kft"],
  rft: ["kft"],
  liver: ["lft"],
  thyroid: ["thyroid-profile", "tsh"],
  tft: ["thyroid-profile"],
  urine: ["urine-routine"],
  hb: ["cbc"],
  hemoglobin: ["cbc"],
  platelet: ["cbc"],
  platelets: ["cbc"],
  arthritis: ["ra-factor", "anti-ccp", "q-arthritis-autoimmune"],
};

/**
 * Tests not bookable online. Never map these to an unrelated test (the old search
 * mapped "tb" to Thyroid). Offer human help instead.
 */
export const NOT_LISTED: Record<string, string> = {
  tb: "Tuberculosis tests",
  tuberculosis: "Tuberculosis tests",
  quantiferon: "Tuberculosis tests",
  mantoux: "Tuberculosis tests",
  covid: "COVID-19 tests",
};

const STOP = new Set([
  "test", "tests", "blood", "check", "checkup", "level", "levels", "profile", "panel", "for", "of", "the", "in",
  "near", "me", "bangalore", "bengaluru", "price", "cost", "at", "home", "and", "a",
]);

export function normalize(s: string): string {
  let t = s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
  t = t.replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
  for (const [re, rep] of SPELLING) t = t.replace(re, rep);
  return t;
}

function tokens(s: string): string[] {
  return normalize(s).split(" ").filter(Boolean);
}

/** Optimal string alignment distance (Damerau-Levenshtein with adjacent transpositions). */
export function editDistance(a: string, b: string): number {
  const m = a.length, n = b.length;
  if (Math.abs(m - n) > 2) return 3;
  const d: number[][] = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]);
  for (let j = 0; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[m][n];
}

/** Short words (ana, hb, b12) must match exactly; longer words tolerate typos. */
function allowedTypos(len: number): number {
  if (len <= 4) return 0;
  if (len <= 7) return 1;
  return 2;
}

function tokenMatch(q: string, word: string): number {
  if (q === word) return 1;
  if (q.length >= 3 && word.startsWith(q)) return 0.85; // "hba1" -> "hba1c"
  const budget = allowedTypos(q.length);
  if (budget > 0 && editDistance(q, word) <= budget) return 0.7;
  return 0;
}

/** Symptom/organ words used by the old header search, keyed by master id. */
const HINTS: Record<string, string[]> = {
  cbc: ["cbp", "wbc", "rbc", "platelet", "platelets", "hemoglobin", "hb", "anemia", "infection", "fever", "weakness", "esr", "differential count"],
  hba1c: ["a1c", "glycated hemoglobin", "glycosylated hemoglobin", "sugar", "glucose", "diabetes", "diabetic", "3 month sugar", "dibetes", "suger"],
  fbs: ["fasting sugar", "sugar", "glucose", "diabetes", "fasting glucose"],
  ppbs: ["pp sugar", "post meal sugar", "sugar", "glucose", "diabetes"],
  "thyroid-profile": ["thyroid", "tft", "t3", "t4", "tsh", "thyroxine", "weight gain", "hair fall"],
  tsh: ["thyroid"],
  "lipid-profile": ["cholesterol", "triglycerides", "hdl", "ldl", "heart", "cardiac"],
  lft: ["liver", "jaundice", "sgot", "sgpt", "bilirubin", "fatty liver"],
  kft: ["kidney", "renal", "rft", "creatinine", "urea"],
  "vitamin-d": ["vitamin d", "vitamin d3", "bone pain", "fatigue"],
  "vitamin-b12": ["b12", "cobalamin", "numbness", "tingling"],
  "dengue-ns1": ["dengue", "fever", "platelet"],
  "malaria-detection": ["malaria", "fever", "chills"],
  "typhoid-test": ["typhoid", "widal", "typhidot", "fever"],
  hscrp: ["crp", "inflammation", "heart"],
  crp: ["inflammation", "infection"],
  "q-quick-fit": ["full body", "full body checkup", "health checkup", "master health"],
  "q-master-pro": ["full body", "full body checkup", "executive checkup"],
  "q-diabetes-screen": ["diabetes package", "sugar package"],
};

let cache: SearchableItem[] | null = null;

export function searchableCatalogue(): SearchableItem[] {
  if (cache) return cache;
  cache = MASTER_CATALOGUE.map((m) => ({
    id: m.id,
    name: m.name,
    aliases: Array.from(new Set([m.shortName, ...m.aliases])),
    hints: HINTS[m.id] ?? [],
    kind: m.kind,
    price: m.price,
    entry: m,
  }));
  return cache;
}

export function searchTests(query: string, items: SearchableItem[] = searchableCatalogue(), limit = 8): SearchResult {
  const raw = normalize(query);
  const qTokens = tokens(query).filter((t) => !STOP.has(t));
  const result: SearchResult = { query, hits: [] };
  if (!raw) return result;

  const notListed = qTokens.map((t) => NOT_LISTED[t]).find(Boolean);
  const byId = new Map(items.map((i) => [i.id, i]));
  const scores = new Map<string, SearchHit>();
  const bump = (item: SearchableItem, score: number, matchedOn: string) => {
    const prev = scores.get(item.id);
    if (!prev || score > prev.score) scores.set(item.id, { item, score, matchedOn });
  };

  for (const item of items) {
    const names = [item.name, ...item.aliases];
    for (const n of names) {
      const nn = normalize(n);
      if (nn === raw) bump(item, 100, n);
      else if (raw.length >= 3 && nn.startsWith(raw)) bump(item, 90, n);
    }
    if (qTokens.length === 0) continue;

    const words = new Set(names.flatMap(tokens));
    let total = 0;
    for (const q of qTokens) {
      let best = 0;
      for (const w of words) best = Math.max(best, tokenMatch(q, w));
      total += best;
    }
    const coverage = total / qTokens.length;
    if (coverage >= 0.7) bump(item, Math.round(60 + 25 * coverage), "words");

    // Hints: whole phrase, or every query word equal to a hint word (typos only on long words).
    for (const h of item.hints) {
      const hn = normalize(h);
      if (hn === raw) { bump(item, 72, `hint:${h}`); continue; }
      const hw = hn.split(" ");
      const all = qTokens.every((q) => hw.some((w) => w === q || (q.length >= 5 && editDistance(q, w) <= 1)));
      if (all) bump(item, 66, `hint:${h}`);
    }
  }

  for (const q of qTokens) {
    for (const id of SYNONYMS[q] ?? []) {
      const item = byId.get(id);
      if (item) bump(item, 88, `synonym:${q}`);
    }
  }

  // A not-listed term (tb, covid) must never surface an unrelated test.
  if (notListed) {
    for (const [id, hit] of scores) if (hit.score < 90) scores.delete(id);
  }

  // Single tests outrank packages that merely contain them, so "hba1c" shows HbA1c first.
  const kindWeight = { test: 3, package: 0 } as const;
  result.hits = [...scores.values()]
    .map((h) => ({ ...h, score: h.score + kindWeight[h.item.kind] }))
    .sort((a, b) => b.score - a.score || a.item.price - b.item.price)
    .slice(0, limit);

  if (notListed && result.hits.length === 0) {
    result.help = {
      message: `${notListed} are not bookable online yet. Upload your prescription or message us on WhatsApp and we will confirm availability, price and preparation.`,
      notListed: true,
    };
  } else if (result.hits.length === 0) {
    result.help = {
      message: "No exact match. Try the test name or abbreviation (CBC, LFT, KFT), upload your prescription, or ask us on WhatsApp.",
      notListed: false,
    };
  }
  return result;
}
