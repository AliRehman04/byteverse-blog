"use client";

import { useMemo } from "react";
import { ArrowDown, ArrowUp, CheckCircle2, Circle, Plus, Trash2 } from "lucide-react";
import { buildLlmsTxt, emptyDraft, newId, type Draft, type DraftLink, type DraftSection } from "@/lib/llms-txt/build";
import { validateLlmsTxt } from "@/lib/llms-txt/validate";
import { DiscoveryPanel } from "./discovery";
import { CopyDownload, Field, Step, ghost, input, panel } from "./shared";

function move<T>(items: T[], from: number, step: number): T[] {
  const to = from + step;
  if (to < 0 || to >= items.length) return items;
  const next = [...items];
  [next[from], next[to]] = [next[to], next[from]];
  return next;
}

const EXAMPLE: Draft = {
  name: "Acme Docs",
  summary: "Help pages and guides for the Acme invoicing app.",
  baseUrl: "",
  details: "",
  sections: [
    {
      id: "ex1", name: "Getting started", intro: "",
      links: [
        { id: "ex2", title: "Quickstart", url: "https://example.com/quickstart", notes: "Send your first invoice" },
        { id: "ex3", title: "Pricing", url: "https://example.com/pricing", notes: "Plans and limits" },
      ],
    },
    {
      id: "ex4", name: "Help", intro: "",
      links: [{ id: "ex5", title: "Common questions", url: "https://example.com/faq", notes: "Billing and account answers" }],
    },
  ],
};

function RowButtons({ label, first, last, onUp, onDown, onRemove }: { label: string; first: boolean; last: boolean; onUp: () => void; onDown: () => void; onRemove: () => void }) {
  return (
    <div className="flex shrink-0 gap-1">
      <button type="button" className={`${ghost} px-2`} onClick={onUp} disabled={first} title="Move up" aria-label={`Move ${label} up`}><ArrowUp size={13} aria-hidden /></button>
      <button type="button" className={`${ghost} px-2`} onClick={onDown} disabled={last} title="Move down" aria-label={`Move ${label} down`}><ArrowDown size={13} aria-hidden /></button>
      <button type="button" className={`${ghost} px-2`} onClick={onRemove} title="Delete" aria-label={`Remove ${label}`}><Trash2 size={13} aria-hidden /></button>
    </div>
  );
}

