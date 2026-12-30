import { normalizeText, parseLlmsTxt, resolveLink, type LlmsDocument, type ParseIssue } from "./parse";

export type Severity = "error" | "warning" | "info";
export type FixId = "remove-line" | "demote-h1" | "add-colon" | "move-h1" | "list-link";

export interface Finding {
  severity: Severity;
  /** "spec": required by the v2.1 structure. "advice": a ByteVerse recommendation. */
  source: "spec" | "advice";
  code: string;
  line: number;
  message: string;
  why: string;
  fix: string;
  autoFix?: FixId;
}

export interface Stats {
  bytes: number;
  characters: number;
  words: number;
  lines: number;
  estimatedTokens: number;
  headings: number;
  sections: number;
  links: number;
  relativeLinks: number;
  absoluteLinks: number;
  duplicateLinks: number;
}

export interface ValidationResult {
  valid: boolean;
  findings: Finding[];
  counts: Record<Severity, number>;
  stats: Stats;
  doc: LlmsDocument;
}

type Template = Omit<Finding, "line" | "code">;

const RULES: Record<ParseIssue["code"], Template> = {
  "content-before-h1": {
    severity: "error", source: "spec",
    message: "Content appears before the H1 title.",
    why: "The H1 is the first element of the format; only a byte-order mark may precede it.",
    fix: "Move the “# Name” line to the top of the file.",
  },
  frontmatter: {
    severity: "warning", source: "spec",
    message: "The file starts with a front matter block.",
    why: "The proposal defines no front matter, so parsers may treat it as content before the title.",
    fix: "Delete the block between the two --- lines.",
  },
  "multiple-h1": {
    severity: "error", source: "spec",
    message: "There is more than one H1 heading.",
    why: "H1 is reserved for the single project or site name.",
    fix: "Change the extra heading to an H2 section or an H3 subheading.",
    autoFix: "demote-h1",
  },
  "empty-heading": {
    severity: "error", source: "spec",
    message: "A heading has no text.",
    why: "Titles and section names are how readers decide what to open.",
    fix: "Name the heading or delete the line.",
  },
  "item-without-link": {
    severity: "error", source: "spec",
    message: "A file list item has no Markdown link.",
    why: "Each item in an H2 file list needs a [name](url) link.",
    fix: "Write it as - [Name](url): notes, or move the text above the H2 sections.",
  },
  "bad-link": {
    severity: "error", source: "spec",
    message: "The link syntax is broken.",
    why: "A parser cannot read a name and URL from this item.",
    fix: "Use [Name](url) with no spaces inside the URL.",
  },
  "notes-without-colon": {
    severity: "warning", source: "spec",
    message: "Notes follow the link without a colon.",
    why: "The format separates a link from its notes with “:”, so parsers may drop this text.",
    fix: "Add a colon after the closing parenthesis.",
    autoFix: "add-colon",
  },
  "text-after-list": {
    severity: "warning", source: "spec",
    message: "Text or a code block follows the file list.",
    why: "A section is an optional short paragraph followed by its file list.",
    fix: "Move the text above the list or into the top part of the file.",
  },
  "subheading-in-section": {
    severity: "warning", source: "spec",
    message: "A subheading is used inside an H2 section.",
    why: "H3 and deeper headings are described only for the part before the first H2.",
    fix: "Make it its own H2 section.",
  },
  "bad-base-url": {
    severity: "error", source: "spec",
    message: "“Base URL:” is not an absolute http or https URL.",
    why: "Relative links are resolved against this value.",
    fix: "Use a full URL such as Base URL: https://example.com/ or delete the line.",
  },
  "late-blockquote": {
    severity: "info", source: "advice",
    message: "A blockquote appears after other content.",
    why: "Only a blockquote right after the title is read as the summary.",
    fix: "If this is the summary, move it directly under the H1.",
  },
};

const GENERIC_SECTION = /^(links?|pages?|main urls?|urls?|other|misc(ellaneous)?|stuff|untitled.*)$/i;

