import { handle, requireString } from "@/lib/llms-txt/api";
import { toSiteUrl } from "@/lib/llms-txt/discover";
import { safeFetch } from "@/lib/llms-txt/safe-fetch";

export async function POST(request: Request) {
  return handle(request, "robots", 20, async (body) => {
    const site = toSiteUrl(requireString(body.url, "Website URL"));
    const response = await safeFetch(`${site.origin}/robots.txt`, { maxBytes: 500_000 });
    const html = /^\s*</.test(response.body);
    return {
      url: response.url,
      status: response.status,
      truncated: response.truncated,
      html: response.status === 200 && html,
      content: response.status === 200 && !html ? response.body : "",
    };
  });
}
