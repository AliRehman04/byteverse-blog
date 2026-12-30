import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { LlmsTxtTool } from "./llms-txt-tool";
import { generateToolMetadata, ToolJsonLd } from "@/lib/tool-seo";

const toolConfig = {
  name: "llms.txt Generator & Validator",
  title: "Free llms.txt Generator & Validator (v2.1 Checker)",
  description: "Create llms.txt from your sitemap, validate a file against the v2.1 proposal with line-level fixes, check its links and review AI crawler rules.",
  slug: "llms-txt-generator-validator",
  keywords: [
    "llms.txt generator",
    "llms.txt validator",
    "llms.txt checker",
    "llms txt generator free",
    "llms txt generator online",
    "llms.txt file generator",
    "llms.txt example",
    "llms.txt format",
  ],
  featureList: [
    "Generate llms.txt manually or from a sitemap",
    "Validate against the llms.txt v2.1 structure with line numbers and fixes",
    "Check listed links for errors and redirects",
    "Review robots.txt rules for AI crawlers",
    "Text validation runs in the browser",
  ],
  faqs: [
    {
      question: "What is llms.txt?",
      answer: "A proposed Markdown file that gives AI agents a short description of a site and links to its most useful pages. It was proposed by Jeremy Howard in 2024; the current revision is v2.1. It is a proposal, not a ratified web standard.",
    },
    {
      question: "Does Google use llms.txt?",
      answer: "No. Google says Search ignores llms.txt files, so having one neither helps nor harms your visibility or rankings in Google Search. Other tools and agents may choose to read it.",
    },
    {
      question: "Does llms.txt require a blockquote summary?",
      answer: "No. The H1 with the project or site name is the only required part. A summary is still worth adding, so the validator lists a missing one as advice rather than an error.",
    },
    {
      question: "Can I use relative URLs in llms.txt?",
      answer: "Yes. Version 2.1 allows them. They resolve against the optional Base URL line, or against the address the file was fetched from when that line is absent.",
    },
    {
      question: "Where should llms.txt be placed?",
      answer: "Usually at /llms.txt. It can also sit in a subpath such as /docs/llms.txt, where it covers the pages under that path. The proposal does not use the /.well-known/ folder.",
    },
    {
      question: "What is the difference between llms.txt and robots.txt?",
      answer: "robots.txt states which paths crawlers may request. llms.txt describes content and points to useful pages; it grants and blocks nothing.",
    },
    {
      question: "What is llms-full.txt?",
      answer: "A convention some sites use to publish the full text of their documentation in one file. It is not part of the llms.txt proposal, and this tool does not generate it.",
    },
    {
      question: "Why is a link shown as not verified instead of broken?",
      answer: "Some sites refuse or limit automated requests, or answer too slowly. Because the page may work for people, the checker reports that it could not confirm it rather than calling it broken.",
    },
  ],
};

export const metadata: Metadata = generateToolMetadata(toolConfig);

const EXAMPLE = `# Example Docs

> Documentation for the Example API.

Base URL: https://example.com/docs/

## Guides

- [Quickstart](quickstart.md): Install and make a first request
- [Authentication](auth.md): Create and rotate API keys

## Reference

- [REST API](api.md): Endpoints and errors`;

const h2 = "mb-3 text-2xl font-bold tracking-tight sm:text-3xl";
const prose = "space-y-4 text-sm leading-relaxed text-muted-foreground sm:text-base";
const link = "text-primary underline underline-offset-4";

