"use client";

import { useDeferredValue, useMemo, useRef, useState } from "react";
import { CheckCircle2, Loader2, Search, Upload, XCircle } from "lucide-react";
import { resolveLink } from "@/lib/llms-txt/parse";
import { applyFix, reportMarkdown, validateLlmsTxt, type Finding, type Severity } from "@/lib/llms-txt/validate";
import { Badge, CopyDownload, Notice, download, ghost, input, panel, post, primary, type Tone } from "./shared";

const MAX_UPLOAD = 500_000;

const SAMPLE = `# Example Docs

> Documentation for the Example API.

Base URL: https://example.com/docs/

## Guides

- [Quickstart](quickstart.md): Install and make a first request
- [Authentication](auth.md): Create and rotate API keys

## Reference

- [REST API](https://example.com/docs/api.md): Endpoints and errors
`;

const BROKEN = `Welcome to our site
# Example Docs
# Second title

## Links
- https://example.com/docs
- [Pricing](https://example.com/pricing) plans and limits
- [Blog](https://example.com/blog
- [Pricing again](https://example.com/pricing)

## Empty
`;

interface LiveFile {
  found: boolean;
  url?: string;
  status?: number;
  redirects?: { from: string; status: number; to: string }[];
  contentType?: string;
  bytes?: number;
  truncated?: boolean;
  utf8?: boolean;
  content?: string;
  tried: { url: string; result: string }[];
}

const TONE: Record<Severity, Tone> = { error: "red", warning: "amber", info: "blue" };
const LABEL: Record<Severity, string> = { error: "Must fix", warning: "Should fix", info: "Tip" };

