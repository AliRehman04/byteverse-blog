/* ------------------------------------------------------------------ */
/*  HTML analysis engine — parses raw HTML and extracts SEO signals     */
/* ------------------------------------------------------------------ */

import { Parser } from "htmlparser2";
import type {
  PageData,
  PageIssue,
  HeadingInfo,
  LinkInfo,
  ImageInfo,
  StructuredDataInfo,
  IssueSeverity,
  IssueCategory,
} from "./types";
import { resolveUrl, isSameOrigin, isResourceUrl } from "./url-utils";

interface ParseResult {
  title: string | null;
  metaDescription: string | null;
  metaRobots: string | null;
  canonical: string | null;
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
  headings: HeadingInfo[];
  links: { href: string; text: string; rel: string | null }[];
  images: ImageInfo[];
  jsonLdBlocks: string[];
  wordCount: number;
}

export function parseHtml(html: string, pageUrl: string): ParseResult {
  const result: ParseResult = {
    title: null,
    metaDescription: null,
    metaRobots: null,
    canonical: null,
    language: null,
    viewport: null,
    charset: null,
    ogTitle: null,
    ogDescription: null,
    ogImage: null,
    ogType: null,
    twitterCard: null,
    twitterTitle: null,
    twitterDescription: null,
    headings: [],
    links: [],
    images: [],
    jsonLdBlocks: [],
    wordCount: 0,
  };

  let inTitle = false;
  let titleText = "";
  let currentHeadingLevel = 0;
  let headingText = "";
  let inAnchor = false;
  let anchorText = "";
  let anchorHref = "";
  let anchorRel: string | null = null;
  let inJsonLd = false;
  let jsonLdText = "";
  let inBody = false;
  let bodyText = "";
  let inScript = false;
  let inStyle = false;

  const parser = new Parser(
    {
      onopentag(name, attribs) {
        const tag = name.toLowerCase();

        if (tag === "html" && attribs.lang) {
          result.language = attribs.lang;
        }

        if (tag === "body") inBody = true;

        if (tag === "title") {
          inTitle = true;
          titleText = "";
        }

        if (tag === "meta") {
          const nameAttr = (attribs.name || "").toLowerCase();
          const propAttr = (attribs.property || "").toLowerCase();
          const content = attribs.content || "";
          const httpEquiv = (attribs["http-equiv"] || "").toLowerCase();

          if (nameAttr === "description") result.metaDescription = content;
          if (nameAttr === "robots") result.metaRobots = content;
          if (nameAttr === "viewport") result.viewport = content;
          if (httpEquiv === "content-type" && content.includes("charset=")) {
            result.charset = content.split("charset=")[1]?.trim() || null;
          }
          if (attribs.charset) result.charset = attribs.charset;

          if (propAttr === "og:title") result.ogTitle = content;
          if (propAttr === "og:description") result.ogDescription = content;
          if (propAttr === "og:image") result.ogImage = content;
          if (propAttr === "og:type") result.ogType = content;
          if (nameAttr === "twitter:card") result.twitterCard = content;
          if (nameAttr === "twitter:title") result.twitterTitle = content;
          if (nameAttr === "twitter:description") result.twitterDescription = content;
          if (propAttr === "twitter:card") result.twitterCard = content;
          if (propAttr === "twitter:title") result.twitterTitle = content;
          if (propAttr === "twitter:description") result.twitterDescription = content;
        }

        if (tag === "link") {
          const rel = (attribs.rel || "").toLowerCase();
          if (rel === "canonical" && attribs.href) {
            result.canonical = resolveUrl(attribs.href, pageUrl) || attribs.href;
          }
        }

        if (/^h[1-6]$/.test(tag)) {
          currentHeadingLevel = Number(tag[1]);
          headingText = "";
        }

        if (tag === "a" && attribs.href) {
          inAnchor = true;
          anchorText = "";
          anchorHref = attribs.href;
          anchorRel = attribs.rel || null;
        }

        if (tag === "img") {
          const src = attribs.src || attribs["data-src"] || "";
          result.images.push({
            src: resolveUrl(src, pageUrl) || src,
            alt: attribs.alt ?? null,
            hasAlt: "alt" in attribs,
            width: attribs.width || null,
            height: attribs.height || null,
          });
        }

        if (tag === "script") {
          inScript = true;
          if ((attribs.type || "").toLowerCase() === "application/ld+json") {
            inJsonLd = true;
            jsonLdText = "";
          }
        }

        if (tag === "style") inStyle = true;
      },

      ontext(text) {
        if (inTitle) titleText += text;
        if (currentHeadingLevel > 0) headingText += text;
        if (inAnchor) anchorText += text;
        if (inJsonLd) jsonLdText += text;
        if (inBody && !inScript && !inStyle) bodyText += text + " ";
      },

      onclosetag(name) {
        const tag = name.toLowerCase();

        if (tag === "title") {
          inTitle = false;
          result.title = titleText.trim();
        }

        if (/^h[1-6]$/.test(tag) && currentHeadingLevel > 0) {
          result.headings.push({ level: currentHeadingLevel, text: headingText.trim() });
          currentHeadingLevel = 0;
        }

        if (tag === "a" && inAnchor) {
          inAnchor = false;
          if (anchorHref && !anchorHref.startsWith("javascript:") && !anchorHref.startsWith("mailto:") && !anchorHref.startsWith("tel:")) {
            result.links.push({ href: anchorHref, text: anchorText.trim(), rel: anchorRel });
          }
        }

        if (tag === "script") {
          if (inJsonLd) {
            result.jsonLdBlocks.push(jsonLdText.trim());
            inJsonLd = false;
          }
          inScript = false;
        }

        if (tag === "style") inStyle = false;
      },
    },
    { decodeEntities: true, lowerCaseTags: true, lowerCaseAttributeNames: true }
  );

  parser.write(html);
  parser.end();

  result.wordCount = bodyText
    .replace(/\s+/g, " ")
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 0).length;

  return result;
}

