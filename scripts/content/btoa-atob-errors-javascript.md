If you landed here from your browser console, you are probably looking at one of these two messages:

```text
InvalidCharacterError: Failed to execute 'btoa' on 'Window': The string to be encoded contains characters outside of the Latin1 range.

InvalidCharacterError: Failed to execute 'atob' on 'Window': The string to be decoded is not correctly encoded.
```

Both come from the same design decision. `btoa()` and `atob()` predate Unicode-aware JavaScript APIs, and they work on "binary strings", where every character stands for exactly one byte. Real text rarely fits that model, and real-world Base64 often isn't the strict variant `atob()` expects.

This guide explains what each error actually means, shows you how to identify your specific cause in under a minute, and gives you tested helper functions that work in modern browsers and Node.js. It also covers two cases that don't throw but quietly corrupt your data, which are often worse than an error.

![Diagram showing btoa failing on Unicode text, and the working path of encoding text to UTF-8 bytes before Base64](https://www.byteverse.fyi/blog/btoa-atob-errors-javascript/btoa-utf8-base64-encoding-flow.webp "btoa() works on bytes, not text. Encode to UTF-8 first.")

## Key takeaways

- **`btoa()` throws when your string contains any character above U+00FF**, such as an emoji, a curly quote, or most non-English letters. Encode the text to UTF-8 bytes first, then Base64-encode the bytes.
- **`atob()` throws when the input is not standard Base64.** The usual culprits are Base64URL strings (JWTs), a `data:` prefix, extra `=` padding, or a truncated string.
- **Since September 2025, `Uint8Array.prototype.toBase64()` and `Uint8Array.fromBase64()` work in current Chrome, Edge, Firefox and Safari, and in Node.js 25+.** They handle bytes and Base64URL natively. Feature-detect them and keep a fallback.

**How this was tested:** every error and output below was reproduced on 9 December 2026 in Chromium 156 and Node.js 24.12.0 on Windows 11. Firefox, Safari and Node 25+ behavior comes from MDN, caniuse and the Node.js release notes, and is labeled where it appears.

## The short answer

| You see | Direction | Most likely cause | Fix |
|---|---|---|---|
| "...characters outside of the Latin1 range" | Encoding | Text contains a character above U+00FF (emoji, ✓, €, Arabic, Chinese, Urdu...) | Convert to UTF-8 bytes with `TextEncoder`, then encode the bytes |
| "...not correctly encoded" | Decoding | Input uses `-` and `_` (Base64URL, e.g. a JWT) | Convert `-`→`+`, `_`→`/`, restore padding |
| "...not correctly encoded" | Decoding | Input starts with `data:...;base64,` | Strip everything up to the comma |
| "...not correctly encoded" | Decoding | Too much `=` padding, or the string was cut off | Fix the source; check its length |
| "...not correctly encoded" | Decoding | You passed `undefined` | Find where the value got lost |
| No error, but text looks like `cafÃ©` or `â` | Decoding | Bytes decoded as Latin1 instead of UTF-8 | Decode with `TextDecoder` |

![Flowchart for diagnosing btoa and atob errors by checking for Base64URL characters, data URI prefixes, length and null values](https://www.byteverse.fyi/blog/btoa-atob-errors-javascript/atob-error-diagnosis-flowchart.webp "Read the message first: encoding and decoding errors have different causes.")

## Why btoa() and atob() are so strict

JavaScript strings are sequences of UTF-16 code units. Base64, on the other hand, encodes bytes. `btoa()` bridges the gap in the simplest way possible: it treats each character as one byte. That only works if every character's code point is between 0 and 255 (the Latin1 range). MDN documents that `btoa()` throws an `InvalidCharacterError` `DOMException` when the string contains a character that does not fit in a single byte ([MDN: btoa()](https://developer.mozilla.org/en-US/docs/Web/API/Window/btoa)).

`atob()` does the reverse. It returns a binary string where each character is one decoded byte. It throws the same `InvalidCharacterError` if the input is not valid Base64 ([MDN: atob()](https://developer.mozilla.org/en-US/docs/Web/API/Window/atob)).

So neither function knows anything about UTF-8. Any time your text contains characters outside Latin1, or your Base64 isn't the standard alphabet from [RFC 4648 section 4](https://datatracker.ietf.org/doc/html/rfc4648#section-4), you have to bridge the gap yourself.

## Fix "The string to be encoded contains characters outside of the Latin1 range"

### What triggers it

Here is what we got in Chromium 156:

```text
btoa("hello");  // "aGVsbG8="
btoa("✓");      // InvalidCharacterError: ...outside of the Latin1 range.
btoa("😀");     // InvalidCharacterError: ...outside of the Latin1 range.
```

Node.js 24 has `btoa()` as a global too, but its error message is shorter. That matters if you're searching for a message from a server log:

```text
InvalidCharacterError: Invalid character
```

Typical sources of the offending character:

- User input: names, comments, addresses in any non-English script
- Content pasted from Word or Google Docs (curly quotes “ ”, en dashes –, the € sign)
- Emoji in chat messages or social content
- JSON payloads you `JSON.stringify()` and then encode, such as state stored in a URL or a cookie

### The silent cousin: btoa("café") "works"

This is the bug most guides miss. `é` is U+00E9, which is inside Latin1, so `btoa()` doesn't throw:

```text
btoa("café"); // "Y2Fm6Q=="   (no error)
```

But `Y2Fm6Q==` encodes the Latin1 byte `E9`, not UTF-8. A server, a Python script or a Node.js `Buffer` that decodes it as UTF-8 won't get "café" back. The correct UTF-8 Base64 for "café" is `Y2Fmw6k=`. If your app works for English names but garbles "José" or "Zoë" on the backend, this is why. The fix below solves both the loud error and the silent one.

### The fix: encode UTF-8 bytes, not the string

The approach MDN recommends is to turn the string into UTF-8 bytes with `TextEncoder`, then Base64-encode those bytes (MDN: btoa(), "Unicode strings"). In 2026 you can use the native `toBase64()` method where it exists:

```javascript
function utf8ToBase64(text) {
  const bytes = new TextEncoder().encode(text);
  if (typeof bytes.toBase64 === 'function') return bytes.toBase64();
  let binary = '';
  const CHUNK = 0x8000; // 32,768 bytes per call keeps us under argument limits
  for (let i = 0; i < bytes.length; i += CHUNK) {
    binary += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  }
  return btoa(binary);
}

console.log(utf8ToBase64("café ✓ 😀")); // "Y2Fmw6kg4pyTIPCfmIA="
```

We verified that output in three ways. Chromium's native `toBase64()` path, Node 24's `btoa()` fallback path, and Node's `Buffer.from("café ✓ 😀").toString("base64")` all produced the same `Y2Fmw6kg4pyTIPCfmIA=`.

Line by line:

- `TextEncoder` always produces UTF-8, which is what servers, APIs and other languages expect.
- `toBase64()` encodes the bytes directly when the runtime supports it.
- The fallback builds a binary string (one character per byte, so always inside Latin1) and hands it to `btoa()`.

### Why the loop is chunked: "Maximum call stack size exceeded"

Many snippets online use `String.fromCharCode(...bytes)` on the whole array. That spreads every byte as a separate function argument, and engines cap the argument count. In Node.js 24.12 we got:

```text
100,000 bytes   → works
1,000,000 bytes → RangeError: Maximum call stack size exceeded
```

The 32 KB chunks in the helper avoid this. We round-tripped a 2 MB UTF-8 string through it in both Node 24 and Chromium 156 without errors.

### Avoid the old unescape(encodeURIComponent()) trick

You will still find `btoa(unescape(encodeURIComponent(str)))` in older answers. It does produce UTF-8 Base64, but it depends on `unescape()`, which is a legacy feature, and it is harder to read than the `TextEncoder` version. Use it only if you must support a runtime without `TextEncoder`, which in 2026 is very unlikely.

## Fix "The string to be decoded is not correctly encoded"

This error means `atob()` rejected the input. In Chromium 156, each of the following threw:

| Input | Why it fails |
|---|---|
| `atob("a")` | One leftover character can never form a byte (length % 4 = 1) |
| `atob("aGVsbG8==")` | Too much padding for this length |
| `atob("-_8")` | `-` and `_` are Base64URL characters, not standard Base64 |
| `atob("data:text/plain;base64,aGk=")` | `:` `;` `,` are not Base64 characters |
| `atob(undefined)` | Converted to the string `"undefined"` (9 characters, so length % 4 = 1) |

And these did **not** throw. Knowing this saves you from "fixing" the wrong thing:

| Input | Result | Note |
|---|---|---|
| `atob("aGVsbG8=")` | `"hello"` | Normal |
| `atob("aGVsbG8")` | `"hello"` | Missing padding is accepted |
| `atob("aGVs bG8=")` and `atob("aGVs\nbG8=")` | `"hello"` | ASCII whitespace is ignored |

**Message differences by runtime.** Node.js 24.12 reports "Invalid character" for most of these cases, and "The string to be decoded is not correctly encoded." only for length problems. A Mozilla bug report shows Firefox using the wording "String contains an invalid character" ([Mozilla Bug 1627511](https://bugzilla.mozilla.org/show_bug.cgi?id=1627511)). We did not test Safari.

### Step 1: log what actually reached atob()

Before you change any code, print the exact input with its length and boundaries:

```text
console.log(JSON.stringify(value), typeof value, value?.length);
```

`JSON.stringify` exposes hidden newlines, leading spaces and the literal strings `"undefined"` or `"null"`. Then match what you see against the causes below.

### Cause 1: It's Base64URL (JWTs, URL parameters, Web Push keys)

[RFC 4648 section 5](https://datatracker.ietf.org/doc/html/rfc4648#section-5) defines a "URL and filename safe" alphabet. It replaces `+` with `-` and `/` with `_`, and padding is often omitted. JWTs use exactly this. The JWS spec ([RFC 7515 section 2](https://datatracker.ietf.org/doc/html/rfc7515#section-2)) defines its Base64url encoding with trailing `=` removed. If your string contains `-` or `_`, `atob()` will reject it.

![Comparison of Base64 and Base64URL alphabets showing plus and slash replaced by minus and underscore, and optional padding](https://www.byteverse.fyi/blog/btoa-atob-errors-javascript/base64-vs-base64url-alphabet.webp "The same bytes in both alphabets. atob() only understands the left one.")

### Cause 2: It has a data URI prefix

Canvas exports, `FileReader.readAsDataURL()` and many APIs return `data:image/png;base64,iVBORw0...`. Only the part after the comma is Base64.

### Cause 3: It was damaged in a URL or form

If Base64 travels in a query string without encoding, a `+` can turn into a space when the value is form-decoded, and `=` and `/` may arrive percent-encoded as `%3D` and `%2F`. Use `encodeURIComponent()` when you build the URL. ByteVerse's [URL Encoder & Decoder](/tools/url-encoder-decoder) is handy for checking what a parameter looks like after encoding.

### Cause 4: It's truncated or over-padded

Database columns with a length limit, log lines cut at N characters, and copy-paste errors all produce strings whose length leaves a remainder of 1 when divided by 4. No decoder can fix that. You need the full original value.

### Cause 5: The value is undefined or null, and one of them won't warn you

`atob(undefined)` throws, which at least tells you something is wrong. `atob(null)` does **not** throw. It decodes the four-character string `"null"` and returns `"ée"`, as we observed in both Chromium 156 and Node 24.12. If a missing cookie or `localStorage.getItem()` returns `null`, you will silently get garbage instead of an error. Always check the type before decoding.

### A normalizer that handles all five causes

```javascript
function normalizeBase64(input) {
  if (typeof input !== 'string') {
    throw new TypeError(`Expected a Base64 string, got ${input === null ? 'null' : typeof input}`);
  }
  let s = input.trim();

  // 1. Strip a data URI prefix such as "data:image/png;base64,"
  if (s.startsWith('data:')) {
    const comma = s.indexOf(',');
    if (comma === -1) throw new SyntaxError('Data URI has no comma');
    s = s.slice(comma + 1);
  }

  // 2. Undo percent-encoding (%2B, %2F, %3D) picked up in URLs
  if (/%[0-9A-Fa-f]{2}/.test(s)) s = decodeURIComponent(s);

  // 3. A "+" that became a space in a query string; drop line breaks
  s = s.replace(/ /g, '+').replace(/[\t\r\n]/g, '');

  // 4. base64url -> standard alphabet
  s = s.replace(/-/g, '+').replace(/_/g, '/');

  // 5. Validate, then restore padding
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(s)) {
    throw new SyntaxError('Input contains characters outside the Base64 alphabet');
  }
  s = s.replace(/=+$/, '');
  if (s.length % 4 === 1) {
    throw new SyntaxError('Invalid Base64 length: the input is probably truncated');
  }
  return s + '='.repeat((4 - (s.length % 4)) % 4);
}

console.log(normalizeBase64("Y2Fmw6kg4pyTIPCfmIA")); // "Y2Fmw6kg4pyTIPCfmIA="
```

Tested results (Node 24.12, same in Chromium 156 where checked):

```text
normalizeBase64("Y2Fmw6kg4pyTIPCfmIA")          → "Y2Fmw6kg4pyTIPCfmIA="
normalizeBase64("data:text/plain;base64,aGk=")  → "aGk="
normalizeBase64("aGVsbG8%3D")                   → "aGVsbG8="
normalizeBase64(null)        → TypeError: Expected a Base64 string, got null
normalizeBase64("aGVsb")     → SyntaxError: Invalid Base64 length: the input is probably truncated
normalizeBase64("aGVs!bG8=") → SyntaxError: Input contains characters outside the Base64 alphabet
```

One trade-off to know about: step 3 assumes spaces inside the value are damaged `+` signs. That's right for query strings. If your input is wrapped with spaces for display, which is rare, strip those spaces before calling the function.

## Decoding to readable text: fix "cafÃ©" and "â"

Once `atob()` stops throwing, many developers hit the next problem. The result is a binary string, not text. Decoding `4pyT` (the UTF-8 Base64 for ✓) gives three Latin1-looking characters starting with `â`, not a check mark. You must turn those bytes back into UTF-8 text:

```javascript
function base64ToUtf8(base64) {
  let bytes;
  if (typeof Uint8Array.fromBase64 === 'function') {
    bytes = Uint8Array.fromBase64(base64);
  } else {
    bytes = Uint8Array.from(atob(base64), (ch) => ch.charCodeAt(0));
  }
  // fatal: true throws instead of silently inserting U+FFFD
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
}

console.log(base64ToUtf8("Y2Fmw6kg4pyTIPCfmIA=")); // "café ✓ 😀"
```

Combined with the normalizer, `base64ToUtf8(normalizeBase64("Y2Fmw6kg4pyTIPCfmIA"))` also returns `"café ✓ 😀"`.

Why `{ fatal: true }`? By default, `TextDecoder` replaces invalid byte sequences with the replacement character `�` and carries on. With `fatal`, you get an error you can catch. That's what you want when the input might not be UTF-8 text at all, for example an image. We confirmed that decoding `/w==` (the single byte `FF`) throws a `TypeError` in both Chromium and Node.

### Lone surrogates: a rare encoding edge case

A JavaScript string can contain an unpaired surrogate such as `"\uD800"`, often produced by cutting a string in the middle of an emoji. `TextEncoder` turns it into U+FFFD, so the original can't be recovered. In our test, `"ab\uD800"` came back as `"ab�"`. If that matters for your data, check `str.isWellFormed()` first. It has been Baseline widely available since October 2023 ([MDN: isWellFormed()](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/isWellFormed)). The [web.dev article on Base64 encoding](https://web.dev/articles/base64-encoding) discusses this case in depth.

## The modern way: Uint8Array.toBase64() and Uint8Array.fromBase64()

These methods replace most of the workaround code above. MDN lists both as Baseline 2025, newly available since September 2025 ([toBase64](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Uint8Array/toBase64), [fromBase64](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Uint8Array/fromBase64)).

```javascript
const bytes = new TextEncoder().encode("café ✓ 😀");

bytes.toBase64();                                              // "Y2Fmw6kg4pyTIPCfmIA="
bytes.toBase64({ alphabet: "base64url", omitPadding: true });  // "Y2Fmw6kg4pyTIPCfmIA"

const back = Uint8Array.fromBase64("Y2Fmw6kg4pyTIPCfmIA", { alphabet: "base64url" });
console.log(new TextDecoder().decode(back));                   // "café ✓ 😀"
```

All three outputs were confirmed in Chromium 156. What you get over `btoa`/`atob`:

- **Bytes in, bytes out.** No binary-string detour, no Latin1 limit, no spread-argument limit.
- **Base64URL built in** with `alphabet: "base64url"`. No more `replace(/-/g, '+')`.
- **Padding control.** `omitPadding` on encode. On decode, `lastChunkHandling` accepts `"loose"` (the default), `"strict"` or `"stop-before-partial"`.
- **Clearer errors.** Invalid input throws a `SyntaxError`. In Chromium 156, `Uint8Array.fromBase64("-_8")` gave: "Found a character that cannot be part of a valid base64 string."
- Like `atob()`, `fromBase64()` ignores ASCII whitespace (per MDN).

### Support (checked 9 December 2026)

| Runtime | toBase64 / fromBase64 | Source |
|---|---|---|
| Chrome / Edge | 140+ | caniuse |
| Firefox | 133+ | caniuse |
| Safari (macOS and iOS) | 18.2+ | caniuse |
| Node.js | 25.0.0+ (ships V8 14.1) | Node.js v25.0.0 release notes |
| Node.js 24.12 (LTS) | Not available (`typeof Uint8Array.prototype.toBase64` is `"undefined"`) | Our test |

![Support chart for Uint8Array toBase64 and fromBase64 across browsers and Node.js versions](https://www.byteverse.fyi/blog/btoa-atob-errors-javascript/uint8array-tobase64-support-2026.webp "Native Base64 support is broad, but Node.js 24 LTS still needs the fallback.")

[caniuse](https://caniuse.com/mdn-javascript_builtins_uint8array_tobase64) put global usage at about 89% at the time of writing. Until older Safari versions and Node 24 LTS age out, feature-detect as the helpers above do. Don't call the methods unconditionally.

## In Node.js, use Buffer

Node has had UTF-8-aware Base64 through `Buffer` for years, so you rarely need `btoa`/`atob` on the server:

```text
Buffer.from("café ✓ 😀", "utf8").toString("base64");          // "Y2Fmw6kg4pyTIPCfmIA="
Buffer.from("café ✓ 😀", "utf8").toString("base64url");       // "Y2Fmw6kg4pyTIPCfmIA"
Buffer.from("eyJhbGciOiJIUzI1NiJ9", "base64url").toString();  // '{"alg":"HS256"}'
```

According to the [Node.js Buffer documentation](https://nodejs.org/api/buffer.html), `'base64url'` arrived in v15.7.0 and v14.18.0. It omits padding when encoding. Decoding with `'base64'` also accepts the URL-safe alphabet and ignores whitespace.

One caution: `Buffer` is forgiving to a fault. In Node 24.12, `Buffer.from("aGV!!sbG8=", "base64").toString()` returned `"hello"`. The invalid `!!` was silently skipped. [RFC 4648 section 3.3](https://datatracker.ietf.org/doc/html/rfc4648#section-3.3) says decoders should reject characters outside the alphabet unless a spec says otherwise. If you're validating untrusted input such as tokens, signatures or uploaded data, check the string against a regex (as `normalizeBase64` does) before decoding. Use `Uint8Array.fromBase64()` on Node 25+ if you want a strict decoder.

## Real-world case: decoding a JWT payload in the browser

The most common reason developers meet the `atob` error is trying to read a JWT payload like this:

```text
JSON.parse(atob(token.split('.')[1])); // fails whenever the payload contains - or _
```

It works on some tokens and fails on others, because only some payloads happen to include `-` or `_` once encoded. With the helpers:

```text
// Uses normalizeBase64() and base64ToUtf8() from the sections above
function readJwtPayload(token) {
  const part = token.split('.')[1];
  if (!part) throw new SyntaxError('Not a JWT: expected three dot-separated parts');
  return JSON.parse(base64ToUtf8(normalizeBase64(part)));
}

readJwtPayload('eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.x');
// { sub: "1234567890", name: "John Doe", iat: 1516239022 }
```

**Security note:** this only reads the payload. It does not verify the signature, so never use the decoded data for authorization decisions in the browser. Verify tokens on the server. If you use `jsonwebtoken` and run into errors there, see our guide to [fixing jwt malformed, invalid signature and jwt expired](/blog/jsonwebtokenerror-jwt-malformed-invalid-signature). For a quick look at a token while debugging, the ByteVerse [JWT Decoder](/tools/jwt-decoder) decodes the header and payload in your browser and converts `exp`/`iat` to dates. Like the code above, it does not verify signatures.

## Check your output against a known-good encoder

When you're unsure whether your code or your data is wrong, compare against an independent encoder. Paste the original text into the ByteVerse [Base64 Encoder & Decoder](/tools/base64-encoder-decoder). It supports UTF-8 characters and, according to the tool page, runs locally in your browser without sending the text to a server. If the tool gives `Y2Fmw6k=` for "café" and your code gives `Y2Fm6Q==`, you've found the Latin1 bug described above.

Two limits to keep in mind: the tool page doesn't document Base64URL support, so convert `-`/`_` first (or run `normalizeBase64`), and it's built for text, not files. For a decoded JSON payload, the [JSON Formatter & Validator](/tools/json-formatter) will pretty-print it and point to the exact position of any syntax error.

## Troubleshooting table

| Symptom | Runtime message (tested) | Cause | Fix |
|---|---|---|---|
| Encoding emoji/non-Latin text fails | Chromium: "...outside of the Latin1 range." · Node: "Invalid character" | Code point > U+00FF | `utf8ToBase64()` |
| Backend receives wrong accented letters | None | `btoa()` encoded Latin1, not UTF-8 | `utf8ToBase64()` |
| Decoding a JWT/URL value fails | Chromium: "...not correctly encoded." · Node: "Invalid character" | Base64URL alphabet | `normalizeBase64()` or `alphabet: "base64url"` |
| Decoding an image string fails | Same | `data:` prefix | Strip up to the comma |
| Some values decode, others don't | Same | Truncation or extra `=` | Fix storage/transport; check `length % 4` |
| Decoded text shows `Ã©`, `â` | None | Latin1 interpretation of UTF-8 bytes | `TextDecoder` |
| Decoded value is `"ée"` | None | `atob(null)` | Type-check before decoding |
| Large file encoding crashes | "Maximum call stack size exceeded" | Spreading the whole byte array | Chunked loop or `toBase64()` |
| Node accepts obviously bad input | None | `Buffer` skips invalid characters | Validate with a regex first |

## How to confirm the fix worked

1. **Round-trip test:** `base64ToUtf8(utf8ToBase64(s)) === s` for a sample containing ASCII, accented Latin, a symbol (✓), an emoji and a non-Latin script.
2. **Cross-runtime test:** encode in the browser and decode on the server with `Buffer.from(x, "base64").toString("utf8")`, or the equivalent in Python, PHP or Go. If the text survives, you're producing real UTF-8 Base64.
3. **Negative tests:** confirm that `null`, `undefined`, a truncated string and a string with `!` all throw clear errors instead of returning garbage.
4. **Size test:** encode at least 1 MB to make sure you're not spreading the entire array.

## Frequently asked questions

### Is atob() deprecated?

No. `atob()` and `btoa()` are Baseline "widely available" web APIs (MDN). MDN does point to `Uint8Array.fromBase64()` and `toBase64()` as better choices, because they work with bytes rather than binary strings.

### Why does btoa() work with "é" but not with "✓"?

`é` (U+00E9) fits in one byte, so it's inside the Latin1 range. `✓` (U+2713) doesn't fit, so it throws. Even when `btoa("é")` works, it produces Latin1 bytes rather than UTF-8, which other systems will usually misread.

### What's the difference between Base64 and Base64URL?

Base64URL (RFC 4648 §5) swaps `+` for `-` and `/` for `_`, so the result is safe in URLs and filenames. Padding (`=`) is commonly left off. The bytes are the same. Only the alphabet and padding differ.

### Should I use Buffer or btoa() in Node.js?

`Buffer` is the better default in Node. It handles UTF-8 and `'base64url'` directly. On Node 25+ you can also use `Uint8Array.toBase64()`/`fromBase64()`, which have the advantage of identical behavior in browsers.

### Can I use Uint8Array.toBase64() in production today?

Yes, with feature detection. It's supported in Chrome/Edge 140+, Firefox 133+, Safari 18.2+ and Node.js 25+, but not in Node.js 24 LTS or older Safari. Keep the `btoa()` fallback for those.

### Is Base64 a form of encryption?

No. Anyone can decode it instantly. Never use Base64 to hide passwords, API keys or personal data. If you need to protect secrets, start with our guide to [creating strong passwords](/blog/how-to-create-strong-passwords-2026) and use proper encryption or hashing.

### Why does my Base64 string have a different length than expected?

Base64 turns every 3 bytes into 4 characters, so output is about 33% larger than the input. UTF-8 text also uses 2 to 4 bytes for non-ASCII characters, so "café ✓ 😀" (8 characters as you see them) becomes 14 bytes and 20 Base64 characters.

## The bottom line

`btoa()` and `atob()` aren't broken. They're byte-level tools with a string-shaped interface. Most errors disappear once you encode UTF-8 bytes instead of strings and normalize Base64URL, data URIs and padding before decoding. If your audience runs current browsers or Node.js 25+, `Uint8Array.toBase64()` and `fromBase64()` make the workaround code optional. Keep the fallback until Node 24 LTS and older Safari versions are gone from your support list.

**Next step:** copy the three helpers (`utf8ToBase64`, `normalizeBase64`, `base64ToUtf8`) into your utilities file, add the round-trip test from "How to confirm the fix worked", and check one real value against the [Base64 Encoder & Decoder](/tools/base64-encoder-decoder). For more developer troubleshooting, browse the [ByteVerse Coding category](/category/coding).

## References

| Publisher | Source | URL | Supports |
|---|---|---|---|
| MDN | Window.btoa() | https://developer.mozilla.org/en-US/docs/Web/API/Window/btoa | InvalidCharacterError for characters above one byte; UTF-8 workaround |
| MDN | Window.atob() | https://developer.mozilla.org/en-US/docs/Web/API/Window/atob | Error on invalid Base64; Baseline status |
| MDN | Uint8Array.prototype.toBase64() | https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Uint8Array/toBase64 | Options, Baseline 2025 |
| MDN | Uint8Array.fromBase64() | https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Uint8Array/fromBase64 | Options, SyntaxError, whitespace handling |
| MDN | String.prototype.isWellFormed() | https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/isWellFormed | Lone surrogate detection |
| caniuse | Uint8Array toBase64 | https://caniuse.com/mdn-javascript_builtins_uint8array_tobase64 | Browser versions, global usage |
| Node.js | v25.0.0 release notes | https://nodejs.org/blog/release/v25.0.0 | V8 14.1 with Uint8Array Base64/hex |
| Node.js | Buffer documentation | https://nodejs.org/api/buffer.html | base64url history, whitespace handling |
| IETF | RFC 4648 | https://datatracker.ietf.org/doc/html/rfc4648 | Base64 and Base64URL alphabets, padding, rejection rules |
| IETF | RFC 7515 §2 | https://datatracker.ietf.org/doc/html/rfc7515#section-2 | JWS Base64url without padding |
| web.dev | The nuances of base64 encoding strings in JavaScript | https://web.dev/articles/base64-encoding | Lone surrogates, TextEncoder approach |
| Mozilla | Bugzilla 1627511 | https://bugzilla.mozilla.org/show_bug.cgi?id=1627511 | Firefox error wording |

Testing note: errors and outputs were reproduced on 9 December 2026 in Chromium 156 (Windows 11) and Node.js 24.12.0 (Windows 11). Firefox, Safari, Deno, Bun and Node.js 25+ were not tested directly. Their behavior is cited from the sources above. Cover photo: Rashed Paykary on Pexels.
