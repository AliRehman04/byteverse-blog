import nextEnv from "@next/env";
import { neon } from "@neondatabase/serverless";

const { loadEnvConfig } = nextEnv;
loadEnvConfig(process.cwd());

const sql = neon(process.env.DATABASE_URL);

// ── PUBLISH SWITCH ──────────────────────────────────────────────────
// Post is seeded as a DRAFT. Flip to true and re-run when ready to go live.
const PUBLISH = false;

const post = {
  day: "2026-12-22",
  category: "coding",
  title: "CORS Errors in JavaScript: How to Fix Preflight, Credentials & Server Configuration",
  slug: "fix-cors-errors-javascript",
  excerpt:
    "Learn how to fix CORS errors in JavaScript — from missing Access-Control-Allow-Origin headers and preflight failures to credential issues. Includes working code for Express, Next.js, Nginx, Apache, and PHP.",
  metaTitle: "CORS Errors in JavaScript: Fix Preflight & Credentials",
  metaDescription:
    "Fix CORS errors in JavaScript — preflight failures, missing Access-Control-Allow-Origin, credentials issues. Working code for Express, Next.js, Nginx & PHP.",
  keywords:
    "fix CORS errors JavaScript, CORS error fix, CORS preflight request failed, Access-Control-Allow-Origin missing, CORS error in fetch API, CORS configuration Express, CORS error localhost, CORS error credentials, fix CORS in Next.js, mode no-cors, CORS error React, CORS troubleshooting",
  summary:
    "CORS is a browser security mechanism — the server responds fine, but the browser blocks your JavaScript from reading the response unless the server sends the correct Access-Control-Allow-Origin headers.|The fix is always on the server, never on the frontend — no header you add to fetch() changes anything, and mode: 'no-cors' makes the response unreadable, not accessible.|Nine distinct CORS errors exist, each with a specific cause and fix — from missing headers and preflight failures to wildcard-with-credentials and redirect-on-OPTIONS problems.",
  coverImage: null,
  content: `You send a \`fetch()\` request from your frontend. The server responds. But instead of data, the browser Console shows a red wall of text:

\`\`\`
Access to fetch at 'https://api.example.com/data' from origin 'http://localhost:3000'
has been blocked by CORS policy: No 'Access-Control-Allow-Origin' header is present
on the requested resource.
\`\`\`

The request actually reached the server. The server responded. But the browser refused to hand you the response.

This guide explains what CORS is, why the browser blocks your request, how to identify the exact error, and how to fix it on the server — in Express, Next.js, Nginx, Apache, and PHP. Every code example is verified against current official documentation.

## What Is CORS?

CORS stands for **Cross-Origin Resource Sharing**. It is a browser security mechanism that controls which websites can read responses from which servers.

An **origin** is the combination of three parts:

- **Scheme** (protocol): \`http\` or \`https\`
- **Hostname**: \`example.com\`, \`localhost\`, \`api.myapp.com\`
- **Port**: \`3000\`, \`8080\`, \`443\`

If any of these three differ between the page making the request and the server receiving it, the request is **cross-origin**.

| Frontend (page origin)         | Backend (request target)             | Cross-origin? |
|-------------------------------|--------------------------------------|---------------|
| \`http://localhost:3000\`       | \`http://localhost:3000/api/users\`    | No            |
| \`http://localhost:3000\`       | \`http://localhost:5000/api/users\`    | **Yes** (port) |
| \`http://localhost:3000\`       | \`https://localhost:3000/api/users\`   | **Yes** (scheme) |
| \`https://myapp.com\`           | \`https://api.myapp.com/data\`        | **Yes** (hostname) |

Browsers enforce the **same-origin policy** by default: JavaScript on one origin cannot read responses from a different origin. CORS is the mechanism that lets servers opt in to allowing specific cross-origin access.

The critical thing to understand: **CORS is enforced by the browser, not the server.** The server sends the response either way. The browser decides whether your JavaScript is allowed to read it. That is why tools like Postman and \`curl\` never show CORS errors — they do not enforce same-origin policy.

## How CORS Actually Works

When your browser sends a cross-origin request, here is what happens:

### Simple Requests

If your request uses only \`GET\`, \`HEAD\`, or \`POST\` with standard headers and one of three content types (\`text/plain\`, \`application/x-www-form-urlencoded\`, or \`multipart/form-data\`), the browser sends it directly.

The browser adds an \`Origin\` header:

\`\`\`
GET /api/users HTTP/1.1
Host: api.example.com
Origin: https://myapp.com
\`\`\`

The server responds with:

\`\`\`
HTTP/1.1 200 OK
Access-Control-Allow-Origin: https://myapp.com
Content-Type: application/json
\`\`\`

If that \`Access-Control-Allow-Origin\` header matches the requesting origin (or is \`*\`), the browser lets JavaScript read the response. If the header is missing or wrong, the browser blocks it.

### Preflight Requests

If your request uses a method like \`PUT\` or \`DELETE\`, sends \`Content-Type: application/json\`, or includes custom headers like \`Authorization\`, the browser first sends a **preflight request** — an \`OPTIONS\` request to the same URL.

\`\`\`
OPTIONS /api/users HTTP/1.1
Host: api.example.com
Origin: https://myapp.com
Access-Control-Request-Method: POST
Access-Control-Request-Headers: Content-Type, Authorization
\`\`\`

The server must respond to this OPTIONS request with:

\`\`\`
HTTP/1.1 204 No Content
Access-Control-Allow-Origin: https://myapp.com
Access-Control-Allow-Methods: POST, GET, OPTIONS
Access-Control-Allow-Headers: Content-Type, Authorization
Access-Control-Max-Age: 86400
\`\`\`

Only if the preflight response allows the method and headers does the browser send the actual request. If the preflight fails (wrong status, missing headers, server error), the browser never sends the real request at all.

## How to Identify a CORS Error

CORS errors can look like network failures, but they are not. Here is how to tell them apart:

### Step 1: Open Browser DevTools

Press \`F12\` or \`Ctrl+Shift+I\` (Windows/Linux) or \`Cmd+Option+I\` (Mac).

### Step 2: Check the Console Tab

CORS errors appear as red messages in the Console. The browser tells you exactly what went wrong:

- \`No 'Access-Control-Allow-Origin' header is present\` → server did not send the header
- \`The value of the 'Access-Control-Allow-Origin' header ... is not equal to the supplied origin\` → origin mismatch
- \`Response to preflight request doesn't pass access control check\` → OPTIONS request failed
- \`Credential is not supported if the CORS header 'Access-Control-Allow-Origin' is '*'\` → wildcard with credentials

### Step 3: Inspect the Network Tab

1. Find the failing request.
2. If a preflight was involved, you will see **two** entries: an \`OPTIONS\` request and the actual request.
3. Click the \`OPTIONS\` request and check the **Response Headers** for \`Access-Control-Allow-*\` headers.
4. If the OPTIONS request returned a \`404\`, \`405\`, or \`500\`, the server does not handle OPTIONS for that URL.

### Step 4: Distinguish CORS from Network Errors

If the Network tab shows the request as \`(failed)\` with no response status at all, the problem may be a DNS failure, TLS certificate error, or the server being unreachable. These are **not** CORS errors, even though the Console message may reference CORS.

## Common CORS Errors and Their Fixes

### 1. No \`Access-Control-Allow-Origin\` Header

**Error message:**
\`\`\`
Access to fetch at '...' from origin '...' has been blocked by CORS policy:
No 'Access-Control-Allow-Origin' header is present on the requested resource.
\`\`\`

**Cause:** The server response does not include the \`Access-Control-Allow-Origin\` header at all.

**Fix:** Add the header on the server. In Express:

\`\`\`javascript
// backend: Express.js
const cors = require('cors');

app.use(cors({
  origin: 'https://myapp.com'
}));
\`\`\`

### 2. Origin Mismatch

**Error message:**
\`\`\`
The value of the 'Access-Control-Allow-Origin' header '...' is not equal
to the supplied origin.
\`\`\`

**Cause:** The server sends \`Access-Control-Allow-Origin\`, but its value does not match the requesting origin. Common when the server hardcodes one origin and the request comes from another (e.g., \`http://localhost:3000\` during development but the server allows only the production domain).

**Fix:** Allow multiple origins dynamically:

\`\`\`javascript
// backend: Express.js
const allowedOrigins = [
  'https://myapp.com',
  'http://localhost:3000'
];

app.use(cors({
  origin: function (origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  }
}));
\`\`\`

### 3. Preflight Request Failed

**Error message:**
\`\`\`
Response to preflight request doesn't pass access control check:
No 'Access-Control-Allow-Origin' header is present.
\`\`\`

**Cause:** The server either does not handle \`OPTIONS\` requests at all, or returns an error (404, 405, 500) for the OPTIONS method.

**Fix:** Ensure the server responds to OPTIONS. The \`cors\` middleware in Express handles this automatically. If you are not using the middleware, add:

\`\`\`javascript
// backend: Express.js (manual OPTIONS handling)
app.options('/api/users', (req, res) => {
  res.set('Access-Control-Allow-Origin', 'https://myapp.com');
  res.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE');
  res.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.status(204).end();
});
\`\`\`

### 4. OPTIONS Method Not Allowed (405)

**Cause:** The server or a reverse proxy explicitly rejects the OPTIONS method.

**Fix:** Configure the server or proxy to allow OPTIONS. In Nginx:

\`\`\`nginx
# server: Nginx configuration
if ($request_method = 'OPTIONS') {
    add_header 'Access-Control-Allow-Origin' 'https://myapp.com';
    add_header 'Access-Control-Allow-Methods' 'GET, POST, PUT, DELETE, OPTIONS';
    add_header 'Access-Control-Allow-Headers' 'Content-Type, Authorization';
    add_header 'Access-Control-Max-Age' 86400;
    return 204;
}
\`\`\`

### 5. Custom Header Not Allowed

**Error message:**
\`\`\`
Request header field authorization is not allowed by
Access-Control-Allow-Headers in preflight response.
\`\`\`

**Cause:** Your frontend sends a header (like \`Authorization\`) that the server did not include in \`Access-Control-Allow-Headers\`.

**Fix:** Add the header to the allowed list:

\`\`\`javascript
// backend: Express.js
app.use(cors({
  origin: 'https://myapp.com',
  allowedHeaders: ['Content-Type', 'Authorization']
}));
\`\`\`

### 6. Method Not Allowed

**Error message:**
\`\`\`
Method PUT is not allowed by Access-Control-Allow-Methods
in preflight response.
\`\`\`

**Cause:** The server's preflight response does not list the method your frontend used.

**Fix:** Add the method to the allowed list:

\`\`\`javascript
// backend: Express.js
app.use(cors({
  origin: 'https://myapp.com',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH']
}));
\`\`\`

### 7. Wildcard Origin with Credentials

**Error message:**
\`\`\`
The value of the 'Access-Control-Allow-Origin' header in the response
must not be the wildcard '*' when the request's credentials mode is 'include'.
\`\`\`

**Cause:** The server responds with \`Access-Control-Allow-Origin: *\`, but the frontend sent \`credentials: "include"\`. The CORS specification forbids wildcards with credentialed requests — the server must echo the specific origin.

**Fix:** Use an explicit origin and enable credentials:

\`\`\`javascript
// backend: Express.js
app.use(cors({
  origin: 'https://myapp.com',
  credentials: true
}));
\`\`\`

\`\`\`javascript
// frontend: fetch with credentials
fetch('https://api.example.com/data', {
  credentials: 'include'
});
\`\`\`

### 8. Redirect on Preflight

**Error message:**
\`\`\`
Response to preflight request doesn't pass access control check:
Redirect is not allowed for a preflight request.
\`\`\`

**Cause:** The server responds to the OPTIONS request with a 301/302 redirect (e.g., redirecting HTTP to HTTPS, or adding a trailing slash). Browsers reject redirected preflight responses.

**Fix:** Ensure the URL the frontend calls is the final destination. Avoid HTTP-to-HTTPS redirects on API endpoints — call the HTTPS URL directly. Remove any trailing-slash redirects on API routes.

### 9. Network or TLS Failure Reported as CORS

**Error message:**
\`\`\`
CORS request did not succeed.
\`\`\`

**Cause:** The request never reached the server, or the TLS handshake failed. The browser groups this under CORS, but the actual problem is a DNS resolution failure, an expired certificate, a mixed-content block (HTTP page calling HTTPS, or vice versa), or a firewall.

**Fix:** Check whether the server is reachable. Test with \`curl\` from your terminal. Check for mixed content (calling \`http://\` from an \`https://\` page). Check the certificate validity.

## How to Fix CORS in JavaScript Fetch

Here is what you need to understand: **the frontend cannot fix CORS.** The browser reads the server's response headers to decide access. No header you add on the client side changes the server's response.

A correct fetch request:

\`\`\`javascript
// frontend: correct fetch call
const response = await fetch('https://api.example.com/data', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer your-token-here'
  },
  body: JSON.stringify({ name: 'ByteVerse' })
});

const data = await response.json();
\`\`\`

If you need cookies sent cross-origin:

\`\`\`javascript
// frontend: fetch with cookies
const response = await fetch('https://api.example.com/data', {
  credentials: 'include'
});
\`\`\`

### Why \`mode: "no-cors"\` Does Not Fix Anything

Setting \`mode: "no-cors"\` does not remove CORS restrictions. It tells the browser to make the request but **makes the response opaque** — your JavaScript cannot read the status, headers, or body. It is designed for service workers caching third-party resources, not for reading API data.

\`\`\`javascript
// This does NOT let you read the response
const response = await fetch('https://api.example.com/data', {
  mode: 'no-cors'  // response body is empty, status is 0
});
// response.json() will fail
\`\`\`

## Fix CORS in Express.js / Node.js

Install the \`cors\` package:

\`\`\`bash
npm install cors
\`\`\`

### Basic Setup (Single Origin)

\`\`\`javascript
// backend: server.js
const express = require('express');
const cors = require('cors');

const app = express();

app.use(cors({
  origin: 'https://myapp.com'
}));

app.get('/api/users', (req, res) => {
  res.json({ users: [] });
});

app.listen(5000);
\`\`\`

### Multiple Origins

\`\`\`javascript
// backend: server.js
const allowedOrigins = [
  'https://myapp.com',
  'https://staging.myapp.com',
  'http://localhost:3000'
];

app.use(cors({
  origin: function (origin, callback) {
    // Allow requests with no origin (mobile apps, curl, etc.)
    if (!origin) return callback(null, true);

    if (allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true
}));
\`\`\`

### Common Mistake: CORS Middleware After Routes

Place \`app.use(cors(...))\` **before** your route definitions and before any authentication middleware. If an auth middleware rejects the request before CORS headers are added, the browser sees no CORS headers on error responses and reports a CORS error instead of the actual 401.

\`\`\`javascript
// WRONG: auth runs before CORS
app.use(authMiddleware);
app.use(cors({ origin: 'https://myapp.com' }));

// CORRECT: CORS runs first
app.use(cors({ origin: 'https://myapp.com' }));
app.use(authMiddleware);
\`\`\`

## Fix CORS in Next.js

### App Router (Route Handlers)

In Next.js App Router, set CORS headers in your Route Handler:

\`\`\`typescript
// backend: app/api/users/route.ts
import { NextRequest, NextResponse } from 'next/server';

const allowedOrigins = ['https://myapp.com', 'http://localhost:3000'];

function getCorsHeaders(origin: string | null) {
  const headers: Record<string, string> = {
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  };

  if (origin && allowedOrigins.includes(origin)) {
    headers['Access-Control-Allow-Origin'] = origin;
  }

  return headers;
}

export async function OPTIONS(request: NextRequest) {
  const origin = request.headers.get('origin');
  return new NextResponse(null, {
    status: 204,
    headers: getCorsHeaders(origin),
  });
}

export async function GET(request: NextRequest) {
  const origin = request.headers.get('origin');
  const data = { users: [] };

  return NextResponse.json(data, {
    headers: getCorsHeaders(origin),
  });
}
\`\`\`

### Global CORS Headers via \`next.config.ts\`

For all API routes:

\`\`\`typescript
// next.config.ts
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        source: '/api/:path*',
        headers: [
          { key: 'Access-Control-Allow-Origin', value: 'https://myapp.com' },
          { key: 'Access-Control-Allow-Methods', value: 'GET,POST,PUT,DELETE,OPTIONS' },
          { key: 'Access-Control-Allow-Headers', value: 'Content-Type, Authorization' },
        ],
      },
    ];
  },
};

export default nextConfig;
\`\`\`

**Note:** Next.js API routes called from the same Next.js app (server-side) are not cross-origin. CORS only applies when a browser on a different origin calls your Next.js API.

## Fix CORS on Other Servers

### PHP

\`\`\`php
<?php
// backend: api.php
header("Access-Control-Allow-Origin: https://myapp.com");
header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}
\`\`\`

### Nginx

\`\`\`nginx
# server: nginx.conf (inside location block)
location /api/ {
    if ($request_method = 'OPTIONS') {
        add_header 'Access-Control-Allow-Origin' 'https://myapp.com' always;
        add_header 'Access-Control-Allow-Methods' 'GET, POST, PUT, DELETE, OPTIONS' always;
        add_header 'Access-Control-Allow-Headers' 'Content-Type, Authorization' always;
        add_header 'Access-Control-Max-Age' 86400;
        return 204;
    }

    add_header 'Access-Control-Allow-Origin' 'https://myapp.com' always;
    proxy_pass http://backend;
}
\`\`\`

**Important:** Use the \`always\` parameter in Nginx. Without it, \`add_header\` only applies to successful (2xx/3xx) responses, and your CORS headers disappear on 4xx/5xx errors — which makes the browser report CORS instead of the real error.

### Apache

\`\`\`apache
# server: .htaccess
Header set Access-Control-Allow-Origin "https://myapp.com"
Header set Access-Control-Allow-Methods "GET, POST, PUT, DELETE, OPTIONS"
Header set Access-Control-Allow-Headers "Content-Type, Authorization"

RewriteEngine On
RewriteCond %{REQUEST_METHOD} OPTIONS
RewriteRule ^(.*)$ $1 [R=204,L]
\`\`\`

## How to Test Whether CORS Is Fixed

### Browser Testing

1. Open your frontend in the browser.
2. Open DevTools → Network tab.
3. Trigger the request.
4. Find the OPTIONS request (if one exists) and check:
   - Status is \`200\` or \`204\`
   - Response headers include \`Access-Control-Allow-Origin\` matching your origin
   - Response headers include \`Access-Control-Allow-Methods\` listing your method
   - Response headers include \`Access-Control-Allow-Headers\` listing your custom headers
5. Find the actual request (GET/POST/PUT/etc.) and check:
   - Response includes \`Access-Control-Allow-Origin\`
   - If using credentials: \`Access-Control-Allow-Credentials: true\` is present

### Testing with \`curl\`

\`curl\` does not enforce CORS (it is not a browser), but it is useful for inspecting what headers the server actually sends:

\`\`\`bash
# Check preflight response
curl -X OPTIONS https://api.example.com/data \\
  -H "Origin: https://myapp.com" \\
  -H "Access-Control-Request-Method: POST" \\
  -H "Access-Control-Request-Headers: Content-Type, Authorization" \\
  -v 2>&1 | grep -i "access-control"
\`\`\`

If \`curl\` shows the correct \`Access-Control-*\` headers but the browser still fails, check:

- Is the origin exactly right (including port and scheme)?
- Is there a proxy or CDN stripping headers?
- Is Nginx/Apache adding duplicate \`Access-Control-Allow-Origin\` headers?

## Common CORS Mistakes Developers Make

**1. Trying to fix CORS in frontend code.**
Adding \`Access-Control-Allow-Origin\` to your fetch headers does nothing. That is a *response* header the server must send, not a request header the client sends.

**2. Using \`Access-Control-Allow-Origin: *\` with cookies.**
The CORS specification explicitly forbids this. If you send \`credentials: "include"\`, the server must respond with the exact origin, not a wildcard.

**3. Forgetting to handle OPTIONS.**
If your server framework does not automatically respond to OPTIONS requests, every preflighted request fails with a 404 or 405.

**4. Placing CORS middleware after auth middleware.**
If authentication fails before CORS headers are added, the browser sees a response with no CORS headers and reports a CORS error. The developer then debugs CORS instead of the actual auth failure.

**5. Duplicate CORS headers.**
When both your application (Express) and your reverse proxy (Nginx) add \`Access-Control-Allow-Origin\`, the browser receives two values and rejects the response. Pick one layer to handle CORS.

**6. Confusing CORS with API authentication.**
CORS does not protect your API. It only restricts which browser-based JavaScript can read responses. Anyone can call your API from curl, Postman, or server-side code. Use authentication tokens, API keys, and rate limiting to protect your endpoints.

**7. Using \`mode: "no-cors"\` as a fix.**
This makes the response opaque. You cannot read the data. It is not a fix.

**8. Installing browser extensions that disable CORS.**
These work temporarily in development but mask real configuration problems. The error returns the moment you deploy, and those extensions disable a security feature.

## CORS Troubleshooting Checklist

Use this checklist when you encounter a CORS error:

- [ ] **Read the Console error message carefully.** It tells you which header is missing or wrong.
- [ ] **Check the Network tab.** Is there an OPTIONS request? What status did it return?
- [ ] **Verify the server sends \`Access-Control-Allow-Origin\`.** Use curl to check.
- [ ] **Confirm the origin matches exactly.** \`http\` ≠ \`https\`. \`localhost:3000\` ≠ \`localhost:5000\`.
- [ ] **If using credentials:** Server must send the exact origin (not \`*\`) and \`Access-Control-Allow-Credentials: true\`.
- [ ] **If sending custom headers:** Server must include them in \`Access-Control-Allow-Headers\`.
- [ ] **If using PUT/DELETE/PATCH:** Server must include the method in \`Access-Control-Allow-Methods\`.
- [ ] **Check middleware order.** CORS middleware must run before auth and error handlers.
- [ ] **Check for duplicate headers.** If both your app and reverse proxy add CORS headers, remove one.
- [ ] **Test from the actual origin.** CORS depends on the browser's origin, not the server's hostname.

## Frequently Asked Questions

### What does a CORS error mean?

It means the browser blocked your JavaScript from reading a response from a different origin because the server did not send the correct CORS headers. The request itself was likely successful — the server received it and responded — but the browser will not let your code access the response.

### Can I fix CORS from frontend JavaScript?

No. CORS headers are **response** headers that the server must send. There is nothing you can add to your \`fetch()\` call that overrides the browser's CORS check. The fix must happen on the server or API.

### Why does my request work in Postman but fail in the browser?

Postman is not a browser. It does not enforce the same-origin policy or check for CORS headers. The browser enforces CORS specifically for JavaScript running in web pages. This is a security feature that only applies to browser-based requests.

### Why does \`localhost\` cause CORS errors?

\`http://localhost:3000\` and \`http://localhost:5000\` are different origins (different ports). \`http://localhost\` and \`https://localhost\` are also different origins (different schemes). During local development, your frontend and backend often run on different ports, making every request cross-origin.

### Can I use \`Access-Control-Allow-Origin: *\` with credentials?

No. The CORS specification forbids wildcards in \`Access-Control-Allow-Origin\`, \`Access-Control-Allow-Headers\`, \`Access-Control-Allow-Methods\`, and \`Access-Control-Allow-Expose-Headers\` when the request includes credentials. The server must respond with the exact requesting origin.

### Does CORS protect my API from unauthorized access?

No. CORS only restricts browser-based JavaScript from reading responses. Any server-side code, CLI tool, or mobile app can call your API without CORS restrictions. Use proper authentication, authorization, and rate limiting to secure your API.

### Why does CORS work in development but fail in production?

Common causes: the allowed origin is hardcoded to \`localhost\`, the production domain was not added to the allowlist, a CDN or reverse proxy strips CORS headers, or HTTPS in production changes the origin from what was configured during HTTP development.

### How do I test CORS using \`curl\`?

Send an OPTIONS request with an \`Origin\` header and the \`Access-Control-Request-*\` headers, then inspect the response headers. See the testing section above for the exact command. Remember that curl does not enforce CORS — it only shows you what headers the server sends.

### Does \`mode: "no-cors"\` fix the CORS error?

No. It prevents the error message, but it makes the response **opaque**: status 0, no headers, and no body. Your JavaScript cannot read any data from the response. It is designed for caching, not for API calls.

### Why does the browser send two requests (OPTIONS then the real one)?

The first request is a **preflight check**. It happens when your request uses non-simple methods (PUT, DELETE), sends custom headers (Authorization), or uses \`Content-Type: application/json\`. The browser asks the server for permission before sending the actual request.`,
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
