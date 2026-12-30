import assert from "node:assert/strict";
import test from "node:test";
import { fileURLToPath } from "node:url";
import * as esbuild from "esbuild";

// Bundles the local llms-txt modules in memory; network access is replaced by a stub.
const entry = ["parse", "validate", "build", "robots", "safe-fetch", "discover"]
  .map((name) => `export * from "./${name}";`)
  .join("\n");
const bundle = await esbuild.build({
  stdin: { contents: entry, resolveDir: fileURLToPath(new URL("../src/lib/llms-txt", import.meta.url)), loader: "ts" },
  bundle: true,
  write: false,
  format: "esm",
  platform: "neutral",
  mainFields: ["module", "main"],
});
const lib = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString("base64")}`);

const codes = (text, severity) =>
  lib.validateLlmsTxt(text).findings.filter((f) => !severity || f.severity === severity).map((f) => f.code);
const valid = (text) => lib.validateLlmsTxt(text).valid;

test("only the H1 is required", () => {
  assert.equal(valid("# A\n"), true);
  assert.equal(valid("\uFEFF# A\r\n"), true);
  assert.deepEqual(codes("# A\n", "error"), []);
});

test("valid optional v2.1 structures are accepted", () => {
  const text = [
    "# A", "", "> Summary", "", "Base URL: https://a.com/docs", "", "Some text.", "", "### More", "", "```", "# not a heading", "```", "",
    "## Docs", "", "Short intro.", "", "- [One](one.md): notes", "- [Wiki](https://en.wikipedia.org/wiki/A_(b))", "  extra notes", "", "## Optional", "- [Two](/two): n",
  ].join("\n");
  const result = lib.validateLlmsTxt(text);
  assert.deepEqual(result.findings.filter((f) => f.severity !== "info"), []);
  assert.equal(result.doc.baseUrl, "https://a.com/docs/");
  assert.equal(result.stats.relativeLinks, 2);
  assert.equal(lib.resolveLink("one.md", result.doc), "https://a.com/docs/one.md");
});

test("structure errors", () => {
  assert.deepEqual(codes("", "error"), ["empty"]);
  assert.deepEqual(codes("Just text", "error"), ["missing-h1"]);
  assert.deepEqual(codes("<!DOCTYPE html>\n<html></html>", "error"), ["html"]);
  assert.deepEqual(codes("# A\n# B", "error"), ["multiple-h1"]);
  assert.deepEqual(codes("A\n=\n\nB\n=", "error"), ["multiple-h1"]);
  assert.deepEqual(codes("## D\n- [x](https://a.com): n\n# A", "error"), ["content-before-h1"].slice(0, 0));
  assert.deepEqual(codes("intro\n# A", "error"), ["content-before-h1"]);
  assert.deepEqual(codes("# A\n## D\n- no link", "error"), ["item-without-link"]);
  assert.deepEqual(codes("# A\n## D\n- [x](https://a.com", "error"), ["bad-link"]);
  assert.deepEqual(codes("# A\nBase URL: /docs", "error"), ["bad-base-url"]);
});

test("advice never changes validity", () => {
  const text = "# A\n## Links\n- [x](http://a.com/x) updated 2026-12-30\n- [y](http://a.com/x)\n## Empty";
  assert.equal(valid(text), true);
  const found = codes(text);
  for (const code of ["duplicate-link", "http-link", "notes-without-colon", "empty-section", "no-summary", "vague-section"]) {
    assert.ok(found.includes(code), code);
  }
  assert.ok(!found.some((code) => code.includes("phone")));
});

test("fixes remove the finding", () => {
  for (const text of ["# A\n# B", "intro\n# A", "# A\n## D\n- https://a.com/x", "# A\n> s\n## D\n- [x](/x) notes", "# A\n> s\n## D\n- [x](/x): n\n- [x](/x): n"]) {
    const before = lib.validateLlmsTxt(text).findings.find((f) => f.autoFix);
    assert.ok(before, text);
    const after = lib.applyFix(text, before.autoFix, before.line);
    assert.ok(!codes(after).includes(before.code), `${before.code}: ${after}`);
  }
});

