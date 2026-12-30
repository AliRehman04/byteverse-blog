// Line-based reader for the llms.txt v2.1 structure (https://llmstxt.org/).
// No dependencies, so the browser, the server and the tests share it.

export interface LlmsLink {
  title: string;
  url: string;
  notes: string;
  line: number;
}

export interface LlmsSection {
  name: string;
  line: number;
  intro: string;
  links: LlmsLink[];
}

/** A structural problem seen while reading; validate.ts turns these into findings. */
export interface ParseIssue {
  code:
    | "content-before-h1"
    | "frontmatter"
    | "multiple-h1"
    | "empty-heading"
    | "item-without-link"
    | "bad-link"
    | "notes-without-colon"
    | "text-after-list"
    | "subheading-in-section"
    | "bad-base-url"
    | "late-blockquote";
  line: number;
  detail?: string;
}

export interface LlmsDocument {
  title: string;
  titleLine: number;
  summary: string;
  baseUrl: string;
  baseUrlLine: number;
  details: string[];
  sections: LlmsSection[];
  issues: ParseIssue[];
  headings: number;
}

export function normalizeText(text: string): string {
  return text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
}

/** Index of the bracket closing the one at `start`, or -1. Allows nesting. */
function closing(text: string, start: number, open: string, close: string): number {
  let depth = 0;
  for (let i = start; i < text.length; i++) {
    if (text[i] === "\\") i++;
    else if (text[i] === open) depth++;
    else if (text[i] === close && --depth === 0) return i;
  }
  return -1;
}

