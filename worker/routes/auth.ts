import { Hono } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import type { Env } from "../types";
import { createSessionToken, hashPassword, verifyPassword, verifySessionToken } from "../lib/auth";
import { getOrCreateSessionSecret } from "../lib/settings";
import { isAllowedOrigin } from "../lib/utils";

const SESSION_COOKIE = "snaplink_session";
const MAX_LOGIN_ATTEMPTS = 5;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;

export const authRoutes = new Hono<{ Bindings: Env }>();

authRoutes.use("*", async (c, next) => {
  if (!isAllowedOrigin(c.req.raw)) {
    return c.json({ error: "Cross-origin request blocked" }, 403);
  }
  await next();
});

export async function isAuthenticated(c: { env: Env; req: { raw: Request } }): Promise<boolean> {
  const cookieHeader = c.req.raw.headers.get("Cookie") || "";
  const match = cookieHeader.match(new RegExp(`(?:^|;\\s*)${SESSION_COOKIE}=([^;]+)`));
  const token = match ? decodeURIComponent(match[1]) : undefined;
  if (!token) return false;
  const secret = await getOrCreateSessionSecret(c.env);
  return verifySessionToken(secret, token);
}

function getClientIp(req: Request): string {
  return req.headers.get("CF-Connecting-IP") || req.headers.get("X-Forwarded-For")?.split(",")[0]?.trim() || "local";
}

authRoutes.get("/status", async (c) => {
  const row = await c.env.DB.prepare("SELECT value FROM settings WHERE key = 'admin_password_hash'").first<{
    value: string;
  }>();
  const initialized = Boolean(row?.value);
  const authenticated = initialized ? await isAuthenticated(c) : false;
  return c.json({ initialized, authenticated });
});

authRoutes.post("/setup", async (c) => {
  const existing = await c.env.DB.prepare("SELECT value FROM settings WHERE key = 'admin_password_hash'").first<{
    value: string;
  }>();
  if (existing?.value) return c.json({ error: "Admin password already configured" }, 400);

  const body = await c.req.json<{ password?: string }>().catch(() => ({ password: "" }));
  const password = (body.password || "").trim();
  if (password.length < 8) return c.json({ error: "Password must be at least 8 characters" }, 400);

  const hash = await hashPassword(password);
  await c.env.DB.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('admin_password_hash', ?)")
    .bind(hash)
    .run();

  const secret = await getOrCreateSessionSecret(c.env);
  const token = await createSessionToken(secret);
  setCookie(c, SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "Lax",
    secure: new URL(c.req.url).protocol === "https:",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return c.json({ ok: true });
});

authRoutes.post("/login", async (c) => {
  const ip = getClientIp(c.req.raw);
  const now = Date.now();
  const attempt = await c.env.DB.prepare("SELECT count, reset_at FROM login_attempts WHERE ip = ?")
    .bind(ip)
    .first<{ count: number; reset_at: number }>();

  if (attempt && attempt.reset_at > now && attempt.count >= MAX_LOGIN_ATTEMPTS) {
    const retryAfterSec = Math.max(1, Math.ceil((attempt.reset_at - now) / 1000));
    return c.json(
      { error: `Too many login attempts. Try again in ${Math.ceil(retryAfterSec / 60)} minute(s).` },
      429,
      { "Retry-After": String(retryAfterSec) }
    );
  }

  const existing = await c.env.DB.prepare("SELECT value FROM settings WHERE key = 'admin_password_hash'").first<{
    value: string;
  }>();
  if (!existing?.value) return c.json({ error: "Setup required" }, 400);

  const body = await c.req.json<{ password?: string }>().catch(() => ({ password: "" }));
  const valid = await verifyPassword(body.password || "", existing.value);
  if (!valid) {
    const nextCount = attempt && attempt.reset_at > now ? attempt.count + 1 : 1;
    const nextReset = attempt && attempt.reset_at > now ? attempt.reset_at : now + LOGIN_WINDOW_MS;
    await c.env.DB.prepare("INSERT OR REPLACE INTO login_attempts (ip, count, reset_at) VALUES (?, ?, ?)")
      .bind(ip, nextCount, nextReset)
      .run();
    return c.json({ error: "Invalid password" }, 401);
  }

  await c.env.DB.prepare("DELETE FROM login_attempts WHERE ip = ?").bind(ip).run().catch(() => {});
  const secret = await getOrCreateSessionSecret(c.env);
  const token = await createSessionToken(secret);
  setCookie(c, SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "Lax",
    secure: new URL(c.req.url).protocol === "https:",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return c.json({ ok: true });
});

authRoutes.post("/logout", (c) => {
  if (getCookie(c, SESSION_COOKIE)) {
    deleteCookie(c, SESSION_COOKIE, { path: "/" });
  }
  return c.json({ ok: true });
});