export function Validator({
  text,
  sourceUrl,
  onChange,
}: {
  text: string;
  sourceUrl: string;
  onChange: (text: string, sourceUrl?: string) => void;
}) {
  const deferred = useDeferredValue(text);
  const result = useMemo(() => validateLlmsTxt(deferred, sourceUrl), [deferred, sourceUrl]);
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [live, setLive] = useState<LiveFile | null>(null);
  const [filter, setFilter] = useState<Severity | "all">("all");
  const [history, setHistory] = useState<string[]>([]);
  const editor = useRef<HTMLTextAreaElement>(null);
  const shown = result.findings.filter((f) => filter === "all" || f.severity === filter);
  const { doc, stats, counts } = result;

  const replace = (next: string, source = "") => {
    setHistory([]);
    setLive(null);
    setError("");
    onChange(next, source);
  };

  const fetchLive = async () => {
    if (!url.trim() || busy) return;
    setBusy(true);
    setError("");
    setLive(null);
    try {
      const data = await post<LiveFile>("/api/tools/llms-txt/validate", { url });
      if (data.found) replace(data.content ?? "", data.url);
      else onChange("", "");
      setLive(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const upload = async (file?: File) => {
    if (!file) return;
    if (file.size > MAX_UPLOAD) return setError("Files up to 500 KB can be checked.");
    replace(await file.text());
  };

  const fix = (finding: Finding) => {
    const next = applyFix(text, finding.autoFix!, finding.line);
    setHistory((h) => [...h, text]);
    onChange(next, sourceUrl);
  };

  const jump = (line: number) => {
    const area = editor.current;
    if (!area) return;
    const lines = area.value.split("\n");
    const start = lines.slice(0, line - 1).join("\n").length + (line > 1 ? 1 : 0);
    area.focus();
    area.setSelectionRange(start, start + (lines[line - 1]?.length ?? 0));
    const height = parseFloat(getComputedStyle(area).lineHeight) || 20;
    area.scrollTop = Math.max(0, (line - 4) * height);
    area.scrollIntoView({ block: "nearest" });
  };

  return (
    <div className="space-y-5">
      <div className={`${panel} space-y-3`}>
        <div>
          <h3 className="text-base font-bold">Check an llms.txt file for mistakes</h3>
          <p className="text-sm text-muted-foreground">Choose one way: enter your website, upload the file, or paste the text in the box below.</p>
        </div>
        <form
          className="flex flex-col gap-2 sm:flex-row"
          onSubmit={(e) => {
            e.preventDefault();
            fetchLive();
          }}
        >
          <label className="sr-only" htmlFor="live-url">Website or llms.txt address</label>
          <input id="live-url" className={input} value={url} onChange={(e) => setUrl(e.target.value)} placeholder="example.com or https://example.com/docs/llms.txt" inputMode="url" />
          <button type="submit" className={`${primary} whitespace-nowrap`} disabled={busy || !url.trim()}>
            {busy ? <Loader2 size={15} className="animate-spin" aria-hidden /> : <Search size={15} aria-hidden />} Check my website
          </button>
        </form>
        <div className="flex flex-wrap gap-2">
          <label className={`${ghost} cursor-pointer focus-within:ring-2 focus-within:ring-primary`}>
            <Upload size={14} aria-hidden /> Upload .txt or .md
            <input type="file" accept=".txt,.md,text/plain,text/markdown" className="sr-only" onChange={(e) => { upload(e.target.files?.[0]); e.target.value = ""; }} />
          </label>
          <button type="button" className={ghost} onClick={() => replace(SAMPLE)}>Try a correct example</button>
          <button type="button" className={ghost} onClick={() => replace(BROKEN)}>Try an example with mistakes</button>
          <button type="button" className={ghost} onClick={() => replace("")} disabled={!text}>Clear</button>
        </div>
        <p className="text-xs text-muted-foreground">Pasted and uploaded text is checked in your browser. A live check sends only the address to our server.</p>
      </div>

      {error && <Notice tone="red">{error}</Notice>}
      {live && !live.found && (
        <Notice tone="amber">
          No llms.txt was returned.
          {live.tried.map((t) => <span key={t.url} className="block break-all text-xs">{t.url}: {t.result}</span>)}
        </Notice>
      )}
      {live?.found && (
        <Notice tone={/^text\/(plain|markdown)/i.test(live.contentType ?? "") && live.utf8 ? "green" : "amber"}>
          <span className="block break-all font-medium">Live file: {live.url}</span>
          HTTP {live.status} · {live.contentType || "no content type"} · {live.bytes?.toLocaleString("en-US")} bytes
          {live.redirects?.map((r) => <span key={r.from} className="block break-all">Redirected ({r.status}) from {r.from}</span>)}
          {!/^text\/(plain|markdown)/i.test(live.contentType ?? "") && <span className="block">Serve it as text/plain or text/markdown.</span>}
          {!live.utf8 && <span className="block">The bytes are not valid UTF-8.</span>}
          {live.truncated && <span className="block">Only the first 500 KB were checked.</span>}
        </Notice>
      )}

      {(text.trim() || live?.found) && (
        <div aria-live="polite">
          <Notice tone={result.valid ? (counts.warning ? "amber" : "green") : "red"}>
            <strong className="flex items-center gap-2 text-base">
              {result.valid ? <CheckCircle2 size={20} aria-hidden /> : <XCircle size={20} aria-hidden />}
              {result.valid ? "Your file format is correct" : "Your file has mistakes"}
            </strong>
            <span className="block">
              {counts.error} must fix · {counts.warning} should fix · {counts.info} tips.
              {result.findings.length > 0 && " The details are below the file."} Links are tested separately in “Test links”.
            </span>
          </Notice>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="llms-editor" className="text-sm font-bold">File text (you can edit it)</label>
            <CopyDownload text={text} />
          </div>
          <textarea
            id="llms-editor"
            ref={editor}
            className={`${input} h-96 font-mono leading-5`}
            wrap="off"
            spellCheck={false}
            value={text}
            placeholder={"# Your site name\n\n> Short summary\n\n## Docs\n\n- [Page](https://example.com/page): what it covers"}
            onChange={(e) => onChange(e.target.value, sourceUrl)}
          />
        </div>
        <div className="min-w-0 space-y-2">
          <h3 className="text-sm font-bold">What an AI tool reads</h3>
          <div className="h-96 overflow-auto break-words rounded-lg border border-border bg-card p-4 text-sm">
            {!doc.title && !doc.sections.length && <p className="text-muted-foreground">Add a file and its title, description and links show up here.</p>}
            {doc.title && <p className="text-lg font-bold">{doc.title}</p>}
            {doc.summary && <p className="mt-1 border-l-2 border-primary/40 pl-3 text-muted-foreground">{doc.summary}</p>}
            {doc.details.length > 0 && <pre className="mt-3 whitespace-pre-wrap font-sans text-muted-foreground">{doc.details.join("\n")}</pre>}
            {doc.sections.map((section) => (
              <div key={section.line} className="mt-4">
                <p className="font-semibold">{section.name}</p>
                {section.intro && <p className="text-muted-foreground">{section.intro}</p>}
                <ul className="mt-1 list-disc space-y-1 pl-5">
                  {section.links.map((link) => {
                    const href = resolveLink(link.url, doc, sourceUrl);
                    return (
                      <li key={link.line}>
                        {href ? <a href={href} target="_blank" rel="noopener noreferrer nofollow" className="text-primary hover:underline">{link.title}</a> : <span title="No base URL to resolve this relative link">{link.title} ({link.url})</span>}
                        {link.notes && <span className="text-muted-foreground">: {link.notes}</span>}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </div>

      {text.trim() || live?.found ? (
        <section className="space-y-4" aria-label="Validation results">
          <div className="flex flex-wrap items-center gap-2">
            {(["all", "error", "warning", "info"] as const).map((value) => (
              <button key={value} type="button" aria-pressed={filter === value} className={`${ghost} ${filter === value ? "bg-muted" : ""}`} onClick={() => setFilter(value)}>
                {value === "all" ? "All" : LABEL[value]} ({value === "all" ? result.findings.length : counts[value]})
              </button>
            ))}
            <span className="grow" />
            {history.length > 0 && (
              <button type="button" className={ghost} onClick={() => { onChange(history[history.length - 1], sourceUrl); setHistory((h) => h.slice(0, -1)); }}>Undo fix</button>
            )}
            <button type="button" className={ghost} onClick={() => download("llms-txt-report.md", reportMarkdown(result, sourceUrl || "pasted text"), "text/markdown")}>Report (.md)</button>
            <button type="button" className={ghost} onClick={() => download("llms-txt-report.json", JSON.stringify({ source: sourceUrl || "pasted text", valid: result.valid, counts, stats, findings: result.findings }, null, 2), "application/json")}>Report (.json)</button>
          </div>
          {!shown.length && <p className="text-sm text-muted-foreground">No findings in this view.</p>}
          <ul className="space-y-2">
            {shown.map((finding, i) => (
              <li key={`${finding.code}-${finding.line}-${i}`} className={`${panel} space-y-1 text-sm`}>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={TONE[finding.severity]}>{LABEL[finding.severity]}</Badge>
                  <Badge tone="gray">{finding.source === "spec" ? "Required by the format" : "Our suggestion"}</Badge>
                  {finding.line > 0 && (
                    <button type="button" className="text-xs text-primary underline" onClick={() => jump(finding.line)}>Line {finding.line}</button>
                  )}
                </div>
                <p className="break-words font-medium">{finding.message}</p>
                <p className="text-muted-foreground">{finding.why}</p>
                <p><span className="font-medium">How to fix:</span> {finding.fix}</p>
                {finding.autoFix && <button type="button" className={ghost} onClick={() => fix(finding)}>Fix it for me</button>}
              </li>
            ))}
          </ul>
          <details>
            <summary className="cursor-pointer text-sm text-muted-foreground">File details (size, links, tokens)</summary>
          <dl className="mt-2 grid grid-cols-2 gap-2 text-center sm:grid-cols-4 lg:grid-cols-8">
            {[
              ["Headings", stats.headings], ["Sections", stats.sections], ["Links", stats.links],
              ["Relative / absolute", `${stats.relativeLinks} / ${stats.absoluteLinks}`], ["Duplicates", stats.duplicateLinks],
              ["Words", stats.words], ["Bytes", stats.bytes], ["Tokens (estimate)", stats.estimatedTokens],
            ].map(([label, value]) => (
              <div key={label} className="rounded-lg border border-border bg-card p-2">
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd className="font-bold">{value}</dd>
              </div>
            ))}
          </dl>
          </details>
        </section>
      ) : null}
    </div>
  );
}