test("generator output round-trips through the validator", () => {
  const draft = {
    name: "My\nSite", summary: "Line one\nline two", baseUrl: "https://a.com/", details: "# demoted",
    sections: [{ id: "1", name: "Docs", intro: "Intro", links: [{ id: "2", title: "A [b]", url: "https://a.com/x (1)", notes: "n" }] }],
  };
  const result = lib.validateLlmsTxt(lib.buildLlmsTxt(draft));
  assert.equal(result.valid, true);
  assert.equal(result.doc.sections[0].links[0].title, "A [b]");
});

test("sitemap parsing ignores image locations", () => {
  const xml = `<urlset><url><image:image><image:loc>https://a.com/i.png</image:loc></image:image><loc>https://a.com/?a=1&amp;b=2</loc><lastmod>2026-01-01</lastmod></url></urlset>`;
  assert.deepEqual(lib.parseSitemap(xml).entries, [{ url: "https://a.com/?a=1&b=2", lastmod: "2026-01-01" }]);
  assert.equal(lib.parseSitemap("<sitemapindex><sitemap><loc>https://a.com/s.xml</loc></sitemap></sitemapindex>").isIndex, true);
});

test("robots.txt longest match, groups and wildcards", () => {
  const file = lib.parseRobots("User-agent: *\nDisallow: /private\nAllow: /private/ok\n\nUser-agent: GPTBot\nUser-agent: CCBot\nDisallow: /\nSitemap: https://a.com/s.xml");
  assert.equal(lib.checkAccess(file, "gptbot", "/").allowed, false);
  assert.equal(lib.checkAccess(file, "CCBot", "/x").allowed, false);
  assert.equal(lib.checkAccess(file, "ClaudeBot", "/private/no").allowed, false);
  assert.equal(lib.checkAccess(file, "ClaudeBot", "/private/ok").allowed, true);
  assert.equal(lib.checkAccess(lib.parseRobots("User-agent: *\nDisallow: /*.pdf$"), "x", "/a.pdf").allowed, false);
  assert.equal(lib.checkAccess(lib.parseRobots("User-agent: *\nDisallow: /*.pdf$"), "x", "/a.pdf?x").allowed, true);
  assert.deepEqual(file.sitemaps, ["https://a.com/s.xml"]);
});

test("SSRF guard blocks private, reserved and internal targets", () => {
  for (const url of [
    "http://127.0.0.1", "http://127.1", "http://2130706433", "http://10.0.0.1", "http://192.168.1.1", "http://172.16.0.1",
    "http://169.254.169.254", "http://100.64.0.1", "http://0.0.0.0", "http://224.0.0.1", "http://[::1]", "http://[::]", "http://[fd00::1]",
    "http://[fe80::1]", "http://[::ffff:127.0.0.1]", "http://[64:ff9b::a9fe:a9fe]", "http://[2002:7f00:1::]", "http://localhost", "http://localhost.",
    "http://app.localhost", "http://metadata.google.internal", "http://router.local", "http://intranet", "ftp://a.com", "file:///etc/passwd",
    "http://user:pw@a.com", "http://a.com:8080",
  ]) {
    assert.throws(() => lib.assertPublicUrl(url), undefined, url);
  }
  for (const url of ["https://example.com", "http://10.example.com", "https://8.8.8.8", "https://[2606:4700::1111]"]) {
    assert.doesNotThrow(() => lib.assertPublicUrl(url), url);
  }
});

