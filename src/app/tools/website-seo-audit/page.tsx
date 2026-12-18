import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight, ChevronRight, Sparkles, Shield, Globe, FileText,
  Link2, BarChart3, Search, AlertTriangle, CheckCircle2, BookOpen,
  Zap, Eye, Bot, FileCode, Map, Image,
} from "lucide-react";
import { WebsiteSeoAuditTool } from "./website-seo-audit-tool";
import { ToolJsonLd, generateToolMetadata } from "@/lib/tool-seo";

const toolConfig = {
  name: "Website SEO Audit & Crawler",
  title: "Free Website SEO Audit Tool & Technical SEO Crawler",
  description:
    "Crawl your website, find broken links, audit titles, meta tags, redirects, indexability and internal linking. Get actionable SEO reports for free.",
  slug: "website-seo-audit",
  keywords: [
    "website seo audit tool",
    "free website seo checker",
    "website crawler",
    "technical seo audit",
    "broken link checker",
    "website seo analyzer",
    "site audit tool",
    "seo crawler online",
  ],
  applicationCategory: "WebApplication",
  audience: "Website owners, SEO professionals, developers, bloggers and digital marketing teams",
  featureList: [
    "Multi-page website crawler with configurable depth and limits",
    "Broken internal and external link detection",
    "Title, meta description and heading analysis",
    "Canonical URL and indexability checks",
    "Redirect chain and loop detection",
    "XML sitemap discovery and analysis",
    "robots.txt parsing and crawl-rule awareness",
    "Open Graph and structured data inspection",
    "Image alt-text audit",
    "Downloadable CSV and JSON reports",
    "SSRF-protected secure crawling",
  ],
  faqs: [
    {
      question: "What does this website SEO audit tool check?",
      answer:
        "The crawler fetches pages on your website and inspects technical SEO signals: title tags, meta descriptions, headings, canonical URLs, indexability directives, broken internal and external links, redirect chains, structured data, Open Graph tags, image alt attributes and more. Each finding includes an explanation and a recommendation.",
    },
    {
      question: "How many pages can the crawler inspect?",
      answer:
        "The free auditor crawls up to 100 pages per session. You can configure the maximum page count and crawl depth before starting. The crawler discovers pages through internal links and XML sitemaps.",
    },
    {
      question: "Is the crawl safe for my website?",
      answer:
        "Yes. The crawler identifies itself with an honest user agent, respects robots.txt rules by default, adds a configurable delay between requests and limits the number of concurrent fetches. It does not modify anything on your website.",
    },
    {
      question: "Does this tool check if Google has indexed my pages?",
      answer:
        "No. The audit inspects crawler-observable signals such as meta robots directives, X-Robots-Tag headers, canonical URLs and HTTP status codes. These indicate whether a page invites or discourages indexing, but only Google Search Console can confirm actual indexing status.",
    },
    {
      question: "Can I export the audit results?",
      answer:
        "Yes. You can download a CSV of all crawled pages, a JSON file with the full audit data, or a separate CSV of all issues found. Reports contain real data from the crawl.",
    },
    {
      question: "Does the audit guarantee better search rankings?",
      answer:
        "No. A technical SEO audit identifies problems and opportunities, but fixing them does not guarantee ranking improvements. Search rankings depend on content relevance, authority, competition and many other factors. The audit helps you remove technical barriers and improve site health.",
    },
    {
      question: "What is the difference between crawlability and indexability?",
      answer:
        "Crawlability is whether a search engine can access and read a page. Indexability is whether a page asks to be included in search results. A page can be crawlable but not indexable if it carries a noindex directive. This tool checks both.",
    },
  ],
};

export const metadata: Metadata = generateToolMetadata(toolConfig);