/* ------------------------------------------------------------------ */
/*  Build PageData from parse result + HTTP metadata                   */
/* ------------------------------------------------------------------ */

export function buildPageData(
  parsed: ParseResult,
  url: string,
  finalUrl: string,
  statusCode: number,
  contentType: string,
  responseTimeMs: number,
  responseSizeBytes: number,
  depth: number,
  discoveredFrom: string,
  xRobotsTag: string | null,
  redirectChain: { url: string; statusCode: number }[],
  baseOrigin: string,
  includeSubdomains: boolean,
): PageData {
  const h1 = parsed.headings.filter((h) => h.level === 1).map((h) => h.text);
  const h2 = parsed.headings.filter((h) => h.level === 2).map((h) => h.text);

  const internalLinks: LinkInfo[] = [];
  const externalLinks: LinkInfo[] = [];

  for (const link of parsed.links) {
    const resolved = resolveUrl(link.href, finalUrl);
    if (!resolved) continue;
    if (isResourceUrl(resolved)) continue;

    const isInternal = isSameOrigin(resolved, baseOrigin, includeSubdomains);
    const info: LinkInfo = {
      url: resolved,
      anchorText: link.text,
      rel: link.rel,
      isInternal,
    };
    if (isInternal) internalLinks.push(info);
    else externalLinks.push(info);
  }

  const structuredData = parseStructuredData(parsed.jsonLdBlocks);
  const { indexable, reason } = checkIndexability(parsed.metaRobots, xRobotsTag, statusCode, parsed.canonical, finalUrl);

  const page: PageData = {
    url,
    finalUrl,
    statusCode,
    contentType,
    responseTimeMs,
    responseSizeBytes,
    depth,
    discoveredFrom,
    title: parsed.title,
    titleLength: parsed.title?.length ?? 0,
    metaDescription: parsed.metaDescription,
    metaDescriptionLength: parsed.metaDescription?.length ?? 0,
    h1,
    h2,
    headings: parsed.headings,
    canonical: parsed.canonical,
    metaRobots: parsed.metaRobots,
    xRobotsTag,
    language: parsed.language,
    viewport: parsed.viewport,
    charset: parsed.charset,
    ogTitle: parsed.ogTitle,
    ogDescription: parsed.ogDescription,
    ogImage: parsed.ogImage,
    ogType: parsed.ogType,
    twitterCard: parsed.twitterCard,
    twitterTitle: parsed.twitterTitle,
    twitterDescription: parsed.twitterDescription,
    internalLinks,
    externalLinks,
    images: parsed.images,
    structuredData,
    indexable,
    indexabilityReason: reason,
    redirectChain,
    issues: [],
    wordCount: parsed.wordCount,
  };

  page.issues = detectIssues(page);
  return page;
}

/* ------------------------------------------------------------------ */
/*  Structured data extraction                                         */
/* ------------------------------------------------------------------ */

