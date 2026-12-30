"use client";

import { useState } from "react";
import { Loader2, Search } from "lucide-react";
import { AI_CRAWLERS, CRAWLERS_CHECKED, checkAccess, parseRobots, type CrawlerPurpose } from "@/lib/llms-txt/robots";
import { Badge, Notice, input, panel, post, primary } from "./shared";

interface RobotsResponse {
  url: string;
  status: number;
  truncated: boolean;
  html: boolean;
  content: string;
}

const GROUPS: [CrawlerPurpose, string][] = [
  ["search", "Bots that list you in AI search"],
  ["user", "Bots that open a page when a person asks"],
  ["training", "Bots that collect data to train AI models"],
  ["control", "Opt-out names (not separate bots)"],
];

export function Crawlers() {
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [data, setData] = useState<RobotsResponse | null>(null);
  const robots = data ? parseRobots(data.content) : null;
  // A 5xx or 429 answer means the rules are unknown, not that everything is open.
  const unknown = !!data && (data.status >= 500 || data.status === 429);

  const run = async () => {
    if (!url.trim() || busy) return;
    setBusy(true);
    setError("");
    setData(null);
    try {
      setData(await post<RobotsResponse>("/api/tools/llms-txt/robots", { url }));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className={`${panel} space-y-3`}>
      <div>
        <h3 className="text-base font-bold">Can AI bots visit your website?</h3>
        <p className="text-sm text-muted-foreground">Your robots.txt file tells bots what they may open. Enter your website to see the answer for each AI bot.</p>
      </div>
      <form
        className="flex flex-col gap-2 sm:flex-row"
        onSubmit={(e) => {
          e.preventDefault();
          run();
        }}
      >
        <label className="sr-only" htmlFor="robots-url">Website address</label>
        <input id="robots-url" className={input} value={url} onChange={(e) => setUrl(e.target.value)} placeholder="example.com" inputMode="url" />
        <button type="submit" className={`${primary} whitespace-nowrap`} disabled={busy || !url.trim()}>
          {busy ? <Loader2 size={15} className="animate-spin" aria-hidden /> : <Search size={15} aria-hidden />} Check bot access
        </button>
      </form>
      </div>
      {error && <Notice tone="red">{error}</Notice>}
      {data && (
        <Notice tone={unknown ? "amber" : "blue"}>
          <span className="block break-all">{data.url}: HTTP {data.status}</span>
          {unknown && "The file could not be read, so access is unknown. Crawlers may treat this as blocked."}
          {!unknown && data.status >= 400 && "No robots.txt: crawlers that follow the standard treat every path as open."}
          {data.html && "This address returns an HTML page instead of a robots.txt file, so it holds no rules."}
          {data.truncated && " Only the first 500 KB were read."}
        </Notice>
      )}
      {data && robots && !unknown && (
        <>
          {GROUPS.map(([purpose, label]) => (
            <section key={purpose} className={panel}>
              <h3 className="mb-2 text-sm font-semibold">{label}</h3>
              <ul className="divide-y divide-border">
                {AI_CRAWLERS.filter((c) => c.purpose === purpose).map((crawler) => {
                  const home = checkAccess(robots, crawler.token, "/");
                  const file = checkAccess(robots, crawler.token, "/llms.txt");
                  const partial = home.allowed && home.disallowed.length > 0;
                  return (
                    <li key={crawler.token} className="space-y-1 py-2 text-sm">
                      <div className="flex flex-wrap items-center gap-2">
                        <a href={crawler.docs} target="_blank" rel="noopener noreferrer" className="font-mono font-medium hover:underline">{crawler.token}</a>
                        <span className="text-xs text-muted-foreground">{crawler.vendor}</span>
                        <Badge tone={home.allowed ? (partial ? "amber" : "green") : "red"}>
                          {home.allowed ? (partial ? "Home page allowed, some paths blocked" : "Allowed") : "Home page blocked"}
                        </Badge>
                        {!file.allowed && <Badge tone="red">llms.txt blocked</Badge>}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {crawler.note}{" "}
                        {home.group === "own" ? "Has its own group." : home.group === "wildcard" ? "Follows the * group." : "No rule applies."}
                        {home.rule && ` Line ${home.rule.line}: ${home.rule.allow ? "Allow" : "Disallow"} ${home.rule.path}`}
                        {partial && ` Blocked paths: ${home.disallowed.slice(0, 5).join(", ")}${home.disallowed.length > 5 ? "…" : ""}`}
                      </p>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
          <div className={`${panel} space-y-2 text-sm`}>
            <h3 className="font-semibold">Sitemaps declared</h3>
            {robots.sitemaps.length ? robots.sitemaps.map((s) => <p key={s} className="break-all text-xs">{s}</p>) : <p className="text-xs text-muted-foreground">None.</p>}
            {data.content && (
              <details>
                <summary className="cursor-pointer text-xs">Show the robots.txt file</summary>
                <pre className="mt-2 max-h-72 overflow-auto rounded-lg bg-muted p-3 text-xs">{data.content}</pre>
              </details>
            )}
          </div>
        </>
      )}
      <p className="text-xs text-muted-foreground">
        This reads published rules only. It cannot see firewall or bot-protection blocks, whether a crawler has visited, or whether your content is cited. Crawler names were taken from each vendor’s documentation on {CRAWLERS_CHECKED}.
      </p>
    </div>
  );
}
