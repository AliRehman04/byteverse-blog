import { NextRequest } from "next/server";
import { validateUrl, validateRedirectTarget } from "@/lib/seo-audit/ssrf-guard";
import {
  normalizeUrl,
  isSameOrigin,
  getOrigin,
  isHtmlContentType,
  isXmlContentType,
  isResourceUrl,
  shouldExclude,
} from "@/lib/seo-audit/url-utils";
import {
  parseHtml,
  buildPageData,
  parseRobotsTxt,
  isDisallowedByRobots,
  extractSitemapUrls,
  detectCrossPageIssues,
} from "@/lib/seo-audit/analyzer";
import {
  DEFAULT_CRAWL_CONFIG,
  MAX_PAGES_LIMIT,
  MAX_DEPTH_LIMIT,
  FETCH_TIMEOUT_MS,
  MAX_RESPONSE_BYTES,
  MAX_EXTERNAL_CHECKS,
  CRAWLER_USER_AGENT,
} from "@/lib/seo-audit/types";
import type { CrawlConfig, PageData, CrawlSummary, ExternalLinkCheck, RedirectHop } from "@/lib/seo-audit/types";

export const runtime = "edge";

/* ------------------------------------------------------------------ */
/*  Rate-limiting state (per-isolate, best-effort)                     */
/* ------------------------------------------------------------------ */

const recentRequests = new Map<string, number>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  for (const [k, t] of recentRequests) {
    if (now - t > 60_000) recentRequests.delete(k);
  }
  const last = recentRequests.get(ip);
  if (last && now - last < 10_000) return false;
  recentRequests.set(ip, now);
  return true;
}

/* ------------------------------------------------------------------ */
/*  POST handler — streams SSE crawl events                            */
/* ------------------------------------------------------------------ */

