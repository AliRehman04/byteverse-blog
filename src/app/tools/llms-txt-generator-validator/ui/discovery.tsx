"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Loader2, Search, Upload } from "lucide-react";
import { newId, parseSitemap, selectedByDefault, suggestSection, titleFromUrl, type Draft } from "@/lib/llms-txt/build";
import type { Discovery, PageInfo } from "@/lib/llms-txt/discover";
import { Notice, chunks, ghost, input, panel, post, primary } from "./shared";

const MAX_IMPORT = 200;
const VISIBLE = 300;

interface Candidate {
  url: string;
  lastmod: string;
  section: string;
  selected: boolean;
}

const toCandidates = (pages: { url: string; lastmod: string }[]): Candidate[] => {
  const candidates = pages.map((page) => ({ ...page, section: suggestSection(page.url), selected: false }));
  // Tick up to 60, one section at a time, so a large blog cannot crowd out everything else.
  const queues = new Map<string, Candidate[]>();
  for (const page of candidates) {
    if (!selectedByDefault(page.section)) continue;
    const queue = queues.get(page.section);
    if (queue) queue.push(page);
    else queues.set(page.section, [page]);
  }
  for (let round = 0, ticked = 0; ticked < 60 && [...queues.values()].some((q) => round < q.length); round++) {
    for (const queue of queues.values()) {
      if (round < queue.length && ticked < 60) {
        queue[round].selected = true;
        ticked++;
      }
    }
  }
  return candidates;
};

/** Appends imported pages without touching anything already written. */
function merge(draft: Draft, siteName: string, description: string, pages: (PageInfo & { section: string })[]): Draft {
  const known = new Set(draft.sections.flatMap((s) => s.links.map((l) => l.url)));
  const sections = draft.sections
    .map((s) => ({ ...s, links: s.links.filter((l) => l.url || l.title || l.notes) }))
    .filter((s) => s.links.length || s.intro);
  for (const page of pages) {
    const url = page.finalUrl || page.url;
    if (known.has(url)) continue;
    known.add(url);
    let section = sections.find((s) => s.name.toLowerCase() === page.section.toLowerCase());
    if (!section) sections.push((section = { id: newId(), name: page.section, intro: "", links: [] }));
    const title = page.title.split(/\s+[|–—]\s+/)[0] || titleFromUrl(url);
    section.links.push({ id: newId(), url, title, notes: page.description });
  }
  return { ...draft, name: draft.name || siteName, summary: draft.summary || description, sections };
}

