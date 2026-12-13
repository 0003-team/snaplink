const RESERVED_SLUGS = new Set([
  "api",
  "admin",
  "unlock",
  "expired",
  "not-found",
  "assets",
  "favicon.ico",
  "robots.txt",
]);

const SLUG_ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";

export function generateSlug(length = 6): string {
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  let out = "";
  for (let i = 0; i < length; i++) {
    out += SLUG_ALPHABET[bytes[i] % SLUG_ALPHABET.length];
  }
  return out;
}

export function validateSlug(slug: string): { ok: boolean; error?: string } {
  const clean = slug.trim();
  if (!clean) return { ok: false, error: "Slug cannot be empty" };
  if (clean.length < 2 || clean.length > 48) {
    return { ok: false, error: "Slug must be between 2 and 48 characters" };
  }
  if (!/^[a-zA-Z0-9_-]+$/.test(clean)) {
    return { ok: false, error: "Slug may only contain letters, numbers, hyphens, and underscores" };
  }
  if (RESERVED_SLUGS.has(clean.toLowerCase())) {
    return { ok: false, error: `"${clean}" is a reserved path` };
  }
  return { ok: true };
}

export function validateTargetUrl(rawUrl: string): { ok: boolean; error?: string } {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return { ok: false, error: "Only http:// and https:// URLs are allowed" };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: "Invalid destination URL" };
  }
}

export function parseUserAgent(ua: string): { device: string; browser: string } {
  const s = (ua || "").toLowerCase();
  const device = /ipad|tablet/.test(s)
    ? "Tablet"
    : /mobile|iphone|android/.test(s)
      ? "Mobile"
      : "Desktop";

  const browser = s.includes("edg/")
    ? "Edge"
    : s.includes("firefox/")
      ? "Firefox"
      : s.includes("chrome/") && !s.includes("edg/")
        ? "Chrome"
        : s.includes("safari/") && !s.includes("chrome/")
          ? "Safari"
          : "Other";

  return { device, browser };
}

export function parseRefererHost(referer: string | null): string {
  if (!referer) return "Direct";
  try {
    return new URL(referer).hostname.replace(/^www\./, "") || "Direct";
  } catch {
    return "Direct";
  }
}

export function isAllowedOrigin(request: Request): boolean {
  const method = request.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") return true;
  const origin = request.headers.get("Origin");
  if (!origin) return true;
  try {
    return new URL(origin).origin === new URL(request.url).origin;
  } catch {
    return false;
  }
}

export function applySecurityHeaders(response: Response): Response {
  const headers = new Headers(response.headers);
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  headers.set("X-Frame-Options", "DENY");
  headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
