import { handle, requireUrls } from "@/lib/llms-txt/api";
import { checkLink } from "@/lib/llms-txt/discover";

export async function POST(request: Request) {
  return handle(request, "links", 60, async (body) => {
    const dns = new Map<string, Promise<void>>();
    return { results: await Promise.all(requireUrls(body.urls, 6).map((url) => checkLink(url, dns))) };
  });
}