export function DiscoveryPanel({ draft, setDraft }: { draft: Draft; setDraft: (draft: Draft) => void }) {
  const [site, setSite] = useState("");
  const [sitemap, setSitemap] = useState("");
  const [maxPages, setMaxPages] = useState(300);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [found, setFound] = useState<Discovery | null>(null);
  const [pages, setPages] = useState<Candidate[]>([]);
  const [include, setInclude] = useState("");
  const [exclude, setExclude] = useState("");
  const [skipNoindex, setSkipNoindex] = useState(true);
  const [report, setReport] = useState<string[]>([]);
  const latestDraft = useRef(draft);
  // Importing takes a while; merge into whatever the draft is when it finishes.
  useEffect(() => {
    latestDraft.current = draft;
  }, [draft]);

  const visible = useMemo(() => {
    const out = exclude.split(",").map((v) => v.trim().toLowerCase()).filter(Boolean);
    const needle = include.trim().toLowerCase();
    return pages.filter((p) => {
      const url = p.url.toLowerCase();
      return (!needle || url.includes(needle)) && !out.some((v) => url.includes(v));
    });
  }, [pages, include, exclude]);
  const chosen = visible.filter((p) => p.selected);
  const sections = [...new Set(visible.slice(0, VISIBLE).map((p) => p.section))];

  const update = (match: (p: Candidate) => boolean, patch: Partial<Candidate>) =>
    setPages((all) => all.map((p) => (match(p) ? { ...p, ...patch } : p)));

  const discover = async () => {
    if (!site.trim() || busy) return;
    setBusy("Reading robots.txt and sitemaps…");
    setError("");
    setReport([]);
    setFound(null);
    setPages([]);
    try {
      const data = await post<Discovery>("/api/tools/llms-txt", { url: site, sitemapUrl: sitemap, maxPages });
      setFound(data);
      setPages(toCandidates(data.pages));
      if (!data.pages.length) setError("No pages were found. Try entering the sitemap URL, or upload the file.");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy("");
    }
  };

  const upload = async (file?: File) => {
    if (!file) return;
    setError("");
    setReport([]);
    if (file.size > 3_000_000) return setError("Sitemap files up to 3 MB can be read.");
    const parsed = parseSitemap(await file.text());
    if (parsed.isIndex) return setError("That is a sitemap index. Upload one of the sitemaps it lists, or use the website address.");
    const list = parsed.entries.filter((e) => /^https?:\/\//i.test(e.url)).slice(0, 1000);
    if (!list.length) return setError("No page URLs were found in that file.");
    setFound(null);
    setPages(toCandidates(list));
  };

  const addPages = async () => {
    const batch = chosen.slice(0, MAX_IMPORT);
    setError("");
    setReport([]);
    const results: (PageInfo & { section: string })[] = [];
    const skipped: string[] = [];
    let done = 0;
    for (const group of chunks(batch, 6)) {
      setBusy(`Reading page titles and descriptions: ${done} of ${batch.length}…`);
      try {
        const { pages: infos } = await post<{ pages: PageInfo[] }>("/api/tools/llms-txt/pages", { urls: group.map((p) => p.url) });
        infos.forEach((info, i) => {
          if (info.error) skipped.push(`${info.url}: ${info.error}`);
          else if (info.status >= 400) skipped.push(`${info.url}: HTTP ${info.status}`);
          else if (info.noindex && skipNoindex) skipped.push(`${info.url}: marked noindex`);
          else {
            results.push({ ...info, section: group[i].section });
            if (info.redirected) skipped.push(`${info.url}: added as its redirect target ${info.finalUrl}`);
            if (info.canonical && info.canonical !== info.finalUrl) skipped.push(`${info.url}: added, but its canonical is ${info.canonical}`);
            if (!info.description) skipped.push(`${info.url}: added without a description (none on the page)`);
          }
        });
      } catch (e) {
        setError(`Stopped after ${done} pages: ${(e as Error).message}`);
        break;
      }
      done += group.length;
    }
    if (results.length) {
      setDraft(merge(latestDraft.current, found?.siteName ?? "", found?.description ?? "", results));
    }
    setReport([`${results.length} of ${batch.length} pages added to the file below.`, ...skipped]);
    setBusy("");
  };

  return (
    <section className={`${panel} space-y-3`} aria-labelledby="discovery-title">
      <h3 id="discovery-title" className="text-sm font-semibold">Import pages from a website (optional)</h3>
      <form
        className="flex flex-col gap-2 sm:flex-row"
        onSubmit={(e) => {
          e.preventDefault();
          discover();
        }}
      >
        <label className="sr-only" htmlFor="discover-url">Website address</label>
        <input id="discover-url" className={input} value={site} onChange={(e) => setSite(e.target.value)} placeholder="example.com" inputMode="url" />
        <button type="submit" className={`${primary} whitespace-nowrap`} disabled={!!busy || !site.trim()}>
          {busy ? <Loader2 size={15} className="animate-spin" aria-hidden /> : <Search size={15} aria-hidden />} Find pages
        </button>
      </form>
      <details className="text-sm">
        <summary className="cursor-pointer text-xs text-muted-foreground">Sitemap URL, page limit or file upload</summary>
        <div className="mt-2 grid gap-3 sm:grid-cols-[1fr_8rem]">
          <label className="text-xs font-medium">
            Sitemap URL
            <input className={`${input} mt-1`} value={sitemap} onChange={(e) => setSitemap(e.target.value)} placeholder="https://example.com/sitemap.xml" />
          </label>
          <label className="text-xs font-medium">
            Page limit
            <input className={`${input} mt-1`} type="number" min={1} max={1000} value={maxPages} onChange={(e) => setMaxPages(Number(e.target.value))} />
          </label>
        </div>
        <label className={`${ghost} mt-3 cursor-pointer focus-within:ring-2 focus-within:ring-primary`}>
          <Upload size={14} aria-hidden /> Upload sitemap.xml
          <input type="file" accept=".xml,text/xml,application/xml" className="sr-only" onChange={(e) => { upload(e.target.files?.[0]); e.target.value = ""; }} />
        </label>
      </details>

      {busy && <p role="status" className="text-xs text-muted-foreground">{busy}</p>}
      {error && <Notice tone="red">{error}</Notice>}

      {found && (
        <Notice tone="blue">
          {found.pages.length} pages from {found.source === "sitemap" ? `${found.sitemaps.length} sitemap file(s)` : found.source}.
          {found.duplicates > 0 && ` ${found.duplicates} duplicates removed.`}
          {found.offSite > 0 && ` ${found.offSite} off-site entries ignored.`}
          {found.truncated && " More pages exist than the limit allows."}
          {found.notes.map((note) => <span key={note} className="block">{note}</span>)}
        </Notice>
      )}

      {pages.length > 0 && (
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-medium">
              Show URLs containing
              <input className={`${input} mt-1`} value={include} onChange={(e) => setInclude(e.target.value)} placeholder="/docs/" />
            </label>
            <label className="text-xs font-medium">
              Exclude URLs containing (comma separated)
              <input className={`${input} mt-1`} value={exclude} onChange={(e) => setExclude(e.target.value)} placeholder="/tag/, /page/" />
            </label>
          </div>
          <p className="text-xs text-muted-foreground">
            Groups are suggestions based on the URL path. A sitemap lists everything, so tick only the pages worth reading.
            {visible.length > VISIBLE && ` Showing the first ${VISIBLE} of ${visible.length}; filter to see the rest.`}
          </p>
          <div className="max-h-96 space-y-3 overflow-y-auto rounded-lg border border-border p-3">
            {sections.map((name) => {
              const rows = visible.slice(0, VISIBLE).filter((p) => p.section === name);
              const urls = new Set(rows.map((p) => p.url));
              return (
                <fieldset key={rows[0].url} className="space-y-1">
                  <legend className="flex w-full flex-wrap items-center gap-2">
                    <input
                      type="checkbox"
                      aria-label={`Select all in ${name}`}
                      checked={rows.every((p) => p.selected)}
                      onChange={(e) => update((p) => urls.has(p.url), { selected: e.target.checked })}
                    />
                    <input
                      aria-label={`Section name for ${name}`}
                      className="min-w-0 rounded border border-transparent bg-transparent px-1 text-sm font-semibold hover:border-border focus:border-border"
                      defaultValue={name}
                      onBlur={(e) => e.target.value.trim() && update((p) => urls.has(p.url), { section: e.target.value.trim() })}
                    />
                    <span className="text-xs text-muted-foreground">{rows.length}</span>
                  </legend>
                  {rows.map((page) => (
                    <label key={page.url} className="flex items-start gap-2 pl-5 text-xs">
                      <input type="checkbox" checked={page.selected} onChange={(e) => update((p) => p.url === page.url, { selected: e.target.checked })} />
                      <span className="min-w-0 break-all">{page.url}</span>
                    </label>
                  ))}
                </fieldset>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" className={primary} onClick={addPages} disabled={!!busy || !chosen.length}>
              Add {Math.min(chosen.length, MAX_IMPORT)} selected pages
            </button>
            <label className="flex items-center gap-2 text-xs">
              <input type="checkbox" checked={skipNoindex} onChange={(e) => setSkipNoindex(e.target.checked)} /> Leave out noindex pages
            </label>
          </div>
          {chosen.length > MAX_IMPORT && <p className="text-xs text-amber-600 dark:text-amber-400">Only the first {MAX_IMPORT} are added in one go.</p>}
        </div>
      )}

      {report.length > 0 && (
        <Notice tone="green">
          {report[0]}
          {report.length > 1 && (
            <details className="mt-1">
              <summary className="cursor-pointer">{report.length - 1} notes on skipped or changed pages</summary>
              <ul className="mt-1 max-h-48 overflow-y-auto break-all text-xs">
                {report.slice(1).map((line) => <li key={line}>{line}</li>)}
              </ul>
            </details>
          )}
        </Notice>
      )}
    </section>
  );
}
