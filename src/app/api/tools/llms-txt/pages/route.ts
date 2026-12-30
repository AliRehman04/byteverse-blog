import { handle, requireUrls } from "@/lib/llms-txt/api";
import { fetchPageInfo } from "@/lib/llms-txt/discover";

export async function POST(request: Request) {
  return handle(request, "pages", 60, async (body) => {
    const dns = new Map<string, Promise<void>>();
    // Small batches keep each Worker invocation inside its subrequest limit.
    return { pages: await Promise.all(requireUrls(body.urls, 6).map((url) => fetchPageInfo(url, dns))) };
  });
}
