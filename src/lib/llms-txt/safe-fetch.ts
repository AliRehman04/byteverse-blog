// Server only. Every request the llms.txt tool makes on a visitor's behalf goes through here.

export type FetchFailure = "blocked" | "dns" | "timeout" | "redirect-loop" | "too-many-redirects" | "network";

export class SafeFetchError extends Error {
  constructor(public kind: FetchFailure, message: string) {
    super(message);
  }
}

const blocked = (reason: string) => new SafeFetchError("blocked", reason);

function isPublicIpv4(ip: string): boolean {
  const [a, b, c] = ip.split(".").map(Number);
  return !(
    a === 0 || a === 10 || a === 127 || a >= 224 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && (b === 168 || (b === 0 && (c === 0 || c === 2)))) ||
    (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) ||
    (a === 203 && b === 0 && c === 113)
  );
}

/** Only global unicast IPv6 (2000::/3), minus tunnelling and documentation ranges. */
function isPublicIpv6(ip: string): boolean {
  const [first, second = ""] = ip.toLowerCase().split(":");
  const head = parseInt(first || "0", 16);
  if (head < 0x2000 || head > 0x3fff) return false;
  if (head === 0x2002) return false;
  return !(head === 0x2001 && (second === "db8" || second === "" || second === "0"));
}

export function assertPublicUrl(raw: string): URL {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw blocked("Invalid URL");
  }
  if (!/^https?:$/.test(url.protocol)) throw blocked("Only http and https URLs are allowed");
  if (url.username || url.password) throw blocked("URLs with credentials are blocked");
  if (url.port) throw blocked("Only the standard web ports are allowed");
  const host = url.hostname.toLowerCase().replace(/\.$/, "");
  if (host === "metadata.goog") throw blocked("Internal hostnames are blocked");
  if (host.startsWith("[")) {
    if (!isPublicIpv6(host.slice(1, -1))) throw blocked("Private or reserved IP addresses are blocked");
  } else if (/^\d+\.\d+\.\d+\.\d+$/.test(host)) {
    if (!isPublicIpv4(host)) throw blocked("Private or reserved IP addresses are blocked");
  } else if (!host.includes(".") || /(^|\.)(localhost|local|internal|home\.arpa)$/.test(host)) {
    throw blocked("Internal hostnames are blocked");
  }
  return url;
}

/**
 * Rejects names that resolve to a private address. Workers cannot pin the address used by the
 * following fetch, so DNS rebinding is additionally covered by `global_fetch_strictly_public`.
 */
async function assertPublicDns(host: string, cache: Map<string, Promise<void>>): Promise<void> {
  if (host.startsWith("[") || /^\d+\.\d+\.\d+\.\d+$/.test(host)) return;
  let pending = cache.get(host);
  if (!pending) {
    pending = (async () => {
      const answers = await Promise.all(
        ["A", "AAAA"].map(async (type) => {
          const response = await fetch(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(host)}&type=${type}`, {
            headers: { Accept: "application/dns-json" },
            signal: AbortSignal.timeout(4000),
          });
          const data = (await response.json()) as { Answer?: { type: number; data: string }[] };
          return (data.Answer ?? []).filter((a) => a.type === 1 || a.type === 28);
        })
      ).catch(() => {
        throw new SafeFetchError("dns", "The domain name could not be looked up");
      });
      const records = answers.flat();
      if (!records.length) throw new SafeFetchError("dns", "The domain name does not resolve");
      if (records.some((r) => !(r.type === 1 ? isPublicIpv4(r.data) : isPublicIpv6(r.data)))) {
        throw blocked("The domain resolves to a private or reserved address");
      }
    })();
    cache.set(host, pending);
  }
  return pending;
}

async function readCapped(response: Response, maxBytes: number) {
  const chunks: Uint8Array[] = [];
  let size = 0;
  let truncated = false;
  const reader = response.body?.getReader();
  while (reader) {
    const { done, value } = await reader.read();
    if (done) break;
    if (size + value.length > maxBytes) {
      chunks.push(value.subarray(0, maxBytes - size));
      size = maxBytes;
      truncated = true;
      await reader.cancel().catch(() => {});
      break;
    }
    chunks.push(value);
    size += value.length;
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.length;
  }
  return { bytes, truncated };
}

export interface SafeResponse {
  status: number;
  url: string;
  redirects: { from: string; status: number; to: string }[];
  headers: Headers;
  bytes: Uint8Array;
  body: string;
  truncated: boolean;
}

export async function safeFetch(
  input: string,
  options: { method?: "GET" | "HEAD"; timeoutMs?: number; maxBytes?: number; dns?: Map<string, Promise<void>> } = {}
): Promise<SafeResponse> {
  const { method = "GET", timeoutMs = 8000, maxBytes = 1_000_000, dns = new Map() } = options;
  const signal = AbortSignal.timeout(timeoutMs);
  const redirects: SafeResponse["redirects"] = [];
  const visited = new Set<string>();
  let current = assertPublicUrl(input).href;

  for (;;) {
    visited.add(current);
    await assertPublicDns(new URL(current).hostname.replace(/\.$/, ""), dns);
    let response: Response;
    let read = { bytes: new Uint8Array(), truncated: false };
    try {
      response = await fetch(current, {
        method,
        redirect: "manual",
        signal,
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; ByteVerse-LlmsTxt/2.0; +https://www.byteverse.fyi/tools/llms-txt-generator-validator)",
          Accept: "text/html,application/xhtml+xml,application/xml,text/plain,text/markdown;q=0.9,*/*;q=0.8",
        },
      });
      const location = response.headers.get("location");
      if (response.status >= 300 && response.status < 400 && location) {
        await response.body?.cancel().catch(() => {});
        const next = assertPublicUrl(new URL(location, current).href).href;
        redirects.push({ from: current, status: response.status, to: next });
        if (visited.has(next)) throw new SafeFetchError("redirect-loop", "The redirects loop");
        if (redirects.length > 5) throw new SafeFetchError("too-many-redirects", "More than 5 redirects");
        current = next;
        continue;
      }
      if (method === "GET") read = await readCapped(response, maxBytes);
      else await response.body?.cancel().catch(() => {});
    } catch (error) {
      if (error instanceof SafeFetchError) throw error;
      if (signal.aborted) throw new SafeFetchError("timeout", "The server did not answer in time");
      throw new SafeFetchError("network", "The connection failed (network or TLS error)");
    }
    return {
      status: response.status,
      url: current,
      redirects,
      headers: response.headers,
      bytes: read.bytes,
      body: new TextDecoder().decode(read.bytes),
      truncated: read.truncated,
    };
  }
}