export function Generator({
  draft,
  setDraft,
  onValidate,
}: {
  draft: Draft;
  setDraft: (draft: Draft) => void;
  onValidate: (text: string) => void;
}) {
  const output = useMemo(() => buildLlmsTxt(draft), [draft]);
  const result = useMemo(() => validateLlmsTxt(output), [output]);
  const set = (patch: Partial<Draft>) => setDraft({ ...draft, ...patch });
  const setSection = (id: string, patch: Partial<DraftSection>) =>
    set({ sections: draft.sections.map((s) => (s.id === id ? { ...s, ...patch } : s)) });
  const setLink = (section: DraftSection, id: string, patch: Partial<DraftLink>) =>
    setSection(section.id, { links: section.links.map((l) => (l.id === id ? { ...l, ...patch } : l)) });

  const linkCount = draft.sections.flatMap((s) => s.links).filter((l) => l.url.trim()).length;
  const empty = !draft.name.trim() && !draft.summary.trim() && !draft.details.trim() && !linkCount;
  const checks = [
    { done: !!draft.name.trim(), label: "Website name added", required: true },
    { done: !!draft.summary.trim(), label: "Short description added", required: false },
    { done: linkCount > 0, label: linkCount ? `${linkCount} page link${linkCount === 1 ? "" : "s"} added` : "At least one page link", required: false },
  ];

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
      <div className="min-w-0 space-y-4">
        <Step n={1} title="Get your pages automatically" help="Optional. Enter your website and we find its pages for you. You can also type them yourself in step 3.">
          <DiscoveryPanel draft={draft} setDraft={setDraft} />
        </Step>

        <Step n={2} title="Describe your website" help="This appears at the top of the file, so an AI knows what your site is.">
          <Field label="Website name (required)">
            <input className={input} value={draft.name} onChange={(e) => set({ name: e.target.value })} placeholder="Acme Docs" />
          </Field>
          <Field label="Short description" help="One or two sentences: what is it and who is it for?">
            <textarea className={input} rows={2} value={draft.summary} onChange={(e) => set({ summary: e.target.value })} placeholder="Help pages and guides for the Acme invoicing app." />
          </Field>
          <details className="space-y-3">
            <summary className="cursor-pointer text-sm text-muted-foreground">Advanced options (most people can skip)</summary>
            <Field label="Base URL" help="Only needed if your links are relative, like quickstart.md">
              <input className={input} value={draft.baseUrl} onChange={(e) => set({ baseUrl: e.target.value })} placeholder="https://example.com/" />
            </Field>
            <Field label="Extra details" help="Markdown text shown before the first group of links">
              <textarea className={`${input} font-mono`} rows={4} value={draft.details} onChange={(e) => set({ details: e.target.value })} />
            </Field>
          </details>
        </Step>

        <Step n={3} title="Add your important pages" help="Put related links in a group, for example Docs, Products or Help. A few good pages are better than all of them.">
          {draft.sections.map((section, s) => (
            <fieldset key={section.id} className="space-y-3 rounded-xl border border-border bg-muted/50 p-3 sm:p-4">
              <legend className="sr-only">Group {section.name || s + 1}</legend>
              <div className="flex flex-wrap items-end gap-2">
                <div className="min-w-0 flex-1">
                  <Field label="Group name">
                    <input className={`${input} font-semibold`} value={section.name} onChange={(e) => setSection(section.id, { name: e.target.value })} placeholder="Docs" />
                  </Field>
                </div>
                <RowButtons
                  label={`group ${section.name}`}
                  first={s === 0}
                  last={s === draft.sections.length - 1}
                  onUp={() => set({ sections: move(draft.sections, s, -1) })}
                  onDown={() => set({ sections: move(draft.sections, s, 1) })}
                  onRemove={() => set({ sections: draft.sections.filter((x) => x.id !== section.id) })}
                />
              </div>
              <input className={input} aria-label="Group description" value={section.intro} onChange={(e) => setSection(section.id, { intro: e.target.value })} placeholder="About this group (optional)" />
              {section.links.map((link, i) => (
                <div key={link.id} className="space-y-3 rounded-lg border border-border bg-card p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Page {i + 1}</span>
                    <RowButtons
                      label={`page ${link.title}`}
                      first={i === 0}
                      last={i === section.links.length - 1}
                      onUp={() => setSection(section.id, { links: move(section.links, i, -1) })}
                      onDown={() => setSection(section.id, { links: move(section.links, i, 1) })}
                      onRemove={() => setSection(section.id, { links: section.links.filter((x) => x.id !== link.id) })}
                    />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label="Page title">
                      <input className={input} value={link.title} onChange={(e) => setLink(section, link.id, { title: e.target.value })} placeholder="Quickstart" />
                    </Field>
                    <Field label="Page link (URL)">
                      <input className={input} value={link.url} onChange={(e) => setLink(section, link.id, { url: e.target.value })} placeholder="https://example.com/quickstart" inputMode="url" />
                    </Field>
                  </div>
                  <Field label="What is on this page? (optional)">
                    <input className={input} value={link.notes} onChange={(e) => setLink(section, link.id, { notes: e.target.value })} placeholder="How to send your first invoice" />
                  </Field>
                </div>
              ))}
              <button type="button" className={ghost} onClick={() => setSection(section.id, { links: [...section.links, { id: newId(), title: "", url: "", notes: "" }] })}>
                <Plus size={13} aria-hidden /> Add a page
              </button>
            </fieldset>
          ))}
          <button type="button" className={ghost} onClick={() => set({ sections: [...draft.sections, { id: newId(), name: "", intro: "", links: [{ id: newId(), title: "", url: "", notes: "" }] }] })}>
            <Plus size={13} aria-hidden /> Add another group
          </button>
        </Step>
      </div>

      <aside className="min-w-0 lg:sticky lg:top-24 lg:self-start" aria-label="Your llms.txt file">
        <div className={`${panel} space-y-4`}>
          <div>
            <h2 className="text-base font-bold">Your file is ready here</h2>
            <p className="text-sm text-muted-foreground">It updates as you type.</p>
          </div>
          <ul className="space-y-1.5 text-sm">
            {checks.map((check) => (
              <li key={check.label} className="flex items-center gap-2">
                {check.done ? <CheckCircle2 size={16} className="shrink-0 text-emerald-600 dark:text-emerald-400" aria-label="Done" /> : <Circle size={16} className="shrink-0 text-muted-foreground" aria-label="Not done" />}
                <span className={check.done ? "" : "text-muted-foreground"}>{check.label}{!check.done && (check.required ? " (required)" : " (recommended)")}</span>
              </li>
            ))}
          </ul>
          <div className="overflow-hidden rounded-lg border border-border">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted px-3 py-2">
              <span className="font-mono text-xs font-bold">{empty ? "llms.txt (example)" : "llms.txt"}</span>
              <CopyDownload text={empty ? "" : output} />
            </div>
            <pre tabIndex={0} aria-label="File preview" className={`max-h-96 overflow-auto whitespace-pre-wrap break-words bg-background p-3 font-mono text-xs leading-5 ${empty ? "text-muted-foreground" : ""}`}>{empty ? buildLlmsTxt(EXAMPLE) : output}</pre>
          </div>
          {!empty && (
            <p className="text-xs text-muted-foreground" role="status">
              {result.valid ? "Format is correct." : `${result.counts.error} thing(s) still need fixing.`} About {result.stats.estimatedTokens} tokens.
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <button type="button" className={ghost} onClick={() => (empty || window.confirm("Replace what you have written with the example?")) && setDraft(EXAMPLE)}>Fill with example</button>
            <button type="button" className={ghost} onClick={() => onValidate(output)} disabled={empty}>Check this file</button>
            <button type="button" className={ghost} onClick={() => window.confirm("Clear everything you have written?") && setDraft(emptyDraft())} disabled={empty}>Start over</button>
          </div>
          <div className="rounded-lg bg-muted p-3 text-xs text-muted-foreground">
            <span className="font-bold text-foreground">What to do next: </span>
            download the file and upload it to your website&rsquo;s main folder, so it opens at <span className="font-mono">yoursite.com/llms.txt</span>.
          </div>
        </div>
      </aside>
    </div>
  );
}