const modules = [
  { icon: Link2, title: "Broken link detection", text: "Find internal and external links returning 4xx or 5xx errors. See the source page, anchor text, status code and suggested fix for each broken link." },
  { icon: FileText, title: "Title & meta description audit", text: "Detect missing, empty, short, long and duplicate titles and meta descriptions across all crawled pages." },
  { icon: Search, title: "Indexability analysis", text: "Check meta robots, X-Robots-Tag, canonical URLs, HTTP status codes and sitemap inclusion to understand which pages invite indexing." },
  { icon: Map, title: "Sitemap & robots.txt", text: "Automatically discover and parse XML sitemaps and robots.txt. Compare sitemap URLs against crawled pages and detect disallow rules." },
  { icon: Zap, title: "Redirect analysis", text: "Track 301, 302 and other redirects. Detect redirect chains and identify internal links pointing to redirecting URLs." },
  { icon: Image, title: "Image alt-text check", text: "Find images with missing or empty alt attributes. Distinguish informational images from those that may be decorative." },
  { icon: FileCode, title: "Structured data inspection", text: "Extract JSON-LD blocks, identify schema types and report JSON syntax errors." },
  { icon: Globe, title: "Internal linking analysis", text: "Count incoming and outgoing internal links per page. Identify pages discovered only through the sitemap with no internal incoming links." },
];

