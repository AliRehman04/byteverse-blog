// Server only. Sitemap discovery, page metadata and link checks.
import { Parser } from "htmlparser2";
import { parseSitemap } from "./build";
import { parseRobots } from "./robots";
import { assertPublicUrl, safeFetch, SafeFetchError, type SafeResponse } from "./safe-fetch";

const MAX_SITEMAPS = 12;
export const MAX_PAGES = 1000;

export function toSiteUrl(input: string): URL {
  const value = input.trim();
  return assertPublicUrl(/^[a-z][a-z0-9+.-]*:\/\//i.test(value) ? value : `https://${value}`);
}

const bareHost = (host: string) => host.replace(/^www\./, "");

export function parseHtmlHead(html: string, pageUrl: string) {
  const out = { title: "", description: "", siteName: "", canonical: "", noindex: false, links: [] as string[] };
  let inTitle = false;
  let title = "";
  let ogDescription = "";
  const absolute = (href: string) => {
    try {
      return new URL(href, pageUrl).href;
    } catch {
      return "";
    }
  };
  const parser = new Parser(
    {
      onopentag(name, attrs) {
        if (name === "title" && !title) inTitle = true;
        if (name === "a" && attrs.href && out.links.length < 500) out.links.push(absolute(attrs.href));
        if (name === "link" && /\bcanonical\b/i.test(attrs.rel ?? "") && attrs.href) out.canonical = absolute(attrs.href);
        if (name !== "meta") return;
        const key = (attrs.name || attrs.property || "").toLowerCase();
        const content = (attrs.content ?? "").replace(/\s+/g, " ").trim();
        if (key === "description") out.description ||= content;
        if (key === "og:description") ogDescription ||= content;
        if (key === "og:site_name") out.siteName ||= content;
        if (key === "robots" && /\bnoindex\b|\bnone\b/i.test(content)) out.noindex = true;
      },
      ontext(text) {
        if (inTitle) title += text;
      },
      onclosetag(name) {
        if (name === "title") inTitle = false;
      },
    },
    { decodeEntities: true }
  );
  parser.write(html);
  parser.end();
  out.title = title.replace(/\s+/g, " ").trim();
  out.description ||= ogDescription;
  return out;
}

async function sitemapText(response: SafeResponse): Promise<string> {
  if (response.bytes[0] !== 0x1f || response.bytes[1] !== 0x8b) return response.body;
  // Gzipped sitemap. The compressed input is capped; the output is capped here.
  const stream = new Blob([response.bytes as BlobPart]).stream().pipeThrough(new DecompressionStream("gzip"));
  const reader = stream.pipeThrough(new TextDecoderStream()).getReader();
  let text = "";
  while (text.length < 5_000_000) {
    const { done, value } = await reader.read();
    if (done) break;
    text += value;
  }
  await reader.cancel().catch(() => {});
  return text;
}

export interface Discovery {
  siteName: string;
  description: string;
  origin: string;
  source: "sitemap" | "homepage links" | "none";
  sitemaps: string[];
  pages: { url: string; lastmod: string }[];
  duplicates: number;
  offSite: number;
  truncated: boolean;
  notes: string[];
}

export async function discoverSite(input: string, sitemapUrl = "", maxPages = 300): Promise<Discovery> {
  const dns = new Map<string, Promise<void>>();
  const start = toSiteUrl(input);
  const limit = Math.min(Math.max(Math.trunc(maxPages) || 300, 1), MAX_PAGES);
  const notes: string[] = [];

  let home: SafeResponse | null = null;
  try {
    home = await safeFetch(start.origin + "/", { dns });
  } catch (error) {
    if (error instanceof SafeFetchError && (error.kind === "dns" || error.kind === "blocked")) throw error;
    notes.push("The home page could not be fetched.");
  }
  // Follow the site to its canonical host (apex to www, or a move).
  const origin = home && home.status < 400 ? new URL(home.url).origin : start.origin;
  const head = home && home.status < 400 ? parseHtmlHead(home.body, home.url) : null;
  if (home && home.status >= 400) notes.push(`The home page answered HTTP ${home.status}.`);

  const hosts = new Set([bareHost(start.hostname), bareHost(new URL(origin).hostname)]);
  const queue: string[] = [];
  if (sitemapUrl.trim()) queue.push(toSiteUrl(sitemapUrl).href);
  else {
    try {
      const robots = await safeFetch(`${origin}/robots.txt`, { dns, maxBytes: 500_000 });
      if (robots.status === 200) queue.push(...parseRobots(robots.body).sitemaps);
    } catch {
      notes.push("robots.txt could not be fetched.");
    }
    if (!queue.length) queue.push(`${origin}/sitemap.xml`, `${origin}/sitemap_index.xml`);
  }

  const pages = new Map<string, { url: string; lastmod: string }>();
  const fetched: string[] = [];
  const seen = new Set<string>();
  let duplicates = 0;
  let offSite = 0;
  let truncated = false;
  let attempts = 0;

  while (queue.length && attempts < MAX_SITEMAPS) {
    const next = queue.shift()!;
    if (seen.has(next)) continue;
    seen.add(next);
    attempts++;
    try {
      const response = await safeFetch(next, { dns, maxBytes: 3_000_000 });
      if (response.status !== 200) continue;
      const parsed = parseSitemap(await sitemapText(response));
      if (!parsed.entries.length) continue;
      fetched.push(response.url);
      if (response.truncated) truncated = true;
      for (const entry of parsed.entries) {
        let url: URL;
        try {
          url = new URL(entry.url);
        } catch {
          continue;
        }
        if (!/^https?:$/.test(url.protocol) || !hosts.has(bareHost(url.hostname))) offSite++;
        else if (parsed.isIndex) queue.push(url.href);
        else if (pages.has(url.href)) duplicates++;
        else if (pages.size >= limit) truncated = true;
        else pages.set(url.href, { url: url.href, lastmod: entry.lastmod });
      }
    } catch (error) {
      if (error instanceof SafeFetchError) notes.push(`${next}: ${error.message}.`);
    }
  }
  if (queue.length) notes.push(`${queue.length} sitemap file(s) were not read (limit ${MAX_SITEMAPS}).`);

  let source: Discovery["source"] = pages.size ? "sitemap" : "none";
  if (!pages.size && head && home) {
    for (const link of [home.url, ...head.links]) {
      try {
        const url = new URL(link);
        url.hash = "";
        url.search = "";
        if (/^https?:$/.test(url.protocol) && hosts.has(bareHost(url.hostname)) && pages.size < limit &&
          !/\.(xml|json|txt|pdf|zip|png|jpe?g|gif|svg|webp|avif|ico|css|js|woff2?)$/i.test(url.pathname)) {
          pages.set(url.href, { url: url.href, lastmod: "" });
        }
      } catch {
        // Ignore malformed hrefs.
      }
    }
    if (pages.size) source = "homepage links";
    notes.push("No readable sitemap was found, so links on the home page were used.");
  }

  return {
    siteName: head?.siteName || head?.title.split(/\s+[|–—-]\s+/)[0] || bareHost(start.hostname),
    description: head?.description ?? "",
    origin,
    source,
    sitemaps: fetched,
    pages: [...pages.values()],
    duplicates,
    offSite,
    truncated,
    notes,
  };
}

export interface PageInfo {
  url: string;
  finalUrl: string;
  status: number;
  title: string;
  description: string;
  canonical: string;
  noindex: boolean;
  redirected: boolean;
  contentType: string;
  error: string;
}

export async function fetchPageInfo(url: string, dns = new Map<string, Promise<void>>()): Promise<PageInfo> {
  const info: PageInfo = {
    url, finalUrl: url, status: 0, title: "", description: "", canonical: "",
    noindex: false, redirected: false, contentType: "", error: "",
  };
  try {
    const response = await safeFetch(url, { dns, maxBytes: 400_000 });
    info.status = response.status;
    info.finalUrl = response.url;
    info.redirected = response.redirects.length > 0;
    info.contentType = (response.headers.get("content-type") ?? "").split(";")[0].trim();
    info.noindex = /\bnoindex\b|\bnone\b/i.test(response.headers.get("x-robots-tag") ?? "");
    if (response.status < 400 && /html/i.test(info.contentType)) {
      const head = parseHtmlHead(response.body, response.url);
      info.title = head.title;
      info.description = head.description;
      info.canonical = head.canonical;
      info.noindex ||= head.noindex;
    }
  } catch (error) {
    info.error = error instanceof SafeFetchError ? error.message : "The page could not be read";
  }
  return info;
}

export type LinkState = "ok" | "redirect" | "broken" | "unverified";

export interface LinkResult {
  url: string;
  state: LinkState;
  status: number;
  finalUrl: string;
  detail: string;
}

export async function checkLink(url: string, dns = new Map<string, Promise<void>>()): Promise<LinkResult> {
  const result: LinkResult = { url, state: "unverified", status: 0, finalUrl: url, detail: "" };
  try {
    let response = await safeFetch(url, { method: "HEAD", dns, timeoutMs: 8000 });
    // Many servers mishandle HEAD, so confirm any failure with a GET.
    if (response.status >= 400) response = await safeFetch(url, { method: "GET", dns, maxBytes: 2048 });
    result.status = response.status;
    result.finalUrl = response.url;
    if (response.status >= 200 && response.status < 300) {
      result.state = response.redirects.length ? "redirect" : "ok";
      if (response.redirects.length) result.detail = `${response.redirects[0].status} to ${response.url}`;
    } else if (response.status === 404 || response.status === 410) {
      result.state = "broken";
      result.detail = `HTTP ${response.status}: the page is not there.`;
    } else if (response.status >= 500 && response.status !== 503) {
      result.state = "broken";
      result.detail = `HTTP ${response.status}: the server failed.`;
    } else {
      result.detail = `HTTP ${response.status}: access was refused or limited, so this could not be confirmed.`;
    }
  } catch (error) {
    if (error instanceof SafeFetchError) {
      if (error.kind === "dns" || error.kind === "redirect-loop" || error.kind === "too-many-redirects") result.state = "broken";
      result.detail = error.message;
    } else result.detail = "The link could not be checked";
  }
  return result;
}