function parseStructuredData(jsonLdBlocks: string[]): StructuredDataInfo[] {
  return jsonLdBlocks.map((raw) => {
    try {
      const obj = JSON.parse(raw);
      const schemaType = obj["@type"] || (Array.isArray(obj["@graph"]) ? "Graph" : "Unknown");
      return { type: String(schemaType), format: "json-ld" as const, raw, isValid: true, errors: [] };
    } catch (e) {
      return { type: "Invalid", format: "json-ld" as const, raw, isValid: false, errors: [String(e)] };
    }
  });
}

/* ------------------------------------------------------------------ */
/*  Indexability check                                                  */
/* ------------------------------------------------------------------ */

function checkIndexability(
  metaRobots: string | null,
  xRobotsTag: string | null,
  statusCode: number,
  canonical: string | null,
  pageUrl: string,
): { indexable: boolean; reason: string | null } {
  if (statusCode >= 400) {
    return { indexable: false, reason: `HTTP ${statusCode} error` };
  }
  if (statusCode >= 300 && statusCode < 400) {
    return { indexable: false, reason: `Redirected (${statusCode})` };
  }

  const robots = (metaRobots || "").toLowerCase();
  if (robots.includes("noindex")) {
    return { indexable: false, reason: "Meta robots noindex" };
  }

  const xRobots = (xRobotsTag || "").toLowerCase();
  if (xRobots.includes("noindex")) {
    return { indexable: false, reason: "X-Robots-Tag noindex" };
  }

  if (canonical && canonical !== pageUrl) {
    try {
      const c = new URL(canonical);
      const p = new URL(pageUrl);
      if (c.pathname !== p.pathname || c.hostname !== p.hostname) {
        return { indexable: false, reason: "Canonical points to a different URL" };
      }
    } catch { /* ignore parse errors */ }
  }

  return { indexable: true, reason: null };
}

/* ------------------------------------------------------------------ */
/*  Issue detection                                                    */
/* ------------------------------------------------------------------ */

function issue(
  id: string,
  severity: IssueSeverity,
  category: IssueCategory,
  title: string,
  description: string,
  recommendation: string,
  affectedElement?: string,
): PageIssue {
  return { id, severity, category, title, description, recommendation, affectedElement };
}

