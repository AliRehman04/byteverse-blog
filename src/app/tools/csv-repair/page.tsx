import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowUpRight, BarChart3, Binary, Code2, Columns3, Database, FileSpreadsheet, Fingerprint, FlaskConical,
  Globe, Hash, ListChecks, LockKeyhole, Receipt, ScanSearch, ShieldAlert, ShieldCheck, ShoppingCart, Wrench,
} from "lucide-react";
import CsvStudio from "@/components/csv-studio/csv-studio";
import { generateToolMetadata, ToolJsonLd } from "@/lib/tool-seo";
import styles from "./csv-repair-page.module.css";

const toolConfig = {
  name: "CSV Repair Tool",
  title: "CSV Repair Tool: Preserve IDs & Export Excel | ByteVerse",
  description: "Fix broken CSV files free: detect delimiters and encodings, keep leading zeros and long IDs, preview every repair and export Excel-ready XLSX. No uploads.",
  slug: "csv-repair",
  keywords: [
    "csv repair tool", "fix csv file online", "csv validator online", "csv file fixer online", "repair malformed csv",
    "csv delimiter fixer", "csv encoding fixer", "clean csv data online", "keep leading zeros in csv", "csv to xlsx",
    "csv opens in one column", "csv scientific notation", "csv encoding fix", "csv formula injection",
  ],
  applicationCategory: "BusinessApplication",
  operatingSystem: "Web Browser",
  audience: "Analysts, developers, database administrators, accountants and store or CRM operators moving CSV exports into Excel",
  featureList: [
    "Encoding detection for UTF-8, UTF-16, Windows-1252 and ISO-8859-1 with a side-by-side Encoding Lab",
    "Delimiter, quote, header and line-ending detection with plain-language reasons",
    "Validation for broken quotes, ragged rows, duplicates, blank headers, hidden characters and formula-like cells",
    "Per-column data profiling with unique, empty and type-mismatch counts before you commit to a fix",
    "Identifier protection for ZIP codes, phone numbers, SKUs and long account IDs",
    "Previewed, undoable repairs with a command palette, keyboard shortcuts, a detailed change log and reusable local recipes",
    "Excel XLSX export with text cells, frozen header, filters and a validation summary; CSV, TSV and JSON export",
  ],
};

const faqs = [
  { question: "Why did Excel remove the zeros from my ZIP codes?", answer: "A CSV file is plain text with no column types, so Excel guesses. A value like 02115 looks like a number, so Excel stores 2115. CSV Studio flags columns with leading zeros, lets you keep them as text, and writes them as text cells in the XLSX export so they open as 02115." },
  { question: "Why does my CSV open in one column?", answer: "Excel splits a CSV using your system’s list separator. A semicolon file opened on a comma system, or the reverse, lands in a single column. CSV Studio detects the delimiter by checking which character splits the rows consistently and explains its choice. Exporting XLSX avoids the separator problem entirely." },
  { question: "Can this tool recover zeros that are already gone?", answer: "No. If leading zeros are already missing from the file you uploaded, this tool cannot invent them. When you know the correct fixed length, such as five-digit ZIP codes, you can pad digit-only values to that length yourself and review every change before applying it." },
  { question: "Are my files uploaded to ByteVerse?", answer: "No. Files are processed in your browser. ByteVerse does not receive your spreadsheet contents in this tool’s normal workflow. The page loads like any website, but this tool page does not load ads, analytics or the site chat, and saved recipes keep column rules only, never cell values." },
  { question: "What is the largest file I can use?", answer: "Up to 25 MB of text (after unpacking a .gz or .zip), 100,000 data rows, 500 columns and 5 million cells. A single field can hold up to 1 million characters, but an Excel cell holds at most 32,767, so longer values must be shortened before an XLSX export. Files over 5 MB can feel slow on phones." },
  { question: "Why should I export XLSX instead of CSV?", answer: "An XLSX file stores each cell’s type. Text columns stay text, so leading zeros, long IDs and date-like codes open exactly as shown. A CSV has no types, so Excel guesses again every time it opens the file. The XLSX export also adds a frozen header, filters, and optional sheets for the validation summary and applied changes." },
  { question: "What is formula injection in a spreadsheet?", answer: "Cells that begin with =, +, - or @ can be run as formulas when a CSV is opened in a spreadsheet, and a crafted formula can leak data or trigger warnings users click through. CSV Studio flags formula-like cells. The XLSX export writes every cell as a value, never a formula. The spreadsheet-safe CSV option adds an apostrophe, which helps but is not a universal guarantee." },
  { question: "Why is a 16-digit ID showing up as 5.43E+15?", answer: "Excel keeps numbers to 15 significant digits and shows large ones in scientific notation, so digits after the 15th become zeros. If your file already contains 5.43E+15, the original digits are gone and only the source system can supply them. For intact IDs, keep the column as text and export XLSX." },
  { question: "What is the difference between a CSV validator and a CSV repair tool?", answer: "A validator only reports what is wrong. CSV Studio does both: it diagnoses the same problems a validator would, such as ragged rows, duplicate headers or an invalid delimiter, then lets you preview and apply a repair for the ones that are safe to automate and re-checks the file afterward. You get a single workflow instead of validating in one tool and fixing the file in another." },
  { question: "Can I remove blank rows and duplicate rows from a CSV?", answer: "Yes. CSV Studio flags blank rows and duplicate rows separately, shows how many of each were found, and previews exactly which rows would be removed before you apply it. Duplicate headers are flagged too, with a one-click way to rename them so every column key stays unique." },
  { question: "Does this tool fix broken or unescaped quotes automatically?", answer: "It finds and locates unclosed quotes, malformed quote pairs and stray quote characters, with the affected row shown so you can see exactly what broke. Quote damage is often ambiguous about where a field actually ends, so CSV Studio surfaces it for your review rather than guessing and silently reshaping rows." },
  { question: "Can I search or filter the data I’ve loaded into the tool?", answer: "You can search and filter the issues list by column, severity and keyword, and use find-and-replace to locate or change values anywhere in the sheet. A live filter across the full data grid itself isn’t available yet; for that workflow, export the cleaned file and filter it in Excel or Sheets." },
  { question: "Is there a free online CSV validator that also fixes the file?", answer: "Yes, that is what CSV Studio is built for. Many validators only produce an error report and leave the fixing to you in another app. This tool checks the same structural, encoding and formatting problems and then applies the repairs you approve, in the same browser tab, without a round trip through a separate converter." },
  { question: "Are my saved repair recipes stored on a server?", answer: "No. A recipe is a small set of column rules (type, rename pattern, date format, which cleanups to run) saved in your browser’s local storage. It never contains your file’s cell values, and nothing is uploaded when you save, load or delete one." },
];

