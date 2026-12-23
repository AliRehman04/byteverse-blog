import nextEnv from "@next/env";
import { neon } from "@neondatabase/serverless";

const { loadEnvConfig } = nextEnv;
loadEnvConfig(process.cwd());

const sql = neon(process.env.DATABASE_URL);

// ── PUBLISH SWITCH ──────────────────────────────────────────────────
// Post is seeded as a DRAFT. Flip to true and re-run when ready to go live.
const PUBLISH = true;

const post = {
  day: "2026-12-22",
  category: "coding",
  title: "How to Fix Malformed CSV Files: Broken Quotes, Missing Columns & Extra Fields",
  slug: "fix-malformed-csv-files",
  excerpt:
    "Learn how to fix malformed CSV files: broken quotes, missing fields, extra columns and parsing errors. Diagnose the real cause, repair it safely with Python, JavaScript or an online tool, and validate the result before you trust it.",
  metaTitle: "Fix Malformed CSV Files: Broken Quotes & Column Errors",
  metaDescription:
    "Learn how to fix malformed CSV files: broken quotes, missing fields, extra columns and parsing errors. Diagnose, repair and validate CSV data safely.",
  keywords:
    "how to fix malformed CSV files, malformed CSV file, CSV parsing errors, CSV broken quotes, unclosed quotes in CSV, CSV inconsistent columns, CSV extra fields, CSV missing columns, invalid CSV format, CSV parser error, CSV delimiter problems, CSV escape character, repair CSV file online, fix CSV formatting",
  summary:
    "A malformed CSV almost always comes down to one thing: a quote, delimiter or row boundary the parser can't resolve, not a corrupted file.|A line break or comma inside a properly quoted field is valid CSV under RFC 4180, not an error; naive line-splitting is what actually breaks it.|Global fixes like stripping every quote or splitting every comma resolve the error message while silently corrupting valid rows elsewhere in the file.",
  coverImage: "https://www.byteverse.fyi/blog/fix-malformed-csv-files/photo-cover.jpg",
  content: `A CSV export opens fine in a text editor: commas, line breaks, nothing dramatic. Then it hits a parser, and the parser refuses it: "unexpected end of data," "inconsistent number of fields," or a spreadsheet that silently shifts every value one column to the left. The file is not corrupted the way a damaged ZIP is corrupted; the bytes are intact. It is malformed. The structure a CSV parser expects (quoted fields, a consistent delimiter, one record per logical row) has broken down somewhere, and the parser cannot find its way back on its own.

This guide shows how to find that break point before changing a single character. You'll learn what actually makes a CSV malformed (and what only looks malformed), how to read broken quotes and ragged rows correctly, when a line break inside a quoted field is valid data rather than an error, and how to repair a file without deleting information you cannot get back. Examples cover Python and JavaScript parsing, plus a browser-based repair workflow for files you would rather not script by hand.

## What Is a Malformed CSV File?

CSV, short for comma-separated values, has no single owner and no enforced standard, but [RFC 4180](https://www.rfc-editor.org/rfc/rfc4180) documents the conventions most parsers and spreadsheet applications follow in practice: records are separated by line breaks, fields within a record are separated by a delimiter (usually a comma), and a field that contains the delimiter, a quote character, or a line break must be wrapped in double quotes.

A file is **malformed** when it breaks those structural rules in a way a parser cannot resolve on its own: a quote opened but never closed, a delimiter that appears both inside and outside quoted fields with no way to tell which is which, or a row whose field count doesn't match the header for no documented reason. A file can also be **unusual but valid**. A quoted field containing a full paragraph with embedded line breaks is strange to look at in a text editor, but it parses correctly every time. Confusing the two leads to the most common repair mistake: treating something that is simply unfamiliar as something that is broken, and "fixing" data that was never wrong.

A small example of the difference:

\`\`\`csv
id,name,note
1,Alice,"Called twice, no answer"
2,Bob,Called twice, no answer
\`\`\`

Row 1 is valid: the comma inside \`note\` is protected by quotes, so the parser reads three fields. Row 2 is malformed: the same text is not quoted, so the parser sees four fields (\`2\`, \`Bob\`, \`Called twice\`, and \`no answer\`) for a three-column header. Both rows look almost identical to a human skimming the file; only one of them actually parses correctly.

## Common CSV Parsing Errors and Their Causes

| Problem | What it looks like | Typical cause |
|---|---|---|
| Unclosed quotation mark | Parser reads past the end of the file looking for a closing \`"\` | A field was quoted but the closing quote was dropped during editing or export |
| Incorrectly escaped quotes | A value like \`She said "hello""\` with mismatched doubling | The exporter doesn't double internal quotes per RFC 4180 |
| Unquoted delimiter inside a value | A free-text field with a comma that was never wrapped in quotes | Export script joins fields with a comma without checking field contents first |
| Extra fields in a row | A row has more columns than the header | An unquoted delimiter inside a value split it into two fields |
| Missing fields in a row | A row has fewer columns than the header | A trailing empty value was dropped, or a field was never written |
| Wrong delimiter assumed | Everything lands in one column, or splits on the wrong character | File uses semicolons or tabs but is opened as comma-delimited |
| Trailing delimiter | A blank "phantom" last column appears in every row | The exporter writes a delimiter after the last field unconditionally |
| Line break inside a quoted field | A single logical row appears to span two or more physical lines | Valid multiline data, not necessarily an error (see below) |
| Mixed line endings | Some rows end in \`\\r\\n\`, others in \`\\n\` or a bare \`\\r\` | File was edited or concatenated across Windows, macOS and Linux tools |
| Invisible or encoding-related characters | A BOM, a stray \`\\ufeff\`, or a replacement character \`\\ufffd\` | Encoding mismatch between how the file was written and how it's read |

### What the parser actually sees

Most CSV parsers read a file as a flat stream of characters, not as pre-cut rows. They track one piece of state, essentially "am I currently inside a quoted field?", and that single bit of state decides whether a comma or a line break is a delimiter or just data. Every error above comes down to that bit of state ending up wrong at some point in the file: unclosed, opened in the wrong place, or never opened when it should have been.

## How to Fix Broken Quotes in CSV

RFC 4180's quoting rule has three parts: a quoted field starts and ends with \`"\`; inside a quoted field, a literal \`"\` is written as two quotes in a row (\`""\`); and a field only needs quoting at all if it contains the delimiter, a quote, or a line break.

**Valid escaped quote:**

\`\`\`csv
id,customer,note
1,Alice,"She said ""hello"""
\`\`\`

This parses to one field: \`She said "hello"\`. The outer pair of quotes marks the field boundary; the doubled quotes in the middle are the escape for a literal quote character.

**Unclosed quote (broken):**

\`\`\`csv
id,customer,note
1,Alice,"She said "hello"
2,Bob,Fine
\`\`\`

The parser opens a quoted field at \`"She said "\`, then hits a bare \`"\` before \`hello\` and closes the field early, leaving \`hello"\` as unquoted trailing text, a \`"\` with no pair, and the parser now reading row 2 as still inside that broken field. Depending on the parser, this surfaces as "unexpected end of data," a row with garbled extra columns, or the rest of the file being swallowed into one giant field.

**Quote appearing mid-value without escaping (broken):**

\`\`\`csv
id,size,label
1,10",tape width
\`\`\`

A field value that legitimately contains a bare \`"\` (here, an inches mark) must be quoted and the internal quote doubled: \`"10"""\`. Written as above, the parser treats the \`"\` as the start of a new quoted field in the middle of an unquoted one, which is invalid under RFC 4180 and ambiguous for any parser to resolve.

The reason **global quote removal is never a safe fix**: stripping every \`"\` character from a file destroys the one signal that tells the parser where a field legitimately contains a delimiter or a line break. A file with \`"Smith, John"\` becomes \`Smith, John\` with no quotes, now an unambiguous two-field split where there used to be one field. Fix the specific broken quote pair you've located, not every quote in the file.

## How to Fix CSV Rows With Extra or Missing Columns

Before touching any row, count fields the way the parser does. Quoted delimiters do not count as field separators. A text editor's "number of commas" is not the same as "number of fields" once any value is quoted.

**Fewer visible commas than you'd expect, but field count is correct (valid):**

\`\`\`csv
id,name,amount
1,Alice,100
2,Bob,
3,Charlie,200
\`\`\`

Row 2 has a genuinely empty third field: a trailing comma with nothing after it. That is three fields, matching the header; \`amount\` for Bob is simply blank. Deleting that row, or assuming the file is broken, destroys a legitimate record.

**Unquoted delimiter creates an extra field (malformed):**

\`\`\`csv
id,name,amount
1,Alice,100
2,Bob Smith, "Jr.",200
3,Charlie,200
\`\`\`

Row 2 has four comma-separated pieces for a three-column header, because \`Bob Smith, "Jr."\` should have been written as a single quoted field: \`"Bob Smith, Jr."\`. The giveaway is a stray quote appearing mid-row rather than at a field boundary.

**A field was dropped, not just left empty (malformed):**

\`\`\`csv
id,name,amount
1,Alice,100
2,Bob
3,Charlie,200
\`\`\`

Row 2 has two fields instead of three, with no trailing comma at all. This is different from the empty-value case above: the exporter failed to write the \`amount\` field for Bob rather than writing it as empty. Whether to treat that as "zero," "unknown," or a row to flag for manual review depends on the source system, not on the CSV syntax, so this is a case to inspect rather than auto-repair.

To tell these apart without guessing, open the raw text (not the parsed grid) and check whether the short row ends with a bare value, or something clearly truncated, like a dangling comma or an unterminated quote nearby. A dangling comma points to a dropped value and an intentional empty field; an unterminated quote points to the row's fields having merged into the next one.

## How to Handle Commas and Line Breaks Inside CSV Values

This is the part of CSV syntax naive "fixes" break most often, because the obvious shortcuts, "split every line on \`\\n\`" and "split every field on \`,\`", are both wrong for quoted content.

**Valid multiline field:**

\`\`\`csv
id,customer,note
1,Alice,"First line
Second line"
2,Bob,"Completed"
\`\`\`

Alice's note contains a real line break, and because the field is quoted, this is a single valid record under RFC 4180, not two rows and not an error. A line-by-line reader using \`readline()\` or a naive \`split("\\n")\` will cut this record in half and produce two broken rows where there should be one. A conformant CSV parser (Python's \`csv\` module, Papa Parse, and most database \`COPY\`/\`LOAD DATA\` CSV modes) tracks quote state across line breaks and reads it correctly as one record.

**Valid multiline field with an embedded comma too:**

\`\`\`csv
id,address,zip
1,"123 Main St, Apt 4
Springfield, IL",62704
\`\`\`

Both the comma after "Main St" and the line break before "Springfield" are protected by the same pair of quotes. A real CSV parser reads this as exactly three fields for one record. Splitting on either character directly, instead of parsing quote state, produces the wrong field count here too.

**Why naive splitting corrupts valid data:** \`line.split(",")\` and \`text.split("\\n")\` have no concept of "inside a quoted field." They treat every comma and every line break as a boundary, full stop. Run against either example above, both produce the wrong number of fields and silently shift every later value in the row. That corruption is easy to miss if nothing throws an error.

## How to Diagnose CSV Errors Before Repairing Them

Work in this order, and don't skip the first step:

1. **Keep an untouched copy of the original file.** Every step after this one is reversible only if you have something to compare back to.
2. **Inspect the raw text**, not a spreadsheet's rendered grid. A spreadsheet already applied its own guesses about delimiters and types before you see anything.
3. **Identify the actual delimiter.** Count candidate characters (\`,\`, \`;\`, \`\\t\`, \`|\`) per line outside of quotes; the one with a consistent count across most lines is usually correct. If everything lands in [one column in Excel](/blog/csv-opens-in-one-column-excel), this is almost always the problem.
4. **Check quoted fields** for balance. An odd number of \`"\` characters in a region of the file is a strong signal of a broken quote pair.
5. **Look for multiline records** before assuming a short row is an error. Count quote characters up to that point in the file, not just within one visual line.
6. **Compare field counts** per row against the header, after a real CSV parse, not a naive split.
7. **Rule out encoding separately from structure.** Garbled accented characters or a leading \`\\ufeff\` are an [encoding problem](/blog/excel-csv-special-characters-utf8), not a malformed-syntax problem, and they need a different fix.
8. **Read whatever warning the parser actually gave.** "Unexpected end of data" points at an unclosed quote; "wrong number of fields" points at a delimiter or row-count issue. Don't skip past the message to a generic retry.
9. **Test any repair on a copy first**, never the only version of the file you have.
10. **Re-parse and validate the result** before treating the file as fixed. A repair that resolves one error can introduce another further down the file.

### Decision table

| Symptom | Likely cause | What to inspect | Safe next step |
|---|---|---|---|
| Entire file loads as one column | Wrong delimiter assumed | Character counts per line outside quotes | Re-import with the correct delimiter; don't edit the data |
| "Unexpected end of data" or similar | Unclosed quote somewhere upstream | Running count of \`"\` characters from the start of the file | Locate the exact field, close or re-quote it, re-parse |
| One row has more fields than the header | Unquoted delimiter inside a value | The row's raw text for a stray quote or an obvious split value | Rewrap the value in quotes rather than deleting a field |
| One row has fewer fields than the header | Dropped value, or merged into the next row | Whether the row ends cleanly or mid-quote | Confirm with the source system before filling or discarding |
| Accented characters look garbled | Encoding mismatch, not CSV syntax | Byte-order mark, UTF-8 validity of the raw bytes | Re-decode with the correct encoding; don't touch delimiters |
| A record spans two visual lines | Valid quoted multiline field, likely not an error | Whether the span sits inside an open quote pair | Leave as-is; re-check with a real CSV parser, not line-splitting |

## How to Fix Malformed CSV Files Online

Hand-editing a multi-thousand-row file to find one bad quote is slow and error-prone. [ByteVerse's CSV Repair tool](/tools/csv-repair) runs a structural scan before any repair happens. Malformed or unclosed quotes, ragged rows with too few or too many fields, blank rows, duplicate headers, and a delimiter that can't split rows consistently all show up as separate findings with the affected row, rather than one generic "invalid file" message.

The workflow:

1. Open the [CSV Repair tool](/tools/csv-repair) and drop in your file, or paste the data directly. Files are processed in the browser; nothing is uploaded.
2. The scan reports structural issues (quotes, row length, delimiter), encoding issues, identifier and type issues, and formula-injection risks as four separate groups.
3. Review each finding with its affected row shown in context, rather than a bare line number.
4. Preview the proposed change before anything is applied. You see the before and after value side by side.
5. Apply the repairs you've reviewed; anything ambiguous, like a row with a genuinely dropped field, is surfaced for you to decide rather than auto-resolved.
6. Undo any step, individually, if a repair wasn't what you expected.
7. Export as CSV, TSV, JSON, or an Excel-ready XLSX file with the repaired data.
8. Re-check the exported file, either by re-opening it in the tool or by eye, before you treat the fix as final.

Two things worth being direct about. The tool cannot recover a value that was already lost before the file reached you; if a field was truncated or overwritten upstream, no repair tool can reconstruct it, only your source system can. And it does not silently resolve every ambiguous row automatically: a row with a genuinely unclear field count is flagged for your decision rather than guessed at, because guessing wrong there is how valid-looking but incorrect data gets shipped downstream.

If you're not fixing one file but comparing two versions of the same export, to see exactly what changed between an original and a repaired copy, or between two days of the same feed, the [CSV diff checker](/tools/csv-diff) matches rows by ID or a composite key and reports what was added, removed, or changed. That's a faster way to confirm a repair didn't touch rows it shouldn't have.

## How to Validate a Repaired CSV File

A repair isn't finished until the output is checked against the original. At minimum:

- **Header consistency.** Same column names, same order, unless you intentionally renamed or reordered something.
- **Column count per row.** Every row should now match the header, with no leftover ragged rows.
- **Record count.** The repaired file should have the same number of data rows as the original, minus only rows you deliberately removed and can name.
- **Empty values.** Spot-check whether blanks are genuinely empty fields or a sign a value was dropped during repair.
- **Duplicate records.** A flawed merge or quote fix can accidentally produce duplicate rows that weren't duplicates before.
- **Character rendering.** Accented and non-Latin characters should display correctly, confirming the encoding wasn't touched by the structural fix.
- **Preserved identifiers.** IDs, SKUs, and phone numbers should be unchanged digit-for-digit; see [this guide on leading zeros](/blog/excel-csv-leading-zeros-2026) for a related way identifiers get silently altered.
- **Correct delimiter and quoting.** Re-open the file in a plain text editor, not just a spreadsheet, to confirm the raw structure looks right.
- **Re-import test.** Load the repaired file back through the same parser or pipeline that originally rejected it, and confirm it now succeeds cleanly.

## Python and JavaScript CSV Parsing Examples

### Python

Python's built-in [\`csv\` module](https://docs.python.org/3/library/csv.html) correctly handles quoted delimiters and multiline fields. It tracks quote state the way RFC 4180 describes, instead of splitting on raw characters.

\`\`\`python
import csv

with open("data.csv", newline="", encoding="utf-8") as file:
    reader = csv.reader(file)
    header = next(reader)
    expected_fields = len(header)

    for row_number, row in enumerate(reader, start=2):
        if len(row) != expected_fields:
            print(f"Row {row_number}: expected {expected_fields} fields, got {len(row)} -> {row}")
\`\`\`

Two details matter here. \`newline=""\` is required when opening the file, because the \`csv\` module needs to manage line-ending detection itself, including line breaks inside quoted fields: if you let Python's own universal newline handling run first, multiline quoted fields can be parsed incorrectly. And \`csv.reader\` only tells you a row's field count doesn't match the header; it does not tell you *why*. That interpretation step is on you, using the diagnosis workflow above, not something the library can infer from the data alone.

### JavaScript

For JavaScript, [Papa Parse](https://www.papaparse.com/docs) is a maintained CSV parser that handles RFC 4180 quoting, including embedded commas and line breaks, rather than a manual \`.split(",")\`.

\`\`\`javascript
Papa.parse(csvString, {
  header: true,
  skipEmptyLines: true,
  complete: (results) => {
    if (results.errors.length > 0) {
      results.errors.forEach((err) => {
        console.log(\`Row \${err.row}: \${err.code}: \${err.message}\`);
      });
    }
    console.log(\`Parsed \${results.data.length} rows\`);
  },
});
\`\`\`

\`results.errors\` reports structural problems Papa Parse detects while parsing, such as a row with too many fields (\`TooManyFields\`) or too few (\`TooFewFields\`), but like the Python example, it reports *that* a row doesn't match the expected shape, not what the correct fix is. Neither library can unambiguously reconstruct a value that the file never actually contained.

## What to Do When a CSV File Cannot Be Repaired

Structural repair fixes how a file is *formed*: delimiters, quoting, row shape. It cannot restore information that is simply gone: characters dropped by a bad encoding conversion, a field truncated mid-export, a column overwritten by a buggy script, or a file cut short because an export process failed partway through. In those cases there is no syntax fix that recovers the original value, because the value isn't in the file in any form to recover.

When you hit one of these, the honest options are: request a fresh export from the source system, restore the file from a backup taken before the damage occurred, or, if neither is available, document which fields are unrecoverable rather than guessing a replacement value and passing it off as real data. Structural repair and genuine data recovery are different problems, and a CSV repair tool solves the first one, not the second.

## Common CSV Repair Mistakes to Avoid

- **Removing every quote character in the file.** This destroys the one signal that protects commas and line breaks inside field values.
- **Replacing every comma, regardless of quote state.** Breaks every quoted field in the file at once.
- **Splitting on every physical line break.** Cuts valid multiline quoted fields in half.
- **Splitting rows with a plain string method instead of a CSV-aware parser.** Looks correct on simple rows and fails silently on anything quoted.
- **Deleting every row with an unexpected field count without inspecting it first.** Some of those rows have a legitimately empty trailing field, not an error.
- **Changing the file's encoding without checking the source first.** Can turn a readable file into a garbled one if the original encoding was guessed wrong.
- **Overwriting the only copy of the original file during a repair attempt.** Removes your ability to tell what actually changed, or to recover if the repair itself introduced a problem.
- **Treating every parser warning as fatal, or every warning as safe to ignore.** Read what the specific warning says before deciding either way.

## Frequently Asked Questions

### What makes a CSV file malformed?
A CSV file is malformed when it breaks the structural rules a parser relies on, most often an unclosed or incorrectly escaped quote, a delimiter used inside a value without quoting, or a row whose field count doesn't match the header for no documented reason. Unusual-looking but correctly quoted data, like a multiline field, is not by itself malformed.

### How do I fix unclosed quotes in CSV?
Locate the field where a quote was opened but never closed by tracking quote state from the start of the file, then correct that specific field, either by closing the quote where it was meant to close, or by adding the escaped \`""\` the value actually needs. Don't remove quotes globally; that breaks every other correctly quoted field in the file.

### Why does my CSV have different numbers of columns in each row?
Usually because a value in one row contains the delimiter character but wasn't wrapped in quotes, which splits it into extra fields, or because a value was dropped during export, leaving fewer fields than the header. Count fields the way a real CSV parser does, ignoring delimiters inside quotes, before deciding which case you're looking at.

### Can a CSV field contain a line break?
Yes. A field wrapped in double quotes can contain a line break, and under RFC 4180 that is a single valid record, not two separate rows. A parser that tracks quote state (Python's \`csv\` module, Papa Parse) reads it correctly; a naive line-by-line reader will not.

### How do I fix commas inside CSV values?
Wrap the value in double quotes. If the value itself contains a literal double quote, double that character so the parser can tell it apart from the field's own quote marks, for example \`"Value with a "" quote"\`.

### Can I repair a CSV file without Excel?
Yes. A plain text editor works for small, targeted fixes, and a CSV-aware parser or a dedicated tool handles larger files more reliably, since Excel applies its own type guessing on open and isn't built to diagnose structural CSV problems.

### Why does a CSV parser report "unexpected end of data"?
This almost always means a quoted field was opened somewhere in the file and never closed, so the parser kept reading, looking for the closing quote, until it ran out of file. Trace quote state from the start of the file to find where the unclosed quote actually is.

### Is every inconsistent CSV row invalid?
No. A row with fewer visible commas than others can still have the correct field count if a trailing field is simply empty. Only compare the parsed field count, after a real CSV parse, not a text split, against the header before calling a row invalid.

### Can malformed CSV data be recovered automatically?
Structural problems like bad quoting or delimiter confusion can often be repaired, because the original information is still present in the file in some recoverable form. Genuinely lost data, such as truncated exports, overwritten values, or dropped characters from a bad encoding conversion, cannot be reconstructed by any repair tool, automatic or manual.

### How do I validate a CSV file after repairing it?
Check that the header is unchanged, every row's field count matches it, the record count makes sense against the original, identifiers weren't altered, and the file re-imports cleanly through whatever pipeline originally rejected it. A side-by-side diff against the original file catches anything a quick glance would miss.

### What is the difference between a malformed CSV and an encoding problem?
A malformed CSV has broken structure: quotes, delimiters, row shape. An encoding problem is a file read with the wrong character set, so bytes decode into the wrong characters (accented letters turning into odd symbol sequences) even though the comma-and-quote structure is perfectly valid. They need different fixes, and treating one as the other usually makes things worse.

### Can I fix a CSV file online without uploading it?
Yes, if the tool processes the file in your browser rather than sending it to a server. ByteVerse's [CSV Repair tool](/tools/csv-repair) works this way: the file never leaves your browser tab during diagnosis or repair.

## Conclusion

A malformed CSV file is a structure problem, not a mystery. Find the exact point where quoting, delimiters, or row shape broke down, understand whether what you're looking at is actually invalid or just unfamiliar, fix the specific thing that's wrong, and validate the result against the original before you trust it. Global find-and-replace fixes, like stripping every quote or splitting every line, fix the error message at the cost of quietly damaging valid data elsewhere in the file.

For files where doing this by hand is impractical, [ByteVerse's CSV Repair tool](/tools/csv-repair) runs the same diagnostic checks described here (quoting, row structure, delimiters, encoding) and lets you preview every change before it's applied, with the file staying in your browser the whole time.
`,
};