function detectIssues(page: PageData): PageIssue[] {
  const issues: PageIssue[] = [];

  // Title checks
  if (!page.title || page.title.trim() === "") {
    issues.push(issue("missing-title", "critical", "title", "Missing page title", "This page has no title element.", "Add a unique, descriptive title element to the page's <head>."));
  } else {
    if (page.titleLength < 30) {
      issues.push(issue("short-title", "warning", "title", "Very short title", `Title is only ${page.titleLength} characters. Titles under 30 characters may not describe the page well enough.`, "Write a descriptive title between 30–60 characters that clearly conveys the page topic.", page.title));
    }
    if (page.titleLength > 70) {
      issues.push(issue("long-title", "warning", "title", "Long title", `Title is ${page.titleLength} characters. Search engines may truncate it.`, "Consider shortening the title to keep the main topic visible in search results.", page.title));
    }
  }

  // Meta description checks
  if (!page.metaDescription || page.metaDescription.trim() === "") {
    issues.push(issue("missing-description", "high", "meta-description", "Missing meta description", "No meta description was found.", "Add a meta description that accurately summarises the page content."));
  } else {
    if (page.metaDescriptionLength < 50) {
      issues.push(issue("short-description", "warning", "meta-description", "Short meta description", `Description is only ${page.metaDescriptionLength} characters.`, "Write a more detailed description to help search engines and users."));
    }
    if (page.metaDescriptionLength > 160) {
      issues.push(issue("long-description", "info", "meta-description", "Long meta description", `Description is ${page.metaDescriptionLength} characters.`, "Search engines may truncate longer descriptions. Keep the key information early."));
    }
  }

  // Heading checks
  if (page.h1.length === 0) {
    issues.push(issue("missing-h1", "high", "headings", "Missing H1 heading", "No H1 element was found on this page.", "Add a single H1 that describes the main topic of the page."));
  } else if (page.h1.length > 1) {
    issues.push(issue("multiple-h1", "warning", "headings", "Multiple H1 headings", `Found ${page.h1.length} H1 elements.`, "While not a penalty, using one H1 per page is a common best practice."));
  }

  const emptyHeadings = page.headings.filter((h) => h.text.trim() === "");
  if (emptyHeadings.length > 0) {
    issues.push(issue("empty-heading", "warning", "headings", "Empty heading elements", `Found ${emptyHeadings.length} heading(s) with no text.`, "Add descriptive text to headings or remove empty heading elements."));
  }

  // Image checks
  const imagesWithoutAlt = page.images.filter((img) => !img.hasAlt);
  if (imagesWithoutAlt.length > 0) {
    issues.push(issue("missing-alt", "high", "images", "Images missing alt attribute", `${imagesWithoutAlt.length} image(s) have no alt attribute.`, "Add alt text that describes the image content. Use an empty alt=\"\" only for decorative images."));
  }

  // Canonical checks
  if (!page.canonical) {
    issues.push(issue("missing-canonical", "warning", "canonical", "Missing canonical URL", "No canonical link element was found.", "Add a rel=\"canonical\" link to prevent duplicate-content issues."));
  } else {
    try {
      const canonicalUrl = new URL(page.canonical);
      const pageUrlObj = new URL(page.finalUrl);
      if (pageUrlObj.protocol === "https:" && canonicalUrl.protocol === "http:") {
        issues.push(issue("http-canonical", "high", "canonical", "Canonical URL uses HTTP", "The canonical URL points to an HTTP version while the page is served over HTTPS.", "Update the canonical URL to use HTTPS to avoid mixed signals for search engines."));
      }
    } catch { /* ignore parse errors */ }
  }

  // Internal nofollow links
  const nofollowInternal = page.internalLinks.filter((l) => l.rel && l.rel.toLowerCase().includes("nofollow"));
  if (nofollowInternal.length > 0) {
    issues.push(issue("nofollow-internal", "warning", "links", "Internal links with nofollow", `${nofollowInternal.length} internal link(s) have rel="nofollow", which prevents passing link equity within your site.`, "Remove nofollow from internal links unless you have a specific reason to restrict crawling."));
  }

  // Indexability warnings
  if (!page.indexable && page.indexabilityReason) {
    issues.push(issue("not-indexable", "info", "indexability", "Page may not be indexed", page.indexabilityReason, "If this page should appear in search results, review its indexability signals."));
  }

  // Viewport
  if (!page.viewport) {
    issues.push(issue("missing-viewport", "warning", "accessibility", "Missing viewport meta tag", "No viewport meta tag was found.", "Add <meta name=\"viewport\" content=\"width=device-width, initial-scale=1\"> for responsive design."));
  }

  // Language
  if (!page.language) {
    issues.push(issue("missing-lang", "warning", "accessibility", "Missing HTML lang attribute", "The <html> element has no lang attribute.", "Add a lang attribute to help assistive technologies identify the page language."));
  }

  // Open Graph
  if (!page.ogTitle && !page.ogDescription) {
    issues.push(issue("missing-og", "info", "other", "Missing Open Graph tags", "No og:title or og:description was found.", "Add Open Graph meta tags to control how this page appears when shared on social platforms."));
  }

  // HTTPS check
  try {
    if (new URL(page.finalUrl).protocol === "http:") {
      issues.push(issue("http-page", "high", "security", "Page served over HTTP", "This page is not served over HTTPS.", "Migrate to HTTPS to protect user data and improve search visibility."));
    }
  } catch { /* ignore */ }

  // Redirect chain
  if (page.redirectChain.length > 2) {
    issues.push(issue("redirect-chain", "warning", "redirects", "Redirect chain detected", `This URL passes through ${page.redirectChain.length} redirects before reaching the final page.`, "Reduce the redirect chain to a single redirect where possible."));
  }

  // Structured data errors
  for (const sd of page.structuredData) {
    if (!sd.isValid) {
      issues.push(issue("invalid-jsonld", "warning", "structured-data", "Invalid JSON-LD", "A JSON-LD block could not be parsed.", "Fix the JSON syntax in the structured data block."));
    }
  }

  // Slow response
  if (page.responseTimeMs > 3000) {
    issues.push(issue("slow-response", "warning", "performance", "Slow server response", `Response took ${Math.round(page.responseTimeMs)}ms.`, "Investigate server performance. Aim for a response time under 1 second."));
  }

  // Large page
  if (page.responseSizeBytes > 2 * 1024 * 1024) {
    issues.push(issue("large-page", "warning", "performance", "Large HTML document", `HTML is ${(page.responseSizeBytes / 1024).toFixed(0)}KB.`, "Review the page for unnecessary content or inline resources."));
  }

  // Low word count
  if (page.wordCount < 50 && page.statusCode === 200) {
    issues.push(issue("thin-content", "info", "other", "Low word count", `Page has approximately ${page.wordCount} words.`, "If this is a content page, consider adding more substantive text."));
  }

  return issues;
}

