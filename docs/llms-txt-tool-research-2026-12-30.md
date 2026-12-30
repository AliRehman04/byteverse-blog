# llms.txt Generator & Validator: audit, research and architecture (2026-12-30)

Stages 1–6 of the improvement brief. Every item below was read in code, run, or fetched on this date. Anything not verified is labelled.

## 1. Audit of the shipped tool

Method: code review of the page, client component and both API routes, plus running the shipped `validateLlmsTxt` and host filter against test inputs.

### Confirmed by running the code

| Issue | Evidence | Severity | Fix |
|---|---|---|---|
| Valid v2.1 files are rejected | A paragraph under an H2 (allowed section summary) returns `valid=false` | Critical | Spec-based parser |
| Invalid files pass | H1 placed after an H2, a second H1, a list item with no link, and `[x](https://a.com` all return `valid=true` | Critical | Order and file-list checks |
| Duplicate links not detected | Two identical URLs, no finding | High | URL normalisation and duplicate check |
| Dates reported as phone numbers | `updated 2026-12-30` produces a phone warning | Medium | Remove PII guessing |
| HTML error page is not identified | An HTML page only reports "Missing H1" | Medium | Detect HTML explicitly |
| Host filter gaps | `169.254.169.254`, `[::ffff:127.0.0.1]`, `[fd00::1]`, `100.64.0.1`, `metadata.google.internal` pass; public host `10.example.com` is blocked | High | Shared hardened guard |

The host filter gaps are reduced in production by the Workers `global_fetch_strictly_public` flag (`wrangler.jsonc`). They are fully exposed in local or non-Cloudflare runs.

### Confirmed by reading the code

| Issue | Evidence | Severity | Fix |
|---|---|---|---|
| Redirects are followed without re-checking the target | Both routes use default `fetch` redirect handling | High | Manual redirects, re-validate each hop |
| No response size limit | `res.text()` reads the whole body; the 200 KB cut happens afterwards | High | Streamed reads with a byte cap |
| No rate limit on either route | `src/lib/rate-limit.ts` exists but is not used here | High | Apply it |
| Child sitemaps and URLs silently truncated | 10 child sitemaps, 500 URLs, 30 per group | Medium | Show what was skipped |
| "(N total)" written into H2 headings of the output | `llms-txt-tool.tsx` auto-generate | Medium | Keep counts in the UI only |
| Generator can emit a file with no H1 | Site name is marked required but not enforced | Medium | Show findings live on the output |
| No page descriptions in generated links | Only titles, many derived from slugs | High | Fetch real title and meta description |
| Unlabelled inputs, icon-only buttons rely on `title` | Component markup | Medium | Labels and `aria-label` |

### Inaccurate content on the page

| Statement | Problem |
|---|---|
| "or /.well-known/llms.txt" | The v2.1 proposal explicitly does not use well-known URIs |
| "Lists only inside sections" | v2.1 allows a summary paragraph before the file list |
| "Six rules make a file spec-compliant — break one and parsers may skip your content" | Only the H1 is required |
| "Runs fully in your browser" (feature list) | URL validation and auto-generation go through our server |
| "Some AI crawlers fetch it anyway" / "several AI crawlers fetch it" | No source given; remove |

## 2. Specification (llmstxt.org, v2.1, November 2026 revision)

Order: optional BOM; **H1 (the only required part)**; blockquote summary; optional `Base URL:` line; any Markdown except H1/H2; zero or more H2 sections, each with an optional short paragraph and then a file list. A file list item is a required Markdown link `[name](url)`, optionally followed by `:` and notes.

- Relative links are valid. They resolve against `Base URL:`, or against the file's own URL. A missing trailing `/` on Base URL is appended.
- The `## Optional` convention was dropped. Treat it as an ordinary name.
- The file may sit at the root or any subpath; the most specific one applies.
- `rel="alternate" type="text/markdown"` and `rel="describedby"` are recommendations.
- `llms-full.txt` is not part of the proposal.
- Google: Search ignores llms.txt; it "will neither harm nor help" rankings ([source](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide)).

