JsonWebTokenError is the error the `jsonwebtoken` npm package throws when `jwt.verify()` rejects a token. The message attached to it is the useful part. `jwt malformed`, `invalid token`, `invalid signature` and `invalid algorithm` each point to a different stage of verification, and each has its own short list of causes.

That matters because the obvious fixes are often wrong. Developers strip a "Bearer" prefix that was never the problem, rotate secrets when the token was actually the string "undefined", or add HS256 to an RS256 allow-list and open a security hole. This guide maps every common message to what actually triggered it, using the library's own source code and a test run of 26 broken inputs.

![A JSON Web Token drawn as three linked segments passing through verification checkpoints, with the last checkpoint rejecting it](https://www.byteverse.fyi/blog/jsonwebtokenerror-jwt-malformed-invalid-signature/jsonwebtokenerror-jwt-verification-hero.webp "Every jsonwebtoken error is raised at a specific checkpoint as jwt.verify() walks through the token.")

## Quick lookup: what each jsonwebtoken error means

Find your exact message, then jump to its section.

| Error name and message | What it means | Check first |
|---|---|---|
| `JsonWebTokenError: jwt must be provided` | `verify()` received `undefined`, `null` or an empty string | Is the header or cookie being read at all? |
| `JsonWebTokenError: jwt must be a string` | A non-string (number, object, Buffer) was passed | Did you pass `req.headers` or a parsed object? |
| `JsonWebTokenError: jwt malformed` | The value does not have exactly three dot-separated parts | Is it `"undefined"`, an opaque token or a 5-part JWE? |
| `JsonWebTokenError: invalid token` | Three parts, but the header or payload could not be decoded | `Bearer` prefix, quotes or whitespace left on the token |
| `JsonWebTokenError: invalid signature` | Decoded fine, but the signature does not match the key | Wrong or missing secret in this environment |
| `JsonWebTokenError: invalid algorithm` | The token's `alg` is not in your allowed list or does not fit the key | RS256 token checked with an HMAC secret, or the reverse |
| `JsonWebTokenError: jwt signature is required` | The token has no signature (`alg: none`) | Something issued an unsigned token |
| `JsonWebTokenError: secret or public key must be provided` | Your key argument is empty | Environment variable not loaded |
| `TokenExpiredError: jwt expired` | Current time is at or past `exp` | Short `expiresIn`, clock drift, or a unit bug |
| `NotBeforeError: jwt not active` | Current time is before `nbf` | Clock on the issuer is ahead |
| `TokenExpiredError: maxAge exceeded` | `iat` is older than your `maxAge` option | `maxAge` set shorter than the token lifetime |
| `JsonWebTokenError: jwt audience invalid. expected: …` | `aud` does not match your `audience` option | Token issued for a different API |
| `JsonWebTokenError: jwt issuer invalid. expected: …` | `iss` does not match your `issuer` option | Different tenant, environment or trailing slash |

## How jwt.verify() decides which error to throw

The `jsonwebtoken` library runs its checks in a fixed order and stops at the first failure. Knowing the order tells you how far your token got. You can see the full sequence in the package's [verify.js](https://github.com/auth0/node-jsonwebtoken/blob/master/verify.js) source.

1. **Presence and type.** Empty value gives `jwt must be provided`. Non-string gives `jwt must be a string`.
2. **Shape.** The string is split on `.`. Anything other than three parts gives `jwt malformed`.
3. **Decoding.** The header and payload are Base64URL-decoded and parsed as JSON. Failure gives `invalid token`.
4. **Key and algorithm.** Missing key, unsigned token, wrong key type or a disallowed `alg` give their own messages, including `invalid algorithm`.
5. **Signature.** The cryptographic check. Failure gives `invalid signature`.
6. **Time claims.** `nbf` is checked, then `exp`, then `maxAge`.
7. **Identity claims.** `audience`, `issuer`, `subject`, `jwtid` and `nonce` are compared with your options.

So `invalid signature` tells you that shape and decoding passed: the token is structurally sound. `jwt expired` tells you even more. The signature was valid, because time claims are only checked after the signature passes. If you see `jwt expired`, stop looking at secrets.

![Flowchart of jsonwebtoken verification: presence, shape, decoding, key and algorithm, signature, time claims and identity claims, each leading to its error message](https://www.byteverse.fyi/blog/jsonwebtokenerror-jwt-malformed-invalid-signature/jsonwebtoken-verify-check-order-flowchart.webp "The order of checks in jsonwebtoken 9.x. The first failed check decides the message you see.")

## What we tested, and how to reproduce it

To confirm which input produces which message, we ran 26 cases against `jsonwebtoken` 9.0.3 on Node.js v24.12.0. These are the cases that matter most for diagnosis:

| Input passed to `jwt.verify()` | Result |
|---|---|
| `undefined` or `""` | `jwt must be provided` |
| `123` | `jwt must be a string` |
| The string `"undefined"` or `"null"` | `jwt malformed` |
| An opaque access token (no dots) | `jwt malformed` |
| A five-part value (JWE shape) | `jwt malformed` |
| `"Bearer eyJ…"` (prefix not removed) | `invalid token` |
| Token wrapped in quotes | `invalid token` |
| Token with a trailing newline | `invalid token` |
| Last four characters cut off | `invalid signature` |
| Payload edited | `invalid signature` |
| Correct token, wrong secret | `invalid signature` |
| RS256 token, HMAC secret | `invalid algorithm` |
| RS256 token, `algorithms: ['HS256']` | `invalid algorithm` |
| Unsigned `alg: none` token | `jwt signature is required` |
| `exp` 30 seconds ago | `jwt expired` |
| Same token, `clockTolerance: 60` | Verifies |

Two results surprise most developers. A leftover "Bearer " prefix does not cause `jwt malformed`. The string still has three dot-separated parts, so it passes the shape check and fails during decoding as `invalid token`. And a truncated token gives `invalid signature`, not a format error, because the signature is the last segment.

To reproduce any row, install the package (`npm install jsonwebtoken@9`) and run:

```js
// jwt-errors-test.js. Run with: node jwt-errors-test.js

const jwt = require('jsonwebtoken');

const secret = 'test-only-secret-at-least-32-characters-long';

const token = jwt.sign({ sub: '42' }, secret, { expiresIn: '15m' });

const cases = {
  'string "undefined"': 'undefined',
  'Bearer prefix kept': `Bearer ${token}`,
  'truncated signature': token.slice(0, -4),
  'valid token': token,
};

for (const [name, input] of Object.entries(cases)) {
  try {
    jwt.verify(input, secret, { algorithms: ['HS256'] });
    console.log(`${name}: OK`);
  } catch (err) {
    console.log(`${name}: ${err.name}: ${err.message}`);
  }
}
```

Expected output: `jwt malformed`, `invalid token`, `invalid signature`, then `OK`.

### Step zero: log what actually reached jwt.verify()

Most JWT bugs are not in the token. They are in the code that pulls the token out of a header or cookie. Before you change any secret, log the shape of the value, without printing the token itself:

```js
function describeToken(value) {
  if (typeof value !== 'string') return { type: typeof value };

  return {
    length: value.length,
    parts: value.split('.').length,
    startsWith: value.slice(0, 10), // "eyJ" means a Base64URL JSON header
    hasWhitespace: /\s/.test(value),
    hasQuotes: /["']/.test(value),
  };
}

console.log('token shape:', describeToken(token));
```

A real JWT almost always starts with `eyJ` (the Base64URL encoding of `{"`), has three parts and contains no whitespace or quotes. Anything else tells you which section below to read.

Don't log full tokens. A valid token is a credential until it expires, and logs are often shipped to third-party services.

## Fix "jwt must be provided" and "jwt must be a string"

These come before any parsing, so the cause is always in your extraction code:

- The header is not being sent. Check the browser's Network tab or your HTTP client. A CORS preflight that fails, or a `fetch()` call missing `headers: { Authorization: … }`, sends nothing.
- Wrong header or cookie name. Node lower-cases incoming header names, so read `req.headers.authorization`, not `req.headers.Authorization`. For cookies, `req.cookies` only exists if `cookie-parser` (or similar) is registered before your auth middleware.
- You passed the wrong thing. `jwt.verify(req.headers, …)` or `jwt.verify(req.body, …)` gives `jwt must be a string`.

Return a 401 before calling `verify()` when no token is found. A missing token is a normal unauthenticated request, not an exception.

## Fix "jwt malformed"

The package README defines this message precisely: the token does not have three parts separated by a `.`. In practice, four causes cover nearly every case.

### 1. The token is the literal string "undefined" or "null"

This is the most common cause in single-page apps. Code like this runs before login, or after `localStorage` was cleared:

```js
// The bug: template literals turn undefined into the text "undefined"
fetch('/api/orders', {
  headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
});
```

`localStorage.getItem()` returns `null`, and interpolation sends the header `Bearer null`. Your server extracts `"null"` and gets `jwt malformed`. The fix is on the client: only attach the header when a token exists.

### 2. You received an opaque access token, not a JWT

Identity providers can issue access tokens that are random strings rather than JWTs. With Auth0, for example, this happens when the login request does not include an audience for your API. [Auth0 Community thread 106115](https://community.auth0.com/t/why-im-getting-jsonwebtokenerror-jwt-malformed/106115) is a clear real-world case: adding the API audience fixed it. If your token has no dots, check your provider's settings, not your server code.

### 3. The token is encrypted (JWE), with five parts

An encrypted JWT has five Base64URL segments, as defined in [RFC 7516](https://www.rfc-editor.org/rfc/rfc7516). `jsonwebtoken` only verifies signed tokens (JWS), so it reports `jwt malformed`. Decrypting a JWE needs a library that supports it, such as jose, and the decryption key. Often the real fix is to ask your provider for a signed token instead.

### 4. You verified the wrong token

ID tokens, refresh tokens and access tokens are often stored side by side. A refresh token from some providers is opaque even when the access token is a JWT. Check which variable you actually send.

## Fix "invalid token"

The README describes this as the header or payload being unparseable. Three parts exist, but at least one of them is not valid Base64URL JSON. From our tests, these inputs cause it:

- "Bearer " still attached. The space and the word "Bearer" break the header segment.
- Surrounding quotes. This usually comes from storing `JSON.stringify(token)` and reading it back without `JSON.parse`.
- Whitespace or a trailing newline. This is common when a token is copied from a terminal or read from a file.
- URL encoding. A token passed in a query string and then re-encoded by a proxy.

Extract the token strictly. This helper accepts only `Bearer <token>`, case-insensitively, as [RFC 6750](https://www.rfc-editor.org/rfc/rfc6750) describes:

```js
function getBearerToken(header) {
  if (typeof header !== 'string') return null;

  const [scheme, token, ...rest] = header.trim().split(/\s+/);
  if (!/^Bearer$/i.test(scheme) || !token || rest.length) return null;

  return token;
}
```

## Fix "invalid signature"

The token is well-formed, but the signature does not match the key you supplied. The library cannot tell you why, so work through the causes in this order:

1. The secret differs between signer and verifier. It's the most common cause by far. Look for a missing `.env` file in production, a Docker container that was not given the variable, a typo in the variable name, or a secret rotated on one service only. Print `secret.length` (never the secret) on both sides and compare.
2. The secret is encoded differently. One service uses the secret as plain text while another Base64-decodes it first. The bytes differ, so the signature differs. Pick one convention and document it.
3. The token was altered in transit. A truncated cookie (browsers cap cookie size), a cut-off log line pasted into Postman, or an edited payload all produce this message.
4. The PEM public key is mangled. RSA and EC keys stored in environment variables often lose their newlines. If your key contains literal `\n` sequences, restore them with `process.env.PUBLIC_KEY.replace(/\\n/g, '\n')`.
5. The issuer rotated its signing keys. With RS256 tokens from an identity provider, the token's `kid` header must match a key in the provider's JWKS. A hard-coded public key goes stale after rotation. Use a JWKS client that caches keys and refreshes them when it meets an unknown `kid`.

"It works on jwt.io but fails in my code." That nearly always means the key you pasted into the website is not the key your server is loading at runtime. The decoder proved the token and the key you typed match. It proves nothing about your environment variable.

## Fix "invalid algorithm"

In `jsonwebtoken` 9.x, this message means one of two things. Either the token's `alg` header is not in your `algorithms` option, or the key type does not match the algorithm, such as an HMAC secret for an RS256 token or a public key for an HS256 token. Our tests confirm that the README's comment showing an algorithm mismatch producing `invalid signature` is out of date. The current code throws `invalid algorithm`.

The fix is to verify with the key type the issuer actually used:

- Token header says `HS256`: verify with the shared secret, `algorithms: ['HS256']`.
- Token header says `RS256` or `ES256`: verify with the issuer's public key, `algorithms: ['RS256']` (or `['ES256']`).

Never "fix" this by allowing both families, as in `algorithms: ['HS256', 'RS256']`. Mixing symmetric and asymmetric algorithms enables a known attack where a token is signed with HMAC using the public key as the secret. Version 9.0.0 tightened key-type checks partly to block this (see the [changelog](https://github.com/auth0/node-jsonwebtoken/blob/master/CHANGELOG.md) entries for CVE-2022-23540 and CVE-2022-23541), and the JWT Best Current Practices, [RFC 8725](https://www.rfc-editor.org/rfc/rfc8725), says libraries must let callers specify the allowed algorithms. Always pass an explicit `algorithms` list with one family in it.

## Fix "jwt signature is required" and "secret or public key must be provided"

`jwt signature is required` means the token has an empty third segment. It is an unsigned token with `alg: none`. Since version 9.0.0, `verify()` no longer accepts unsigned tokens by default. Don't re-enable them. Find out what issued an unsigned token, which is usually a test fixture or misconfigured mock.

`secret or public key must be provided` means your second argument is empty. Almost always `process.env.JWT_SECRET` is undefined because the environment file was not loaded before the module that reads it. Fail fast at startup instead of per request:

```js
if (!process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET is not set');
}
```

## Fix "jwt expired", "jwt not active" and "maxAge exceeded"

Remember the check order: these errors mean the signature was valid. The problem is time.

### The expiresIn string trap

This catches many projects. In `jsonwebtoken`, a number passed to `expiresIn` means seconds, but a string without units means milliseconds, as the README warns. Environment variables are always strings:

```js
// .env contains JWT_EXPIRES_IN=3600
jwt.sign(payload, secret, { expiresIn: process.env.JWT_EXPIRES_IN });
// "3600" = 3,600 milliseconds, so the token expires about 3 seconds after login
```

In our test, `expiresIn: '120'` produced a token whose `exp` equalled its `iat`, so it was expired at once. The fix is to convert (`Number(process.env.JWT_EXPIRES_IN)`) or include units (`JWT_EXPIRES_IN=1h`).

### The opposite bug: exp in milliseconds

If you set `exp` yourself with `Date.now()`, the token never expires. Our test token verified successfully with an expiry date in the year 58,894. [RFC 7519](https://www.rfc-editor.org/rfc/rfc7519) defines NumericDate as seconds since the Unix epoch, so use `Math.floor(Date.now() / 1000)`.

### Clock drift between machines

If tokens are rejected seconds after issue, or `jwt not active` appears on fresh tokens, two machines disagree about the time. Containers, virtual machines and WSL 2 after sleep are common culprits. [Ubuntu's documentation](https://documentation.ubuntu.com/wsl/stable/explanation/time-sync/) explains how time sync works under WSL. Fix the clock first, using NTP on servers, then allow a small margin:

```js
jwt.verify(token, secret, { algorithms: ['HS256'], clockTolerance: 30 }); // seconds
```

`clockTolerance` applies to `exp`, `nbf` and `maxAge`. Keep it under a minute or so. It is for drift, not a way to extend sessions.

### Genuinely expired tokens

If the clocks and units are fine, the token simply expired, which is the system working. Catch `TokenExpiredError` separately and tell the client to refresh. Its `expiredAt` property shows when it expired, which is useful in logs.

To check `exp`, `iat` and `nbf` by hand, paste a test token into the [ByteVerse JWT Decoder](/tools/jwt-decoder). It decodes in your browser, turns those timestamps into readable dates and shows whether the token has expired. It does not verify signatures, by design, because that would mean handing a browser tool your key. For a single timestamp, the [Unix Timestamp Converter](/tools/timestamp-converter) shows the date and tells you whether a value is in seconds or milliseconds.

![Timeline showing a JWT's issued-at, not-before and expiry times, with the valid window between not-before and expiry widened slightly by clock tolerance](https://www.byteverse.fyi/blog/jsonwebtokenerror-jwt-malformed-invalid-signature/jwt-exp-nbf-clocktolerance-timeline.webp "A token is valid between nbf and exp. clockTolerance widens that window slightly to absorb clock drift.")

## Fix "jwt audience invalid" and "jwt issuer invalid"

These appear only if you pass `audience` or `issuer` options, which you should for tokens from an identity provider. The message prints what you expected. Decode the token and compare it with the real `aud` and `iss`:

- Trailing slash differences. `https://tenant.example.com` and `https://tenant.example.com/` are different issuers.
- Staging token sent to production. Each environment usually has its own issuer or audience.
- Audience is an array. That's fine. `jsonwebtoken` passes if any value matches.

Don't remove the audience check to silence the error. It is what stops a token issued for one API from being accepted by another.

## A production-ready Express middleware

This middleware puts the guidance together. We tested it with a missing header, a lowercase bearer with extra spaces, a bare token without a scheme, an expired token, `Bearer undefined` and a `Basic` header. Each gave the expected response.

```js
// auth.js. Requires: npm install jsonwebtoken@9

const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) throw new Error('JWT_SECRET is not set');

const VERIFY_OPTIONS = {
  algorithms: ['HS256'],                // one family only
  audience: 'api://orders',             // your API identifier
  issuer: 'https://auth.example.test',  // who signs your tokens
  clockTolerance: 30,                   // seconds of allowed drift
};

function getBearerToken(header) {
  if (typeof header !== 'string') return null;

  const [scheme, token, ...rest] = header.trim().split(/\s+/);
  if (!/^Bearer$/i.test(scheme) || !token || rest.length) return null;

  return token;
}

function requireAuth(req, res, next) {
  const token = getBearerToken(req.headers.authorization);
  if (!token) return res.status(401).json({ error: 'missing_token' });

  try {
    req.user = jwt.verify(token, JWT_SECRET, VERIFY_OPTIONS);
    return next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'token_expired' });
    }

    if (err.name === 'NotBeforeError') {
      return res.status(401).json({ error: 'token_not_active' });
    }

    console.warn('JWT rejected:', err.message); // message only, never the token

    return res.status(401).json({ error: 'invalid_token' });
  }
}

module.exports = { requireAuth };
```

Some design choices worth noting:

- Error names, not messages, decide the response. `err.name` is stable, while messages contain variable text like the expected audience.
- The client gets a code, not the raw message. Strings such as `jwt audience invalid. expected: api://orders` show internal configuration to anyone probing your API.
- `token_expired` is separate so the front end can refresh silently instead of logging the user out.
- For RS256 tokens from an identity provider, replace `JWT_SECRET` with the provider's public key (or a JWKS lookup) and set `algorithms: ['RS256']`.

If your API sits behind a login page, an expired session can also redirect to HTML instead of returning JSON. That produces a different error in your front end, covered in our guide to fixing ["Unexpected token '<'" when fetch returns HTML](/blog/unexpected-token-html-not-valid-json).

![Decision tree that sorts jsonwebtoken errors into extraction, key and algorithm, time, and claim problems, each leading to a specific fix](https://www.byteverse.fyi/blog/jsonwebtokenerror-jwt-malformed-invalid-signature/jsonwebtokenerror-diagnosis-decision-tree.webp "A diagnosis path from any jsonwebtoken error message to its most likely fix.")

## Security mistakes to avoid while debugging

- Don't swap `verify()` for `decode()`. The README says plainly that `jwt.decode()` does not check the signature and should not be used on untrusted input. Anyone can forge a token that decodes.
- Don't paste production tokens into online tools that send data to a server. Use a local tool or test tokens. ByteVerse's [JWT Decoder](/tools/jwt-decoder) works in the browser, but a short-lived test token is still the safer habit.
- Use a strong HMAC secret. [RFC 7518 section 3.2](https://www.rfc-editor.org/rfc/rfc7518#section-3.2) requires a key at least as long as the hash output, which means 256 bits for `HS256`. Generate one with Node's built-in crypto: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`. A human-memorable password is not a JWT secret.
- Don't set `ignoreExpiration: true` to make an error go away. It disables expiry checks for every token.

The [OWASP JSON Web Token Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/JSON_Web_Token_for_Java_Cheat_Sheet.html) covers these risks in more depth. Its code is Java, but the threats are the same in any language.

## If you use jose or express-jwt instead

`express-jwt` uses `jsonwebtoken` internally and wraps failures in an `UnauthorizedError`. The inner message is the same (`jwt malformed`, `invalid signature`…), so every section above still applies.

[jose](https://github.com/panva/jose/blob/main/src/util/errors.ts) is a separate library with its own error classes. They map roughly like this (codes from jose's error definitions):

| `jsonwebtoken` message | Closest jose error (code) |
|---|---|
| `jwt malformed` / `invalid token` | `JWSInvalid` (`ERR_JWS_INVALID`) or `JWTInvalid` (`ERR_JWT_INVALID`) |
| `invalid signature` | `JWSSignatureVerificationFailed` (`ERR_JWS_SIGNATURE_VERIFICATION_FAILED`) |
| `invalid algorithm` | `JOSEAlgNotAllowed` (`ERR_JOSE_ALG_NOT_ALLOWED`) |
| `jwt expired` | `JWTExpired` (`ERR_JWT_EXPIRED`) |
| `jwt audience invalid`, `jwt not active` | `JWTClaimValidationFailed` (`ERR_JWT_CLAIM_VALIDATION_FAILED`) |

The causes are the same. Only the names differ.

## Frequently asked questions

### Why does my JWT say "jwt malformed" when it looks correct?

Log `token.split('.').length` right before `verify()`. If it is 1, you probably have the string `"undefined"`, `"null"` or an opaque token. If it is 5, it is an encrypted JWE. A token that "looks correct" in your client is often not the value your server actually reads.

### Do I need to remove "Bearer" before calling jwt.verify()?

Yes. `jwt.verify()` expects only the token. If you leave the prefix on, `jsonwebtoken` 9.x reports `invalid token`, not `jwt malformed`, which is why many developers look in the wrong place.

### Why is my JWT expiring immediately after login?

Check `expiresIn`. If it comes from an environment variable without units, such as `"3600"`, `jsonwebtoken` reads it as milliseconds. Use a number or a unit string like `"1h"`. If units are fine, compare the server and issuer clocks.

### Is "invalid signature" a sign that someone tampered with the token?

Possibly, but configuration mistakes are far more common. A mismatched secret, a truncated cookie or a stale public key all give the same message. Rule those out before you treat it as an attack, and keep watching for repeated failures from one client.

### What is the difference between jwt.decode() and jwt.verify()?

`decode()` only Base64URL-decodes the header and payload. It accepts forged tokens. `verify()` checks the signature, algorithm and claims. Use `decode()` only for debugging or reading the `kid` before verifying, never to authorize a request.

### How much clockTolerance should I use?

Enough to cover realistic drift between synced machines, typically up to 30–60 seconds. If you need minutes, your clocks are out of sync and you should fix NTP rather than widen the window.

## The bottom line

Read the message, not just the error name. `jsonwebtoken`'s messages map closely to stages of verification. `jwt malformed` and `invalid token` mean your extraction code is passing the wrong string. `invalid signature` and `invalid algorithm` mean the key or algorithm doesn't match. `jwt expired` and the claim errors mean the token itself is genuine.

If you only change one thing today, make it this: pass an explicit `algorithms` list, extract the token strictly, and log the token's shape rather than the token. Those three habits prevent most of the errors on this page and make the rest quick to diagnose. For more developer troubleshooting, browse the [ByteVerse Coding category](/category/coding).

## References

| Publisher | Source | URL | Supports |
|---|---|---|---|
| Auth0 (GitHub) | node-jsonwebtoken verify.js | https://github.com/auth0/node-jsonwebtoken/blob/master/verify.js | Check order, exact messages, clockTolerance behaviour, default algorithms |
| Auth0 (GitHub) | node-jsonwebtoken README, Errors & Codes | https://github.com/auth0/node-jsonwebtoken#errors--codes | Message definitions, decode() warning, expiresIn units |
| Auth0 (GitHub) | node-jsonwebtoken CHANGELOG | https://github.com/auth0/node-jsonwebtoken/blob/master/CHANGELOG.md | v9.0.0 breaking changes, CVEs, v9.0.3 release |
| Auth0 (GitHub) | Migration Notes: v8 to v9 | https://github.com/auth0/node-jsonwebtoken/wiki/Migration-Notes:-v8-to-v9 | Unsigned tokens rejected by default |
| IETF | RFC 7519, JSON Web Token | https://www.rfc-editor.org/rfc/rfc7519 | NumericDate in seconds, exp, nbf, aud claims |
| IETF | RFC 7516, JSON Web Encryption | https://www.rfc-editor.org/rfc/rfc7516 | Five-part JWE structure |
| IETF | RFC 7518, JSON Web Algorithms, §3.2 | https://www.rfc-editor.org/rfc/rfc7518#section-3.2 | HMAC key-size minimum |
| IETF | RFC 8725, JWT Best Current Practices | https://www.rfc-editor.org/rfc/rfc8725 | Algorithm verification guidance |
| IETF | RFC 6750, Bearer Token Usage | https://www.rfc-editor.org/rfc/rfc6750 | Authorization header Bearer syntax |
| OWASP | JSON Web Token Cheat Sheet | https://cheatsheetseries.owasp.org/cheatsheets/JSON_Web_Token_for_Java_Cheat_Sheet.html | JWT security risks |
| panva (GitHub) | jose errors.ts | https://github.com/panva/jose/blob/main/src/util/errors.ts | jose error classes and codes |
| Canonical | Time synchronization for Ubuntu on WSL | https://documentation.ubuntu.com/wsl/stable/explanation/time-sync/ | WSL clock behaviour |
| Auth0 Community | "Why I'm getting: JsonWebTokenError: jwt malformed" | https://community.auth0.com/t/why-im-getting-jsonwebtokenerror-jwt-malformed/106115 | Opaque token from missing audience (real case) |

Testing note: the result tables come from running jsonwebtoken 9.0.3 on Node.js v24.12.0 on 4 December 2026. Results may differ in other major versions of the library.