/* ------------------------------------------------------------------ */
/*  Cross-page duplicate detection (run after all pages are crawled)   */
/* ------------------------------------------------------------------ */

export function detectCrossPageIssues(pages: PageData[]): Map<string, PageIssue[]> {
  const extraIssues = new Map<string, PageIssue[]>();

  const titleMap = new Map<string, string[]>();
  const descMap = new Map<string, string[]>();

  for (const page of pages) {
    if (page.statusCode !== 200) continue;

    if (page.title) {
      const key = page.title.toLowerCase().trim();
      if (!titleMap.has(key)) titleMap.set(key, []);
      titleMap.get(key)!.push(page.url);
    }
    if (page.metaDescription) {
      const key = page.metaDescription.toLowerCase().trim();
      if (!descMap.has(key)) descMap.set(key, []);
      descMap.get(key)!.push(page.url);
    }
  }

  for (const [, urls] of titleMap) {
    if (urls.length <= 1) continue;
    for (const url of urls) {
      const list = extraIssues.get(url) || [];
      list.push(issue(
        "duplicate-title",
        "high",
        "title",
        "Duplicate title",
        `This title is shared with ${urls.length - 1} other page(s).`,
        "Give each page a unique title that describes its specific content.",
      ));
      extraIssues.set(url, list);
    }
  }

  for (const [, urls] of descMap) {
    if (urls.length <= 1) continue;
    for (const url of urls) {
      const list = extraIssues.get(url) || [];
      list.push(issue(
        "duplicate-description",
        "warning",
        "meta-description",
        "Duplicate meta description",
        `This description is shared with ${urls.length - 1} other page(s).`,
        "Write a unique description for each page.",
      ));
      extraIssues.set(url, list);
    }
  }

  return extraIssues;
}

/* ------------------------------------------------------------------ */
/*  Robots.txt parsing                                                 */
/* ------------------------------------------------------------------ */

export function parseRobotsTxt(raw: string): {
  rules: { userAgent: string; disallow: string[]; allow: string[] }[];
  sitemapUrls: string[];
} {
  const rules: { userAgent: string; disallow: string[]; allow: string[] }[] = [];
  const sitemapUrls: string[] = [];
  let current: { userAgent: string; disallow: string[]; allow: string[] } | null = null;

  for (const rawLine of raw.split(/\r?\n/)) {
    const line = rawLine.replace(/#.*$/, "").trim();
    if (!line) continue;

    const [directive, ...rest] = line.split(":");
    const value = rest.join(":").trim();
    const key = directive.toLowerCase().trim();

    if (key === "user-agent") {
      current = { userAgent: value, disallow: [], allow: [] };
      rules.push(current);
    } else if (key === "disallow" && current) {
      if (value) current.disallow.push(value);
    } else if (key === "allow" && current) {
      if (value) current.allow.push(value);
    } else if (key === "sitemap") {
      if (value) sitemapUrls.push(value);
    }
  }

  return { rules, sitemapUrls };
}

export function isDisallowedByRobots(
  url: string,
  rules: { userAgent: string; disallow: string[]; allow: string[] }[],
): boolean {
  try {
    const path = new URL(url).pathname;
    const applicable = rules.filter(
      (r) => r.userAgent === "*" || r.userAgent.toLowerCase().includes("byteverse"),
    );

    for (const rule of applicable) {
      for (const allow of rule.allow) {
        if (path.startsWith(allow)) return false;
      }
      for (const disallow of rule.disallow) {
        if (path.startsWith(disallow)) return true;
      }
    }
  } catch { /* ignore */ }
  return false;
}

/* ------------------------------------------------------------------ */
/*  Sitemap parsing                                                    */
/* ------------------------------------------------------------------ */

export function extractSitemapUrls(xml: string): { urls: string[]; errors: string[] } {
  const urls: string[] = [];
  const errors: string[] = [];

  for (const m of xml.matchAll(/<loc>\s*([\s\S]*?)\s*<\/loc>/gi)) {
    const raw = m[1]
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .trim();
    try {
      new URL(raw);
      urls.push(raw);
    } catch {
      errors.push(`Invalid URL in sitemap: ${raw.slice(0, 100)}`);
    }
  }

  if (urls.length === 0 && !xml.includes("<loc>")) {
    errors.push("No <loc> elements found — this may not be a valid XML sitemap.");
  }

  return { urls, errors };
}