// ── helpers ─────────────────────────────────────────────────────────
function readingTime(content) {
  const words = content.trim().split(/\s+/).length;
  return `${Math.max(1, Math.ceil(words / 220))} min read`;
}

// ── seed logic ──────────────────────────────────────────────────────
async function seed() {
  const categoryRows = await sql`SELECT id, slug FROM categories`;
  const categoryIds = new Map(categoryRows.map((r) => [r.slug, r.id]));

  const categoryId = categoryIds.get(post.category);
  if (!categoryId) {
    console.log(`Category not found: ${post.category}`);
    return;
  }

  const rt = readingTime(post.content);
  const words = post.content.trim().split(/\s+/).length;
  const publishDate = new Date(`${post.day}T09:00:00.000Z`);

  const [saved] = await sql`
    INSERT INTO posts (
      title, slug, excerpt, content, cover_image, category_id, author, published, featured,
      meta_title, meta_description, keywords, summary, reading_time, created_at, updated_at
    ) VALUES (
      ${post.title}, ${post.slug}, ${post.excerpt}, ${post.content}, ${post.coverImage}, ${categoryId},
      ${"Ali Rehman"}, ${PUBLISH}, false, ${post.metaTitle}, ${post.metaDescription}, ${post.keywords},
      ${post.summary}, ${rt}, ${publishDate}, ${publishDate}
    )
    ON CONFLICT (slug) DO UPDATE SET
      title = excluded.title,
      excerpt = excluded.excerpt,
      content = excluded.content,
      cover_image = excluded.cover_image,
      category_id = excluded.category_id,
      meta_title = excluded.meta_title,
      meta_description = excluded.meta_description,
      keywords = excluded.keywords,
      summary = excluded.summary,
      reading_time = excluded.reading_time,
      published = excluded.published,
      created_at = excluded.created_at,
      updated_at = excluded.updated_at
    RETURNING id
  `;

  console.log(`${PUBLISH ? "PUBLISHED" : "DRAFT"}: ${post.slug} (id ${saved.id}, ${rt}, ${words} words)`);
}

await seed();
