"use client";

import { useCallback, useEffect, useState, type KeyboardEvent } from "react";
import { Bot, FileText, Link2, ShieldCheck } from "lucide-react";
import { buildLlmsTxt, emptyDraft, type Draft } from "@/lib/llms-txt/build";
import { Crawlers } from "./ui/crawlers";
import { Generator } from "./ui/generator";
import { LinkCheck } from "./ui/links";
import { Validator } from "./ui/validator";

const TABS = [
  { id: "generate", label: "Create a file", hint: "Make a new llms.txt", icon: FileText },
  { id: "validate", label: "Check a file", hint: "Find mistakes and fix them", icon: ShieldCheck },
  { id: "links", label: "Test links", hint: "See if any link is broken", icon: Link2 },
  { id: "crawlers", label: "AI bot access", hint: "Which AI bots can visit", icon: Bot },
] as const;
type Tab = (typeof TABS)[number]["id"];

const STORAGE = "byteverse:llms-txt:v2";
// A fixed id keeps the server and first client render identical.
const initialDraft = (): Draft => ({
  ...emptyDraft(),
  sections: [{ id: "s1", name: "Docs", intro: "", links: [{ id: "l1", title: "", url: "", notes: "" }] }],
});

export function LlmsTxtTool() {
  const [tab, setTab] = useState<Tab>("generate");
  const [draft, setDraft] = useState<Draft>(initialDraft);
  const [text, setText] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [restored, setRestored] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const saved = JSON.parse(localStorage.getItem(STORAGE) ?? "null");
        if (Array.isArray(saved?.draft?.sections)) setDraft(saved.draft);
        if (typeof saved?.text === "string") setText(saved.text);
        if (typeof saved?.sourceUrl === "string") setSourceUrl(saved.sourceUrl);
      } catch {
        // Storage is blocked or the saved value is unreadable: start fresh.
      }
      setRestored(true);
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!restored) return;
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(STORAGE, JSON.stringify({ draft, text, sourceUrl }));
      } catch {
        // Saving is a convenience only.
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [draft, text, sourceUrl, restored]);

  const change = useCallback((next: string, source = "") => {
    setText(next);
    setSourceUrl(source);
  }, []);

  const onKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    const next = TABS[(TABS.findIndex((t) => t.id === tab) + step + TABS.length) % TABS.length];
    setTab(next.id);
    document.getElementById(`llms-tab-${next.id}`)?.focus();
  };

  const panelProps = (id: Tab) => ({
    id: `llms-panel-${id}`,
    role: "tabpanel",
    "aria-labelledby": `llms-tab-${id}`,
    hidden: tab !== id,
  });

  return (
    <div className="space-y-5">
      <div role="tablist" aria-label="llms.txt tools" onKeyDown={onKey} className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
        {TABS.map(({ id, label, hint, icon: Icon }) => (
          <button
            key={id}
            id={`llms-tab-${id}`}
            type="button"
            role="tab"
            aria-selected={tab === id}
            aria-controls={`llms-panel-${id}`}
            tabIndex={tab === id ? 0 : -1}
            onClick={() => setTab(id)}
            className={`flex flex-col items-start gap-2 rounded-xl border-2 p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:flex-row sm:items-center sm:gap-3 sm:p-4 ${tab === id ? "border-primary bg-primary/5" : "border-border bg-card hover:border-primary/40"}`}
          >
            <span className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${tab === id ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
              <Icon size={18} aria-hidden />
            </span>
            <span>
              <span className="block text-sm font-bold">{label}</span>
              <span className="block text-xs text-muted-foreground">{hint}</span>
            </span>
          </button>
        ))}
      </div>

      {/* Panels stay mounted so results survive switching tabs. */}
      <div {...panelProps("generate")}>
        <Generator draft={draft} setDraft={setDraft} onValidate={(output) => { change(output); setTab("validate"); }} />
      </div>
      <div {...panelProps("validate")}>
        <Validator text={text} sourceUrl={sourceUrl} onChange={change} />
      </div>
      <div {...panelProps("links")}>
        {/* Checks the validator's file, or the generator's when the validator is empty. */}
        <LinkCheck
          text={text.trim() ? text : buildLlmsTxt(draft)}
          sourceUrl={text.trim() ? sourceUrl : ""}
          from={text.trim() ? "the file in “Check a file”" : "the file you are creating"}
          onCreate={() => setTab("generate")}
        />
      </div>
      <div {...panelProps("crawlers")}>
        <Crawlers />
      </div>
      <p className="text-center text-xs text-muted-foreground">Your draft and editor text are saved only in this browser.</p>
    </div>
  );
}