Sources: https://llmstxt.org/ , https://llmstxt.org/changes.html , https://llmstxt.org/core.html

ByteVerse severity policy: **error** only for what the v2.1 structure requires (H1 present, single, first; file-list items are links; link syntax; Base URL is an absolute http(s) URL; not an HTML page). Everything else is a **warning** or **info** and never changes validity.

## 3. Competitors (landing pages read 2026-12-30; "–" means not stated on the page)

| Tool | Generate | Sitemap | Link check | Line findings | Robots/AI | llms-full | Notable limit or gap |
|---|---|---|---|---|---|---|---|
| Patrick Stox | Manual + sitemap | Yes | Syntax only | Yes | – | Yes | Flags relative links as errors (old rule) |
| Proofsource | Manual + sitemap (200) | Yes | – | Yes | Separate tool | – | Flags relative links as errors |
| Dardo | Starter draft only | Draft | First 15 | – | Yes | Checks | Expects summary and H2 |
| Tools.Town | No | – | – | Yes | – | Mentioned | Warns on relative links |
| LLMs.txt Lab | Manual, sitemap, URL list | Yes | Yes, redirects | – | – | – | Rules not published on homepage |
| Agents Ready | Separate page | – | First 15 | – | – | Checks | No paste validation stated |
| Writesonic | Crawl | Yes, nested | – | – | Discovery only | Explains | 3 files a day, 150 pages |
| Rankability | Manual | – | – | – | – | – | Presence check only for URL |
| llms-txt.io | Crawl, AI summaries | – | Broken links | – | – | Yes | Account and quotas for API |
| firecrawl/create-llmstxt-py | CLI | – | – | – | – | Yes | Needs Firecrawl and OpenAI keys |

llmstxt.firecrawl.dev redirects to a migration page and was not evaluated. These are claims on landing pages; the tools were not all exercised end to end.

### Opportunities (value / effort: H, M, L)

| # | Opportunity | Value | Effort | Priority |
|---|---|---|---|---|
| 1 | Correct v2.1 rules, including relative links and section summaries | H | M | 1 |
| 2 | Error / warning / info with rule source (spec or ByteVerse advice) | H | L | 1 |
| 3 | Line numbers and click-to-jump | H | L | 1 |
| 4 | Check all links with honest states (ok, redirect, broken, unverified) | H | M | 1 |
| 5 | Sitemap index and nested sitemaps, with skipped counts | H | M | 1 |
| 6 | Real titles and meta descriptions, never invented | H | M | 1 |
| 7 | Page picker with include/exclude before generating | H | M | 1 |
| 8 | noindex, redirect, error and canonical flags on imported pages | H | M | 1 |
| 9 | Live validation while editing generated output | H | L | 1 |
| 10 | Upload .txt / .md | M | L | 2 |
| 11 | HTML-page, content type and status diagnostics for live files | H | L | 1 |
| 12 | Safe one-click fixes (BOM-safe, duplicate removal, heading repair) | M | M | 2 |
| 13 | Reorder sections and links | M | L | 2 |
| 14 | Size, word and estimated token counts | M | L | 2 |
| 15 | AI crawler rules from robots.txt, grouped by purpose | H | M | 2 |
| 16 | JSON and Markdown validation report | M | L | 2 |
| 17 | Share link for drafts (not built: analytics scripts on the site can read the page URL, fragment included) | L | L | dropped |
| 18 | Local draft autosave | M | L | 2 |
| 19 | Plain privacy table: what runs where | M | L | 1 |
| 20 | No signup, no daily file cap, no AI provider calls | M | L | 1 |

## 4. Keyword research

**No search volume, difficulty or CPC is available.** No Ahrefs, Semrush or Keyword Planner access was used, and the connected Search Console property is not byteverse.fyi. Demand evidence below is Google autocomplete (US, 2026-12-30), which shows that people type a phrase, not how often.