const dns = (address) => new Response(JSON.stringify({ Status: 0, Answer: [{ type: address.includes(":") ? 28 : 1, data: address }] }));
function stubFetch(t, ips, pages) {
  const real = globalThis.fetch;
  t.after(() => { globalThis.fetch = real; });
  globalThis.fetch = async (input, init = {}) => {
    const url = new URL(input);
    if (url.hostname === "cloudflare-dns.com") {
      const ip = ips[url.searchParams.get("name")];
      return url.searchParams.get("type") === "A" && ip ? dns(ip) : new Response('{"Status":0}');
    }
    const page = pages[url.href];
    if (!page) return new Response("missing", { status: 404 });
    return page(init.method ?? "GET");
  };
}

test("DNS answers and redirect targets are re-checked", async (t) => {
  stubFetch(t, { "a.com": "93.184.216.34", "evil.com": "10.0.0.5" }, {
    "https://a.com/r": () => new Response(null, { status: 302, headers: { location: "http://169.254.169.254/" } }),
    "https://a.com/dns": () => new Response(null, { status: 302, headers: { location: "https://evil.com/" } }),
    "https://a.com/loop": () => new Response(null, { status: 301, headers: { location: "/loop" } }),
    "https://a.com/big": () => new Response("x".repeat(5000)),
  });
  const kind = (url) => lib.safeFetch(url).then(() => "ok", (error) => error.kind);
  assert.equal(await kind("https://evil.com/"), "blocked");
  assert.equal(await kind("https://a.com/r"), "blocked");
  assert.equal(await kind("https://a.com/dns"), "blocked");
  assert.equal(await kind("https://a.com/loop"), "redirect-loop");
  assert.equal(await kind("https://nope.invalid-tld-x.com/"), "dns");
  const big = await lib.safeFetch("https://a.com/big", { maxBytes: 1000 });
  assert.equal(big.body.length, 1000);
  assert.equal(big.truncated, true);
});

test("link states are reported honestly", async (t) => {
  const status = (code) => () => new Response(null, { status: code });
  stubFetch(t, { "a.com": "93.184.216.34" }, {
    "https://a.com/ok": status(200),
    "https://a.com/moved": () => new Response(null, { status: 301, headers: { location: "/ok" } }),
    "https://a.com/gone": status(410),
    "https://a.com/error": status(500),
    "https://a.com/private": status(403),
    "https://a.com/nohead": (method) => new Response(null, { status: method === "HEAD" ? 405 : 200 }),
  });
  const expected = { ok: "ok", moved: "redirect", gone: "broken", missing: "broken", error: "broken", private: "unverified", nohead: "ok" };
  for (const [path, state] of Object.entries(expected)) {
    assert.equal((await lib.checkLink(`https://a.com/${path}`)).state, state, path);
  }
  assert.equal((await lib.checkLink("http://10.0.0.1/")).state, "unverified");
  assert.equal((await lib.checkLink("https://gone.example.com/")).state, "broken");
});

test("page metadata and sitemap discovery", async (t) => {
  const html = `<html><head><title>Page &amp; title</title><meta name="description" content="About it"><link rel="canonical" href="/c"><meta name="robots" content="noindex"></head></html>`;
  stubFetch(t, { "a.com": "93.184.216.34" }, {
    "https://a.com/": () => new Response(html, { headers: { "content-type": "text/html" } }),
    "https://a.com/robots.txt": () => new Response("Sitemap: https://a.com/index.xml"),
    "https://a.com/index.xml": () => new Response("<sitemapindex><sitemap><loc>https://a.com/child.xml</loc></sitemap></sitemapindex>"),
    "https://a.com/child.xml": () => new Response("<urlset><url><loc>https://a.com/docs/x</loc></url><url><loc>https://a.com/docs/x</loc></url><url><loc>https://other.com/</loc></url></urlset>"),
  });
  const page = await lib.fetchPageInfo("https://a.com/");
  assert.deepEqual([page.title, page.description, page.canonical, page.noindex], ["Page & title", "About it", "https://a.com/c", true]);
  const found = await lib.discoverSite("a.com");
  assert.deepEqual(found.pages.map((p) => p.url), ["https://a.com/docs/x"]);
  assert.deepEqual([found.duplicates, found.offSite, found.source], [1, 1, "sitemap"]);
});
