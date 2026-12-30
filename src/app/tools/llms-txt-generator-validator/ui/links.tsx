"use client";

import { useMemo, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import type { LinkResult, LinkState } from "@/lib/llms-txt/discover";
import { parseLlmsTxt, resolveLink } from "@/lib/llms-txt/parse";
import { Badge, Notice, chunks, download, ghost, panel, post, primary, type Tone } from "./shared";

const MAX_LINKS = 180;
const TONE: Record<LinkState, Tone> = { ok: "green", redirect: "blue", broken: "red", unverified: "amber" };
const LABEL: Record<LinkState, string> = { ok: "Working", redirect: "Redirected", broken: "Broken", unverified: "Not verified" };

const cell = (value: string | number) => {
  const text = String(value);
  // Stop spreadsheet apps from running a cell as a formula.
  return `"${(/^[=+\-@\t\r]/.test(text) ? `'${text}` : text).replace(/"/g, '""')}"`;
};

export function LinkCheck({ text, sourceUrl, from, onCreate }: { text: string; sourceUrl: string; from: string; onCreate: () => void }) {
  const links = useMemo(() => {
    const doc = parseLlmsTxt(text);
    const unique = new Map<string, { url: string; written: string; lines: number[] }>();
    for (const link of doc.sections.flatMap((s) => s.links)) {
      const url = resolveLink(link.url, doc, sourceUrl);
      const key = url || link.url;
      const entry = unique.get(key) ?? { url, written: link.url, lines: [] };
      entry.lines.push(link.line);
      unique.set(key, entry);
    }
    return [...unique.values()];
  }, [text, sourceUrl]);

  const [results, setResults] = useState<Record<string, LinkResult>>({});
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<LinkState | "all">("all");
  const stopped = useRef(false);

  const checkable = links.filter((l) => l.url).slice(0, MAX_LINKS);
  const rows = links.map((link) => ({
    ...link,
    result: !link.url
      ? ({ state: "unverified", status: 0, detail: "Relative or non-web link. Add a Base URL line so it can be resolved." } as LinkResult)
      : results[link.url],
  }));
  const counts = { ok: 0, redirect: 0, broken: 0, unverified: 0 };
  for (const row of rows) if (row.result) counts[row.result.state]++;
  const duplicates = links.reduce((sum, l) => sum + l.lines.length - 1, 0);

  const run = async () => {
    stopped.current = false;
    setError("");
    setResults({});
    let done = 0;
    for (const group of chunks(checkable, 6)) {
      if (stopped.current) break;
      setProgress(`Checked ${done} of ${checkable.length}…`);
      try {
        const data = await post<{ results: LinkResult[] }>("/api/tools/llms-txt/links", { urls: group.map((l) => l.url) });
        setResults((all) => ({ ...all, ...Object.fromEntries(data.results.map((r) => [r.url, r])) }));
      } catch (e) {
        setError((e as Error).message);
        break;
      }
      done += group.length;
    }
    setProgress("");
  };

  if (!links.length) {
    return (
      <div className={`${panel} space-y-3 text-center`}>
        <h3 className="text-base font-bold">No links to test yet</h3>
        <p className="text-sm text-muted-foreground">Add pages in “Create a file”, or load your file in “Check a file”. Then come back here.</p>
        <button type="button" className={primary} onClick={onCreate}>Create a file</button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className={`${panel} space-y-3`}>
        <div>
          <h3 className="text-base font-bold">Find broken links</h3>
          <p className="text-sm text-muted-foreground">Testing links from {from}. We open each page and tell you if it works.</p>
        </div>
        <p className="text-sm">
          {links.length} unique links{duplicates > 0 && `, plus ${duplicates} repeated`}. Their addresses are sent to our server for the test.
          {links.length > MAX_LINKS && ` The first ${MAX_LINKS} are checked.`}
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" className={primary} onClick={run} disabled={!!progress || !checkable.length}>
            {progress && <Loader2 size={15} className="animate-spin" aria-hidden />} Test all links
          </button>
          {progress && <button type="button" className={ghost} onClick={() => { stopped.current = true; }}>Stop</button>}
          <span role="status" className="text-xs text-muted-foreground">{progress}</span>
        </div>
      </div>
      {error && <Notice tone="red">{error}</Notice>}
      <div className="flex flex-wrap items-center gap-2">
        {(["all", "ok", "redirect", "broken", "unverified"] as const).map((value) => (
          <button key={value} type="button" aria-pressed={filter === value} className={`${ghost} ${filter === value ? "bg-muted" : ""}`} onClick={() => setFilter(value)}>
            {value === "all" ? `All (${links.length})` : `${LABEL[value]} (${counts[value]})`}
          </button>
        ))}
        <span className="grow" />
        <button
          type="button"
          className={ghost}
          disabled={!Object.keys(results).length}
          onClick={() =>
            download(
              "llms-txt-links.csv",
              ["url,state,http_status,final_url,detail,lines", ...rows.map((r) => [r.url || r.written, r.result?.state ?? "not checked", r.result?.status ?? "", r.result?.finalUrl ?? "", r.result?.detail ?? "", r.lines.join(" ")].map(cell).join(","))].join("\r\n"),
              "text/csv;charset=utf-8"
            )
          }
        >
          Export CSV
        </button>
      </div>
      <ul className="space-y-2">
        {rows.filter((r) => filter === "all" || r.result?.state === filter).map((row) => (
          <li key={row.url || row.written} className="rounded-lg border border-border bg-card p-3 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={row.result ? TONE[row.result.state] : "gray"}>{row.result ? LABEL[row.result.state] : "Not checked"}</Badge>
              <span className="text-xs text-muted-foreground">line {row.lines.join(", ")}</span>
            </div>
            <p className="mt-1 break-all font-mono text-xs">{row.url || row.written}</p>
            {row.result?.detail && <p className="mt-1 break-all text-xs text-muted-foreground">{row.result.detail}</p>}
          </li>
        ))}
      </ul>
      <p className="text-xs text-muted-foreground">Fix a link in “Check a file” or “Create a file”, then test again. Sites that block automated requests show as not verified, not broken.</p>
    </div>
  );
}
