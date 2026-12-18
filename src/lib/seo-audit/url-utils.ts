/* ------------------------------------------------------------------ */
/*  URL normalisation and helpers for the website crawler               */
/* ------------------------------------------------------------------ */

export function normalizeUrl(raw: string, baseUrl?: string): string | null {
  try {
    const url = baseUrl ? new URL(raw, baseUrl) : new URL(raw);
    url.hash = "";
    let path = url.pathname.replace(/\/+/g, "/");
    if (path.length > 1 && path.endsWith("/")) {
      path = path.slice(0, -1);
    }
    url.pathname = path;
    url.searchParams.sort();
    return url.toString();
  } catch {
    return null;
  }
}

export function isSameOrigin(url: string, baseOrigin: string, includeSubdomains: boolean): boolean {
  try {
    const parsed = new URL(url);
    const base = new URL(baseOrigin);
    if (includeSubdomains) {
      return (
        parsed.hostname === base.hostname ||
        parsed.hostname.endsWith(`.${base.hostname}`)
      );
    }
    return parsed.hostname === base.hostname;
  } catch {
    return false;
  }
}

export function getOrigin(url: string): string {
  try {
    return new URL(url).origin;
  } catch {
    return "";
  }
}

export function getDomain(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return "";
  }
}

export function resolveUrl(href: string, baseUrl: string): string | null {
  try {
    return new URL(href, baseUrl).toString();
  } catch {
    return null;
  }
}

export function isHtmlContentType(ct: string | null): boolean {
  if (!ct) return false;
  return ct.includes("text/html") || ct.includes("application/xhtml+xml");
}

export function isXmlContentType(ct: string | null): boolean {
  if (!ct) return false;
  return ct.includes("text/xml") || ct.includes("application/xml");
}

export function stripFragment(url: string): string {
  const idx = url.indexOf("#");
  return idx >= 0 ? url.slice(0, idx) : url;
}

export function isResourceUrl(url: string): boolean {
  const ext = extractExtension(url);
  if (!ext) return false;
  const resourceExts = new Set([
    "jpg", "jpeg", "png", "gif", "webp", "avif", "svg", "ico", "bmp",
    "pdf", "doc", "docx", "xls", "xlsx", "ppt", "pptx",
    "zip", "rar", "tar", "gz", "7z",
    "mp3", "mp4", "wav", "avi", "mov", "webm", "ogg",
    "woff", "woff2", "ttf", "otf", "eot",
    "css", "js", "mjs", "map", "json",
    "xml", "rss", "atom",
  ]);
  return resourceExts.has(ext);
}

function extractExtension(url: string): string | null {
  try {
    const path = new URL(url).pathname;
    const dot = path.lastIndexOf(".");
    if (dot < 0 || dot === path.length - 1) return null;
    const ext = path.slice(dot + 1).toLowerCase();
    if (ext.length > 10) return null;
    return ext;
  } catch {
    return null;
  }
}

export function shouldExclude(url: string, patterns: string[]): boolean {
  for (const pattern of patterns) {
    if (!pattern) continue;
    try {
      if (url.includes(pattern)) return true;
      const regex = new RegExp(pattern);
      if (regex.test(url)) return true;
    } catch {
      if (url.includes(pattern)) return true;
    }
  }
  return false;
}
