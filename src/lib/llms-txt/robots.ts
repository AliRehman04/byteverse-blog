// robots.txt matching as described in RFC 9309, plus the AI-related tokens each vendor documents.

export interface RobotsRule {
  allow: boolean;
  path: string;
  line: number;
}

export interface RobotsFile {
  groups: { agents: string[]; rules: RobotsRule[] }[];
  sitemaps: string[];
}

export function parseRobots(text: string): RobotsFile {
  const file: RobotsFile = { groups: [], sitemaps: [] };
  let group: RobotsFile["groups"][number] | null = null;
  let collectingAgents = false;
  text.replace(/^\uFEFF/, "").split(/\r\n?|\n/).forEach((raw, index) => {
    const match = /^\s*([A-Za-z-]+)\s*:\s*(.*?)\s*$/.exec(raw.replace(/#.*$/, ""));
    if (!match) return;
    const key = match[1].toLowerCase();
    const value = match[2];
    if (key === "sitemap") {
      if (value) file.sitemaps.push(value);
    } else if (key === "user-agent") {
      if (!collectingAgents || !group) {
        group = { agents: [], rules: [] };
        file.groups.push(group);
      }
      group.agents.push(value.toLowerCase());
      collectingAgents = true;
    } else if (key === "allow" || key === "disallow") {
      collectingAgents = false;
      // An empty Disallow restricts nothing.
      if (group && value) group.rules.push({ allow: key === "allow", path: value, line: index + 1 });
    }
  });
  return file;
}

function matches(pattern: string, path: string): boolean {
  const anchored = pattern.endsWith("$");
  const parts = (anchored ? pattern.slice(0, -1) : pattern).split("*");
  if (!path.startsWith(parts[0])) return false;
  let at = parts[0].length;
  for (let i = 1; i < parts.length; i++) {
    if (anchored && i === parts.length - 1) return path.endsWith(parts[i]) && path.length - parts[i].length >= at;
    const found = path.indexOf(parts[i], at);
    if (found < 0) return false;
    at = found + parts[i].length;
  }
  return !anchored || at === path.length;
}

export function checkAccess(file: RobotsFile, token: string, path: string) {
  const name = token.toLowerCase();
  const own = file.groups.filter((g) => g.agents.includes(name));
  const used = own.length ? own : file.groups.filter((g) => g.agents.includes("*"));
  let best: RobotsRule | undefined;
  for (const rule of used.flatMap((g) => g.rules)) {
    if (!matches(rule.path, path)) continue;
    // Longest path wins; Allow wins a tie.
    if (!best || rule.path.length > best.path.length || (rule.path.length === best.path.length && rule.allow)) best = rule;
  }
  return {
    allowed: best ? best.allow : true,
    rule: best,
    group: own.length ? ("own" as const) : used.length ? ("wildcard" as const) : ("none" as const),
    disallowed: used.flatMap((g) => g.rules).filter((r) => !r.allow).map((r) => r.path),
  };
}

export type CrawlerPurpose = "search" | "user" | "training" | "control";

export interface Crawler {
  token: string;
  vendor: string;
  purpose: CrawlerPurpose;
  note: string;
  docs: string;
}

const OPENAI = "https://developers.openai.com/api/docs/bots";
const ANTHROPIC = "https://support.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-prevent-crawling";
const GOOGLE = "https://developers.google.com/search/docs/crawling-indexing/google-common-crawlers";
const PERPLEXITY = "https://docs.perplexity.ai/guides/bots";
const APPLE = "https://support.apple.com/en-us/119829";
const META = "https://developers.facebook.com/docs/sharing/webmasters/crawler/";

/** Read from the vendors' own pages on 2026-12-30. */
export const CRAWLERS_CHECKED = "2026-12-30";
export const AI_CRAWLERS: Crawler[] = [
  { token: "OAI-SearchBot", vendor: "OpenAI", purpose: "search", note: "Surfaces sites in ChatGPT search.", docs: OPENAI },
  { token: "Claude-SearchBot", vendor: "Anthropic", purpose: "search", note: "Improves search result quality.", docs: ANTHROPIC },
  { token: "PerplexityBot", vendor: "Perplexity", purpose: "search", note: "Surfaces sites in Perplexity results.", docs: PERPLEXITY },
  { token: "Googlebot", vendor: "Google", purpose: "search", note: "Google Search crawler.", docs: GOOGLE },
  { token: "Applebot", vendor: "Apple", purpose: "search", note: "Spotlight, Siri and Safari; data may also train Apple models.", docs: APPLE },
  { token: "ChatGPT-User", vendor: "OpenAI", purpose: "user", note: "Fetches a page a user asked about. OpenAI says robots.txt rules may not apply.", docs: OPENAI },
  { token: "Claude-User", vendor: "Anthropic", purpose: "user", note: "Fetches a page to answer a user’s question.", docs: ANTHROPIC },
  { token: "Perplexity-User", vendor: "Perplexity", purpose: "user", note: "Perplexity says this fetcher generally ignores robots.txt.", docs: PERPLEXITY },
  { token: "meta-externalfetcher", vendor: "Meta", purpose: "user", note: "User-requested fetches. Meta says it may bypass robots.txt.", docs: META },
  { token: "GPTBot", vendor: "OpenAI", purpose: "training", note: "Content that may train models.", docs: OPENAI },
  { token: "ClaudeBot", vendor: "Anthropic", purpose: "training", note: "Content that may train models.", docs: ANTHROPIC },
  { token: "meta-externalagent", vendor: "Meta", purpose: "training", note: "Model training or content indexing.", docs: META },
  { token: "CCBot", vendor: "Common Crawl", purpose: "training", note: "Builds a public web dataset that is widely reused.", docs: "https://commoncrawl.org/ccbot" },
  { token: "Google-Extended", vendor: "Google", purpose: "control", note: "Not a separate crawler: controls use of crawled content for Gemini. Does not affect Search.", docs: GOOGLE },
  { token: "Applebot-Extended", vendor: "Apple", purpose: "control", note: "Does not crawl: opts content out of Apple model training.", docs: APPLE },
];