export async function POST(request: NextRequest) {
  const ip =
    request.headers.get("cf-connecting-ip") ||
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown";

  if (!checkRateLimit(ip)) {
    return new Response(JSON.stringify({ error: "Too many requests. Wait a few seconds." }), {
      status: 429,
      headers: { "Content-Type": "application/json" },
    });
  }

  let body: { url?: string; config?: Partial<CrawlConfig> };
  try {
    body = await request.json();
  } catch {
    return new Response(JSON.stringify({ error: "Invalid JSON body" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const rawUrl = (body.url || "").trim();
  if (!rawUrl) {
    return new Response(JSON.stringify({ error: "URL is required" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  let startUrl = rawUrl;
  if (!/^https?:\/\//i.test(startUrl)) startUrl = `https://${startUrl}`;

  const ssrfCheck = validateUrl(startUrl);
  if (!ssrfCheck.safe) {
    return new Response(JSON.stringify({ error: ssrfCheck.reason }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const config: CrawlConfig = {
    ...DEFAULT_CRAWL_CONFIG,
    ...body.config,
    maxPages: Math.min(Math.max((body.config?.maxPages ?? DEFAULT_CRAWL_CONFIG.maxPages), 1), MAX_PAGES_LIMIT),
    maxDepth: Math.min(Math.max((body.config?.maxDepth ?? DEFAULT_CRAWL_CONFIG.maxDepth), 1), MAX_DEPTH_LIMIT),
    requestDelayMs: Math.max(body.config?.requestDelayMs ?? DEFAULT_CRAWL_CONFIG.requestDelayMs, 100),
  };

  const { readable, writable } = new TransformStream();
  const writer = writable.getWriter();
  const encoder = new TextEncoder();

  const send = async (type: string, data: unknown) => {
    try {
      await writer.write(encoder.encode(`data: ${JSON.stringify({ type, ...((data && typeof data === "object") ? data : { data }) })}\n\n`));
    } catch { /* client disconnected */ }
  };

  /* Start crawling in the streaming context */
  (async () => {
    const crawlStart = Date.now();

    try {
      await send("start", { startUrl, config });

      const baseOrigin = getOrigin(startUrl);
      const visited = new Set<string>();
      const queue: { url: string; depth: number; from: string }[] = [];
      const pages: PageData[] = [];
      const externalLinksMap = new Map<string, Set<string>>();
      let robotsRules: { userAgent: string; disallow: string[]; allow: string[] }[] = [];

      /* ----- robots.txt ----- */
      if (config.respectRobotsTxt) {
        try {
          const robotsUrl = `${baseOrigin}/robots.txt`;
          const res = await safeFetch(robotsUrl);
          if (res.ok) {
            const text = await res.text();
            const parsed = parseRobotsTxt(text);
            robotsRules = parsed.rules;
            const disallowed = robotsRules.flatMap((r) => r.disallow);
            await send("robots", {
              found: true,
              content: text.slice(0, 2000),
              disallowedPaths: disallowed.slice(0, 50),
              sitemapUrls: parsed.sitemapUrls,
            });

            if (config.crawlSitemap) {
              for (const smUrl of parsed.sitemapUrls) {
                await discoverSitemap(smUrl, queue, visited, config, baseOrigin, send);
              }
            }
          } else {
            await send("robots", { found: false, content: null, disallowedPaths: [], sitemapUrls: [] });
          }
        } catch {
          await send("robots", { found: false, content: null, disallowedPaths: [], sitemapUrls: [] });
        }
      }

      /* ----- Discover sitemap at default location ----- */
      if (config.crawlSitemap) {
        const defaultSm = `${baseOrigin}/sitemap.xml`;
        await discoverSitemap(defaultSm, queue, visited, config, baseOrigin, send);
      }

      /* ----- Seed the queue ----- */
      const normalizedStart = normalizeUrl(startUrl) || startUrl;
      if (!visited.has(normalizedStart)) {
        queue.push({ url: normalizedStart, depth: 0, from: "start" });
        visited.add(normalizedStart);
      }

      /* ----- Crawl loop ----- */
      while (queue.length > 0 && pages.length < config.maxPages) {
        const item = queue.shift()!;

        if (item.depth > config.maxDepth) continue;
        if (shouldExclude(item.url, config.excludePatterns)) continue;
        if (config.respectRobotsTxt && isDisallowedByRobots(item.url, robotsRules)) continue;

        const ssrf = validateUrl(item.url);
        if (!ssrf.safe) continue;

        await send("progress", {
          pagesDiscovered: visited.size,
          pagesCrawled: pages.length,
          currentUrl: item.url,
          queueRemaining: queue.length,
        });

        try {
          const { finalUrl, statusCode, contentType, html, responseTimeMs, responseSizeBytes, xRobotsTag, redirectChain } =
            await fetchPage(item.url);

          if (!isHtmlContentType(contentType) || !html) {
            const minimal: PageData = {
              url: item.url, finalUrl, statusCode, contentType, responseTimeMs, responseSizeBytes,
              depth: item.depth, discoveredFrom: item.from,
              title: null, titleLength: 0, metaDescription: null, metaDescriptionLength: 0,
              h1: [], h2: [], headings: [], canonical: null, metaRobots: null, xRobotsTag, language: null,
              viewport: null, charset: null, ogTitle: null, ogDescription: null, ogImage: null, ogType: null,
              twitterCard: null, twitterTitle: null, twitterDescription: null,
              internalLinks: [], externalLinks: [], images: [], structuredData: [],
              indexable: false, indexabilityReason: "Non-HTML resource", redirectChain, issues: [], wordCount: 0,
            };
            pages.push(minimal);
            await send("page", { data: minimal });
          } else {
            const parsed = parseHtml(html, finalUrl);
            const page = buildPageData(
              parsed, item.url, finalUrl, statusCode, contentType, responseTimeMs, responseSizeBytes,
              item.depth, item.from, xRobotsTag, redirectChain, baseOrigin, config.includeSubdomains,
            );
            pages.push(page);
            await send("page", { data: page });

            for (const link of page.internalLinks) {
              const norm = normalizeUrl(link.url);
              if (!norm) continue;
              if (visited.has(norm)) continue;
              if (isResourceUrl(norm)) continue;
              if (!isSameOrigin(norm, baseOrigin, config.includeSubdomains)) continue;
              visited.add(norm);
              queue.push({ url: norm, depth: item.depth + 1, from: item.url });
            }

            if (config.checkExternalLinks) {
              for (const link of page.externalLinks) {
                const existing = externalLinksMap.get(link.url);
                if (existing) { existing.add(item.url); continue; }
                externalLinksMap.set(link.url, new Set([item.url]));
              }
            }
          }
        } catch (err) {
          await send("error", { url: item.url, message: String(err) });
        }

        if (config.requestDelayMs > 0) {
          await delay(config.requestDelayMs);
        }
      }

      /* ----- Check external links ----- */
      if (config.checkExternalLinks) {
        let checked = 0;
        for (const [extUrl, fromPages] of externalLinksMap) {
          if (checked >= MAX_EXTERNAL_CHECKS) break;
          const ssrf = validateUrl(extUrl);
          if (!ssrf.safe) continue;

          try {
            const res = await safeFetch(extUrl);
            const result: ExternalLinkCheck = {
              url: extUrl,
              statusCode: res.status,
              isBroken: res.status >= 400,
              redirectsTo: res.redirected ? res.url : undefined,
              foundOnPages: [...fromPages],
            };
            await send("external-link", { data: result });
          } catch (err) {
            const result: ExternalLinkCheck = {
              url: extUrl,
              statusCode: 0,
              isBroken: true,
              error: String(err),
              foundOnPages: [...fromPages],
            };
            await send("external-link", { data: result });
          }
          checked++;

          if (checked % 5 === 0) await delay(100);
        }
      }

      /* ----- Cross-page duplicate detection ----- */
      const crossIssues = detectCrossPageIssues(pages);
      for (const page of pages) {
        const extra = crossIssues.get(page.url);
        if (extra) page.issues.push(...extra);
      }

      /* ----- Summary ----- */
      const crawlDurationMs = Date.now() - crawlStart;
      const summary = buildSummary(pages, crawlDurationMs, visited.size);
      await send("complete", { summary });
    } catch (err) {
      await send("error", { url: "", message: `Crawl failed: ${String(err)}` });
    } finally {
      try { await writer.close(); } catch { /* ok */ }
    }
  })();

  return new Response(readable, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-store",
      "X-Accel-Buffering": "no",
      "Connection": "keep-alive",
    },
  });
}

/* ------------------------------------------------------------------ */
/*  Fetch with redirect tracking and safety                            */
/* ------------------------------------------------------------------ */

async function fetchPage(url: string): Promise<{
  finalUrl: string;
  statusCode: number;
  contentType: string;
  html: string | null;
  responseTimeMs: number;
  responseSizeBytes: number;
  xRobotsTag: string | null;
  redirectChain: RedirectHop[];
}> {
  const redirectChain: RedirectHop[] = [];
  let currentUrl = url;
  let hops = 0;
  const maxRedirects = 8;
  const start = Date.now();

  while (hops < maxRedirects) {
    const res = await fetch(currentUrl, {
      method: "GET",
      headers: {
        "User-Agent": CRAWLER_USER_AGENT,
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.5",
      },
      redirect: "manual",
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });

    const status = res.status;

    if (status >= 300 && status < 400) {
      const location = res.headers.get("location");
      if (!location) break;

      let nextUrl: string;
      try {
        nextUrl = new URL(location, currentUrl).toString();
      } catch {
        break;
      }

      const ssrf = validateRedirectTarget(nextUrl);
      if (!ssrf.safe) break;

      redirectChain.push({ url: currentUrl, statusCode: status });
      currentUrl = nextUrl;
      hops++;
      continue;
    }

    const responseTimeMs = Date.now() - start;
    const contentType = res.headers.get("content-type") || "";
    const xRobotsTag = res.headers.get("x-robots-tag");

    let html: string | null = null;
    let responseSizeBytes = 0;

    if (isHtmlContentType(contentType) && status === 200) {
      const buffer = await readLimited(res.body, MAX_RESPONSE_BYTES);
      responseSizeBytes = buffer.byteLength;
      html = new TextDecoder("utf-8", { fatal: false }).decode(buffer);
    } else {
      try { await res.body?.cancel(); } catch { /* ok */ }
    }

    return { finalUrl: currentUrl, statusCode: status, contentType, html, responseTimeMs, responseSizeBytes, xRobotsTag, redirectChain };
  }

  return {
    finalUrl: currentUrl,
    statusCode: 0,
    contentType: "",
    html: null,
    responseTimeMs: Date.now() - start,
    responseSizeBytes: 0,
    xRobotsTag: null,
    redirectChain,
  };
}

async function readLimited(body: ReadableStream<Uint8Array> | null, limit: number): Promise<Uint8Array> {
  if (!body) return new Uint8Array(0);
  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done || !value) break;
      total += value.byteLength;
      if (total > limit) {
        chunks.push(value.slice(0, value.byteLength - (total - limit)));
        break;
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
    try { await body.cancel(); } catch { /* ok */ }
  }

  const result = new Uint8Array(chunks.reduce((s, c) => s + c.byteLength, 0));
  let offset = 0;
  for (const chunk of chunks) {
    result.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return result;
}

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

async function safeFetch(url: string): Promise<Response> {
  return fetch(url, {
    headers: {
      "User-Agent": CRAWLER_USER_AGENT,
      Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,text/plain;q=0.8,*/*;q=0.7",
    },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
}

async function discoverSitemap(
  smUrl: string,
  queue: { url: string; depth: number; from: string }[],
  visited: Set<string>,
  config: CrawlConfig,
  baseOrigin: string,
  send: (type: string, data: unknown) => Promise<void>,
) {
  if (visited.has(`__sm:${smUrl}`)) return;
  visited.add(`__sm:${smUrl}`);

  const ssrf = validateUrl(smUrl);
  if (!ssrf.safe) return;

  try {
    const res = await safeFetch(smUrl);
    if (!res.ok) {
      await send("sitemap", { found: false, url: smUrl, urls: [], errors: [`HTTP ${res.status}`] });
      return;
    }

    const text = await res.text();
    const ct = res.headers.get("content-type") || "";

    if (text.includes("<sitemapindex")) {
      const { urls: indexUrls } = extractSitemapUrls(text);
      for (const childUrl of indexUrls.slice(0, 20)) {
        await discoverSitemap(childUrl, queue, visited, config, baseOrigin, send);
      }
      return;
    }

    if (isXmlContentType(ct) || text.includes("<urlset") || text.includes("<loc>")) {
      const { urls, errors } = extractSitemapUrls(text);
      await send("sitemap", { found: true, url: smUrl, urls: urls.slice(0, 200), errors });

      for (const pageUrl of urls) {
        if (!isSameOrigin(pageUrl, baseOrigin, config.includeSubdomains)) continue;
        const norm = normalizeUrl(pageUrl);
        if (!norm || visited.has(norm) || isResourceUrl(norm)) continue;
        visited.add(norm);
        queue.push({ url: norm, depth: 1, from: "sitemap" });
      }
    }
  } catch (err) {
    await send("sitemap", { found: false, url: smUrl, urls: [], errors: [String(err)] });
  }
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function buildSummary(pages: PageData[], crawlDurationMs: number, discovered: number): CrawlSummary {
  const statusCodes: Record<number, number> = {};
  let totalTime = 0;
  const brokenInternal = 0;
  const brokenExternal = 0;
  let criticals = 0, highs = 0, warnings = 0, infos = 0, passed = 0;
  let missingTitle = 0, dupTitle = 0, missingDesc = 0, missingH1 = 0, missingAlt = 0;
  let indexable = 0, nonIndexable = 0;

  for (const p of pages) {
    statusCodes[p.statusCode] = (statusCodes[p.statusCode] || 0) + 1;
    totalTime += p.responseTimeMs;

    for (const issue of p.issues) {
      if (issue.severity === "critical") criticals++;
      else if (issue.severity === "high") highs++;
      else if (issue.severity === "warning") warnings++;
      else if (issue.severity === "info") infos++;
      else if (issue.severity === "passed") passed++;

      if (issue.id === "missing-title") missingTitle++;
      if (issue.id === "duplicate-title") dupTitle++;
      if (issue.id === "missing-description") missingDesc++;
      if (issue.id === "missing-h1") missingH1++;
      if (issue.id === "missing-alt") missingAlt++;
    }

    if (p.indexable) indexable++;
    else nonIndexable++;
  }

  return {
    totalPagesDiscovered: discovered,
    totalPagesCrawled: pages.length,
    errorPages: pages.filter((p) => p.statusCode >= 400).length,
    redirectedPages: pages.filter((p) => p.redirectChain.length > 0).length,
    statusCodes,
    avgResponseTimeMs: pages.length > 0 ? Math.round(totalTime / pages.length) : 0,
    totalIssues: criticals + highs + warnings + infos,
    criticalIssues: criticals,
    highIssues: highs,
    warnings,
    infos,
    passed,
    brokenInternalLinks: brokenInternal,
    brokenExternalLinks: brokenExternal,
    crawlDurationMs,
    pagesWithMissingTitle: missingTitle,
    pagesWithDuplicateTitle: dupTitle,
    pagesWithMissingDescription: missingDesc,
    pagesWithMissingH1: missingH1,
    pagesWithMissingAlt: missingAlt,
    indexablePages: indexable,
    nonIndexablePages: nonIndexable,
  };
}