const guides = [
  { href: "/blog/fix-malformed-csv-files", title: "Fix malformed CSV files: quotes, columns & parsing errors", text: "Diagnose broken quotes, ragged rows and extra fields before you repair anything." },
  { href: "/blog/excel-csv-leading-zeros-2026", title: "Keep leading zeros in Excel CSV files", text: "Why Excel strips zeros from IDs and ZIP codes, and four ways to stop it." },
  { href: "/blog/csv-opens-in-one-column-excel", title: "CSV opens in one column in Excel", text: "List separators, regional settings and the fastest reliable fixes." },
  { href: "/blog/excel-csv-special-characters-utf8", title: "Fix special characters in Excel CSV", text: "UTF-8, BOMs and what to do when café turns into cafÃ©." },
];

const baseMetadata = generateToolMetadata(toolConfig);
const socialImage = { url: "/tools/csv-repair/opengraph-image", width: 1200, height: 630, alt: "ByteVerse CSV Studio: fix your CSV and keep your data intact. A ZIP code column kept as text in an Excel export." };
export const dynamic = "force-static";
export const metadata: Metadata = {
  ...baseMetadata,
  title: { absolute: toolConfig.title },
  openGraph: { ...baseMetadata.openGraph, title: toolConfig.title, images: [socialImage] },
  twitter: { ...baseMetadata.twitter, title: toolConfig.title, images: [socialImage] },
};

const faqSchema = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faqs.map((faq) => ({ "@type": "Question", name: faq.question, acceptedAnswer: { "@type": "Answer", text: faq.answer } })),
};

