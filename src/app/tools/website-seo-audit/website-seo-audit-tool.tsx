"use client";

import { useState, useRef, useCallback, useMemo } from "react";
import {
  Search, Settings2, Play, Square, Download, ExternalLink, ChevronDown, ChevronRight,
  AlertTriangle, AlertCircle, Info, CheckCircle2, XCircle, ArrowRight, FileText,
  Link2, Image, Globe, Shield, BarChart3, Filter, Copy, Check,
} from "lucide-react";
import type {
  CrawlConfig, PageData, CrawlSummary, ExternalLinkCheck, PageIssue,
  IssueSeverity, IssueCategory, CrawlEvent,
} from "@/lib/seo-audit/types";
import { DEFAULT_CRAWL_CONFIG, MAX_PAGES_LIMIT, MAX_DEPTH_LIMIT } from "@/lib/seo-audit/types";

/* ------------------------------------------------------------------ */
/*  Constants                                                          */
/* ------------------------------------------------------------------ */

type Tab = "overview" | "pages" | "issues" | "links" | "export";
type CrawlState = "idle" | "crawling" | "complete" | "error";

const SEVERITY_ORDER: Record<IssueSeverity, number> = { critical: 0, high: 1, warning: 2, info: 3, passed: 4 };
const SEVERITY_COLORS: Record<IssueSeverity, string> = {
  critical: "text-red-600 dark:text-red-400",
  high: "text-orange-600 dark:text-orange-400",
  warning: "text-amber-600 dark:text-amber-400",
  info: "text-blue-600 dark:text-blue-400",
  passed: "text-emerald-600 dark:text-emerald-400",
};
const SEVERITY_BG: Record<IssueSeverity, string> = {
  critical: "bg-red-100 dark:bg-red-900/30",
  high: "bg-orange-100 dark:bg-orange-900/30",
  warning: "bg-amber-100 dark:bg-amber-900/30",
  info: "bg-blue-100 dark:bg-blue-900/30",
  passed: "bg-emerald-100 dark:bg-emerald-900/30",
};
const SEVERITY_ICON: Record<IssueSeverity, typeof AlertTriangle> = {
  critical: XCircle, high: AlertTriangle, warning: AlertCircle, info: Info, passed: CheckCircle2,
};

const CATEGORY_LABELS: Record<IssueCategory, string> = {
  title: "Title", "meta-description": "Meta Description", headings: "Headings",
  images: "Images", links: "Links", redirects: "Redirects", indexability: "Indexability",
  canonical: "Canonical", "structured-data": "Structured Data", performance: "Performance",
  security: "Security", accessibility: "Accessibility", other: "Other",
};

/* ------------------------------------------------------------------ */
/*  Main Component                                                     */
/* ------------------------------------------------------------------ */

