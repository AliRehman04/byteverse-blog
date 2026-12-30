// Shared request handling for the llms.txt API routes.
import { getClientIp, rateLimit, rateLimitResponse } from "../rate-limit";
import { SafeFetchError } from "./safe-fetch";

export async function handle(
  request: Request,
  name: string,
  perMinute: number,
  run: (body: Record<string, unknown>) => Promise<unknown>
): Promise<Response> {
  const limit = rateLimit(`llms-txt:${name}:${getClientIp(request)}`, { limit: perMinute, windowSeconds: 60 });
  if (!limit.success) return rateLimitResponse(limit.resetAt);

  let body: Record<string, unknown>;
  try {
    const text = await request.text();
    if (text.length > 20_000) return Response.json({ error: "Request is too large" }, { status: 413 });
    body = JSON.parse(text);
    if (!body || typeof body !== "object") throw new Error("not an object");
  } catch {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }

  try {
    return Response.json(await run(body), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof SafeFetchError) return Response.json({ error: `${error.message}.` }, { status: 422 });
    if (error instanceof InputError) return Response.json({ error: error.message }, { status: 400 });
    return Response.json({ error: "The check failed. Please try again." }, { status: 500 });
  }
}

export class InputError extends Error {}

export function requireString(value: unknown, label: string): string {
  if (typeof value !== "string" || !value.trim() || value.length > 2048) throw new InputError(`${label} is required`);
  return value.trim();
}

export function requireUrls(value: unknown, max: number): string[] {
  if (!Array.isArray(value) || !value.length || value.length > max) {
    throw new InputError(`Send between 1 and ${max} URLs`);
  }
  return value.map((url) => requireString(url, "URL"));
}