export default function CsvRepairPage() {
  return (
    <div className={styles.page} data-csv-repair-page>
      <ToolJsonLd config={toolConfig} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema).replace(/</g, "\\u003c") }} />
      <div className={styles.container}>
        <nav aria-label="Breadcrumb" className={styles.breadcrumb}>
          <Link href="/" prefetch={false}>Home</Link><span aria-hidden="true">/</span>
          <Link href="/tools" prefetch={false}>Tools</Link><span aria-hidden="true">/</span>
          <span aria-current="page">CSV Repair Tool</span>
        </nav>

        <header className={styles.identity}>
          <div className={styles.identityCopy}>
            <h1>Free CSV Repair Tool &amp; Excel Export</h1>
            <p>Diagnose CSV formatting, encoding and data problems, preserve leading zeros and IDs, preview every repair, validate the result, and export Excel-ready XLSX files.</p>
          </div>
          <div className={styles.identityMeta}>
            <a className={styles.privacyChip} href="#csv-studio-privacy"><LockKeyhole size={14} aria-hidden="true" /> Processed in your browser</a>
          </div>
        </header>

        <section id="csv-repair-workspace" aria-label="CSV Studio workspace" className={styles.workspace}>
          <CsvStudio />
        </section>

        <section className={styles.section} aria-labelledby="csv-repair-excel-title">
          <p className={styles.eyebrow}>WHERE CSV DATA GETS DAMAGED</p>
          <h2 id="csv-repair-excel-title">Why Excel changes CSV values.</h2>
          <p className={styles.lead}>A CSV file stores text and nothing else. When Excel opens one directly, it guesses a type for every value. Most guesses are right; the wrong ones quietly change identifiers. Microsoft documents this behavior in its guide to <a href="https://learn.microsoft.com/en-us/office/troubleshoot/excel/long-numbers-incorrectly-in-excel" target="_blank" rel="noopener noreferrer">keeping leading zeros and large numbers</a>.</p>
          <div className={styles.cards}>
            <article className={styles.card}>
              <Hash size={20} aria-hidden="true" />
              <h3>Leading zeros disappear</h3>
              <p>ZIP codes, employee numbers and SKUs such as <code>02115</code> or <code>000123</code> become <code>2115</code> and <code>123</code>. CSV Studio flags these columns and protects them as text.</p>
            </article>
            <article className={styles.card}>
              <Binary size={20} aria-hidden="true" />
              <h3>Long IDs lose digits</h3>
              <p>Excel keeps 15 significant digits. A 20-digit account number turns into <code>4.00012E+19</code>, and the digits after the 15th become zeros. Text cells keep every digit.</p>
            </article>
            <article className={styles.card}>
              <Columns3 size={20} aria-hidden="true" />
              <h3>Codes turn into dates</h3>
              <p>Values like <code>1/2</code>, <code>Mar-26</code> or <code>3-4</code> can become dates. CSV Studio marks date-like text and only writes real dates when you choose a date type and format.</p>
            </article>
            <article className={styles.card}>
              <ScanSearch size={20} aria-hidden="true" />
              <h3>Everything lands in one column</h3>
              <p>A semicolon file on a comma system, or a tab file named .csv, opens as one long column. The detector checks which delimiter splits rows consistently and tells you why.</p>
            </article>
          </div>
        </section>

        <section className={styles.section} aria-labelledby="csv-repair-how-title">
          <p className={styles.eyebrow}>HOW CSV STUDIO WORKS</p>
          <h2 id="csv-repair-how-title">Fix your CSV. Keep your data intact.</h2>
          <ol className={styles.steps}>
            <li><span>01</span><h3>Inspect</h3><p>Drop a file and CSV Studio reads its encoding, delimiter, quotes and line endings, then checks every column. Each finding says what is wrong, where it is, and what fixing it would change.</p></li>
            <li><span>02</span><h3>Repair with a preview</h3><p>Trim spaces, rebuild header names, remove blank or duplicate rows, split and merge columns, or find and replace. Every repair shows before and after values first, and every step can be undone.</p></li>
            <li><span>03</span><h3>Export what Excel expects</h3><p>The XLSX export writes text and ID columns as text cells, and numbers or dates as typed cells only in columns you set to those types. It then reads the workbook back to verify it before the download starts.</p></li>
          </ol>
        </section>

        <section className={styles.section} aria-labelledby="csv-repair-checks-title">
          <p className={styles.eyebrow}>WHAT THE SCAN CHECKS</p>
          <h2 id="csv-repair-checks-title">A CSV validator and repair tool in one scan.</h2>
          <p className={styles.lead}>Every file is checked against four groups of problems before you touch a single repair. Each finding names the issue, shows an affected example, and says whether it is safe to fix automatically or needs your decision first.</p>
          <div className={styles.cards}>
            <article className={styles.card}>
              <ListChecks size={20} aria-hidden="true" />
              <h3>Structure &amp; parsing</h3>
              <p>Missing or duplicate headers, header whitespace, <Link href="/blog/fix-malformed-csv-files" prefetch={false}>unclosed or malformed quotes, ragged rows with too few or too many columns</Link>, blank rows, and a delimiter that can’t split rows consistently. That last one is the usual cause when a <Link href="/blog/csv-opens-in-one-column-excel" prefetch={false}>CSV opens in one column</Link>.</p>
            </article>
            <article className={styles.card}>
              <Globe size={20} aria-hidden="true" />
              <h3>Encoding &amp; characters</h3>
              <p>Byte-order marks, invalid UTF-8 sequences, replacement characters, mojibake and mixed line endings (the patterns behind <Link href="/blog/excel-csv-special-characters-utf8" prefetch={false}>broken special characters</Link>), plus stray whitespace and hidden control characters.</p>
            </article>
            <article className={styles.card}>
              <Fingerprint size={20} aria-hidden="true" />
              <h3>Identifiers &amp; types</h3>
              <p><Link href="/blog/excel-csv-leading-zeros-2026" prefetch={false}>Leading zeros</Link>, long digit IDs headed for scientific notation, date-like text, numbers stored as text, and columns that mix types row to row. Each one is flagged by example before Excel gets a chance to re-guess it.</p>
            </article>
            <article className={styles.card}>
              <ShieldCheck size={20} aria-hidden="true" />
              <h3>Security &amp; data quality</h3>
              <p>Formula-like cells that risk spreadsheet injection, duplicate records, suspiciously long values, and placeholder text such as “N/A” or “NULL” sitting inside an otherwise numeric column.</p>
            </article>
          </div>
        </section>

        <div className={styles.split}>
          <section className={styles.guide} aria-labelledby="csv-repair-formula-title">
            <ShieldAlert size={22} aria-hidden="true" />
            <h2 id="csv-repair-formula-title">Formula-like cells are flagged, never run.</h2>
            <p>Spreadsheet apps can treat a cell that begins with <code>=</code>, <code>+</code>, <code>-</code> or <code>@</code> as a formula. A crafted value can pull data from other cells or prompt a warning that people click through. <a href="https://community.owasp.org/attacks/CSV_Injection" target="_blank" rel="noopener noreferrer">OWASP describes this as CSV injection</a>.</p>
            <p>CSV Studio lists every formula-like cell. The XLSX export stores all cells as values, so nothing is written as a formula. The spreadsheet-safe CSV option prefixes those cells with an apostrophe while leaving signed numbers like <code>-12.50</code> alone. That reduces risk, but no CSV setting is safe in every spreadsheet app.</p>
          </section>
          <section className={styles.guide} aria-labelledby="csv-repair-encoding-title">
            <Wrench size={22} aria-hidden="true" />
            <h2 id="csv-repair-encoding-title">When “café” turns into “cafÃ©”.</h2>
            <p>CSV files don’t record their encoding. A UTF-8 file read as Windows-1252 shows <code>Ã©</code> instead of <code>é</code>; the reverse shows <code>�</code>. CSV Studio checks the byte-order mark and whether the bytes are valid UTF-8, then explains what it found.</p>
            <p>When it can’t be sure, the Encoding Lab decodes the same original bytes several ways side by side, so you pick the version where names and currency symbols read correctly. Choosing one re-reads the original bytes; nothing is guessed silently.</p>
          </section>
        </div>

        <section className={styles.section} aria-labelledby="csv-repair-formats-title">
          <p className={styles.eyebrow}>CSV OR XLSX?</p>
          <h2 id="csv-repair-formats-title">CSV has no cell types. XLSX does.</h2>
          <p className={styles.lead}>A CSV file is text, so every program that opens it, Excel included, has to guess each value’s type from scratch. An XLSX workbook stores the type CSV Studio assigned, so it doesn’t get re-guessed the next time someone opens it.</p>
          <div className={`${styles.split} ${styles.compare}`}>
            <section className={styles.guide} aria-labelledby="csv-repair-choose-csv-title">
              <FileSpreadsheet size={22} aria-hidden="true" />
              <h3 id="csv-repair-choose-csv-title">Choose CSV when…</h3>
              <p>You’re feeding the file into another system, API or database that expects plain delimited text. You want the smallest possible file size. You’ve set the spreadsheet-safe export option and only need formula-injection protection, not stored types.</p>
            </section>
            <section className={styles.guide} aria-labelledby="csv-repair-choose-xlsx-title">
              <FileSpreadsheet size={22} aria-hidden="true" />
              <h3 id="csv-repair-choose-xlsx-title">Choose XLSX when…</h3>
              <p>Leading zeros, long IDs or date-like codes need to stay exactly as shown. You want a frozen header and filters ready the moment the file opens. You’d like the optional validation-summary or applied-changes sheet included alongside the data, or you’re handing the file to someone who opens it straight in Excel.</p>
            </section>
          </div>
        </section>

        <section className={styles.limits} aria-labelledby="csv-repair-limits-title">
          <div>
            <p className={styles.eyebrow}>HONEST LIMITS</p>
            <h2 id="csv-repair-limits-title">What this tool won’t do.</h2>
          </div>
          <ul>
            <li><strong>Recover lost data.</strong> If zeros or digits were removed before the file reached you, only the source system has them.</li>
            <li><strong>Open workbooks or PDFs.</strong> It reads CSV, TSV and delimited text, optionally inside a .gz or single-file .zip. XLSX, XLS, PDF and images are refused with an explanation.</li>
            <li><strong>Guess your intent.</strong> Types, padding lengths, date formats and row removals are suggestions until you apply them, and every applied step can be undone.</li>
            <li><strong>Keep your work.</strong> Your data isn’t stored after you close the tab. Export the repaired file, and save a recipe (column rules only) if you repeat the same cleanup every week.</li>
          </ul>
        </section>

        <section className={styles.section} aria-labelledby="csv-repair-audience-title">
          <p className={styles.eyebrow}>WHO USES CSV STUDIO</p>
          <h2 id="csv-repair-audience-title">Anyone who has to trust a CSV before using it.</h2>
          <div className={styles.cards}>
            <article className={styles.card}>
              <BarChart3 size={20} aria-hidden="true" />
              <h3>Data analysts</h3>
              <p>Check a warehouse export for ragged rows, mixed types or duplicate records before it reaches a dashboard or pipeline.</p>
            </article>
            <article className={styles.card}>
              <Code2 size={20} aria-hidden="true" />
              <h3>Developers</h3>
              <p>Inspect encoding, delimiter and quoting on a third-party export or API response without writing a one-off parser to find out what’s wrong.</p>
            </article>
            <article className={styles.card}>
              <Database size={20} aria-hidden="true" />
              <h3>Database administrators</h3>
              <p>Validate a bulk import file (header names, column counts, duplicate keys) before it reaches a <code>LOAD DATA</code> or <code>COPY</code> statement.</p>
            </article>
            <article className={styles.card}>
              <ShoppingCart size={20} aria-hidden="true" />
              <h3>E-commerce &amp; CRM operators</h3>
              <p>Keep SKUs, phone numbers and ZIP codes intact in product, order or contact exports that are about to go back into a platform import.</p>
            </article>
            <article className={styles.card}>
              <Receipt size={20} aria-hidden="true" />
              <h3>Accountants &amp; bookkeepers</h3>
              <p>Catch account numbers that Excel would turn into scientific notation, and amounts stored as text, before they reach a ledger.</p>
            </article>
            <article className={styles.card}>
              <FlaskConical size={20} aria-hidden="true" />
              <h3>Researchers &amp; freelancers</h3>
              <p>Clean a messy export from a survey tool or client (blank rows, inconsistent headers, stray characters) without installing anything.</p>
            </article>
          </div>
        </section>

        <section className={styles.section} aria-labelledby="csv-repair-guides-title">
          <p className={styles.eyebrow}>RELATED GUIDES</p>
          <h2 id="csv-repair-guides-title">Go deeper on CSV and Excel problems.</h2>
          <ul className={styles.guides}>
            {guides.map((guide) => (
              <li key={guide.href}>
                <Link href={guide.href} prefetch={false}>
                  <strong>{guide.title}</strong>
                  <span>{guide.text}</span>
                  <ArrowUpRight size={16} aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
          <p className={styles.callout}><FileSpreadsheet size={20} aria-hidden="true" /><span>Comparing two exports instead of repairing one? Use the <Link href="/tools/csv-diff" prefetch={false}>CSV diff checker</Link> to match rows by ID. Starting from an API response? Convert it with <Link href="/tools/json-to-csv" prefetch={false}>JSON to CSV</Link>, then repair the result here.</span></p>
        </section>

        <section className={styles.section} aria-labelledby="csv-repair-faq-title">
          <p className={styles.eyebrow}>QUESTIONS</p>
          <h2 id="csv-repair-faq-title">CSV repair FAQ.</h2>
          <div className={styles.faqs}>
            {faqs.map((faq) => <details key={faq.question}><summary>{faq.question}<span aria-hidden="true">+</span></summary><p>{faq.answer}</p></details>)}
          </div>
        </section>
        <p className={styles.endnote}>Built by ByteVerse. CSV parsing follows <a href="https://www.rfc-editor.org/rfc/rfc4180" target="_blank" rel="noopener noreferrer">RFC 4180</a> conventions, with clear reports where real files break them. No claim of recovering lost data or certifying spreadsheet safety. <Link href="/privacy" prefetch={false}>Privacy details</Link>.</p>
      </div>
    </div>
  );
}