export default function LlmsTxtPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <ToolJsonLd config={toolConfig} />

      <header className="mx-auto mb-8 max-w-3xl text-center">
        <h1 className="mb-3 text-3xl font-bold tracking-tight sm:text-4xl">Free LLMs.txt Generator &amp; Validator</h1>
        <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
          llms.txt is a small text file on your website that tells AI assistants what your site is about and which pages matter.
          Create one, check it against the v2.1 proposal and test its links here. Free, no sign-up.
        </p>
      </header>

      <LlmsTxtTool />

      <div className="mx-auto mt-16 max-w-3xl space-y-14">
        <section>
          <h2 className={h2}>Generate llms.txt from your sitemap or by hand</h2>
          <div className={prose}>
            <p>
              Enter a website address and the tool reads the sitemaps named in robots.txt, including sitemap indexes. You choose
              which pages to keep. Titles and descriptions come from each page itself; if a page has no description, the field
              stays empty instead of being invented. Pages that fail to load, and noindex pages, are reported and left out.
            </p>
            <p>
              A good file is a short, curated index. Include the pages someone would need to understand and use your site, such as
              documentation, product and support pages, and leave out tag archives and pagination.
            </p>
          </div>
        </section>

        <section>
          <h2 className={h2}>Validate an llms.txt file</h2>
          <div className={prose}>
            <p>
              Paste text, upload a file or check a live address. Errors mark things that break the structure. Warnings and
              information are recommendations that do not make a file invalid, and every finding says whether it comes from the
              specification or is our advice. A live check also reports the HTTP status, redirects, content type, size and encoding,
              which catches the common case of an HTML error page served at /llms.txt.
            </p>
          </div>
        </section>

        <section>
          <h2 className={h2}>llms.txt format (v2.1)</h2>
          <div className={prose}>
            <p>The parts appear in this order. Only the first is required.</p>
            <ol className="list-decimal space-y-1 pl-5">
              <li>An H1 with the project or site name.</li>
              <li>A blockquote with a short summary.</li>
              <li>An optional <code>Base URL:</code> line for relative links.</li>
              <li>Any Markdown without H1 or H2 headings.</li>
              <li>H2 sections, each with an optional short paragraph and a list of <code>[name](url): notes</code> links.</li>
            </ol>
            <p>
              Older guides give a section called “Optional” a special meaning. Version 2.1 dropped that convention. See the{" "}
              <a className={link} href="https://llmstxt.org/" target="_blank" rel="noopener noreferrer">official proposal</a> and its{" "}
              <a className={link} href="https://llmstxt.org/changes.html" target="_blank" rel="noopener noreferrer">change log</a>.
            </p>
          </div>
          <pre className="mt-4 overflow-x-auto rounded-xl border border-border bg-card p-5 font-mono text-xs sm:text-sm">{EXAMPLE}</pre>
        </section>

        <section>
          <h2 className={h2}>llms.txt vs robots.txt vs llms-full.txt</h2>
          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="w-full min-w-[32rem] text-left text-sm">
              <thead className="bg-muted">
                <tr>{["File", "Purpose", "Status"].map((head) => <th key={head} scope="col" className="p-3">{head}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-border text-muted-foreground">
                <tr><th scope="row" className="p-3 text-foreground">robots.txt</th><td className="p-3">Says which paths crawlers may request</td><td className="p-3">Internet standard (RFC 9309)</td></tr>
                <tr><th scope="row" className="p-3 text-foreground">llms.txt</th><td className="p-3">Describes a site and links to key pages</td><td className="p-3">Community proposal</td></tr>
                <tr><th scope="row" className="p-3 text-foreground">llms-full.txt</th><td className="p-3">Puts full page text in one file</td><td className="p-3">Convention outside the proposal</td></tr>
              </tbody>
            </table>
          </div>
        </section>

        <section>
          <h2 className={h2}>Does llms.txt improve Google rankings?</h2>
          <div className={prose}>
            <p>
              No. Google’s{" "}
              <a className={link} href="https://developers.google.com/search/docs/fundamentals/ai-optimization-guide" target="_blank" rel="noopener noreferrer">guide to generative AI in Search</a>{" "}
              says Search ignores these files. A valid file also does not guarantee that any assistant will read or cite your site.
            </p>
            <p>
              To make a site easier for AI agents to use, start with pages that load without scripts blocking the content, clear
              headings, accurate <Link className={link} href="/tools/meta-tag-generator">meta descriptions</Link>,{" "}
              <Link className={link} href="/tools/schema-markup-generator">schema markup</Link> where it fits, and crawler rules you
              have chosen on purpose with a <Link className={link} href="/tools/robots-txt-generator">robots.txt generator</Link>.
              Our <Link className={link} href="/blog/how-to-rank-in-ai-search-2026">AI search guide</Link> covers the wider picture.
            </p>
          </div>
        </section>

        <section>
          <h2 className={h2}>What leaves your browser</h2>
          <div className={prose}>
            <ul className="list-disc space-y-1 pl-5">
              <li>Typing, pasting, uploading, validating and exporting happen in your browser. Drafts are saved in its local storage.</li>
              <li>Finding pages, checking a live file, checking links and reading robots.txt send the addresses to our server, which fetches public URLs only.</li>
              <li>No AI service receives your content, and submitted addresses are not saved to our database. Ordinary hosting logs still apply.</li>
            </ul>
          </div>
        </section>

        <section>
          <h2 className={h2}>Frequently asked questions</h2>
          <div className="grid gap-4">
            {toolConfig.faqs.map((faq) => (
              <div key={faq.question} className="rounded-2xl border border-border bg-card p-5">
                <h3 className="mb-1.5 text-sm font-bold sm:text-base">{faq.question}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">{faq.answer}</p>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h2 className={h2}>Related tools and guides</h2>
          <ul className="grid gap-2 text-sm sm:grid-cols-2">
            {[
              ["/tools/robots-txt-generator", "Robots.txt Generator"],
              ["/tools/schema-markup-generator", "Schema Markup Generator"],
              ["/tools/meta-tag-generator", "Meta Tag Generator"],
              ["/tools/markdown-to-html", "Markdown to HTML Converter"],
              ["/blog/how-to-rank-in-ai-search-2026", "How to Rank in AI Search"],
              ["/blog/free-seo-audit-website-2026-step-by-step", "Free SEO Audit: Step by Step"],
            ].map(([href, label]) => (
              <li key={href}>
                <Link href={href} className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-primary">
                  <ArrowRight size={13} aria-hidden /> {label}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </main>
  );
}
