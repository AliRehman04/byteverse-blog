"use client";

import { useMemo } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { buildLlmsTxt, emptyDraft, newId, type Draft, type DraftLink, type DraftSection } from "@/lib/llms-txt/build";
import { validateLlmsTxt } from "@/lib/llms-txt/validate";
import { DiscoveryPanel } from "./discovery";
import { Badge, CopyDownload, ghost, input, panel } from "./shared";

function move<T>(items: T[], from: number, step: number): T[] {
  const to = from + step;
  if (to < 0 || to >= items.length) return items;
  const next = [...items];
  [next[from], next[to]] = [next[to], next[from]];
  return next;
}

function RowButtons({ label, onUp, onDown, onRemove }: { label: string; onUp: () => void; onDown: () => void; onRemove: () => void }) {
  return (
    <div className="flex shrink-0 gap-1">
      <button type="button" className={`${ghost} px-2`} onClick={onUp} aria-label={`Move ${label} up`}><ArrowUp size={13} aria-hidden /></button>
      <button type="button" className={`${ghost} px-2`} onClick={onDown} aria-label={`Move ${label} down`}><ArrowDown size={13} aria-hidden /></button>
      <button type="button" className={`${ghost} px-2`} onClick={onRemove} aria-label={`Remove ${label}`}><Trash2 size={13} aria-hidden /></button>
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

  return (
    <div className="space-y-5">
      <DiscoveryPanel draft={draft} setDraft={setDraft} />

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="min-w-0 space-y-4">
          <label className="block text-sm font-medium">
            Site or project name (required)
            <input className={`${input} mt-1`} value={draft.name} onChange={(e) => set({ name: e.target.value })} placeholder="Example Docs" />
          </label>
          <label className="block text-sm font-medium">
            Summary
            <textarea className={`${input} mt-1`} rows={2} value={draft.summary} onChange={(e) => set({ summary: e.target.value })} placeholder="What this site is and who it is for." />
          </label>
          <details className="space-y-3">
            <summary className="cursor-pointer text-sm font-medium">Base URL and extra details (optional)</summary>
            <label className="block text-xs font-medium">
              Base URL for relative links
              <input className={`${input} mt-1`} value={draft.baseUrl} onChange={(e) => set({ baseUrl: e.target.value })} placeholder="https://example.com/" />
            </label>
            <label className="block text-xs font-medium">
              Details (Markdown, shown before the first section)
              <textarea className={`${input} mt-1 font-mono`} rows={4} value={draft.details} onChange={(e) => set({ details: e.target.value })} />
            </label>
          </details>

          {draft.sections.map((section, s) => (
            <fieldset key={section.id} className={`${panel} space-y-3`}>
              <legend className="sr-only">Section {section.name || s + 1}</legend>
              <div className="flex flex-wrap items-center gap-2">
                <input className={`${input} flex-1 font-semibold`} aria-label="Section name" value={section.name} onChange={(e) => setSection(section.id, { name: e.target.value })} placeholder="Section name" />
                <RowButtons
                  label={`section ${section.name}`}
                  onUp={() => set({ sections: move(draft.sections, s, -1) })}
                  onDown={() => set({ sections: move(draft.sections, s, 1) })}
                  onRemove={() => set({ sections: draft.sections.filter((x) => x.id !== section.id) })}
                />
              </div>
              <input className={input} aria-label="Section description" value={section.intro} onChange={(e) => setSection(section.id, { intro: e.target.value })} placeholder="Optional one-line section description" />
              {section.links.map((link, i) => (
                <div key={link.id} className="space-y-2 border-l-2 border-border pl-3">
                  <div className="flex flex-wrap gap-2">
                    <input className={`${input} flex-1`} aria-label="Link title" value={link.title} onChange={(e) => setLink(section, link.id, { title: e.target.value })} placeholder="Page title" />
                    <RowButtons
                      label={`link ${link.title}`}
                      onUp={() => setSection(section.id, { links: move(section.links, i, -1) })}
                      onDown={() => setSection(section.id, { links: move(section.links, i, 1) })}
                      onRemove={() => setSection(section.id, { links: section.links.filter((x) => x.id !== link.id) })}
                    />
                  </div>
                  <input className={input} aria-label="Link URL" value={link.url} onChange={(e) => setLink(section, link.id, { url: e.target.value })} placeholder="https://example.com/page" inputMode="url" />
                  <input className={input} aria-label="Link description" value={link.notes} onChange={(e) => setLink(section, link.id, { notes: e.target.value })} placeholder="What this page covers" />
                </div>
              ))}
              <button type="button" className={ghost} onClick={() => setSection(section.id, { links: [...section.links, { id: newId(), title: "", url: "", notes: "" }] })}>
                <Plus size={13} aria-hidden /> Add link
              </button>
            </fieldset>
          ))}
          <div className="flex flex-wrap gap-2">
            <button type="button" className={ghost} onClick={() => set({ sections: [...draft.sections, { id: newId(), name: "", intro: "", links: [] }] })}>
              <Plus size={13} aria-hidden /> Add section
            </button>
            <button type="button" className={ghost} onClick={() => window.confirm("Clear the whole draft?") && setDraft(emptyDraft())}>
              Reset draft
            </button>
          </div>
        </div>

        <div className="min-w-0 space-y-3 lg:sticky lg:top-24 lg:self-start">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="generated" className="text-sm font-medium">Your llms.txt</label>
            <CopyDownload text={output} />
          </div>
          <textarea id="generated" readOnly rows={20} value={output} placeholder="# Your site name" className={`${input} font-mono`} />
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <Badge tone={result.valid ? "green" : "red"}>{result.valid ? "Valid structure" : "Needs fixes"}</Badge>
            {result.counts.error} errors · {result.counts.warning} warnings · {result.stats.links} links · about {result.stats.estimatedTokens} tokens
          </div>
          <button type="button" className={ghost} onClick={() => onValidate(output)} disabled={!output}>
            Open in validator
          </button>
        </div>
      </div>
    </div>
  );
}
