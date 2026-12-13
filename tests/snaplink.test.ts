import { describe, expect, it } from "vitest";
import {
  applySecurityHeaders,
  generateSlug,
  isAllowedOrigin,
  parseRefererHost,
  parseUserAgent,
  validateSlug,
  validateTargetUrl,
} from "../worker/lib/utils";
import { createSessionToken, hashPassword, verifyPassword, verifySessionToken } from "../worker/lib/auth";

describe("slug & URL validation", () => {
  it("validates custom slugs and blocks reserved paths", () => {
    expect(validateSlug("downix").ok).toBe(true);
    expect(validateSlug("my_app-2026").ok).toBe(true);
    expect(validateSlug("admin").ok).toBe(false);
    expect(validateSlug("api").ok).toBe(false);
    expect(validateSlug("a").ok).toBe(false);
    expect(validateSlug("bad slug!").ok).toBe(false);
  });

  it("generates clean random slugs", () => {
    const s = generateSlug(6);
    expect(s).toHaveLength(6);
    expect(validateSlug(s).ok).toBe(true);
  });

  it("allows http/https and rejects javascript/data schemes", () => {
    expect(validateTargetUrl("https://ali0003.ir").ok).toBe(true);
    expect(validateTargetUrl("javascript:alert(1)").ok).toBe(false);
    expect(validateTargetUrl("data:text/html,hi").ok).toBe(false);
  });
});

describe("analytics parsers", () => {
  it("detects device and browser from User-Agent", () => {
    expect(parseUserAgent("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1")).toEqual({
      device: "Mobile",
      browser: "Safari",
    });
    expect(parseUserAgent("Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/125.0.0.0 Safari/537.36")).toEqual({
      device: "Desktop",
      browser: "Chrome",
    });
  });

  it("extracts clean referer host", () => {
    expect(parseRefererHost("https://www.google.com/search?q=snaplink")).toBe("google.com");
    expect(parseRefererHost(null)).toBe("Direct");
  });
});

describe("auth & security", () => {
  it("hashes passwords and verifies signed session tokens", async () => {
    const hash = await hashPassword("SnapLinkPass123!");
    expect(await verifyPassword("SnapLinkPass123!", hash)).toBe(true);
    expect(await verifyPassword("wrong", hash)).toBe(false);

    const secret = "snaplink-secret-key-for-unit-tests-32chars";
    const token = await createSessionToken(secret, 3600);
    expect(await verifySessionToken(secret, token)).toBe(true);
    expect(await verifySessionToken(secret, `${token}x`)).toBe(false);
  });

  it("enforces same-origin on mutating requests and attaches security headers", () => {
    const badPost = new Request("https://go.ali0003.ir/api/admin/links", {
      method: "POST",
      headers: { Origin: "https://evil.example" },
    });
    expect(isAllowedOrigin(badPost)).toBe(false);

    const res = applySecurityHeaders(new Response("ok"));
    expect(res.headers.get("X-Frame-Options")).toBe("DENY");
    expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");
  });
});
