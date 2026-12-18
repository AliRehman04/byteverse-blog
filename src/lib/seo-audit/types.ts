/* ------------------------------------------------------------------ */
/*  SEO Audit & Crawler — shared type definitions                      */
/* ------------------------------------------------------------------ */

export interface CrawlConfig {
  maxPages: number;
  maxDepth: number;
  includeSubdomains: boolean;
  checkExternalLinks: boolean;
  crawlSitemap: boolean;
  respectRobotsTxt: boolean;
  requestDelayMs: number;
  excludePatterns: string[];
}

export const DEFAULT_CRAWL_CONFIG: CrawlConfig = {
  maxPages: 50,
  maxDepth: 5,
  includeSubdomains: false,
  checkExternalLinks: true,
  crawlSitemap: true,
  respectRobotsTxt: true,
  requestDelayMs: 300,
  excludePatterns: [],
};

export const MAX_PAGES_LIMIT = 100;
export const MAX_DEPTH_LIMIT = 10;
export const FETCH_TIMEOUT_MS = 15_000;
export const MAX_RESPONSE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_EXTERNAL_CHECKS = 200;
export const CRAWLER_USER_AGENT =
  "ByteVerse-SEO-Audit/1.0 (+https://www.byteverse.fyi/tools/website-seo-audit)";

/* ------------------------------------------------------------------ */
/*  Page analysis result                                               */
/* ------------------------------------------------------------------ */

export interface PageData {
  url: string;
  finalUrl: string;
  statusCode: number;
  contentType: string;
  responseTimeMs: number;
  responseSizeBytes: number;
  depth: number;
  discoveredFrom: string;

  title: string | null;
  titleLength: number;
  metaDescription: string | null;
  metaDescriptionLength: number;
  h1: string[];
  h2: string[];
  headings: HeadingInfo[];
  canonical: string | null;
  metaRobots: string | null;
  xRobotsTag: string | null;
  language: string | null;
  viewport: string | null;
  charset: string | null;

  ogTitle: string | null;
  ogDescription: string | null;
  ogImage: string | null;
  ogType: string | null;
  twitterCard: string | null;
  twitterTitle: string | null;
  twitterDescription: string | null;

  internalLinks: LinkInfo[];
  externalLinks: LinkInfo[];
  images: ImageInfo[];
  structuredData: StructuredDataInfo[];

  indexable: boolean;
  indexabilityReason: string | null;
  redirectChain: RedirectHop[];
  issues: PageIssue[];
  wordCount: number;
}

export interface HeadingInfo {
  level: number;
  text: string;
}

export interface LinkInfo {
  url: string;
  anchorText: string;
  rel: string | null;
  statusCode?: number;
  isInternal: boolean;
  isBroken?: boolean;
  redirectsTo?: string;
}

export interface ImageInfo {
  src: string;
  alt: string | null;
  hasAlt: boolean;
  width: string | null;
  height: string | null;
}

export interface StructuredDataInfo {
  type: string;
  format: "json-ld" | "microdata";
  raw: string;
  isValid: boolean;
  errors: string[];
}

export interface RedirectHop {
  url: string;
  statusCode: number;
}

/* ------------------------------------------------------------------ */
/*  Issues                                                             */
/* ------------------------------------------------------------------ */

export type IssueSeverity = "critical" | "high" | "warning" | "info" | "passed";

export type IssueCategory =
  | "title"
  | "meta-description"
  | "headings"
  | "images"
  | "links"
  | "redirects"
  | "indexability"
  | "canonical"
  | "structured-data"
  | "performance"
  | "security"
  | "accessibility"
  | "other";

export interface PageIssue {
  id: string;
  severity: IssueSeverity;
  category: IssueCategory;
  title: string;
  description: string;
  affectedElement?: string;
  recommendation: string;
}

/* ------------------------------------------------------------------ */
/*  Crawl events (SSE)                                                 */
/* ------------------------------------------------------------------ */

export type CrawlEventType =
  | "start"
  | "progress"
  | "page"
  | "robots"
  | "sitemap"
  | "external-link"
  | "error"
  | "complete";

export interface CrawlStartEvent {
  type: "start";
  startUrl: string;
  config: CrawlConfig;
}

export interface CrawlProgressEvent {
  type: "progress";
  pagesDiscovered: number;
  pagesCrawled: number;
  currentUrl: string;
  queueRemaining: number;
}

export interface CrawlPageEvent {
  type: "page";
  data: PageData;
}

export interface CrawlRobotsEvent {
  type: "robots";
  found: boolean;
  content: string | null;
  disallowedPaths: string[];
  sitemapUrls: string[];
}

export interface CrawlSitemapEvent {
  type: "sitemap";
  found: boolean;
  urls: string[];
  errors: string[];
}

export interface CrawlExternalLinkEvent {
  type: "external-link";
  data: ExternalLinkCheck;
}

export interface CrawlErrorEvent {
  type: "error";
  url: string;
  message: string;
}

export interface CrawlCompleteEvent {
  type: "complete";
  summary: CrawlSummary;
}

export type CrawlEvent =
  | CrawlStartEvent
  | CrawlProgressEvent
  | CrawlPageEvent
  | CrawlRobotsEvent
  | CrawlSitemapEvent
  | CrawlExternalLinkEvent
  | CrawlErrorEvent
  | CrawlCompleteEvent;

/* ------------------------------------------------------------------ */
/*  Summaries                                                          */
/* ------------------------------------------------------------------ */

export interface ExternalLinkCheck {
  url: string;
  statusCode: number;
  isBroken: boolean;
  redirectsTo?: string;
  error?: string;
  foundOnPages: string[];
}

export interface CrawlSummary {
  totalPagesDiscovered: number;
  totalPagesCrawled: number;
  errorPages: number;
  redirectedPages: number;
  statusCodes: Record<number, number>;
  avgResponseTimeMs: number;
  totalIssues: number;
  criticalIssues: number;
  highIssues: number;
  warnings: number;
  infos: number;
  passed: number;
  brokenInternalLinks: number;
  brokenExternalLinks: number;
  crawlDurationMs: number;
  pagesWithMissingTitle: number;
  pagesWithDuplicateTitle: number;
  pagesWithMissingDescription: number;
  pagesWithMissingH1: number;
  pagesWithMissingAlt: number;
  indexablePages: number;
  nonIndexablePages: number;
}

/* ------------------------------------------------------------------ */
/*  Robots.txt parsing                                                 */
/* ------------------------------------------------------------------ */

export interface RobotsTxtResult {
  found: boolean;
  content: string | null;
  rules: RobotsRule[];
  sitemapUrls: string[];
}

export interface RobotsRule {
  userAgent: string;
  disallow: string[];
  allow: string[];
  crawlDelay?: number;
}
