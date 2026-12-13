import { Hono } from "hono";
import type { Env, LinkRow } from "./types";
import { authRoutes } from "./routes/auth";
import { adminRoutes } from "./routes/admin";
import { verifyPassword } from "./lib/auth";
import { getSiteSettings } from "./lib/settings";
import { applySecurityHeaders, parseRefererHost, parseUserAgent } from "./lib/utils";

const app = new Hono<{ Bindings: Env }>();

app.route("/api/auth", authRoutes);
app.route("/api/admin", adminRoutes);

app.get("/api/health", (c) => c.json({ ok: true, service: "snaplink", ts: Date.now() }));

app.get("/api/site", async (c) => {
  const settings = await getSiteSettings(c.env.DB);
  return c.json({ site_name: settings.site_name, default_lang: settings.default_lang });
});

async function recordClick(env: Env, linkId: string, request: Request) {
  const cf = (request as Request & { cf?: { country?: string } }).cf;
  const country = request.headers.get("CF-IPCountry") || cf?.country || "Local";
  const { device, browser } = parseUserAgent(request.headers.get("User-Agent") || "");
  const referer = parseRefererHost(request.headers.get("Referer"));
  const now = Date.now();

  await env.DB.batch([
    env.DB.prepare("UPDATE links SET clicks_count = clicks_count + 1 WHERE id = ?").bind(linkId),
    env.DB.prepare(
      "INSERT INTO click_events (link_id, country, device, browser, referer, clicked_at) VALUES (?, ?, ?, ?, ?, ?)"
    ).bind(linkId, country, device, browser, referer, now),
  ]);
}

app.post("/api/unlock/:slug", async (c) => {
  const slug = c.req.param("slug");
  const link = await c.env.DB.prepare("SELECT * FROM links WHERE LOWER(slug) = LOWER(?)").bind(slug).first<LinkRow>();
  if (!link || !link.is_active) return c.json({ error: "Link not found or disabled" }, 404);
  if (link.expires_at && Date.now() > link.expires_at) return c.json({ error: "This link has expired" }, 410);
  if (link.max_clicks && link.clicks_count >= link.max_clicks) return c.json({ error: "Click limit reached" }, 410);

  if (link.password_hash) {
    const body = await c.req.json<{ password?: string }>().catch(() => ({ password: "" }));
    const ok = await verifyPassword(body.password || "", link.password_hash);
    if (!ok) return c.json({ error: "Incorrect password" }, 401);
  }

  c.executionCtx.waitUntil(recordClick(c.env, link.id, c.req.raw));
  return c.json({ ok: true, target_url: link.target_url });
});

app.onError((err, c) => {
  console.error("SnapLink error:", err);
  return c.json({ error: "Internal server error" }, 500);
});

const SPA_ROUTES = new Set(["/", "/admin", "/expired", "/not-found"]);

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext) {
    const url = new URL(request.url);
    const pathname = url.pathname;

    // 1. API routes
    if (pathname.startsWith("/api/")) {
      const res = await app.fetch(request, env, ctx);
      return applySecurityHeaders(res);
    }

    // 2. Static assets (Vite build files) or SPA routes
    if (
      pathname.startsWith("/assets/") ||
      pathname.startsWith("/unlock/") ||
      SPA_ROUTES.has(pathname) ||
      pathname.includes(".")
    ) {
      if (pathname === "/") {
        const settings = await getSiteSettings(env.DB).catch(() => null);
        if (settings?.root_redirect_url) {
          return Response.redirect(settings.root_redirect_url, 302);
        }
      }
      const res = await env.ASSETS.fetch(request);
      return applySecurityHeaders(res);
    }

    // 3. Short link edge redirect (/:slug)
    const slug = pathname.replace(/^\/+|\/+$/g, "");
    if (slug && !slug.includes("/")) {
      const link = await env.DB.prepare("SELECT * FROM links WHERE LOWER(slug) = LOWER(?)").bind(slug).first<LinkRow>();
      if (!link) {
        return Response.redirect(`${url.origin}/not-found`, 302);
      }
      if (!link.is_active) {
        return Response.redirect(`${url.origin}/expired?reason=disabled`, 302);
      }
      if (link.expires_at && Date.now() > link.expires_at) {
        return Response.redirect(`${url.origin}/expired?reason=expired`, 302);
      }
      if (link.max_clicks && link.clicks_count >= link.max_clicks) {
        return Response.redirect(`${url.origin}/expired?reason=limit`, 302);
      }
      if (link.password_hash) {
        return Response.redirect(`${url.origin}/unlock/${encodeURIComponent(link.slug)}`, 302);
      }

      ctx.waitUntil(recordClick(env, link.id, request));
      return new Response(null, {
        status: 302,
        headers: {
          Location: link.target_url,
          "Cache-Control": "no-store",
        },
      });
    }

    const fallback = await env.ASSETS.fetch(request);
    return applySecurityHeaders(fallback);
  },
};
