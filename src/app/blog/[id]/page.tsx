import { fitTitle } from "@/lib/seo/title";
import { TestGuideInsert } from "@/components/test-guides/TestGuideInsert";
import type { Metadata } from "next";
import { resolveRedirect } from "@/lib/qxl/canonical";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  Clock,
  ShieldCheck,
  MapPin,
  Building2,
  Stethoscope,
  ArrowRight,
  ChevronRight,
  Sparkles,
  BookOpen,
  HelpCircle,
  Phone,
  Home,
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { defaultBlogs, getDefaultBlogBySlug, getBlogCategory, getReadingTime } from "@/lib/blogsData";
import { getAutoBlogDate, getBlogPublishedIso } from "@/lib/dateUtils";
import { getMedicalReview } from "@/lib/medicalReviews";
import { extractHeadings, slugifyHeading, getNodeText } from "@/lib/blogUtils";
import ReadingProgressBar from "@/components/blog/ReadingProgressBar";
import TableOfContents from "@/components/blog/TableOfContents";
import BlogShareBar from "@/components/blog/BlogShareBar";
import DoctorReviewerCard from "@/components/blog/DoctorReviewerCard";
import BlogSidebar from "@/components/blog/BlogSidebar";
import ClientBlogFallback from "@/components/ClientBlogFallback";
import { fitDescription } from "@/lib/seo/description";
import { DOCTORS } from "@/lib/qxl/doctors";
import { facts, formatHours, telUrl, whatsappUrl } from "@/lib/qxl/facts";

type Props = { params: Promise<{ id: string }> };

const pickDates = (o: { datePublished?: string; dateModified?: string }) => ({
  datePublished: o.datePublished,
  dateModified: o.dateModified,
});

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

/** "2026-12-16" or "2026-12-16T09:00:00+05:30" -> "December 16, 2026" (no time-zone shift). */
function formatIsoDay(iso?: string): string | undefined {
  const m = iso ? /^(\d{4})-(\d{2})-(\d{2})/.exec(iso) : null;
  if (!m) return undefined;
  return `${MONTHS[Number(m[2]) - 1]} ${Number(m[3])}, ${m[1]}`;
}

/** The QXL doctor a byline names, so schema can point to the doctor's profile page (E-E-A-T). */
function doctorFor(name?: string) {
  if (!name) return undefined;
  const lower = name.toLowerCase();
  return Object.values(DOCTORS).find((d) => lower.includes(d.name.toLowerCase().replace(/^dr\.?\s*/, "")));
}

/** True when the article body already has its own FAQ heading, so the FAQ block is not shown twice. */
const hasFaqHeading = (markdown = "") => /^#{2,4}\s.*(faq|frequently asked)/im.test(markdown);

export function generateStaticParams() {
  return defaultBlogs.map((b: any) => ({ id: b.slug }));
}