/** Reads `[title](url)` plus optional `: notes` from the body of a list item. */
export function parseLinkItem(
  body: string
): { title: string; url: string; notes: string; missingColon: boolean } | "none" | "bad" {
  if (/^<https?:\/\/[^>\s]+>/.test(body)) return "none";
  if (!body.startsWith("[")) return "none";
  const titleEnd = closing(body, 0, "[", "]");
  if (titleEnd < 0) return "bad";
  if (body[titleEnd + 1] !== "(") return "bad";
  const urlEnd = closing(body, titleEnd + 1, "(", ")");
  if (urlEnd < 0) return "bad";
  let url = body.slice(titleEnd + 2, urlEnd).trim();
  url = url.replace(/\s+(?:"[^"]*"|'[^']*')$/, "").replace(/^<(.*)>$/, "$1");
  const title = body.slice(1, titleEnd).replace(/\\([[\]])/g, "$1").trim();
  if (!url || /\s/.test(url) || !title) return "bad";
  const rest = body.slice(urlEnd + 1).trim();
  const hasColon = rest.startsWith(":");
  return {
    title,
    url,
    notes: (hasColon ? rest.slice(1) : rest).trim(),
    missingColon: rest !== "" && !hasColon,
  };
}

export function parseLlmsTxt(text: string): LlmsDocument {
  const lines = normalizeText(text).split("\n");
  const doc: LlmsDocument = {
    title: "",
    titleLine: 0,
    summary: "",
    baseUrl: "",
    baseUrlLine: 0,
    details: [],
    sections: [],
    issues: [],
    headings: 0,
  };
  const issue = (code: ParseIssue["code"], line: number, detail?: string) =>
    doc.issues.push({ code, line, detail });

  let section: LlmsSection | null = null;
  let listStarted = false;
  let fence = "";
  let inComment = false;
  let start = 0;

  // YAML front matter is not part of the format; skip it so it is reported once.
  if (lines[0]?.trim() === "---") {
    const end = lines.findIndex((l, i) => i > 0 && l.trim() === "---");
    if (end > 0) {
      issue("frontmatter", 1);
      start = end + 1;
    }
  }

  for (let i = start; i < lines.length; i++) {
    const raw = lines[i];
    const line = raw.trim();
    const no = i + 1;

    if (fence) {
      if (line.startsWith(fence)) fence = "";
      if (!section) doc.details.push(raw);
      continue;
    }
    if (inComment) {
      if (line.includes("-->")) inComment = false;
      continue;
    }
    if (line.startsWith("<!--")) {
      if (!line.includes("-->")) inComment = true;
      continue;
    }
    if (!line) {
      if (!section && doc.details.length) doc.details.push("");
      continue;
    }

    const heading = /^ {0,3}(#{1,6})(?:\s+(.*?))?(?:\s+#+)?\s*$/.exec(raw);
    const next = lines[i + 1]?.trim() ?? "";
    // "Title\n===" and "Name\n---" are headings in Markdown too.
    const setext = !heading && !/^(?:[-*+>|]|\d+[.)])/.test(line) && /^(=+|-{3,})$/.test(next)
      ? (next[0] === "=" ? 1 : 2)
      : 0;

    if (heading || setext) {
      const level = heading ? heading[1].length : setext;
      const name = heading ? (heading[2] ?? "").trim() : line;
      doc.headings++;
      if (setext) i++;
      if (!name) issue("empty-heading", no);
      if (level === 1) {
        if (doc.titleLine) issue("multiple-h1", no, name);
        else if (name) {
          doc.title = name;
          doc.titleLine = no;
        }
      } else if (level === 2) {
        section = { name, line: no, intro: "", links: [] };
        doc.sections.push(section);
        listStarted = false;
      } else if (section) {
        issue("subheading-in-section", no, name);
      } else {
        doc.details.push(raw);
      }
      continue;
    }

    if (!doc.titleLine && !section) {
      issue("content-before-h1", no);
      continue;
    }

    if (/^(`{3,}|~{3,})/.test(line)) {
      fence = line.slice(0, 3);
      if (section) issue("text-after-list", no);
      else doc.details.push(raw);
      continue;
    }

    const item = /^(\s*)(?:[-*+]|\d+[.)])\s+(.*)$/.exec(raw);

    if (section) {
      if (item) {
        listStarted = true;
        const parsed = parseLinkItem(item[2].trim());
        if (parsed === "bad") issue("bad-link", no, item[2].trim());
        else if (parsed === "none") {
          // Nested bullets under a link are extra notes, not file list entries.
          if (!(item[1].length >= 2 && section.links.length)) issue("item-without-link", no, item[2].trim());
        } else {
          if (parsed.missingColon) issue("notes-without-colon", no);
          section.links.push({ title: parsed.title, url: parsed.url, notes: parsed.notes, line: no });
        }
      } else if (listStarted) {
        if (!/^\s{2,}/.test(raw)) issue("text-after-list", no);
      } else {
        section.intro += (section.intro ? " " : "") + line;
      }
      continue;
    }

    const base = /^Base URL:\s*(.*)$/i.exec(line);
    if (base && !doc.baseUrl) {
      const value = base[1].trim().replace(/^<(.*)>$/, "$1");
      doc.baseUrlLine = no;
      if (/^https?:\/\/[^\s/]+\S*$/i.test(value)) doc.baseUrl = value.endsWith("/") ? value : `${value}/`;
      else issue("bad-base-url", no, value);
      continue;
    }

    if (line.startsWith(">")) {
      const quote = line.replace(/^>\s?/, "");
      if (!doc.details.some((d) => d.trim())) doc.summary += (doc.summary ? " " : "") + quote;
      else {
        issue("late-blockquote", no);
        doc.details.push(raw);
      }
      continue;
    }
    doc.details.push(raw);
  }

  while (doc.details.length && !doc.details[doc.details.length - 1].trim()) doc.details.pop();
  doc.summary = doc.summary.trim();
  return doc;
}

/** Absolute http(s) form of a link, or "" when it cannot be resolved. */
export function resolveLink(url: string, doc: Pick<LlmsDocument, "baseUrl">, sourceUrl = ""): string {
  const base = doc.baseUrl || sourceUrl;
  try {
    const resolved = base ? new URL(url, base) : new URL(url);
    return /^https?:$/.test(resolved.protocol) ? resolved.href : "";
  } catch {
    return "";
  }
}
