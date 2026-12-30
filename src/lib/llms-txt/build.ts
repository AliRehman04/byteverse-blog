// Turns the generator form into Markdown, and groups discovered URLs into sections.

export interface DraftLink {
  id: string;
  title: string;
  url: string;
  notes: string;
}

export interface DraftSection {
  id: string;
  name: string;
  intro: string;
  links: DraftLink[];
}

export interface Draft {
  name: string;
  summary: string;
  baseUrl: string;
  details: string;
  sections: DraftSection[];
}

const oneLine = (value: string) => value.replace(/\s+/g, " ").trim();

export function newId(): string {
  return Math.random().toString(36).slice(2, 10);
}

export function emptyDraft(): Draft {
  return {
    name: "",
    summary: "",
    baseUrl: "",
    details: "",
    sections: [{ id: newId(), name: "Docs", intro: "", links: [{ id: newId(), title: "", url: "", notes: "" }] }],
  };
}

export function buildLlmsTxt(draft: Draft): string {
  const out: string[] = [];
  if (oneLine(draft.name)) out.push(`# ${oneLine(draft.name)}`, "");
  if (oneLine(draft.summary)) out.push(`> ${oneLine(draft.summary)}`, "");
  if (oneLine(draft.baseUrl)) out.push(`Base URL: ${oneLine(draft.baseUrl)}`, "");
  // H1 and H2 are reserved by the format, so demote any typed into the free text.
  const details = draft.details.trim().replace(/^ {0,3}#{1,2}(?=\s)/gm, "###");
  if (details) out.push(details, "");
  for (const section of draft.sections) {
    const links = section.links.filter((link) => oneLine(link.url));
    if (!oneLine(section.name) && !links.length) continue;
    out.push(`## ${oneLine(section.name) || "Untitled section"}`, "");
    if (oneLine(section.intro)) out.push(oneLine(section.intro), "");
    for (const link of links) {
      const url = oneLine(link.url).replace(/ /g, "%20").replace(/\(/g, "%28").replace(/\)/g, "%29");
      const title = (oneLine(link.title) || url).replace(/([[\]])/g, "\\$1");
      const notes = oneLine(link.notes);
      out.push(`- [${title}](${url})${notes ? `: ${notes}` : ""}`);
    }
    if (links.length) out.push("");
  }
  return out.join("\n").replace(/\n+$/, "") + (out.length ? "\n" : "");
}

const GROUPS: [RegExp, string][] = [
  [/^(docs?|documentation|manual)$/, "Documentation"],
  [/^(api|reference|api-reference)$/, "API Reference"],
  [/^(guides?|tutorials?|learn)$/, "Guides"],
  [/^(products?|shop|store)$/, "Products"],
  [/^features?$/, "Features"],
  [/^(blog|posts?|articles?|news)$/, "Blog"],
  [/^(help|support|faqs?)$/, "Support"],
  [/^tools?$/, "Tools"],
  [/^(pricing|plans)$/, "Pricing"],
  [/^(about|about-us|company|team|contact|contact-us)$/, "About"],
  [/^(privacy|privacy-policy|terms|terms-of-service|legal|cookies?|disclaimer|refund-policy)$/, "Policies"],
  [/^(category|categories|tags?|authors?|page)$/, "Archives"],
];

/** A suggestion from the URL path only; the user can rename or move anything. */
export function suggestSection(url: string): string {
  try {
    const segments = new URL(url).pathname.toLowerCase().split("/").filter(Boolean);
    // Skip a leading locale such as /en/ or /pt-br/.
    if (/^[a-z]{2}(-[a-z]{2})?$/.test(segments[0] ?? "")) segments.shift();
    if (!segments.length) return "Main pages";
    const match = GROUPS.find(([pattern]) => pattern.test(segments[0]));
    if (match) return match[1];
    return segments.length === 1 ? "Main pages" : titleFromUrl(`https://x/${segments[0]}`);
  } catch {
    return "Main pages";
  }
}

export function titleFromUrl(url: string): string {
  try {
    const last = new URL(url).pathname.split("/").filter(Boolean).pop();
    if (!last) return "Home";
    return decodeURIComponent(last).replace(/\.(html?|php|aspx?|md)$/i, "").replace(/[-_]+/g, " ").replace(/^\w/, (c) => c.toUpperCase());
  } catch {
    return url;
  }
}

/** Sections that are usually poor llms.txt entries start unticked. */
export function selectedByDefault(section: string): boolean {
  return section !== "Archives" && section !== "Policies";
}

/** `<loc>` and `<lastmod>` pairs from a sitemap or sitemap index. */
export function parseSitemap(xml: string): { isIndex: boolean; entries: { url: string; lastmod: string }[] } {
  const decode = (value: string) =>
    value
      .replace(/^<!\[CDATA\[([\s\S]*)\]\]>$/, "$1")
      .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'")
      .replace(/&amp;/g, "&")
      .trim();
  const isIndex = /<(\w+:)?sitemapindex[\s>]/i.test(xml);
  const entries: { url: string; lastmod: string }[] = [];
  // Only the <url>/<sitemap> wrapper's own loc, so image:loc is never picked up.
  for (const block of xml.matchAll(/<(url|sitemap)(?:\s[^>]*)?>([\s\S]*?)<\/\1>/gi)) {
    const loc = /<loc>\s*([\s\S]*?)\s*<\/loc>/i.exec(block[2]);
    if (!loc) continue;
    const mod = /<lastmod>\s*([\s\S]*?)\s*<\/lastmod>/i.exec(block[2]);
    entries.push({ url: decode(loc[1]), lastmod: mod ? decode(mod[1]) : "" });
  }
  return { isIndex, entries };
}
