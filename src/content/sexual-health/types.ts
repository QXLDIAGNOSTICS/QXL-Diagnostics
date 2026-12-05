import type { FaqItem } from "@/lib/seo/sexual-health-schema";

export interface ArticleTable {
  caption: string;
  head: string[];
  rows: string[][];
}

export interface ArticleSection {
  id: string; // anchor id
  heading: string; // H2
  paragraphs?: string[];
  bullets?: string[];
  table?: ArticleTable;
  note?: string; // highlighted callout
}

export interface ArticleContent {
  path: string;
  metaTitle: string; // <= 60 characters
  metaDescription: string; // <= 160 characters
  h1: string;
  eyebrow: string; // small label above the H1, matches live tags e.g. "Patient Education"
  answer: string; // 40–70 word answer block (quoted by AI search)
  breadcrumb: Array<{ name: string; path: string }>; // excluding Home
  sections: ArticleSection[];
  faqs: FaqItem[];
  related: Array<{ label: string; href: string }>; // existing live URLs only
  datePublished: string; // ISO
}
