/* ------------------------------------------------------------------ */
/*  SSRF protection for the website crawler                            */
/*                                                                     */
/*  Defence-in-depth: Cloudflare Workers' `global_fetch_strictly_public`*/
/*  already blocks private-network fetches at runtime.  These checks   */
/*  reject obviously dangerous URLs before the request is attempted.   */
/* ------------------------------------------------------------------ */

const BLOCKED_HOSTNAMES = new Set([
  "localhost",
  "metadata.google.internal",
  "metadata.goog",
  "169.254.169.254",
  "metadata",
]);

const PRIVATE_IP_PATTERNS = [
  /^127\./,
  /^10\./,
  /^172\.(1[6-9]|2\d|3[01])\./,
  /^192\.168\./,
  /^169\.254\./,
  /^0\./,
  /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./,
  /^198\.1[89]\./,
  /^::1$/,
  /^fc00:/i,
  /^fd[0-9a-f]{2}:/i,
  /^fe80:/i,
  /^ff[0-9a-f]{2}:/i,
  /^\[::1\]$/,
  /^\[fc00:/i,
  /^\[fd[0-9a-f]{2}:/i,
  /^\[fe80:/i,
];

const BLOCKED_PROTOCOLS = new Set([
  "file:",
  "ftp:",
  "data:",
  "javascript:",
  "vbscript:",
  "gopher:",
]);

export interface SsrfCheckResult {
  safe: boolean;
  reason?: string;
}

export function validateUrl(raw: string): SsrfCheckResult {
  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    return { safe: false, reason: "Invalid URL" };
  }

  if (BLOCKED_PROTOCOLS.has(parsed.protocol)) {
    return { safe: false, reason: `Protocol ${parsed.protocol} is not allowed` };
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return { safe: false, reason: "Only http and https URLs are allowed" };
  }

  const hostname = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, "");

  if (!hostname || hostname === "") {
    return { safe: false, reason: "Empty hostname" };
  }

  if (BLOCKED_HOSTNAMES.has(hostname)) {
    return { safe: false, reason: `Hostname "${hostname}" is blocked` };
  }

  if (hostname.endsWith(".local") || hostname.endsWith(".internal")) {
    return { safe: false, reason: "Internal/local hostnames are blocked" };
  }

  for (const pattern of PRIVATE_IP_PATTERNS) {
    if (pattern.test(hostname)) {
      return { safe: false, reason: "Private or reserved IP addresses are blocked" };
    }
  }

  if (/^\d{1,10}$/.test(hostname)) {
    return { safe: false, reason: "Numeric-only hostnames are blocked" };
  }

  if (parsed.username || parsed.password) {
    return { safe: false, reason: "URLs with credentials are blocked" };
  }

  return { safe: true };
}

export function validateRedirectTarget(url: string): SsrfCheckResult {
  return validateUrl(url);
}
