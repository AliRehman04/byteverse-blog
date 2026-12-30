import { handle, requireString } from "@/lib/llms-txt/api";
import { toSiteUrl } from "@/lib/llms-txt/discover";
import { safeFetch, SafeFetchError } from "@/lib/llms-txt/safe-fetch";

const MAX_BYTES = 500_000;

/** Fetches a live llms.txt. Validation itself happens in the browser. */
export async function POST(request: Request) {
  return handle(request, "validate", 20, async (body) => {
    const input = toSiteUrl(requireString(body.url, "URL"));
    const candidates = /\.(txt|md)$/i.test(input.pathname)
      ? [input.href]
      : [`${input.origin}${input.pathname.replace(/\/?$/, "/")}llms.txt`];
    if (input.pathname !== "/" && candidates[0] !== input.href) candidates.push(`${input.origin}/llms.txt`);
    if (!input.hostname.startsWith("www.") && input.pathname === "/") candidates.push(`https://www.${input.hostname}/llms.txt`);

    const tried: { url: string; result: string }[] = [];
    for (const url of candidates) {
      try {
        const response = await safeFetch(url, { maxBytes: MAX_BYTES });
        if (response.status !== 200) {
          tried.push({ url, result: `HTTP ${response.status}` });
          continue;
        }
        let utf8 = true;
        try {
          new TextDecoder("utf-8", { fatal: true }).decode(response.bytes);
        } catch {
          utf8 = response.truncated;
        }
        tried.push({ url, result: "HTTP 200" });
        return {
          found: true,
          url: response.url,
          status: response.status,
          redirects: response.redirects,
          contentType: response.headers.get("content-type") ?? "",
          bytes: response.bytes.length,
          truncated: response.truncated,
          utf8,
          content: response.body,
          tried,
        };
      } catch (error) {
        if (!(error instanceof SafeFetchError)) throw error;
        tried.push({ url, result: error.message });
      }
    }
    return { found: false, tried };
  });
}
