"use client";

import { useCallback, useEffect, useState, type KeyboardEvent } from "react";
import { Bot, FileText, Link2, ShieldCheck } from "lucide-react";
import { buildLlmsTxt, emptyDraft, type Draft } from "@/lib/llms-txt/build";
import { Crawlers } from "./ui/crawlers";
import { Generator } from "./ui/generator";
import { LinkCheck } from "./ui/links";
import { Validator } from "./ui/validator";

const TABS = [
  { id: "generate", label: "Generate", icon: FileText },
  { id: "validate", label: "Validate", icon: ShieldCheck },
  { id: "links", label: "Check links", icon: Link2 },
  { id: "crawlers", label: "AI crawlers", icon: Bot },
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
      <div role="tablist" aria-label="llms.txt tools" onKeyDown={onKey} className="mx-auto grid max-w-2xl grid-cols-2 gap-1 rounded-xl bg-muted p-1 sm:grid-cols-4">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            id={`llms-tab-${id}`}
            type="button"
            role="tab"
            aria-selected={tab === id}
            aria-controls={`llms-panel-${id}`}
            tabIndex={tab === id ? 0 : -1}
            onClick={() => setTab(id)}
            className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${tab === id ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
          >
            <Icon size={15} aria-hidden /> {label}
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
        <LinkCheck text={text.trim() ? text : buildLlmsTxt(draft)} sourceUrl={text.trim() ? sourceUrl : ""} />
      </div>
      <div {...panelProps("crawlers")}>
        <Crawlers />
      </div>
      <p className="text-center text-xs text-muted-foreground">Your draft and editor text are saved only in this browser.</p>
    </div>
  );
}