export function WebsiteSeoAuditTool() {
  const [url, setUrl] = useState("");
  const [config, setConfig] = useState<CrawlConfig>({ ...DEFAULT_CRAWL_CONFIG });
  const [showConfig, setShowConfig] = useState(false);
  const [state, setState] = useState<CrawlState>("idle");
  const [tab, setTab] = useState<Tab>("overview");
  const [pages, setPages] = useState<PageData[]>([]);
  const [externalLinks, setExternalLinks] = useState<ExternalLinkCheck[]>([]);
  const [summary, setSummary] = useState<CrawlSummary | null>(null);
  const [progress, setProgress] = useState({ discovered: 0, crawled: 0, currentUrl: "", remaining: 0 });
  const [errors, setErrors] = useState<{ url: string; message: string }[]>([]);
  const [robotsInfo, setRobotsInfo] = useState<{ found: boolean; disallowed: string[]; sitemaps: string[] } | null>(null);
  const [sitemapInfo, setSitemapInfo] = useState<{ found: boolean; urlCount: number } | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const [issueFilter, setIssueFilter] = useState<IssueSeverity | "all">("all");
  const [categoryFilter, setCategoryFilter] = useState<IssueCategory | "all">("all");
  const [pageSearch, setPageSearch] = useState("");
  const [expandedIssue, setExpandedIssue] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  /* ----- Start crawl ----- */
  const startCrawl = useCallback(async () => {
    if (!url.trim()) return;
    setState("crawling");
    setPages([]);
    setExternalLinks([]);
    setSummary(null);
    setErrors([]);
    setRobotsInfo(null);
    setSitemapInfo(null);
    setProgress({ discovered: 0, crawled: 0, currentUrl: "", remaining: 0 });
    setTab("overview");

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch("/api/tools/seo-audit/crawl", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: url.trim(), config }),
        signal: controller.signal,
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: "Request failed" }));
        setState("error");
        setErrors([{ url: url.trim(), message: err.error || `HTTP ${res.status}` }]);
        return;
      }

      const reader = res.body!.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n\n");
        buffer = lines.pop() || "";

        for (const chunk of lines) {
          const dataLine = chunk.split("\n").find((l) => l.startsWith("data: "));
          if (!dataLine) continue;
          try {
            const event = JSON.parse(dataLine.slice(6)) as CrawlEvent;
            handleEvent(event);
          } catch { /* skip malformed events */ }
        }
      }

      if (buffer.trim()) {
        const dataLine = buffer.split("\n").find((l) => l.startsWith("data: "));
        if (dataLine) {
          try {
            const event = JSON.parse(dataLine.slice(6)) as CrawlEvent;
            handleEvent(event);
          } catch { /* skip */ }
        }
      }
    } catch (err) {
      if ((err as Error).name !== "AbortError") {
        setState("error");
        setErrors((prev) => [...prev, { url: url.trim(), message: String(err) }]);
      }
    }

    function handleEvent(event: CrawlEvent) {
      switch (event.type) {
        case "progress": {
          const e = event as { pagesDiscovered: number; pagesCrawled: number; currentUrl: string; queueRemaining: number };
          setProgress({ discovered: e.pagesDiscovered, crawled: e.pagesCrawled, currentUrl: e.currentUrl, remaining: e.queueRemaining });
          break;
        }
        case "page": {
          const e = event as { data: PageData };
          setPages((prev) => [...prev, e.data]);
          break;
        }
        case "robots": {
          const e = event as { found: boolean; disallowedPaths: string[]; sitemapUrls: string[] };
          setRobotsInfo({ found: e.found, disallowed: e.disallowedPaths || [], sitemaps: e.sitemapUrls || [] });
          break;
        }
        case "sitemap": {
          const e = event as { found: boolean; urls: string[] };
          if (e.found) setSitemapInfo((prev) => ({ found: true, urlCount: (prev?.urlCount || 0) + (e.urls?.length || 0) }));
          break;
        }
        case "external-link": {
          const e = event as { data: ExternalLinkCheck };
          setExternalLinks((prev) => [...prev, e.data]);
          break;
        }
        case "error": {
          const e = event as { url: string; message: string };
          setErrors((prev) => [...prev, { url: e.url, message: e.message }]);
          break;
        }
        case "complete": {
          const e = event as { summary: CrawlSummary };
          setSummary(e.summary);
          setState("complete");
          break;
        }
      }
    }
  }, [url, config]);

  const stopCrawl = useCallback(() => {
    abortRef.current?.abort();
    setState("complete");
  }, []);

  /* ----- Derived data ----- */
  const allIssues = useMemo(() => {
    const result: (PageIssue & { pageUrl: string })[] = [];
    for (const page of pages) {
      for (const issue of page.issues) {
        result.push({ ...issue, pageUrl: page.url });
      }
    }
    return result.sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]);
  }, [pages]);

  const filteredIssues = useMemo(() => {
    return allIssues.filter((i) => {
      if (issueFilter !== "all" && i.severity !== issueFilter) return false;
      if (categoryFilter !== "all" && i.category !== categoryFilter) return false;
      return true;
    });
  }, [allIssues, issueFilter, categoryFilter]);

  const filteredPages = useMemo(() => {
    if (!pageSearch.trim()) return pages;
    const q = pageSearch.toLowerCase();
    return pages.filter((p) =>
      p.url.toLowerCase().includes(q) ||
      (p.title || "").toLowerCase().includes(q) ||
      String(p.statusCode).includes(q)
    );
  }, [pages, pageSearch]);

  const brokenLinks = useMemo(() => {
    const internal: { source: string; url: string; anchor: string; status?: number }[] = [];
    for (const page of pages) {
      if (page.statusCode >= 400) {
        for (const other of pages) {
          for (const link of other.internalLinks) {
            if (link.url === page.url || link.url === page.finalUrl) {
              internal.push({ source: other.url, url: page.url, anchor: link.anchorText, status: page.statusCode });
            }
          }
        }
      }
    }
    const external = externalLinks.filter((l) => l.isBroken);
    return { internal, external };
  }, [pages, externalLinks]);

  const issueCounts = useMemo(() => {
    const counts: Record<IssueSeverity, number> = { critical: 0, high: 0, warning: 0, info: 0, passed: 0 };
    for (const issue of allIssues) counts[issue.severity]++;
    return counts;
  }, [allIssues]);

  const seoScore = useMemo(() => {
    const okPages = pages.filter((p) => p.statusCode === 200);
    if (okPages.length === 0) return null;
    let total = 0;
    let passed = 0;
    for (const p of okPages) {
      total++; if (p.title && p.title.trim()) passed++;
      total++; if (p.metaDescription && p.metaDescription.trim()) passed++;
      total++; if (p.h1.length > 0) passed++;
      total++; if (p.canonical) passed++;
      total++; if (p.indexable) passed++;
      total++; if (p.ogTitle) passed++;
      total++; if (p.viewport) passed++;
      total++; if (p.language) passed++;
      total++; if (p.images.length === 0 || p.images.every((i) => i.hasAlt)) passed++;
      try { total++; if (new URL(p.finalUrl).protocol === "https:") passed++; } catch { total++; }
    }
    const brokenPenalty = Math.min((brokenLinks.internal.length + brokenLinks.external.length) * 2, 15);
    const raw = total > 0 ? Math.round((passed / total) * 100) - brokenPenalty : 0;
    const score = Math.max(0, Math.min(100, raw));
    const grade = score >= 90 ? "A" : score >= 80 ? "B" : score >= 70 ? "C" : score >= 60 ? "D" : "F";
    const color = score >= 90 ? "text-emerald-500" : score >= 70 ? "text-amber-500" : "text-red-500";
    const ring = score >= 90 ? "stroke-emerald-500" : score >= 70 ? "stroke-amber-500" : "stroke-red-500";
    return { score, grade, color, ring };
  }, [pages, brokenLinks]);

  /* ----- Copy helper ----- */
  const copyText = useCallback((text: string, id: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(id);
      setTimeout(() => setCopied(null), 1500);
    });
  }, []);

  /* ----- Export ----- */
  const exportCSV = useCallback(() => {
    const headers = ["URL", "Status", "Title", "Meta Description", "H1", "Canonical", "Indexable", "Issues", "Response Time (ms)"];
    const rows = pages.map((p) => [
      p.url, String(p.statusCode), p.title || "", p.metaDescription || "",
      p.h1.join(" | "), p.canonical || "", p.indexable ? "Yes" : "No",
      String(p.issues.length), String(Math.round(p.responseTimeMs)),
    ]);
    const csv = [headers, ...rows].map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(",")).join("\n");
    downloadFile(csv, "seo-audit.csv", "text/csv");
  }, [pages]);

  const exportJSON = useCallback(() => {
    const data = {
      auditDate: new Date().toISOString(),
      summary,
      pages: pages.map((p) => ({
        url: p.url, finalUrl: p.finalUrl, statusCode: p.statusCode, title: p.title,
        metaDescription: p.metaDescription, h1: p.h1, canonical: p.canonical,
        indexable: p.indexable, indexabilityReason: p.indexabilityReason,
        issues: p.issues, responseTimeMs: p.responseTimeMs, wordCount: p.wordCount,
        internalLinksCount: p.internalLinks.length, externalLinksCount: p.externalLinks.length,
        imagesCount: p.images.length, imagesWithoutAlt: p.images.filter((i) => !i.hasAlt).length,
      })),
      brokenExternalLinks: externalLinks.filter((l) => l.isBroken),
    };
    downloadFile(JSON.stringify(data, null, 2), "seo-audit.json", "application/json");
  }, [pages, summary, externalLinks]);

  const exportIssuesCSV = useCallback(() => {
    const headers = ["Severity", "Category", "Issue", "Description", "Recommendation", "Affected URL"];
    const rows = allIssues.map((i) => [
      i.severity, CATEGORY_LABELS[i.category] || i.category, i.title,
      i.description, i.recommendation, i.pageUrl,
    ]);
    const csv = [headers, ...rows].map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(",")).join("\n");
    downloadFile(csv, "seo-issues.csv", "text/csv");
  }, [allIssues]);

  /* ----- Render ----- */
  return (
    <div id="seo-audit-workspace" className="space-y-6">
      {/* URL Input */}
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label htmlFor="audit-url" className="mb-1.5 block text-sm font-medium">Website URL</label>
            <div className="relative">
              <Globe size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <input
                id="audit-url" type="url" value={url}
                onChange={(e) => setUrl(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && state !== "crawling") startCrawl(); }}
                placeholder="https://example.com"
                disabled={state === "crawling"}
                className="w-full rounded-xl border border-border bg-background py-2.5 pl-10 pr-4 text-sm placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-50"
              />
            </div>
          </div>
          <div className="flex gap-2">
            <button
              type="button" onClick={() => setShowConfig(!showConfig)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-background px-3 py-2.5 text-sm font-medium hover:bg-muted/50 transition-colors"
              aria-expanded={showConfig}
            >
              <Settings2 size={16} /> Settings <ChevronDown size={14} className={`transition-transform ${showConfig ? "rotate-180" : ""}`} />
            </button>
            {state === "crawling" ? (
              <button type="button" onClick={stopCrawl} className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700 transition-colors">
                <Square size={16} /> Stop
              </button>
            ) : (
              <button type="button" onClick={startCrawl} disabled={!url.trim()} className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
                <Play size={16} /> {state === "complete" ? "Re-audit" : "Start Audit"}
              </button>
            )}
          </div>
        </div>

        {/* Configuration Panel */}
        {showConfig && (
          <div className="mt-4 grid gap-4 rounded-xl border border-border bg-muted/30 p-4 sm:grid-cols-2 lg:grid-cols-3">
            <ConfigField label="Max pages" help={`1–${MAX_PAGES_LIMIT}`}>
              <input type="number" min={1} max={MAX_PAGES_LIMIT} value={config.maxPages}
                onChange={(e) => setConfig((c) => ({ ...c, maxPages: clamp(+e.target.value, 1, MAX_PAGES_LIMIT) }))}
                className="w-full rounded-lg border border-border bg-background px-3 py-1.5 text-sm" />
            </ConfigField>
            <ConfigField label="Max depth" help={`1–${MAX_DEPTH_LIMIT}`}>
              <input type="number" min={1} max={MAX_DEPTH_LIMIT} value={config.maxDepth}
                onChange={(e) => setConfig((c) => ({ ...c, maxDepth: clamp(+e.target.value, 1, MAX_DEPTH_LIMIT) }))}
                className="w-full rounded-lg border border-border bg-background px-3 py-1.5 text-sm" />
            </ConfigField>
            <ConfigField label="Request delay (ms)">
              <input type="number" min={100} max={5000} step={100} value={config.requestDelayMs}
                onChange={(e) => setConfig((c) => ({ ...c, requestDelayMs: clamp(+e.target.value, 100, 5000) }))}
                className="w-full rounded-lg border border-border bg-background px-3 py-1.5 text-sm" />
            </ConfigField>
            <ConfigToggle label="Include subdomains" checked={config.includeSubdomains} onChange={(v) => setConfig((c) => ({ ...c, includeSubdomains: v }))} />
            <ConfigToggle label="Check external links" checked={config.checkExternalLinks} onChange={(v) => setConfig((c) => ({ ...c, checkExternalLinks: v }))} />
            <ConfigToggle label="Crawl sitemap" checked={config.crawlSitemap} onChange={(v) => setConfig((c) => ({ ...c, crawlSitemap: v }))} />
            <ConfigToggle label="Respect robots.txt" checked={config.respectRobotsTxt} onChange={(v) => setConfig((c) => ({ ...c, respectRobotsTxt: v }))} />
            <div className="sm:col-span-2 lg:col-span-3">
              <ConfigField label="Exclude URL patterns" help="Comma-separated substrings or regex">
                <input type="text" value={config.excludePatterns.join(", ")}
                  onChange={(e) => setConfig((c) => ({ ...c, excludePatterns: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) }))}
                  placeholder="/admin, /wp-json, ?preview="
                  className="w-full rounded-lg border border-border bg-background px-3 py-1.5 text-sm" />
              </ConfigField>
            </div>
          </div>
        )}
      </div>

      {/* Idle — Getting Started */}
      {state === "idle" && pages.length === 0 && (
        <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
          <h3 className="mb-4 font-semibold">How it works</h3>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="flex gap-3">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary font-bold text-sm">1</div>
              <div><p className="text-sm font-medium">Enter your URL</p><p className="text-xs text-muted-foreground mt-0.5">Paste any website address above</p></div>
            </div>
            <div className="flex gap-3">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary font-bold text-sm">2</div>
              <div><p className="text-sm font-medium">We crawl &amp; analyse</p><p className="text-xs text-muted-foreground mt-0.5">Pages, links, metadata, issues</p></div>
            </div>
            <div className="flex gap-3">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary font-bold text-sm">3</div>
              <div><p className="text-sm font-medium">Get your report</p><p className="text-xs text-muted-foreground mt-0.5">Score, issues and export options</p></div>
            </div>
          </div>
          <div className="mt-5 rounded-xl bg-muted/40 p-4">
            <p className="text-xs font-semibold text-muted-foreground mb-2">What we check</p>
            <div className="flex flex-wrap gap-2">
              {["Title tags", "Meta descriptions", "H1 headings", "Canonical URLs", "Open Graph", "Broken links", "Redirects", "Indexability", "Structured data", "Image alt text", "HTTPS", "Response time"].map((item) => (
                <span key={item} className="inline-flex items-center rounded-md bg-background border border-border px-2 py-1 text-xs">{item}</span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Crawl Progress */}
      {state === "crawling" && (
        <div className="rounded-2xl border border-primary/30 bg-primary/5 p-5 sm:p-6">
          <div className="flex items-center gap-3 mb-3">
            <div className="size-3 animate-pulse rounded-full bg-primary" />
            <span className="text-sm font-semibold">Crawling in progress…</span>
          </div>
          <div className="mb-3 h-2 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-primary transition-all duration-300" style={{ width: `${config.maxPages > 0 ? Math.min((progress.crawled / config.maxPages) * 100, 100) : 0}%` }} />
          </div>
          <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
            <Stat label="Discovered" value={progress.discovered} />
            <Stat label="Crawled" value={progress.crawled} />
            <Stat label="In queue" value={progress.remaining} />
            <Stat label="Errors" value={errors.length} />
          </div>
          {progress.currentUrl && (
            <p className="mt-3 truncate text-xs text-muted-foreground">Fetching: {progress.currentUrl}</p>
          )}
        </div>
      )}

      {/* Error State */}
      {state === "error" && errors.length > 0 && pages.length === 0 && (
        <div className="rounded-2xl border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30 p-5">
          <h3 className="flex items-center gap-2 font-semibold text-red-700 dark:text-red-400"><AlertTriangle size={18} /> Crawl failed</h3>
          <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors[0].message}</p>
        </div>
      )}

      {/* Results */}
      {(state === "complete" || pages.length > 0) && (
        <>
          {/* SEO Score Hero */}
          {seoScore && state === "complete" && (
            <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
              <div className="flex flex-col items-center gap-4 sm:flex-row sm:gap-6">
                <div className="relative flex size-28 shrink-0 items-center justify-center">
                  <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90">
                    <circle cx="50" cy="50" r="42" fill="none" stroke="currentColor" strokeWidth="8" className="text-muted/30" />
                    <circle cx="50" cy="50" r="42" fill="none" strokeWidth="8" strokeLinecap="round" strokeDasharray={`${seoScore.score * 2.639} 263.9`} className={seoScore.ring} />
                  </svg>
                  <div className="text-center">
                    <span className={`text-3xl font-bold ${seoScore.color}`}>{seoScore.score}</span>
                    <span className="block text-[10px] font-semibold text-muted-foreground">/ 100</span>
                  </div>
                </div>
                <div className="text-center sm:text-left">
                  <h3 className="text-lg font-bold">SEO Health Score: <span className={seoScore.color}>{seoScore.grade}</span></h3>
                  <p className="mt-1 text-sm text-muted-foreground max-w-md">
                    {seoScore.score >= 90 ? "Excellent! Your site follows most SEO best practices." :
                     seoScore.score >= 70 ? "Good foundation with room for improvement. Review the issues below." :
                     seoScore.score >= 50 ? "Several important SEO issues need attention." :
                     "Critical SEO issues found. Address them to improve search visibility."}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-3 text-xs font-medium">
                    {issueCounts.critical > 0 && <span className="text-red-600 dark:text-red-400">{issueCounts.critical} critical</span>}
                    {issueCounts.high > 0 && <span className="text-orange-600 dark:text-orange-400">{issueCounts.high} high</span>}
                    {issueCounts.warning > 0 && <span className="text-amber-600 dark:text-amber-400">{issueCounts.warning} warnings</span>}
                    {issueCounts.info > 0 && <span className="text-blue-600 dark:text-blue-400">{issueCounts.info} info</span>}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Tab Bar */}
          <div className="flex flex-wrap gap-1 rounded-xl border border-border bg-muted/40 p-1">
            {([
              ["overview", "Overview", BarChart3],
              ["pages", "Pages", FileText],
              ["issues", "Issues", AlertTriangle],
              ["links", "Links", Link2],
              ["export", "Export", Download],
            ] as [Tab, string, typeof BarChart3][]).map(([t, label, Icon]) => {
              const badge = t === "issues" ? allIssues.length :
                t === "pages" ? pages.length :
                t === "links" ? brokenLinks.internal.length + brokenLinks.external.length :
                0;
              const badgeColor = t === "issues" ? "bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-300" :
                t === "links" && badge > 0 ? "bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-300" :
                "bg-muted text-muted-foreground";
              return (
                <button key={t} onClick={() => setTab(t)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    tab === t ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                  }`}>
                  <Icon size={15} /> {label}
                  {badge > 0 && (
                    <span className={`ml-1 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${badgeColor}`}>{badge}</span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Tab Content */}
          <div className="min-h-[300px]">
            {tab === "overview" && <OverviewTab pages={pages} summary={summary} issueCounts={issueCounts} brokenLinks={brokenLinks} robotsInfo={robotsInfo} sitemapInfo={sitemapInfo} errors={errors} />}
            {tab === "pages" && <PagesTab pages={filteredPages} search={pageSearch} onSearch={setPageSearch} copyText={copyText} copied={copied} />}
            {tab === "issues" && <IssuesTab issues={filteredIssues} issueFilter={issueFilter} setIssueFilter={setIssueFilter} categoryFilter={categoryFilter} setCategoryFilter={setCategoryFilter} issueCounts={issueCounts} expandedIssue={expandedIssue} setExpandedIssue={setExpandedIssue} allIssues={allIssues} />}
            {tab === "links" && <LinksTab brokenLinks={brokenLinks} externalLinks={externalLinks} pages={pages} />}
            {tab === "export" && <ExportTab pages={pages} allIssues={allIssues} exportCSV={exportCSV} exportJSON={exportJSON} exportIssuesCSV={exportIssuesCSV} />}
          </div>
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Overview Tab                                                       */
/* ------------------------------------------------------------------ */

function OverviewTab({ pages, summary, issueCounts, brokenLinks, robotsInfo, sitemapInfo, errors }: {
  pages: PageData[];
  summary: CrawlSummary | null;
  issueCounts: Record<IssueSeverity, number>;
  brokenLinks: { internal: { source: string; url: string }[]; external: ExternalLinkCheck[] };
  robotsInfo: { found: boolean; disallowed: string[]; sitemaps: string[] } | null;
  sitemapInfo: { found: boolean; urlCount: number } | null;
  errors: { url: string; message: string }[];
}) {
  const s = summary;
  const crawled = s?.totalPagesCrawled ?? pages.length;
  const status2xx = pages.filter((p) => p.statusCode >= 200 && p.statusCode < 300).length;
  const status3xx = pages.filter((p) => p.statusCode >= 300 && p.statusCode < 400).length;
  const status4xx = pages.filter((p) => p.statusCode >= 400 && p.statusCode < 500).length;
  const status5xx = pages.filter((p) => p.statusCode >= 500).length;

  return (
    <div className="space-y-5">
      {/* Summary cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <SummaryCard label="Pages Crawled" value={crawled} icon={FileText} color="text-blue-500" />
        <SummaryCard label="Total Issues" value={issueCounts.critical + issueCounts.high + issueCounts.warning + issueCounts.info} icon={AlertTriangle} color="text-amber-500" />
        <SummaryCard label="Broken Links" value={brokenLinks.internal.length + brokenLinks.external.length} icon={Link2} color="text-red-500" />
        <SummaryCard label="Avg Response" value={s ? `${s.avgResponseTimeMs}ms` : "—"} icon={BarChart3} color="text-emerald-500" />
      </div>

      {/* Issue severity breakdown */}
      <div className="rounded-2xl border border-border bg-card p-5">
        <h3 className="mb-4 font-semibold">Issue Breakdown</h3>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {(["critical", "high", "warning", "info"] as IssueSeverity[]).map((sev) => {
            const Icon = SEVERITY_ICON[sev];
            return (
              <div key={sev} className={`rounded-xl ${SEVERITY_BG[sev]} p-3`}>
                <div className={`flex items-center gap-2 text-sm font-medium ${SEVERITY_COLORS[sev]}`}>
                  <Icon size={15} /> {sev.charAt(0).toUpperCase() + sev.slice(1)}
                </div>
                <p className="mt-1 text-2xl font-bold">{issueCounts[sev]}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* HTTP Status & Crawl Info */}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-border bg-card p-5">
          <h3 className="mb-3 font-semibold">HTTP Status Distribution</h3>
          <div className="space-y-2">
            <StatusBar label="2xx Success" count={status2xx} total={crawled} color="bg-emerald-500" />
            <StatusBar label="3xx Redirect" count={status3xx} total={crawled} color="bg-amber-500" />
            <StatusBar label="4xx Client Error" count={status4xx} total={crawled} color="bg-red-500" />
            <StatusBar label="5xx Server Error" count={status5xx} total={crawled} color="bg-red-700" />
          </div>
        </div>
        <div className="rounded-2xl border border-border bg-card p-5">
          <h3 className="mb-3 font-semibold">Crawl Details</h3>
          <dl className="space-y-2 text-sm">
            <DetailRow label="Duration" value={s ? formatDuration(s.crawlDurationMs) : "—"} />
            <DetailRow label="Pages discovered" value={String(s?.totalPagesDiscovered ?? "—")} />
            <DetailRow label="Indexable pages" value={String(s?.indexablePages ?? pages.filter((p) => p.indexable).length)} />
            <DetailRow label="Non-indexable" value={String(s?.nonIndexablePages ?? pages.filter((p) => !p.indexable).length)} />
            <DetailRow label="robots.txt" value={robotsInfo ? (robotsInfo.found ? "Found" : "Not found") : "—"} />
            <DetailRow label="Sitemap URLs" value={sitemapInfo ? String(sitemapInfo.urlCount) : "—"} />
            {errors.length > 0 && <DetailRow label="Errors" value={String(errors.length)} />}
          </dl>
        </div>
      </div>

      {/* Common Issues Quick View */}
      {pages.length > 0 && (
        <div className="rounded-2xl border border-border bg-card p-5">
          <h3 className="mb-3 font-semibold">SEO Health Summary</h3>
          <div className="grid gap-2 text-sm sm:grid-cols-2 lg:grid-cols-3">
            <HealthCheck label="Pages with title" pass={pages.filter((p) => p.title && p.statusCode === 200).length} total={pages.filter((p) => p.statusCode === 200).length} />
            <HealthCheck label="Pages with meta description" pass={pages.filter((p) => p.metaDescription && p.statusCode === 200).length} total={pages.filter((p) => p.statusCode === 200).length} />
            <HealthCheck label="Pages with H1" pass={pages.filter((p) => p.h1.length > 0 && p.statusCode === 200).length} total={pages.filter((p) => p.statusCode === 200).length} />
            <HealthCheck label="Pages with canonical" pass={pages.filter((p) => p.canonical && p.statusCode === 200).length} total={pages.filter((p) => p.statusCode === 200).length} />
            <HealthCheck label="Indexable pages" pass={pages.filter((p) => p.indexable).length} total={pages.length} />
            <HealthCheck label="Images with alt text" pass={pages.flatMap((p) => p.images).filter((i) => i.hasAlt).length} total={pages.flatMap((p) => p.images).length} />
          </div>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Pages Tab                                                          */
/* ------------------------------------------------------------------ */

function PagesTab({ pages, search, onSearch, copyText, copied }: {
  pages: PageData[];
  search: string;
  onSearch: (q: string) => void;
  copyText: (t: string, id: string) => void;
  copied: string | null;
}) {
  const [expanded, setExpanded] = useState<string | null>(null);

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <input type="search" value={search} onChange={(e) => onSearch(e.target.value)}
          placeholder="Filter by URL, title, or status code…"
          className="w-full rounded-xl border border-border bg-background py-2 pl-9 pr-3 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" />
      </div>
      <p className="text-xs text-muted-foreground">{pages.length} page{pages.length !== 1 ? "s" : ""}</p>

      <div className="overflow-x-auto rounded-xl border border-border">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/50 text-left text-xs font-medium text-muted-foreground">
              <th className="px-3 py-2.5 w-8"></th>
              <th className="px-3 py-2.5">URL</th>
              <th className="px-3 py-2.5 w-16 text-center">Status</th>
              <th className="px-3 py-2.5 hidden lg:table-cell">Title</th>
              <th className="px-3 py-2.5 w-20 text-center hidden sm:table-cell">Issues</th>
              <th className="px-3 py-2.5 w-20 text-center hidden md:table-cell">Time</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {pages.slice(0, 200).map((page) => (
              <PageRow key={page.url} page={page} expanded={expanded === page.url} onToggle={() => setExpanded(expanded === page.url ? null : page.url)} copyText={copyText} copied={copied} />
            ))}
          </tbody>
        </table>
        {pages.length === 0 && <p className="p-6 text-center text-sm text-muted-foreground">No pages to display.</p>}
      </div>
    </div>
  );
}

function PageRow({ page, expanded, onToggle, copyText, copied }: {
  page: PageData; expanded: boolean; onToggle: () => void;
  copyText: (t: string, id: string) => void; copied: string | null;
}) {
  const statusColor = page.statusCode >= 400 ? "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300" :
    page.statusCode >= 300 ? "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300" :
    "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300";

  return (
    <>
      <tr className="cursor-pointer hover:bg-muted/30 transition-colors" onClick={onToggle}>
        <td className="px-3 py-2.5"><ChevronRight size={14} className={`transition-transform ${expanded ? "rotate-90" : ""}`} /></td>
        <td className="px-3 py-2.5 max-w-xs truncate font-mono text-xs">{page.url.replace(/^https?:\/\//, "")}</td>
        <td className="px-3 py-2.5 text-center"><span className={`inline-block rounded-md px-2 py-0.5 text-xs font-bold ${statusColor}`}>{page.statusCode}</span></td>
        <td className="px-3 py-2.5 max-w-xs truncate text-muted-foreground hidden lg:table-cell">{page.title || "—"}</td>
        <td className="px-3 py-2.5 text-center hidden sm:table-cell">{page.issues.length > 0 ? <span className="text-amber-600 dark:text-amber-400 font-medium">{page.issues.length}</span> : <span className="text-emerald-600">✓</span>}</td>
        <td className="px-3 py-2.5 text-center text-muted-foreground hidden md:table-cell">{Math.round(page.responseTimeMs)}ms</td>
      </tr>
      {expanded && (
        <tr>
          <td colSpan={6} className="bg-muted/20 px-4 py-4">
            <div className="grid gap-3 text-xs sm:grid-cols-2 lg:grid-cols-3">
              <PageDetail label="Final URL" value={page.finalUrl} copyText={copyText} copied={copied} copyId={`url-${page.url}`} />
              <PageDetail label="Title" value={page.title || "Missing"} warn={!page.title} />
              <PageDetail label="Title length" value={`${page.titleLength} characters`} />
              <PageDetail label="Meta description" value={page.metaDescription ? `${page.metaDescriptionLength} chars` : "Missing"} warn={!page.metaDescription} />
              <PageDetail label="H1" value={page.h1.length > 0 ? page.h1.join(" | ") : "Missing"} warn={page.h1.length === 0} />
              <PageDetail label="Canonical" value={page.canonical || "Not set"} warn={!page.canonical} />
              <PageDetail label="Indexable" value={page.indexable ? "Yes" : `No — ${page.indexabilityReason}`} warn={!page.indexable} />
              <PageDetail label="Language" value={page.language || "Not set"} />
              <PageDetail label="Internal links" value={String(page.internalLinks.length)} />
              <PageDetail label="External links" value={String(page.externalLinks.length)} />
              <PageDetail label="Images" value={`${page.images.length} (${page.images.filter((i) => !i.hasAlt).length} missing alt)`} />
              <PageDetail label="Word count" value={String(page.wordCount)} />
              <PageDetail label="Open Graph" value={page.ogTitle ? "Present" : "Missing"} />
              <PageDetail label="Structured data" value={page.structuredData.length > 0 ? page.structuredData.map((s) => s.type).join(", ") : "None"} />
              <PageDetail label="Depth" value={String(page.depth)} />
              <PageDetail label="Response size" value={formatBytes(page.responseSizeBytes)} />
              {page.redirectChain.length > 0 && (
                <div className="sm:col-span-2 lg:col-span-3">
                  <span className="font-medium text-muted-foreground">Redirect chain: </span>
                  <span className="text-amber-600 dark:text-amber-400">{page.redirectChain.map((r) => `${r.statusCode}`).join(" → ")} → {page.statusCode}</span>
                </div>
              )}
            </div>
            {page.issues.length > 0 && (
              <div className="mt-3 border-t border-border pt-3">
                <p className="mb-2 text-xs font-semibold text-muted-foreground">Issues on this page:</p>
                <div className="space-y-1">
                  {page.issues.map((issue, i) => {
                    const Icon = SEVERITY_ICON[issue.severity];
                    return (
                      <div key={i} className="flex items-start gap-2 text-xs">
                        <Icon size={13} className={`mt-0.5 shrink-0 ${SEVERITY_COLORS[issue.severity]}`} />
                        <span><strong>{issue.title}</strong> — {issue.description}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </td>
        </tr>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/*  Issues Tab                                                         */
/* ------------------------------------------------------------------ */

function IssuesTab({ issues, issueFilter, setIssueFilter, categoryFilter, setCategoryFilter, issueCounts, expandedIssue, setExpandedIssue, allIssues }: {
  issues: (PageIssue & { pageUrl: string })[];
  issueFilter: IssueSeverity | "all";
  setIssueFilter: (f: IssueSeverity | "all") => void;
  categoryFilter: IssueCategory | "all";
  setCategoryFilter: (f: IssueCategory | "all") => void;
  issueCounts: Record<IssueSeverity, number>;
  expandedIssue: string | null;
  setExpandedIssue: (id: string | null) => void;
  allIssues: (PageIssue & { pageUrl: string })[];
}) {
  const groupedByType = useMemo(() => {
    const map = new Map<string, { issue: PageIssue; urls: string[] }>();
    for (const issue of issues) {
      const key = `${issue.id}-${issue.severity}`;
      const existing = map.get(key);
      if (existing) {
        existing.urls.push(issue.pageUrl);
      } else {
        map.set(key, { issue, urls: [issue.pageUrl] });
      }
    }
    return [...map.values()].sort((a, b) => SEVERITY_ORDER[a.issue.severity] - SEVERITY_ORDER[b.issue.severity]);
  }, [issues]);

  const categories = useMemo(() => {
    const cats = new Set<IssueCategory>();
    for (const i of allIssues) cats.add(i.category);
    return [...cats];
  }, [allIssues]);

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><Filter size={13} /> Severity:</div>
        {(["all", "critical", "high", "warning", "info"] as (IssueSeverity | "all")[]).map((sev) => (
          <button key={sev} onClick={() => setIssueFilter(sev)}
            className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
              issueFilter === sev ? "bg-primary text-primary-foreground" : "bg-muted/50 hover:bg-muted"
            }`}>
            {sev === "all" ? "All" : sev.charAt(0).toUpperCase() + sev.slice(1)}
            {sev !== "all" && <span className="ml-1 opacity-70">({issueCounts[sev]})</span>}
          </button>
        ))}
      </div>
      {categories.length > 1 && (
        <div className="flex flex-wrap gap-2">
          <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">Category:</div>
          <button onClick={() => setCategoryFilter("all")}
            className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${categoryFilter === "all" ? "bg-primary text-primary-foreground" : "bg-muted/50 hover:bg-muted"}`}>All</button>
          {categories.map((cat) => (
            <button key={cat} onClick={() => setCategoryFilter(cat)}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${categoryFilter === cat ? "bg-primary text-primary-foreground" : "bg-muted/50 hover:bg-muted"}`}>
              {CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>
      )}

      <p className="text-xs text-muted-foreground">{groupedByType.length} issue type{groupedByType.length !== 1 ? "s" : ""} across {issues.length} occurrence{issues.length !== 1 ? "s" : ""}</p>

      {/* Issue List */}
      <div className="space-y-2">
        {groupedByType.map(({ issue, urls }) => {
          const Icon = SEVERITY_ICON[issue.severity];
          const key = `${issue.id}-${issue.severity}`;
          const isExpanded = expandedIssue === key;
          return (
            <div key={key} className="rounded-xl border border-border bg-card overflow-hidden">
              <button onClick={() => setExpandedIssue(isExpanded ? null : key)}
                className="flex w-full items-start gap-3 p-4 text-left hover:bg-muted/30 transition-colors">
                <Icon size={18} className={`mt-0.5 shrink-0 ${SEVERITY_COLORS[issue.severity]}`} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h4 className="font-semibold text-sm">{issue.title}</h4>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${SEVERITY_BG[issue.severity]} ${SEVERITY_COLORS[issue.severity]}`}>{issue.severity}</span>
                    <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium">{CATEGORY_LABELS[issue.category]}</span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">{issue.description}</p>
                  <p className="mt-1 text-xs font-medium text-primary">{urls.length} affected page{urls.length !== 1 ? "s" : ""}</p>
                </div>
                <ChevronDown size={16} className={`shrink-0 mt-1 transition-transform ${isExpanded ? "rotate-180" : ""}`} />
              </button>
              {isExpanded && (
                <div className="border-t border-border bg-muted/20 px-4 py-3 space-y-3">
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground mb-1">Why it matters</p>
                    <p className="text-xs">{issue.description}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground mb-1">Recommendation</p>
                    <p className="text-xs">{issue.recommendation}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground mb-1">Affected pages ({urls.length})</p>
                    <ul className="max-h-40 overflow-y-auto space-y-1">
                      {urls.map((u) => (
                        <li key={u} className="flex items-center gap-1 text-xs font-mono text-muted-foreground">
                          <ArrowRight size={10} className="shrink-0" />
                          <span className="truncate">{u}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </div>
          );
        })}
        {groupedByType.length === 0 && (
          <div className="rounded-xl border border-border bg-card p-8 text-center">
            <CheckCircle2 size={32} className="mx-auto text-emerald-500 mb-2" />
            <p className="font-semibold">No issues found</p>
            <p className="text-xs text-muted-foreground mt-1">All checks passed for the current filter.</p>
          </div>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Links Tab                                                          */
/* ------------------------------------------------------------------ */

function LinksTab({ brokenLinks, externalLinks, pages }: {
  brokenLinks: { internal: { source: string; url: string; anchor?: string; status?: number }[]; external: ExternalLinkCheck[] };
  externalLinks: ExternalLinkCheck[];
  pages: PageData[];
}) {
  const [linkTab, setLinkTab] = useState<"broken-internal" | "broken-external" | "all-external">("broken-internal");

  const internalLinkStats = useMemo(() => {
    const incoming = new Map<string, number>();
    for (const page of pages) {
      for (const link of page.internalLinks) {
        incoming.set(link.url, (incoming.get(link.url) || 0) + 1);
      }
    }
    return { incoming, orphans: pages.filter((p) => p.statusCode === 200 && !incoming.has(p.url) && p.discoveredFrom === "sitemap").length };
  }, [pages]);

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <SummaryCard label="Broken Internal" value={brokenLinks.internal.length} icon={XCircle} color="text-red-500" />
        <SummaryCard label="Broken External" value={brokenLinks.external.length} icon={ExternalLink} color="text-orange-500" />
        <SummaryCard label="Sitemap-only pages" value={internalLinkStats.orphans} icon={Shield} color="text-amber-500" />
      </div>

      <div className="flex gap-1 rounded-lg bg-muted/40 p-1">
        {([["broken-internal", "Broken Internal"], ["broken-external", "Broken External"], ["all-external", "All External"]] as [typeof linkTab, string][]).map(([t, label]) => (
          <button key={t} onClick={() => setLinkTab(t)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${linkTab === t ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>{label}</button>
        ))}
      </div>

      {linkTab === "broken-internal" && (
        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full text-xs">
            <thead><tr className="border-b bg-muted/50 text-left font-medium text-muted-foreground"><th className="px-3 py-2">Source Page</th><th className="px-3 py-2">Broken URL</th><th className="px-3 py-2 w-16 text-center">Status</th></tr></thead>
            <tbody className="divide-y divide-border">
              {brokenLinks.internal.map((link, i) => (
                <tr key={i}><td className="px-3 py-2 max-w-xs truncate font-mono">{link.source}</td><td className="px-3 py-2 max-w-xs truncate font-mono text-red-600 dark:text-red-400">{link.url}</td><td className="px-3 py-2 text-center font-bold text-red-600">{link.status || "?"}</td></tr>
              ))}
            </tbody>
          </table>
          {brokenLinks.internal.length === 0 && <p className="p-6 text-center text-sm text-muted-foreground">No broken internal links found.</p>}
        </div>
      )}

      {linkTab === "broken-external" && (
        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full text-xs">
            <thead><tr className="border-b bg-muted/50 text-left font-medium text-muted-foreground"><th className="px-3 py-2">External URL</th><th className="px-3 py-2 w-16 text-center">Status</th><th className="px-3 py-2">Found On</th></tr></thead>
            <tbody className="divide-y divide-border">
              {brokenLinks.external.map((link, i) => (
                <tr key={i}><td className="px-3 py-2 max-w-xs truncate font-mono text-red-600 dark:text-red-400">{link.url}</td><td className="px-3 py-2 text-center font-bold text-red-600">{link.statusCode || "Err"}</td><td className="px-3 py-2 max-w-xs truncate text-muted-foreground">{link.foundOnPages.length} page{link.foundOnPages.length !== 1 ? "s" : ""}</td></tr>
              ))}
            </tbody>
          </table>
          {brokenLinks.external.length === 0 && <p className="p-6 text-center text-sm text-muted-foreground">No broken external links found.</p>}
        </div>
      )}

      {linkTab === "all-external" && (
        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full text-xs">
            <thead><tr className="border-b bg-muted/50 text-left font-medium text-muted-foreground"><th className="px-3 py-2">URL</th><th className="px-3 py-2 w-16 text-center">Status</th><th className="px-3 py-2 w-16 text-center">OK?</th></tr></thead>
            <tbody className="divide-y divide-border">
              {externalLinks.slice(0, 200).map((link, i) => (
                <tr key={i}><td className="px-3 py-2 max-w-xs truncate font-mono">{link.url}</td><td className="px-3 py-2 text-center">{link.statusCode || "—"}</td><td className="px-3 py-2 text-center">{link.isBroken ? <XCircle size={14} className="inline text-red-500" /> : <CheckCircle2 size={14} className="inline text-emerald-500" />}</td></tr>
              ))}
            </tbody>
          </table>
          {externalLinks.length === 0 && <p className="p-6 text-center text-sm text-muted-foreground">No external links checked yet.</p>}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Export Tab                                                         */
/* ------------------------------------------------------------------ */

function ExportTab({ pages, allIssues, exportCSV, exportJSON, exportIssuesCSV }: {
  pages: PageData[];
  allIssues: (PageIssue & { pageUrl: string })[];
  exportCSV: () => void;
  exportJSON: () => void;
  exportIssuesCSV: () => void;
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <ExportCard title="Pages Report (CSV)" description={`Export all ${pages.length} crawled pages with URL, status, title, description, H1, canonical and issue count.`} icon={FileText} onClick={exportCSV} disabled={pages.length === 0} />
      <ExportCard title="Full Audit (JSON)" description="Complete audit data including page analysis, issues, and broken links in machine-readable format." icon={Braces} onClick={exportJSON} disabled={pages.length === 0} />
      <ExportCard title="Issues Report (CSV)" description={`Export all ${allIssues.length} issues with severity, category, description, recommendation and affected URL.`} icon={AlertTriangle} onClick={exportIssuesCSV} disabled={allIssues.length === 0} />
    </div>
  );
}

function Braces(props: { size: number; className?: string }) {
  return <span className={props.className} style={{ fontSize: props.size, fontWeight: 700 }}>{"{}"}</span>;
}

/* ------------------------------------------------------------------ */
/*  Shared UI Components                                               */
/* ------------------------------------------------------------------ */

function ConfigField({ label, help, children }: { label: string; help?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="mb-1 block text-xs font-medium">{label} {help && <span className="text-muted-foreground">({help})</span>}</label>
      {children}
    </div>
  );
}

function ConfigToggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center gap-2 cursor-pointer">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)}
        className="size-4 rounded border-border accent-primary" />
      <span className="text-xs font-medium">{label}</span>
    </label>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-lg font-bold">{value}</p>
    </div>
  );
}

function SummaryCard({ label, value, icon: Icon, color }: { label: string; value: string | number; icon: typeof FileText; color: string }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4 flex items-center gap-3">
      <div className={`flex size-10 items-center justify-center rounded-xl bg-muted/50 ${color}`}><Icon size={20} /></div>
      <div><p className="text-xs text-muted-foreground">{label}</p><p className="text-xl font-bold">{value}</p></div>
    </div>
  );
}

function StatusBar({ label, count, total, color }: { label: string; count: number; total: number; color: string }) {
  const pct = total > 0 ? (count / total) * 100 : 0;
  return (
    <div className="flex items-center gap-3 text-xs">
      <span className="w-28 shrink-0 text-muted-foreground">{label}</span>
      <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden"><div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} /></div>
      <span className="w-8 text-right font-medium">{count}</span>
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium text-right">{value}</dd>
    </div>
  );
}

function HealthCheck({ label, pass, total }: { label: string; pass: number; total: number }) {
  const pct = total > 0 ? Math.round((pass / total) * 100) : 0;
  const good = pct >= 90;
  const ok = pct >= 60;
  return (
    <div className="flex items-center gap-2 rounded-lg border border-border p-2.5">
      {good ? <CheckCircle2 size={15} className="shrink-0 text-emerald-500" /> :
       ok ? <AlertCircle size={15} className="shrink-0 text-amber-500" /> :
       <XCircle size={15} className="shrink-0 text-red-500" />}
      <span className="flex-1 truncate">{label}</span>
      <span className="text-xs font-bold">{pass}/{total}</span>
    </div>
  );
}

function PageDetail({ label, value, warn, copyText, copied, copyId }: {
  label: string; value: string; warn?: boolean;
  copyText?: (t: string, id: string) => void; copied?: string | null; copyId?: string;
}) {
  return (
    <div className="flex items-start gap-1">
      <span className="text-muted-foreground shrink-0 w-28">{label}:</span>
      <span className={`flex-1 truncate ${warn ? "text-amber-600 dark:text-amber-400" : ""}`}>{value}</span>
      {copyText && copyId && (
        <button onClick={(e) => { e.stopPropagation(); copyText(value, copyId); }} className="shrink-0 p-0.5 hover:text-primary" title="Copy">
          {copied === copyId ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
        </button>
      )}
    </div>
  );
}

function ExportCard({ title, description, icon: Icon, onClick, disabled }: {
  title: string; description: string; icon: typeof FileText | typeof Braces | typeof AlertTriangle;
  onClick: () => void; disabled: boolean;
}) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5 flex flex-col">
      <div className="flex items-center gap-2 mb-2">
        <Icon size={18} className="text-primary" />
        <h4 className="font-semibold text-sm">{title}</h4>
      </div>
      <p className="text-xs text-muted-foreground flex-1">{description}</p>
      <button onClick={onClick} disabled={disabled}
        className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
        <Download size={15} /> Download
      </button>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Utilities                                                          */
/* ------------------------------------------------------------------ */

function clamp(n: number, min: number, max: number): number {
  return Math.min(Math.max(n, min), max);
}

function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  const s = Math.round(ms / 1000);
  if (s < 60) return `${s}s`;
  return `${Math.floor(s / 60)}m ${s % 60}s`;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes}B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)}KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
}

function downloadFile(content: string, filename: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