export function validateLlmsTxt(text: string, sourceUrl = ""): ValidationResult {
  const normalized = normalizeText(text);
  const doc = parseLlmsTxt(normalized);
  const findings: Finding[] = [];
  const add = (code: string, line: number, template: Template) => findings.push({ code, line, ...template });

  const isHtml = /^\s*(<!--[\s\S]*?-->\s*)*<(!doctype html|html|head|body)\b/i.test(normalized);
  const empty = !normalized.trim();

  if (empty) {
    add("empty", 0, {
      severity: "error", source: "spec", message: "The file is empty.",
      why: "At least an H1 with the site or project name is required.", fix: "Add “# Your site name”.",
    });
  } else if (isHtml) {
    add("html", 1, {
      severity: "error", source: "spec", message: "This is an HTML page, not a Markdown file.",
      why: "Servers often answer a missing /llms.txt with a styled error page or the home page.",
      fix: "Serve a plain Markdown file at this URL.",
    });
  } else {
    if (!doc.titleLine) {
      add("missing-h1", 1, {
        severity: "error", source: "spec", message: "The H1 title is missing.",
        why: "It is the only required part of an llms.txt file.", fix: "Start the file with “# Your site name”.",
      });
    }
    for (const found of doc.issues) {
      // "No H1" already explains everything that precedes it.
      if (found.code === "content-before-h1" && !doc.titleLine) continue;
      if (found.code === "content-before-h1" && findings.some((f) => f.code === found.code)) continue;
      const template = { ...RULES[found.code] };
      if (found.code === "content-before-h1") template.autoFix = "move-h1";
      if (found.code === "item-without-link" && /^<?https?:\/\/[^\s>]+>?$/.test(found.detail ?? "")) {
        template.autoFix = "list-link";
      }
      add(found.code, found.line, template);
    }
  }

  const stats: Stats = {
    bytes: new TextEncoder().encode(text).length,
    characters: text.length,
    words: normalized.split(/\s+/).filter(Boolean).length,
    lines: normalized ? normalized.split("\n").length : 0,
    estimatedTokens: Math.ceil(normalized.length / 4),
    headings: doc.headings,
    sections: doc.sections.length,
    links: 0,
    relativeLinks: 0,
    absoluteLinks: 0,
    duplicateLinks: 0,
  };

  if (!empty && !isHtml) {
    const seen = new Map<string, number>();
    const names = new Set<string>();
    let withoutNotes = 0;
    for (const section of doc.sections) {
      const key = section.name.toLowerCase();
      if (key && names.has(key)) {
        add("duplicate-section", section.line, {
          severity: "warning", source: "advice", message: `The section “${section.name}” appears twice.`,
          why: "Readers may stop at the first match.", fix: "Merge the two sections.",
        });
      }
      names.add(key);
      if (!section.links.length) {
        add("empty-section", section.line, {
          severity: "warning", source: "advice", message: `The section “${section.name || "(unnamed)"}” has no links.`,
          why: "An H2 section exists to hold a file list.", fix: "Add links or remove the section.",
        });
      }
      if (GENERIC_SECTION.test(section.name)) {
        add("vague-section", section.line, {
          severity: "info", source: "advice", message: `“${section.name}” does not say what the links are.`,
          why: "Agents choose what to open from section names.", fix: "Use a name such as Docs, API Reference or Guides.",
        });
      }
      for (const link of section.links) {
        stats.links++;
        const absolute = /^[a-z][a-z0-9+.-]*:/i.test(link.url);
        if (absolute) stats.absoluteLinks++;
        else stats.relativeLinks++;
        if (!link.notes) withoutNotes++;
        if (absolute && !/^https?:/i.test(link.url)) {
          add("non-web-link", link.line, {
            severity: "warning", source: "advice", message: `This link does not use http or https: ${link.url}`,
            why: "Agents generally cannot fetch it.", fix: "Link to a web page instead.",
          });
        } else if (/^http:/i.test(link.url)) {
          add("http-link", link.line, {
            severity: "warning", source: "advice", message: "This link uses unencrypted http.",
            why: "Some clients refuse or redirect it.", fix: "Use the https address if the site supports it.",
          });
        }
        const target = (resolveLink(link.url, doc, sourceUrl) || link.url).replace(/#.*$/, "");
        const first = seen.get(target);
        if (first !== undefined) {
          stats.duplicateLinks++;
          add("duplicate-link", link.line, {
            severity: "warning", source: "advice", message: `Same destination as line ${first}: ${link.url}`,
            why: "Repeated links spend context without adding information.", fix: "Remove the repeat.",
            autoFix: "remove-line",
          });
        } else seen.set(target, link.line);
      }
    }
    if (doc.titleLine && !doc.summary) {
      add("no-summary", doc.titleLine, {
        severity: "warning", source: "advice", message: "There is no summary blockquote.",
        why: "It is optional, but it tells a reader what the site is before any link is opened.",
        fix: "Add “> One or two sentences about the site” under the title.",
      });
    }
    if (!doc.sections.length) {
      add("no-sections", 0, {
        severity: "info", source: "advice", message: "There are no H2 file lists.",
        why: "The file is allowed without them, but it then points to nothing.", fix: "Add a section such as ## Docs with links.",
      });
    }
    if (withoutNotes) {
      add("missing-notes", 0, {
        severity: "info", source: "advice",
        message: `${withoutNotes} of ${stats.links} links have no description.`,
        why: "Notes help an agent pick the right page.", fix: "Add “: what this page covers” after each link.",
      });
    }
    if (stats.bytes > 100_000) {
      add("large-file", 0, {
        severity: "warning", source: "advice",
        message: `The file is about ${stats.estimatedTokens.toLocaleString("en-US")} tokens.`,
        why: "An index this long competes with the pages it points to for context.",
        fix: "Keep the most useful pages, or add a separate llms.txt in a subpath.",
      });
    }
  }

  findings.sort((a, b) => a.line - b.line);
  const counts = { error: 0, warning: 0, info: 0 };
  for (const finding of findings) counts[finding.severity]++;
  return { valid: counts.error === 0, findings, counts, stats, doc };
}

/** Applies one mechanical fix. Never invents content. */
export function applyFix(text: string, fix: FixId, line: number): string {
  const lines = normalizeText(text).split("\n");
  const index = line - 1;
  if (index < 0 || index >= lines.length) return text;
  if (fix === "remove-line") lines.splice(index, 1);
  if (fix === "demote-h1") {
    if (/^ {0,3}#\s/.test(lines[index])) lines[index] = lines[index].replace("#", "##");
    else if (/^=+\s*$/.test(lines[index + 1] ?? "")) lines.splice(index, 2, `## ${lines[index].trim()}`);
  }
  if (fix === "add-colon") lines[index] = lines[index].replace(/(\]\((?:[^()]|\([^()]*\))*\))\s*[-–—]?\s*/, "$1: ");
  if (fix === "list-link") {
    lines[index] = lines[index].replace(/<?(https?:\/\/[^\s>]+)>?\s*$/, (_, url: string) => `[${url}](${url})`);
  }
  if (fix === "move-h1") {
    const at = lines.findIndex((l) => /^ {0,3}#\s+\S/.test(l));
    if (at > 0) {
      const [title] = lines.splice(at, 1);
      lines.unshift(title, "");
    }
  }
  return lines.join("\n");
}

export function reportMarkdown(result: ValidationResult, source: string): string {
  const { stats, counts, findings, valid } = result;
  return [
    "# llms.txt validation report",
    "",
    `- Source: ${source}`,
    `- Structure (llmstxt.org v2.1): ${valid ? "valid" : "invalid"}`,
    `- Errors: ${counts.error}, warnings: ${counts.warning}, information: ${counts.info}`,
    `- ${stats.sections} sections, ${stats.links} links, ${stats.bytes} bytes, about ${stats.estimatedTokens} tokens (estimate)`,
    "",
    "Link availability is not covered by this report.",
    "",
    ...findings.map(
      (f) => `- **${f.severity}** (${f.source})${f.line ? ` line ${f.line}` : ""}: ${f.message} Fix: ${f.fix}`
    ),
    "",
  ].join("\n");
}