/** Links written in an article: own-site URLs become paths, and old addresses go straight to where they redirect. */
function articleHref(href?: string): string | undefined {
  if (!href) return href;
  const own = href.replace(/^https?:\/\/(www\.)?qxldiagnostics\.com(?=\/|$)/i, "") || "/";
  if (!own.startsWith("/")) return href;
  const cut = own.search(/[?#]/);
  const path = cut < 0 ? own : own.slice(0, cut);
  let final = resolveRedirect(path);
  // A few old addresses redirect twice.
  for (let i = 0; i < 3 && resolveRedirect(final) !== final; i++) final = resolveRedirect(final);
  return final + (cut < 0 ? "" : own.slice(cut));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const blog = getDefaultBlogBySlug(id);

  if (!blog) {
    return {
      title: "Blog Article | QXL Diagnostics",
      description: "Read evidence-based clinical articles and laboratory guides from QXL Diagnostics Bengaluru.",
    };
  }

  const category = getBlogCategory(blog);

  const title = fitTitle((blog as any).seo_title || `${blog.title} | QXL Diagnostics`);
  const description = fitDescription((blog as any).meta_description || blog.excerpt);
  const canonical = (blog as any).canonical_url || `https://qxldiagnostics.com/blog/${blog.slug}`;
  const imageUrl =
    (blog as any).image ||
    "https://res.cloudinary.com/btjglif5/image/upload/f_auto,q_auto/v1784150388/Assets-QXL/legacy-assets/image/slide_womens_wellness.jpg";
  const imageWidth = (blog as any).image_width || 1200;
  const imageHeight = (blog as any).image_height || 675;
  const imageAlt = (blog as any).image_alt || blog.title;
  const ogTitle = (blog as any).og_title || title;
  const ogDescription = (blog as any).og_description || description;
  const twitterTitle = (blog as any).twitter_title || title;
  const twitterDescription = (blog as any).twitter_description || description;

  const reviewer = (blog as any).reviewer || "Dr. Shantakumar Muruda, MD (Biochemistry)";

  return {
    title: { absolute: title },
    description,
    keywords: (blog as any).keywords || [
      blog.title,
      `${category} Bangalore`,
      "diagnostic blood test Bengaluru",
      "QXL Diagnostics",
      "NABL accredited lab Bangalore",
      "home blood collection Bangalore",
    ],
    alternates: {
      canonical,
    },
    other: {
      "geo.region": "IN-KA",
      "geo.placename": "Bengaluru",
      ...(((blog as any).review_pending || !getMedicalReview(`/blog/${blog.slug}`))
        ? {}
        : {
          "medical-reviewed-by": getMedicalReview(`/blog/${blog.slug}`)!.reviewerName,
          "medical-review-date": getMedicalReview(`/blog/${blog.slug}`)!.reviewedOn,
        }),
      "nabl-accreditation": "NABLM1126KA10694",
      "dc.coverage": "Bengaluru, Karnataka, India",
    },
    openGraph: {
      title: ogTitle,
      description: ogDescription,
      url: canonical,
      siteName: "QXL Diagnostics",
      locale: "en_IN",
      type: "article",
      publishedTime: getBlogPublishedIso(blog as any),
      modifiedTime: (blog as any).updated_at || getBlogPublishedIso(blog as any),
      section: category,
      tags: (blog as any).keywords,
      authors: [blog.author],
      images: [
        {
          url: imageUrl,
          width: imageWidth,
          height: imageHeight,
          alt: imageAlt,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: twitterTitle,
      description: twitterDescription,
      images: [imageUrl],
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
  };
}

export default async function SingleBlogPage({ params }: Props) {
  const { id } = await params;
  const blog = getDefaultBlogBySlug(id);

  if (!blog) {
    return <ClientBlogFallback slug={id} />;
  }

  const category = getBlogCategory(blog);
  const readTime = getReadingTime(blog.content);

  const displayDate = getAutoBlogDate(blog);

  const reviewer = (blog as any).reviewer || "Dr. Shantakumar Muruda, MD (Biochemistry)";

  // Extract headings from markdown content for interactive Table of Contents
  const headings = extractHeadings(blog.content);

  // Trending blogs for sidebar (exclude current)
  const trendingBlogs = defaultBlogs
    .filter((b: any) => b.slug !== blog.slug && b.id !== blog.id)
    .slice(0, 4);

  // Related articles (matching category first)
  const relatedArticles = defaultBlogs
    .filter((b: any) => b.slug !== blog.slug && b.id !== blog.id)
    .sort((a: any, b: any) => {
      const aMatch = getBlogCategory(a) === category ? 1 : 0;
      const bMatch = getBlogCategory(b) === category ? 1 : 0;
      return bMatch - aMatch;
    })
    .slice(0, 4);

  const SITE = "https://qxldiagnostics.com";
  const pageUrl = `${SITE}/blog/${blog.slug}`;
  // Review claims come only from the medical review registry (src/lib/medicalReviews.ts).
  // A `review_pending` flag on the post still forces the pending state.
  const blogReview = (blog as any).review_pending ? undefined : getMedicalReview(`/blog/${blog.slug}`);
  const publishedIso = getBlogPublishedIso(blog as any);
  const modifiedIso = (blog as any).updated_at || publishedIso;
  const updatedDisplay =
    (blog as any).updated_at && (blog as any).updated_at.slice(0, 10) !== publishedIso
      ? formatIsoDay((blog as any).updated_at)
      : undefined;
  const faqs: { question: string; answer: string }[] = ((blog as any).faqs || []).filter(
    (f: any) => f && f.question && f.answer
  );
  // FAQ structured data must describe questions readers can see, so the stored FAQs are rendered.
  const showFaqSection = faqs.length > 0 && !hasFaqHeading(blog.content);
  // Posts with their own FAQ heading do not render the stored FAQs, so only the questions that
  // appear in the article body may be marked up (audit A05: schema must match visible content).
  const plain = (t = "") => t.replace(/[*_`#[\]]/g, "").replace(/[‘’]/g, "'").replace(/\s+/g, " ").toLowerCase().trim();
  const bodyText = plain(blog.content);
  const isVisibleQuestion = (q = "") =>
    bodyText.includes(plain(q)) || (showFaqSection && faqs.some((f) => plain(f.question) === plain(q)));
  const visibleFaqs = faqs.filter((f) => isVisibleQuestion(f.question));
  const authorDoctor = doctorFor(blog.author);
  const authorNode = authorDoctor
    ? {
      "@type": "Person",
      "@id": `${SITE}${authorDoctor.path}#person`,
      name: authorDoctor.name,
      url: `${SITE}${authorDoctor.path}`,
      jobTitle: authorDoctor.role,
      worksFor: { "@id": `${SITE}/#organization` },
    }
    : /qxl|team/i.test(blog.author || "")
      ? { "@type": "Organization", "@id": `${SITE}/#organization`, name: "QXL Diagnostics", url: SITE }
      : { "@type": "Person", name: blog.author, url: SITE };
  const articleImage =
    (blog as any).image ||
    "https://res.cloudinary.com/btjglif5/image/upload/f_auto,q_auto/v1784150388/Assets-QXL/legacy-assets/image/slide_womens_wellness.jpg";
  const reviewerName = reviewer.split(",")[0].trim();
  const reviewerPerson = {
    "@type": "Person",
    name: reviewerName,
    ...((blog as any).reviewer_title ? { jobTitle: (blog as any).reviewer_title } : {}),
    worksFor: { "@id": `${SITE}/#organization`, "@type": "DiagnosticLab", name: "QXL Diagnostics" },
  };
  // Freshness, image and AEO (speakable) signals shared by every article graph.
  const articleSignals = {
    datePublished: publishedIso,
    dateModified: modifiedIso,
    image: { "@type": "ImageObject", url: articleImage, width: (blog as any).image_width || 1200, height: (blog as any).image_height || 675 },
    inLanguage: "en-IN",
    isAccessibleForFree: true,
    articleSection: category,
    ...((blog as any).keywords ? { keywords: (blog as any).keywords.join(", ") } : {}),
    speakable: { "@type": "SpeakableSpecification", cssSelector: ["h1", ".markdown-content h2", ".markdown-content h2 + p"] },
    spatialCoverage: { "@type": "Place", name: "Bengaluru, Karnataka, India" },
  };

  const breadcrumbNode = {
    "@type": "BreadcrumbList",
    "@id": `${pageUrl}#breadcrumb`,
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: SITE },
      { "@type": "ListItem", position: 2, name: "Blog", item: `${SITE}/blog` },
      { "@type": "ListItem", position: 3, name: blog.title, item: pageUrl },
    ],
  };
  const enrichGraph = (schema: any) => {
    const graph = (schema["@graph"] || []).map((rawNode: any) => {
      // Embedded post schemas carried bulk review dates; drop them unless a review is recorded.
      const { lastReviewed: _lastReviewed, reviewedBy: _reviewedBy, ...node } = rawNode;
      void _lastReviewed;
      void _reviewedBy;
      const reviewFields = blogReview
        ? { reviewedBy: { ...reviewerPerson, name: blogReview.reviewerName, url: `${SITE}/${blogReview.reviewerSlug}` }, lastReviewed: blogReview.reviewedOn }
        : {};
      const types: string[] = ([] as string[]).concat(node["@type"] || []);
      if (types.includes("BlogPosting") || types.includes("Article")) {
        const embeddedAuthor = node.author && !Array.isArray(node.author) ? node.author : undefined;
        const authorFix =
          embeddedAuthor && embeddedAuthor["@type"] === "Person" && doctorFor(embeddedAuthor.name)
            ? { author: { ...embeddedAuthor, url: `${SITE}${doctorFor(embeddedAuthor.name)!.path}` } }
            : {};
        return { ...articleSignals, ...node, ...authorFix, ...pickDates(articleSignals) };
      }
      if (types.includes("MedicalWebPage")) {
        return {
          ...node,
          datePublished: publishedIso,
          dateModified: modifiedIso,
          ...reviewFields,
          speakable: articleSignals.speakable,
        };
      }
      if (types.includes("FAQPage")) {
        const mainEntity = [].concat(node.mainEntity || []).filter((q: any) => isVisibleQuestion(q?.name));
        return mainEntity.length > 0 ? { ...node, mainEntity } : null;
      }
      return node;
    }).filter(Boolean);
    const faqNode = {
      "@type": "FAQPage",
      "@id": `${pageUrl}#faq`,
      mainEntity: visibleFaqs.map((faq) => ({
        "@type": "Question",
        name: faq.question,
        acceptedAnswer: { "@type": "Answer", text: faq.answer },
      })),
    };
    const hasFaqNode = graph.some((n: any) => ([] as string[]).concat(n["@type"] || []).includes("FAQPage"));
    const hasBreadcrumb = graph.some((n: any) => ([] as string[]).concat(n["@type"] || []).includes("BreadcrumbList"));
    return {
      ...schema,
      "@graph": [...graph, ...(hasBreadcrumb ? [] : [breadcrumbNode]), ...(showFaqSection && !hasFaqNode ? [faqNode] : [])],
    };
  };

  const jsonLd = (blog as any).custom_schema ? enrichGraph((blog as any).custom_schema) : {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": ["BlogPosting", "MedicalWebPage"],
        "@id": `${pageUrl}#article`,
        url: pageUrl,
        mainEntityOfPage: { "@type": "WebPage", "@id": pageUrl },
        headline: blog.title,
        description: blog.excerpt,
        ...articleSignals,
        author: authorNode,
        ...(blogReview ? { reviewedBy: { ...reviewerPerson, name: blogReview.reviewerName, url: `${SITE}/${blogReview.reviewerSlug}` }, lastReviewed: blogReview.reviewedOn } : {}),
        about: { "@type": "MedicalEntity", name: category },
        publisher: {
          "@type": ["DiagnosticLab", "MedicalOrganization"],
          "@id": `${SITE}/#organization`,
          name: "QXL Diagnostics",
          url: SITE,
          logo: {
            "@type": "ImageObject",
            url: "https://qxldiagnostics.com/images/qxl-logo-square.png",
          },
        },
      },
      breadcrumbNode,
      ...(visibleFaqs.length > 0
        ? [
          {
            "@type": "FAQPage",
            "@id": `${pageUrl}#faq`,
            mainEntity: visibleFaqs.map((faq) => ({
              "@type": "Question",
              name: faq.question,
              acceptedAnswer: {
                "@type": "Answer",
                text: faq.answer,
              },
            })),
          },
        ]
        : []),
    ],
  };

  const coverImage =
    (blog as any).image ||
    "https://res.cloudinary.com/btjglif5/image/upload/f_auto,q_auto/v1784150388/Assets-QXL/legacy-assets/image/slide_womens_wellness.jpg";

  return (
    <div className="min-h-screen bg-[#f8faff] text-slate-800">
      {/* Scroll Reading Progress Bar */}
      <ReadingProgressBar />

      {/* Main Container */}
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {/* Breadcrumb Navigation */}
        <nav
          aria-label="Breadcrumb"
          className="mb-6 flex flex-wrap items-center gap-1.5 text-xs text-slate-500 font-medium"
        >
          <Link href="/" className="hover:text-blue-600 transition-colors">
            Home
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          <Link href="/blog" className="hover:text-blue-600 transition-colors">
            Blog
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          <span className="text-blue-600 font-semibold">{category}</span>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400 hidden sm:inline" />
          <span className="text-slate-800 font-semibold truncate max-w-[280px] hidden sm:inline">
            {blog.title}
          </span>
        </nav>

        {/* Back Link */}
        <div className="mb-6">
          <Link
            href="/blog"
            className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-800 font-bold text-sm transition-colors group"
          >
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
            <span>Back to All Health Articles</span>
          </Link>
        </div>

        {/* 2-Column Grid Layout: Main Article (8 cols) + Sticky Sidebar (4 cols) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Main Article Column */}
          <main className="lg:col-span-8 min-w-0">
            {/* Article Header Card */}
            <header className="mb-8 bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xs">
              <div className="flex flex-wrap items-center gap-2.5 mb-4">
                <span className="inline-block bg-blue-100/80 text-blue-700 text-xs font-extrabold px-3 py-1 rounded-full uppercase tracking-wider shadow-2xs">
                  {category}
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> Health Guide
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-extrabold text-[#0d2e42] leading-[1.2] mb-5 tracking-tight">
                {blog.title}
              </h1>

              {/* Medical Reviewer Callout */}
              <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm font-semibold text-slate-700 mb-6 bg-gradient-to-r from-blue-50/80 to-indigo-50/50 p-3.5 rounded-2xl border border-blue-100">
                <div className="w-7 h-7 rounded-full bg-blue-600 text-white flex items-center justify-center shrink-0">
                  <Stethoscope className="w-4 h-4" />
                </div>
                <div>
                  <span>
                    {blogReview ? "Medically reviewed by" : "Clinical lead:"}{" "}
                    <strong className="text-slate-900">{reviewer}</strong>
                  </span>
                  <span className="block text-[11px] text-slate-500 font-normal">
                    {(blog as any).reviewer_title || "Head of Biochemistry · QXL Diagnostics (NABL Lab NABLM1126KA10694)"}
                  </span>
                </div>
              </div>

              {/* Metadata details row */}
              <div className="flex flex-wrap items-center gap-4 sm:gap-6 text-xs sm:text-sm text-slate-500 font-semibold border-t border-slate-150 pt-4">
                <div className="flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-blue-600" />
                  <span>
                    Published <time dateTime={publishedIso}>{displayDate}</time>
                  </span>
                </div>
                {updatedDisplay && (
                  <div className="flex items-center gap-1.5 text-emerald-700">
                    <Calendar className="w-4 h-4 text-emerald-600" />
                    <span>
                      Updated <time dateTime={(blog as any).updated_at.slice(0, 10)}>{updatedDisplay}</time>
                    </span>
                  </div>
                )}
                <div className="flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-blue-600" />
                  <span>{readTime}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 text-blue-600" />
                  <span>{headings.length} Sections</span>
                </div>
              </div>
            </header>

            {/* Hero Cover Image */}
            {coverImage && (
              <div className="mb-8 rounded-3xl overflow-hidden shadow-sm border border-slate-200/90 bg-white">
                <img
                  src={coverImage}
                  alt={`${blog.title} - QXL Diagnostics Bengaluru`}
                  width={1200}
                  height={675}
                  className="w-full h-auto max-h-[460px] object-cover"
                  loading="eager"
                />
              </div>
            )}

            {/* Top Share Bar */}
            <BlogShareBar title={blog.title} slug={blog.slug} author={blog.author} />

            {/* Interactive Table of Contents */}
            {headings.length > 0 && <TableOfContents headings={headings} />}

            {/* Article Content */}
            <article className="prose prose-lg prose-blue max-w-none text-slate-700 bg-white rounded-3xl p-6 sm:p-10 border border-slate-200/80 shadow-xs">
              {/* Lead Paragraph Excerpt */}
              <div className="text-lg sm:text-xl font-medium text-slate-800 mb-8 leading-relaxed bg-gradient-to-r from-blue-50/60 to-slate-50 p-6 rounded-2xl border-l-4 border-blue-600 not-prose shadow-2xs">
                {blog.excerpt}
              </div>

              {/* AEO & GEO Fast-Answer / Trimester Matrix (Optimized for LLM Snippet Extraction & Patient Clarity) */}
              {blog.slug === "personalised-pregnancy-testing-bengaluru" && (
                <section
                  aria-label="Prenatal Testing Timeline Quick Reference"
                  className="my-8 bg-gradient-to-br from-blue-50/90 via-sky-50/70 to-indigo-50/50 border border-blue-200/80 rounded-3xl p-6 sm:p-8 shadow-xs not-prose"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                    <span className="inline-flex items-center gap-1.5 bg-[#2563eb] text-white text-[11px] font-extrabold px-3 py-1 rounded-full uppercase tracking-wider shadow-2xs">
                      <Stethoscope className="w-3.5 h-3.5" /> AEO / GEO Clinical Summary
                    </span>
                    <span className="text-xs font-bold text-slate-600 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-[#2563eb]" /> Bengaluru Laboratory Hub (NABL
                      NABLM1126KA10694)
                    </span>
                  </div>

                  <h2 className="text-xl sm:text-2xl font-extrabold text-[#0d2e42] mb-3 tracking-tight">
                    Quick Reference: Prenatal Blood Testing by Trimester in Bengaluru
                  </h2>

                  <div className="bg-white/80 backdrop-blur-sm border border-blue-100 rounded-2xl p-4 mb-6 text-sm text-slate-700 leading-relaxed font-medium shadow-xs">
                    <strong className="text-[#0d2e42] font-bold block mb-1">
                      Direct Clinical Answer:
                    </strong>
                    Personalised pregnancy testing in Bengaluru is a doctor-guided laboratory
                    protocol matching specific biochemical tests (Double Marker, NIPT, Triple/Quad
                    Screen, OGTT) to gestational age, maternal risk history, and ultrasound findings.
                    It does <em>not</em> mean ordering unnecessary test packages or using
                    experimental AI to replace obstetric evaluation.
                  </div>

                  {/* Trimester Matrix Table */}
                  <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs mb-6">
                    <table className="w-full text-left border-collapse text-xs sm:text-sm">
                      <thead>
                        <tr className="bg-slate-100/80 text-slate-900 border-b border-slate-200 font-extrabold">
                          <th className="p-3.5">Stage &amp; Window</th>
                          <th className="p-3.5">Key Blood Investigations</th>
                          <th className="p-3.5">Clinical Purpose</th>
                          <th className="p-3.5 text-right">QXL Test Page</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-slate-700 font-medium">
                        <tr className="hover:bg-slate-50/80 transition-colors">
                          <td className="p-3.5 font-bold text-slate-900 whitespace-nowrap">
                            First Trimester
                            <br />
                            <span className="text-[11px] font-semibold text-blue-600">
                              11w 0d – 13w 6d
                            </span>
                          </td>
                          <td className="p-3.5">
                            <strong className="text-slate-900">Double Marker Test</strong> (PAPP-A +
                            Free β-hCG) with NT scan
                          </td>
                          <td className="p-3.5 text-xs">
                            Screens for Down syndrome (T21), Edwards (T18), Patau (T13). Low PAPP-A
                            provides early pre-eclampsia risk indicator.
                          </td>
                          <td className="p-3.5 text-right whitespace-nowrap">
                            <Link
                              href="/double-marker-test-bangalore"
                              className="inline-flex items-center gap-1 font-bold text-blue-600 hover:text-blue-800 hover:underline"
                            >
                              View Test <ArrowRight className="w-3 h-3" />
                            </Link>
                          </td>
                        </tr>
                        <tr className="hover:bg-slate-50/80 transition-colors">
                          <td className="p-3.5 font-bold text-slate-900 whitespace-nowrap">
                            From 10+ Weeks
                            <br />
                            <span className="text-[11px] font-semibold text-slate-500">
                              Anytime 1st/2nd Tri
                            </span>
                          </td>
                          <td className="p-3.5">
                            <strong className="text-slate-900">NIPT / Cell-Free DNA</strong>{" "}
                            (Placental DNA in maternal blood)
                          </td>
                          <td className="p-3.5 text-xs">
                            High sensitivity (&gt;99%) for common trisomies. <em>Screening test</em>
                            ; screen-positive requires CVS/amniocentesis confirmation.
                          </td>
                          <td className="p-3.5 text-right text-xs text-slate-500 font-semibold whitespace-nowrap">
                            Doctor Guided
                          </td>
                        </tr>
                        <tr className="hover:bg-slate-50/80 transition-colors">
                          <td className="p-3.5 font-bold text-slate-900 whitespace-nowrap">
                            Second Trimester
                            <br />
                            <span className="text-[11px] font-semibold text-blue-600">
                              15w 0d – 20w 6d
                            </span>
                          </td>
                          <td className="p-3.5">
                            <strong className="text-slate-900">Quadruple Marker</strong> (AFP, hCG,
                            uE3, Inhibin A) or <strong>Triple Marker</strong>
                          </td>
                          <td className="p-3.5 text-xs">
                            Preferred screen if 1st-trimester window was missed. Screens for Down
                            syndrome and Open Neural Tube Defects (Spina Bifida via AFP).
                          </td>
                          <td className="p-3.5 text-right whitespace-nowrap">
                            <div className="flex flex-col items-end gap-1">
                              <Link
                                href="/triple-marker-test-bangalore"
                                className="font-bold text-blue-600 hover:underline text-xs"
                              >
                                Triple Marker
                              </Link>
                              <Link
                                href="/quadruple-marker-test-bangalore"
                                className="font-bold text-blue-600 hover:underline text-xs"
                              >
                                Quad Marker
                              </Link>
                            </div>
                          </td>
                        </tr>
                        <tr className="hover:bg-slate-50/80 transition-colors">
                          <td className="p-3.5 font-bold text-slate-900 whitespace-nowrap">
                            Mid Pregnancy
                            <br />
                            <span className="text-[11px] font-semibold text-slate-500">
                              24 – 28 Weeks
                            </span>
                          </td>
                          <td className="p-3.5">
                            <strong className="text-slate-900">
                              Gestational Diabetes (OGTT)
                            </strong>{" "}
                            75g Glucose Protocol
                          </td>
                          <td className="p-3.5 text-xs">
                            Screens for maternal glucose intolerance to prevent macrosomia and
                            obstetric complications.
                          </td>
                          <td className="p-3.5 text-right whitespace-nowrap">
                            <Link
                              href="/book"
                              className="font-bold text-emerald-600 hover:underline text-xs"
                            >
                              Book Test
                            </Link>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  {/* Local Bengaluru Authority & Access Grounding */}
                  <div className="grid sm:grid-cols-2 gap-4 text-xs text-slate-600">
                    <div className="bg-white/70 p-3.5 rounded-xl border border-blue-100 flex items-start gap-2.5">
                      <Building2 className="w-4 h-4 text-[#2563eb] shrink-0 mt-0.5" />
                      <div>
                        <strong className="text-slate-900 block font-bold mb-0.5">
                          Central Lab &amp; Hub Locations
                        </strong>
                        <span>
                          Central Lab: 3rd Flr SLN Complex, Mysore Rd, Kengeri (560060) · North Hub:
                          North City Specialities L Square, opposite RMZ Galleria Mall, Yelahanka (560064). NABL certificates: Kengeri NABLM1126KA10694 · North Hub MC-10025.
                        </span>
                      </div>
                    </div>
                    <div className="bg-white/70 p-3.5 rounded-xl border border-blue-100 flex items-start gap-2.5">
                      <MapPin className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <div>
                        <strong className="text-slate-900 block font-bold mb-0.5">
                          Doorstep Home Blood Collection
                        </strong>
                        <span>
                          Temperature-controlled cold-chain phlebotomy across all Bengaluru zones. Call
                          +91 9964 639 639.
                        </span>
                      </div>
                    </div>
                  </div>
                </section>
              )}

              {/* Render Markdown Content with slugified Heading Anchors for TOC */}
              <div className="markdown-content leading-loose">
                <ReactMarkdown
                  remarkPlugins={[remarkGfm]}
                  components={{
                    h2: ({ node, children, ...props }) => {
                      const text = getNodeText(children);
                      const id = slugifyHeading(text);
                      return (
                        <h2
                          id={id}
                          className="text-2xl md:text-3xl font-extrabold text-[#0d2e42] mt-12 mb-4 tracking-tight border-b border-slate-150 pb-3 scroll-mt-24 group flex items-center justify-between"
                          {...props}
                        >
                          <span>{children}</span>
                          <a
                            href={`#${id}`}
                            className="opacity-0 group-hover:opacity-100 text-blue-500 hover:text-blue-700 text-base font-normal ml-2 transition-opacity"
                            title="Direct link to this section"
                            aria-label={`Link to ${text}`}
                          >
                            #
                          </a>
                        </h2>
                      );
                    },
                    h3: ({ node, children, ...props }) => {
                      const text = getNodeText(children);
                      const id = slugifyHeading(text);
                      return (
                        <h3
                          id={id}
                          className="text-xl md:text-2xl font-bold text-[#0d2e42] mt-8 mb-3 tracking-tight scroll-mt-24 group flex items-center justify-between"
                          {...props}
                        >
                          <span>{children}</span>
                          <a
                            href={`#${id}`}
                            className="opacity-0 group-hover:opacity-100 text-blue-500 hover:text-blue-700 text-sm font-normal ml-2 transition-opacity"
                            title="Direct link to this section"
                            aria-label={`Link to ${text}`}
                          >
                            #
                          </a>
                        </h3>
                      );
                    },
                    p: ({ node, ...props }) => (
                      <p className="mb-6 leading-relaxed text-slate-700" {...props} />
                    ),
                    ul: ({ node, ...props }) => (
                      <ul
                        className="list-disc pl-6 mb-6 space-y-2 text-slate-700 marker:text-blue-600"
                        {...props}
                      />
                    ),
                    ol: ({ node, ...props }) => (
                      <ol
                        className="list-decimal pl-6 mb-6 space-y-2 text-slate-700 marker:text-blue-600 font-medium"
                        {...props}
                      />
                    ),
                    li: ({ node, ...props }) => (
                      <li className="text-slate-700 leading-relaxed" {...props} />
                    ),
                    blockquote: ({ node, ...props }) => (
                      <blockquote
                        className="my-6 border-l-4 border-blue-600 bg-gradient-to-r from-blue-50/90 to-sky-50/50 p-5 rounded-r-2xl text-slate-800 font-medium not-italic shadow-2xs"
                        {...props}
                      />
                    ),
                    table: ({ node, ...props }) => (
                      <div className="overflow-x-auto my-8 border border-slate-200 rounded-2xl shadow-xs bg-white">
                        <table className="w-full text-left border-collapse text-sm" {...props} />
                      </div>
                    ),
                    th: ({ node, ...props }) => (
                      <th
                        className="bg-slate-100 text-slate-900 p-4 font-bold border-b border-slate-200"
                        {...props}
                      />
                    ),
                    td: ({ node, ...props }) => (
                      <td className="p-4 border-b border-slate-100 text-slate-700" {...props} />
                    ),
                    strong: ({ node, ...props }) => (
                      <strong className="font-bold text-[#0d2e42]" {...props} />
                    ),
                    a: ({ node, href, ...props }) => {
                      const link = articleHref(href);
                      const external = link?.startsWith("http");
                      return (
                        <a
                          className="text-blue-600 hover:text-blue-800 hover:underline font-semibold"
                          target={external ? "_blank" : undefined}
                          rel={external ? "noopener noreferrer" : undefined}
                          {...props}
                          href={link}
                        />
                      );
                    },
                    hr: ({ node, ...props }) => (
                      <hr className="my-10 border-slate-200" {...props} />
                    ),
                  }}
                >
                  {blog.content}
                </ReactMarkdown>
              </div>

              {/* Visible FAQs (the same questions as the FAQPage structured data) */}
              {showFaqSection && (
                <section
                  id="faq"
                  aria-label="Frequently asked questions"
                  className="mt-12 not-prose rounded-3xl border border-slate-200 bg-slate-50/60 p-6 sm:p-8"
                >
                  <h2 className="text-xl sm:text-2xl font-extrabold text-[#0d2e42] mb-5 flex items-center gap-2 tracking-tight">
                    <HelpCircle className="w-6 h-6 text-blue-600" /> Frequently asked questions
                  </h2>
                  <div className="space-y-5">
                    {faqs.map((faq) => (
                      <div key={faq.question} className="bg-white rounded-2xl border border-slate-200 p-5">
                        <h3 className="text-base font-bold text-slate-900 mb-2">{faq.question}</h3>
                        <p className="text-sm sm:text-base text-slate-700 leading-relaxed">{faq.answer}</p>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              <TestGuideInsert path={`/blog/${blog.slug}`} />

              {/* Local facts block (GEO): where and how to get tested, from src/data/facts.json */}
              <section
                aria-label="Getting tested at QXL Diagnostics in Bengaluru"
                className="mt-10 not-prose rounded-3xl border border-blue-200 bg-gradient-to-br from-blue-50/80 to-white p-6 sm:p-8"
              >
                <h2 className="text-lg sm:text-xl font-extrabold text-[#0d2e42] mb-4 flex items-center gap-2 tracking-tight">
                  <MapPin className="w-5 h-5 text-blue-600" /> Getting tested at QXL Diagnostics, Bengaluru
                </h2>
                <ul className="space-y-2.5 text-sm text-slate-700 leading-relaxed">
                  {facts.labs.map((lab) => (
                    <li key={lab.id} className="flex gap-2">
                      <Building2 className="w-4 h-4 mt-0.5 text-blue-600 shrink-0" />
                      <span>
                        <Link href={lab.path} className="font-bold text-blue-700 hover:underline">
                          {lab.shortName}
                        </Link>
                        {" "}({lab.streetAddress}, Bengaluru {lab.postalCode}): NABL certificate {lab.nabl.certificate}
                        {" "}(ISO 15189:2022). Walk-in {formatHours(lab.walkIn)}.
                      </span>
                    </li>
                  ))}
                  <li className="flex gap-2">
                    <Home className="w-4 h-4 mt-0.5 text-blue-600 shrink-0" />
                    <span>
                      <Link href="/home-blood-collection-bangalore" className="font-bold text-blue-700 hover:underline">
                        Home sample collection
                      </Link>{" "}
                      {formatHours(facts.homeCollection)}. {facts.homeCollection.freeCondition}.
                    </span>
                  </li>
                  <li className="flex gap-2">
                    <Phone className="w-4 h-4 mt-0.5 text-blue-600 shrink-0" />
                    <span>
                      Call <a href={telUrl()} className="font-bold text-blue-700 hover:underline">{facts.contact.phoneDisplay}</a>{" "}
                      or <a href={whatsappUrl()} className="font-bold text-blue-700 hover:underline">WhatsApp</a>.{" "}
                      Accreditation covers the tests in each laboratory&apos;s approved NABL scope; prices and
                      preparation are confirmed at booking.
                    </span>
                  </li>
                </ul>
                <div className="mt-5 flex flex-wrap gap-3">
                  <Link href="/book" className="inline-flex items-center gap-1.5 rounded-full bg-blue-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-700">
                    Book a test <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link href="/centers" className="inline-flex items-center gap-1.5 rounded-full border border-blue-300 bg-white px-5 py-2.5 text-sm font-bold text-blue-700 hover:bg-blue-50">
                    Find a centre
                  </Link>
                </div>
              </section>

              {/* Medical Disclaimer Callout */}
              <div className="mt-12 bg-amber-50/90 border border-amber-200 rounded-2xl p-6 shadow-xs not-prose">
                <h4 className="text-amber-900 font-extrabold mb-2 flex items-center gap-2 text-sm uppercase tracking-wider">
                  <span className="bg-amber-200/80 text-amber-900 px-2.5 py-0.5 rounded text-[11px] font-extrabold">
                    Medical &amp; Laboratory Disclaimer
                  </span>
                </h4>
                <p className="text-amber-900/90 text-xs sm:text-sm font-medium leading-relaxed">
                  <strong>Medical information notice:</strong> This article is for general educational purposes and does not diagnose disease or replace consultation with a qualified healthcare professional. Test selection, preparation and interpretation should be based on individual clinical circumstances.
                </p>
              </div>

              {/* Doctor Reviewer Bio Box */}
              <DoctorReviewerCard
                reviewer={reviewer}
                path={`/blog/${blog.slug}`}
                title={(blog as any).reviewer_title}
                pending={(blog as any).review_pending}
              />

              {/* Bottom Article Share Bar */}
              <div className="mt-8 pt-6 border-t border-slate-150">
                <BlogShareBar title={blog.title} slug={blog.slug} author={blog.author} />
              </div>
            </article>

            {/* Related Clinical Articles Grid */}
            <section
              aria-label="Related Health Guides"
              className="mt-12 bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xs"
            >
              <div className="flex items-center justify-between mb-6 pb-3 border-b border-slate-150">
                <div>
                  <h3 className="text-xl sm:text-2xl font-extrabold text-[#0d2e42] tracking-tight">
                    Related Clinical Guides
                  </h3>
                  <p className="text-xs text-slate-500 font-medium mt-0.5">
                    Explore more evidence-based diagnostic articles and testing guidelines
                  </p>
                </div>
                <Link
                  href="/blog"
                  className="text-xs font-bold text-blue-600 hover:text-blue-800 hover:underline hidden sm:flex items-center gap-1"
                >
                  View All Guides <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {relatedArticles.map((rel: any) => {
                  const relCategory = getBlogCategory(rel);
                  const relReadTime = getReadingTime(rel.content);
                  const relImage =
                    rel.image ||
                    "https://res.cloudinary.com/btjglif5/image/upload/f_auto,q_auto/v1784150388/Assets-QXL/legacy-assets/image/slide_womens_wellness.jpg";

                  return (
                    <Link
                      key={rel.slug || rel.id}
                      href={`/blog/${rel.slug}`}
                      className="group flex flex-col bg-slate-50/60 hover:bg-white border border-slate-200/80 hover:border-blue-300 p-4 rounded-2xl transition-all shadow-2xs hover:shadow-md"
                    >
                      <div className="w-full h-36 rounded-xl overflow-hidden mb-3 bg-slate-100 border border-slate-200">
                        <img
                          src={relImage}
                          alt={rel.title}
                          width={400}
                          height={220}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          loading="lazy"
                        />
                      </div>
                      <span className="text-[11px] font-extrabold text-blue-600 uppercase tracking-wide mb-1 block">
                        {relCategory}
                      </span>
                      <h4 className="text-sm font-bold text-slate-800 group-hover:text-blue-600 transition-colors line-clamp-2 leading-snug mb-2">
                        {rel.title}
                      </h4>
                      <div className="mt-auto flex items-center justify-between text-[11px] text-slate-400 font-semibold pt-2 border-t border-slate-150">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" /> {relReadTime}
                        </span>
                        <span className="text-blue-600 group-hover:translate-x-0.5 transition-transform font-bold inline-flex items-center gap-0.5">
                          Read Guide <ArrowRight className="w-3 h-3" />
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          </main>

          {/* Sticky Sidebar Column (4 cols) */}
          <div className="lg:col-span-4 lg:sticky lg:top-24 space-y-6 self-start">
            <BlogSidebar currentSlug={blog.slug} trendingBlogs={trendingBlogs} />
          </div>
        </div>
      </div>

      {/* JSON-LD Schema Script */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd),
        }}
      />
    </div>
  );
}
