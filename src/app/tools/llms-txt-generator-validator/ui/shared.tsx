"use client";

import { useState, type ReactNode } from "react";
import { Check, Copy, Download } from "lucide-react";

export const input =
  "w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-primary";
export const primary =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:opacity-40";
export const ghost =
  "inline-flex items-center justify-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-medium hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-40";
export const panel = "rounded-xl border border-border bg-card p-4 sm:p-5";

export function Step({ n, title, help, children }: { n: number; title: string; help: string; children: ReactNode }) {
  return (
    <section className={`${panel} space-y-4`}>
      <div className="flex gap-3">
        <span aria-hidden className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">{n}</span>
        <div>
          <h3 className="text-base font-bold">{title}</h3>
          <p className="text-sm text-muted-foreground">{help}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

export function Field({ label, help, children }: { label: string; help?: string; children: ReactNode }) {
  return (
    <label className="block text-sm font-medium">
      {label}
      {help && <span className="block text-xs font-normal text-muted-foreground">{help}</span>}
      <span className="mt-1 block">{children}</span>
    </label>
  );
}

export async function post<T>(url: string, body: unknown): Promise<T> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `Request failed (HTTP ${response.status})`);
  return data as T;
}

export const chunks = <T,>(items: T[], size: number) =>
  Array.from({ length: Math.ceil(items.length / size) }, (_, i) => items.slice(i * size, (i + 1) * size));

export function download(name: string, content: string, type = "text/plain;charset=utf-8") {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function CopyDownload({ text, filename = "llms.txt" }: { text: string; filename?: string }) {
  const [state, setState] = useState<"" | "copied" | "failed">("");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setState("copied");
    } catch {
      setState("failed");
    }
    setTimeout(() => setState(""), 2000);
  };
  return (
    <div className="flex flex-wrap gap-2">
      <button type="button" className={`${primary} !px-3 !py-1.5 !text-xs`} onClick={() => download(filename, text)} disabled={!text}>
        <Download size={14} aria-hidden /> Download
      </button>
      <button type="button" className={ghost} onClick={copy} disabled={!text}>
        {state === "copied" ? <Check size={14} aria-hidden /> : <Copy size={14} aria-hidden />}
        <span aria-live="polite">{state === "copied" ? "Copied" : state === "failed" ? "Copy blocked" : "Copy"}</span>
      </button>
    </div>
  );
}

const TONES = {
  red: "border-red-300 bg-red-50 text-red-800 dark:border-red-800 dark:bg-red-950/30 dark:text-red-300",
  amber: "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-300",
  green: "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300",
  blue: "border-sky-300 bg-sky-50 text-sky-800 dark:border-sky-800 dark:bg-sky-950/30 dark:text-sky-300",
  gray: "border-border bg-muted text-muted-foreground",
};
export type Tone = keyof typeof TONES;

export function Badge({ tone, children }: { tone: Tone; children: ReactNode }) {
  return <span className={`inline-block rounded-md border px-2 py-0.5 text-xs font-medium ${TONES[tone]}`}>{children}</span>;
}

export function Notice({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <div role={tone === "red" ? "alert" : "status"} className={`break-words rounded-lg border p-3 text-sm ${TONES[tone]}`}>
      {children}
    </div>
  );
}