| Role | Keyword | Intent | Where it goes |
|---|---|---|---|
| Primary | llms.txt generator | Use a tool | Title, H1 |
| Primary | llms.txt validator | Use a tool | Title, H1 |
| Secondary | llms.txt checker / llms txt checker online | Check a live site | Validator section, description |
| Secondary | llms.txt generator free / online | Use a tool | Description, intro |
| Secondary | llms.txt example, llms.txt format / standard | Learn | Specification section |
| Question | how to create llms.txt file for website | Task | Generator section |
| Question | how to check llms.txt file in website | Task | Validator section |
| Comparison | llms.txt vs robots.txt; llms.txt vs llms-full.txt | Learn | Comparison sections |
| Later article | llms.txt vs agents.md / mcp; WordPress and Shopify setup | Learn | Blog, not this page (different intent) |
| Not targeted | llms-full.txt generator | Use a tool | The tool does not generate it |

Cannibalisation: `robots-txt-generator` keeps robots.txt creation; this page only analyses AI crawler rules.

## 5. Architecture

```
src/lib/llms-txt/
  parse.ts, validate.ts, fix.ts, build.ts   pure, shared by browser and server
  robots.ts                                  robots.txt parser and crawler table
  safe-fetch.ts                              server only: guard, redirects, caps
  discover.ts                                server only: sitemaps and page metadata
src/app/api/tools/llms-txt/
  route.ts (discover)  pages/  validate/  links/  robots/
src/app/tools/llms-txt-generator-validator/
  page.tsx, llms-txt-tool.tsx, ui/*
scripts/test-llms-txt-core.mjs
```

- Tabs: Generate, Validate, Link check, AI crawlers. Parsing and validation run in the browser.
- Workers limits drive batching: the client requests page details and link checks in small batches.
- SSRF: scheme, port and hostname rules, IP literal checks, DNS-over-HTTPS resolution check, manual redirects re-validated per hop, timeouts, byte caps, per-IP rate limit. Workers cannot pin a resolved IP, so DNS rebinding relies on `global_fetch_strictly_public`.
- No new dependencies. No AI provider calls. Nothing stored server side.

## 6. Roadmap

Now: opportunities 1–16, 18–20 and the content corrections. Later: llms-full.txt generation (needs reliable HTML-to-Markdown extraction and is outside the proposal), PDF reports (browser print covers it), server-stored share links, off-page distribution (needs approval before any submission).

### Distribution plan (nothing has been submitted or sent)

| When | Actions | Measure |
|---|---|---|
| Days 1–30 | Deploy; request indexing in Search Console; publish one implementation guide (spec explained, common validator errors) linking to the tool | Indexed, first queries |
| Days 31–60 | With approval, submit to a few developer and SEO tool directories; share the guide in developer communities where self-promotion is allowed | Referring domains, tool visits |
| Days 61–90 | Second article (llms.txt vs robots.txt, with real examples); personal outreach to maintainers of resource lists; review Search Console queries and adjust headings | Impressions and clicks by query |

Outreach template (personalise each one; do not mass send):

> Subject: llms.txt v2.1 checker for your [list name]
>
> Hi [name], your [page] lists tools for [topic]. I maintain a free llms.txt generator and validator that follows the v2.1 proposal (relative links are accepted, only the H1 is required) and shows which findings come from the spec and which are advice. If it fits your list, here it is: [URL]. No problem if not.

### Internal links

| Source | Destination | Anchor | Reason |
|---|---|---|---|
| This page | /tools/robots-txt-generator | robots.txt generator | Edit crawler rules after diagnosis |
| This page | /tools/schema-markup-generator | schema markup | Proven search signal |
| This page | /tools/meta-tag-generator | meta descriptions | Fill missing descriptions |
| This page | /blog/how-to-rank-in-ai-search-2026 | AI search guide | Wider context |
