import { handle, requireString } from "@/lib/llms-txt/api";
import { discoverSite } from "@/lib/llms-txt/discover";

export async function POST(request: Request) {
  return handle(request, "discover", 10, (body) =>
    discoverSite(
      requireString(body.url, "Website URL"),
      typeof body.sitemapUrl === "string" ? body.sitemapUrl.slice(0, 2048) : "",
      Number(body.maxPages)
    )
  );
}