export default function WebsiteSeoAuditPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 pt-6 sm:px-6 lg:px-8">
      <ToolJsonLd config={toolConfig} />

      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-8 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <Link href="/" className="hover:text-primary">Home</Link>
        <ChevronRight size={12} aria-hidden="true" />
        <Link href="/tools" className="hover:text-primary">Tools</Link>
        <ChevronRight size={12} aria-hidden="true" />
        <span aria-current="page">Website SEO Audit</span>
      </nav>

      {/* Hero */}
      <header className="relative mb-9 overflow-hidden rounded-3xl border border-primary/15 bg-linear-to-br from-purple-50 via-background to-blue-50 px-6 py-9 dark:from-purple-950/30 dark:via-background dark:to-blue-950/20 sm:px-10">
        <div className="pointer-events-none absolute -right-8 -top-16 size-56 rounded-full border-30 border-primary/5" aria-hidden="true" />
        <div className="relative max-w-3xl">
          <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-background/70 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-widest text-primary">
            <Sparkles size={13} aria-hidden="true" /> Free technical SEO crawler
          </p>
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl">
            Website SEO audit
            <span className="mt-2 block text-2xl font-medium text-muted-foreground sm:text-3xl">
              Crawl, analyse and fix technical issues.
            </span>
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            Enter your domain and crawl up to 100 pages. The auditor checks titles, meta descriptions, headings, broken links, redirects, canonical URLs, indexability signals, sitemap coverage and more — then generates a downloadable report with actionable recommendations.
          </p>
          <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-xs font-medium">
            <span className="inline-flex items-center gap-1.5"><Globe size={14} className="text-primary" aria-hidden="true" /> Multi-page crawl</span>
            <span className="inline-flex items-center gap-1.5"><Link2 size={14} className="text-primary" aria-hidden="true" /> Broken link check</span>
            <span className="inline-flex items-center gap-1.5"><BarChart3 size={14} className="text-primary" aria-hidden="true" /> Actionable reports</span>
            <span className="inline-flex items-center gap-1.5"><Shield size={14} className="text-primary" aria-hidden="true" /> Free · No sign-up</span>
          </div>
        </div>
      </header>

      {/* Tool */}
      <WebsiteSeoAuditTool />

      {/* Section navigation */}
      <nav aria-label="Audit guide" className="mt-10 flex flex-wrap justify-center gap-x-5 gap-y-3 border-y border-border py-4 text-sm text-muted-foreground">
        <a href="#what-it-checks" className="hover:text-primary">What it checks</a>
        <a href="#how-to-audit" className="hover:text-primary">How to audit</a>
        <a href="#understanding-results" className="hover:text-primary">Understanding results</a>
        <a href="#limitations" className="hover:text-primary">Limitations</a>
        <a href="#seo-audit-faq" className="hover:text-primary">FAQs</a>
      </nav>

      {/* What it checks */}
      <section id="what-it-checks" className="mt-14 scroll-mt-24">
        <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-primary">Comprehensive inspection</p>
        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">What this website SEO audit checks</h2>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted-foreground">
          The crawler visits pages on your site, following internal links and sitemap URLs, and runs a battery of technical SEO checks on each page. Issues are grouped by severity — critical, high, warning and informational — so you can prioritise what to fix first.
        </p>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {modules.map((mod) => (
            <article key={mod.title} className="rounded-2xl border border-border bg-card p-5">
              <mod.icon size={22} className="text-primary" aria-hidden="true" />
              <h3 className="mt-3 font-semibold text-sm">{mod.title}</h3>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{mod.text}</p>
            </article>
          ))}
        </div>
      </section>

      {/* How to audit */}
      <section id="how-to-audit" className="mt-14 scroll-mt-24">
        <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-primary">Step by step</p>
        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">How to run a website SEO audit</h2>
        <ol className="mt-6 grid gap-4 md:grid-cols-4">
          {[
            { title: "Enter your URL", text: "Type or paste your website address. The crawler will start from that page and discover linked pages." },
            { title: "Configure the crawl", text: "Set the maximum pages, crawl depth and options like sitemap crawling, external link checking and URL exclusions." },
            { title: "Review live progress", text: "Watch as pages are discovered and crawled in real time. The dashboard updates as issues are found." },
            { title: "Export and act", text: "Open the Issues tab to see prioritised findings with recommendations, then download CSV or JSON reports." },
          ].map((step, i) => (
            <li key={step.title} className="rounded-2xl border border-border bg-card p-5">
              <span className="text-sm font-bold text-primary">0{i + 1}</span>
              <h3 className="mt-3 font-semibold">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Understanding results */}
      <section id="understanding-results" className="mt-14 grid scroll-mt-24 items-start gap-8 lg:grid-cols-2">
        <div className="space-y-4 text-sm leading-relaxed text-muted-foreground">
          <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Understanding your audit results</h2>
          <p>
            Issues are classified into four severity levels. <strong className="text-foreground">Critical</strong> issues, such as missing page titles, directly affect how search engines understand and present your pages.{" "}
            <strong className="text-foreground">High</strong>-severity items, like missing meta descriptions or images without alt text, are important for a well-optimised site.{" "}
            <strong className="text-foreground">Warnings</strong> indicate improvements worth considering. <strong className="text-foreground">Informational</strong> findings provide context without implying a problem.
          </p>
          <p>
            The dashboard shows real data from your crawl. HTTP status distribution helps you spot error patterns. The SEO health summary gives a quick pass/fail ratio for core checks. The Issues tab groups findings by type with affected URLs and fix recommendations.
          </p>
          <p>
            Use the <Link href="/tools/meta-tag-generator" className="text-primary underline underline-offset-4">Meta Tag Generator</Link> to build corrected title and description tags, and the{" "}
            <Link href="/tools/schema-markup-generator" className="text-primary underline underline-offset-4">Schema Markup Generator</Link> to create structured data for pages that need it.
          </p>
        </div>
        <div className="rounded-2xl border border-border bg-muted/40 p-6">
          <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Issue severity guide</p>
          <div className="mt-5 space-y-4">
            {([
              ["Critical", "text-red-600 dark:text-red-400", "Missing titles, server errors, inaccessible pages."],
              ["High", "text-orange-600 dark:text-orange-400", "Missing descriptions, missing H1, images without alt text, HTTP pages."],
              ["Warning", "text-amber-600 dark:text-amber-400", "Long titles, duplicate metadata, redirect chains, missing canonical."],
              ["Info", "text-blue-600 dark:text-blue-400", "Missing Open Graph, thin content, non-indexable pages (may be intentional)."],
            ] as [string, string, string][]).map(([label, color, desc]) => (
              <div key={label}>
                <p className={`font-semibold ${color}`}>{label}</p>
                <p className="mt-1 text-xs text-muted-foreground">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Limitations */}
      <section id="limitations" className="mt-14 scroll-mt-24 rounded-2xl border border-border bg-muted/30 p-5 sm:p-8">
        <h2 className="text-2xl font-bold tracking-tight">What automated crawling cannot tell you</h2>
        <div className="mt-5 grid gap-6 text-sm leading-relaxed text-muted-foreground md:grid-cols-2">
          <div className="space-y-4">
            <p>
              <strong className="text-foreground">No rendering engine.</strong> This crawler fetches raw HTML. If your website relies on client-side JavaScript to render essential content, some elements may not appear in the analysis. The audit reports what is in the initial HTML response.
            </p>
            <p>
              <strong className="text-foreground">Not a Google replacement.</strong> The crawler discovers pages through links and sitemaps visible to it. Google uses additional signals, URL history and its own discovery methods. Only{" "}
              <a href="https://search.google.com/search-console" className="text-primary underline underline-offset-4">Google Search Console</a>{" "}
              confirms actual indexing status.
            </p>
          </div>
          <div className="space-y-4">
            <p>
              <strong className="text-foreground">No content quality assessment.</strong> The audit checks technical signals, not whether your content is well written, accurate or useful. Content quality is a separate editorial task.
            </p>
            <p>
              <strong className="text-foreground">No field performance data.</strong> Response times shown are from the crawl server, not from real users. Use{" "}
              <a href="https://pagespeed.web.dev/" className="text-primary underline underline-offset-4">PageSpeed Insights</a>{" "}
              or Chrome&apos;s Core Web Vitals report for user-centred performance data.
            </p>
          </div>
        </div>
      </section>

      {/* Internal linking section */}
      <div className="mt-14 grid gap-8 lg:grid-cols-2">
        <section className="space-y-4 text-sm leading-relaxed text-muted-foreground">
          <h2 className="text-2xl font-bold tracking-tight text-foreground">Build on your audit findings</h2>
          <p>
            After running the audit, use related ByteVerse tools to fix what you find. The{" "}
            <Link href="/tools/seo-title-analyzer" className="text-primary underline underline-offset-4">SEO Title Checker</Link>{" "}
            measures title length and pixel width with a SERP preview. The{" "}
            <Link href="/tools/robots-txt-generator" className="text-primary underline underline-offset-4">robots.txt Generator</Link>{" "}
            builds crawler directives visually. The{" "}
            <Link href="/tools/og-preview" className="text-primary underline underline-offset-4">Open Graph Preview</Link>{" "}
            shows how your pages appear when shared on social platforms.
          </p>
          <p>
            For a broader SEO workflow, check our{" "}
            <Link href="/tools/llms-txt-generator-validator" className="text-primary underline underline-offset-4">llms.txt Generator</Link>{" "}
            to control how AI systems read your site, and the{" "}
            <Link href="/tools/html-editor" className="text-primary underline underline-offset-4">Live HTML Editor</Link>{" "}
            to test markup changes before publishing.
          </p>
        </section>
        <section className="space-y-4 text-sm leading-relaxed text-muted-foreground">
          <h2 className="text-2xl font-bold tracking-tight text-foreground">Privacy and responsible crawling</h2>
          <p>
            The crawler sends requests from ByteVerse&apos;s server infrastructure with an identifying user agent. It respects robots.txt by default, adds a delay between requests and limits total pages. No website content is stored after the audit session ends.
          </p>
          <p>
            Audit results exist only in your browser tab. Exported files are generated locally. We do not share crawled website data with third parties. The crawl is protected against SSRF attacks: private IP addresses, localhost, cloud metadata endpoints and non-HTTP protocols are blocked.
          </p>
        </section>
      </div>

      {/* FAQ */}
      <section id="seo-audit-faq" className="mx-auto mt-14 max-w-4xl scroll-mt-24">
        <h2 className="mb-6 text-2xl font-bold tracking-tight sm:text-3xl">Website SEO audit FAQs</h2>
        <div className="divide-y divide-border rounded-2xl border border-border bg-card">
          {toolConfig.faqs.map((faq) => (
            <div key={faq.question} className="p-5 sm:p-6">
              <h3 className="font-semibold">{faq.question}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{faq.answer}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <section className="mt-12 flex flex-col gap-4 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row sm:items-start sm:justify-between">
        <div className="max-w-3xl">
          <p className="flex items-center gap-2 font-semibold text-foreground">
            <BookOpen size={14} aria-hidden="true" /> Technical audit tool — December 2026
          </p>
          <p className="mt-2 leading-relaxed">
            Built on real website crawling, not simulated data. Issue recommendations reference{" "}
            <a href="https://developers.google.com/search/docs" className="text-primary underline">Google Search Central</a>{" "}
            documentation. No invented scores, fake reviews or ranking guarantees.
          </p>
        </div>
        <a href="#seo-audit-workspace" className="inline-flex min-h-10 shrink-0 items-center gap-2 font-semibold text-primary">
          Back to audit tool <ArrowRight size={14} aria-hidden="true" />
        </a>
      </section>
    </div>
  );
}
