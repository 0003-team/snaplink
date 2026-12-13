import { Hono } from "hono";
import type { ClickEventRow, Env, LinkRow, SiteSettings } from "../types";
import { isAuthenticated } from "./auth";
import { hashPassword } from "../lib/auth";
import { generateSlug, isAllowedOrigin, validateSlug, validateTargetUrl } from "../lib/utils";
import { getSiteSettings, saveSiteSettings } from "../lib/settings";

export const adminRoutes = new Hono<{ Bindings: Env }>();

adminRoutes.use("*", async (c, next) => {
  if (!isAllowedOrigin(c.req.raw)) {
    return c.json({ error: "Cross-origin request blocked" }, 403);
  }
  const authed = await isAuthenticated(c);
  if (!authed) return c.json({ error: "Unauthorized" }, 401);
  await next();
});

function serializeLink(row: LinkRow) {
  return {
    id: row.id,
    slug: row.slug,
    target_url: row.target_url,
    title: row.title,
    has_password: Boolean(row.password_hash),
    expires_at: row.expires_at,
    max_clicks: row.max_clicks,
    clicks_count: row.clicks_count,
    is_active: Boolean(row.is_active),
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

adminRoutes.get("/links", async (c) => {
  const { results } = await c.env.DB.prepare("SELECT * FROM links ORDER BY created_at DESC LIMIT 200").all<LinkRow>();
  const links = (results || []).map(serializeLink);
  const totalClicks = links.reduce((sum, l) => sum + l.clicks_count, 0);
  const cutoff24h = Date.now() - 24 * 60 * 60 * 1000;
  const recentRow = await c.env.DB.prepare("SELECT COUNT(*) as cnt FROM click_events WHERE clicked_at >= ?")
    .bind(cutoff24h)
    .first<{ cnt: number }>();

  return c.json({
    links,
    summary: {
      total_links: links.length,
      active_links: links.filter((l) => l.is_active).length,
      total_clicks: totalClicks,
      clicks_24h: recentRow?.cnt || 0,
    },
  });
});

adminRoutes.post("/links", async (c) => {
  const body = await c.req
    .json<{
      slug?: string;
      target_url?: string;
      title?: string;
      password?: string;
      expires_at?: number | null;
      max_clicks?: number | null;
    }>()
    .catch(() => ({} as Record<string, never>));

  const targetUrl = (body.target_url || "").trim();
  const urlCheck = validateTargetUrl(targetUrl);
  if (!urlCheck.ok) return c.json({ error: urlCheck.error }, 400);

  let slug = (body.slug || "").trim();
  if (!slug) {
    slug = generateSlug(6);
  } else {
    const slugCheck = validateSlug(slug);
    if (!slugCheck.ok) return c.json({ error: slugCheck.error }, 400);
  }

  const existing = await c.env.DB.prepare("SELECT id FROM links WHERE LOWER(slug) = LOWER(?)").bind(slug).first();
  if (existing) return c.json({ error: `Slug "${slug}" is already taken` }, 409);

  const id = crypto.randomUUID().slice(0, 12);
  const now = Date.now();
  const title = body.title ? body.title.trim().slice(0, 100) : null;
  const passwordHash = body.password && body.password.trim() ? await hashPassword(body.password.trim()) : null;
  const expiresAt = body.expires_at && Number.isFinite(Number(body.expires_at)) ? Number(body.expires_at) : null;
  const maxClicks = body.max_clicks && Number(body.max_clicks) > 0 ? Math.floor(Number(body.max_clicks)) : null;

  await c.env.DB.prepare(
    `INSERT INTO links (id, slug, target_url, title, password_hash, expires_at, max_clicks, clicks_count, is_active, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 0, 1, ?, ?)`
  )
    .bind(id, slug, targetUrl, title, passwordHash, expiresAt, maxClicks, now, now)
    .run();

  const created = await c.env.DB.prepare("SELECT * FROM links WHERE id = ?").bind(id).first<LinkRow>();
  return c.json({ link: created ? serializeLink(created) : null }, 201);
});

adminRoutes.put("/links/:id", async (c) => {
  const id = c.req.param("id");
  const existing = await c.env.DB.prepare("SELECT * FROM links WHERE id = ?").bind(id).first<LinkRow>();
  if (!existing) return c.json({ error: "Link not found" }, 404);

  const body = await c.req
    .json<{
      slug?: string;
      target_url?: string;
      title?: string | null;
      password?: string | null;
      clear_password?: boolean;
      expires_at?: number | null;
      max_clicks?: number | null;
      is_active?: boolean;
    }>()
    .catch(() => ({} as Record<string, never>));

  const targetUrl = typeof body.target_url === "string" ? body.target_url.trim() : existing.target_url;
  const urlCheck = validateTargetUrl(targetUrl);
  if (!urlCheck.ok) return c.json({ error: urlCheck.error }, 400);

  const slug = typeof body.slug === "string" ? body.slug.trim() : existing.slug;
  if (slug !== existing.slug) {
    const slugCheck = validateSlug(slug);
    if (!slugCheck.ok) return c.json({ error: slugCheck.error }, 400);
    const conflict = await c.env.DB.prepare("SELECT id FROM links WHERE LOWER(slug) = LOWER(?) AND id != ?")
      .bind(slug, id)
      .first();
    if (conflict) return c.json({ error: `Slug "${slug}" is already taken` }, 409);
  }

  let passwordHash = existing.password_hash;
  if (body.clear_password) {
    passwordHash = null;
  } else if (typeof body.password === "string" && body.password.trim()) {
    passwordHash = await hashPassword(body.password.trim());
  }

  const title = body.title !== undefined ? (body.title ? body.title.trim().slice(0, 100) : null) : existing.title;
  const expiresAt = body.expires_at !== undefined ? (body.expires_at ? Number(body.expires_at) : null) : existing.expires_at;
  const maxClicks =
    body.max_clicks !== undefined
      ? body.max_clicks && Number(body.max_clicks) > 0
        ? Math.floor(Number(body.max_clicks))
        : null
      : existing.max_clicks;
  const isActive = body.is_active !== undefined ? (body.is_active ? 1 : 0) : existing.is_active;

  await c.env.DB.prepare(
    `UPDATE links
     SET slug = ?, target_url = ?, title = ?, password_hash = ?, expires_at = ?, max_clicks = ?, is_active = ?, updated_at = ?
     WHERE id = ?`
  )
    .bind(slug, targetUrl, title, passwordHash, expiresAt, maxClicks, isActive, Date.now(), id)
    .run();

  const updated = await c.env.DB.prepare("SELECT * FROM links WHERE id = ?").bind(id).first<LinkRow>();
  return c.json({ link: updated ? serializeLink(updated) : null });
});

adminRoutes.delete("/links/:id", async (c) => {
  const id = c.req.param("id");
  await c.env.DB.prepare("DELETE FROM links WHERE id = ?").bind(id).run();
  return c.json({ ok: true });
});

adminRoutes.get("/links/:id/analytics", async (c) => {
  const id = c.req.param("id");
  const link = await c.env.DB.prepare("SELECT * FROM links WHERE id = ?").bind(id).first<LinkRow>();
  if (!link) return c.json({ error: "Link not found" }, 404);

  const cutoff14d = Date.now() - 14 * 24 * 60 * 60 * 1000;
  const { results: events } = await c.env.DB.prepare(
    "SELECT * FROM click_events WHERE link_id = ? AND clicked_at >= ? ORDER BY clicked_at DESC LIMIT 2000"
  )
    .bind(id, cutoff14d)
    .all<ClickEventRow>();

  const list = events || [];

  // Build 14-day timeline
  const dayCounts = new Map<string, number>();
  const now = new Date();
  const days: string[] = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - i));
    const key = d.toISOString().slice(0, 10);
    days.push(key);
    dayCounts.set(key, 0);
  }

  const countries = new Map<string, number>();
  const devices = new Map<string, number>();
  const browsers = new Map<string, number>();
  const referers = new Map<string, number>();

  for (const ev of list) {
    const dayKey = new Date(ev.clicked_at).toISOString().slice(0, 10);
    if (dayCounts.has(dayKey)) dayCounts.set(dayKey, (dayCounts.get(dayKey) || 0) + 1);
    countries.set(ev.country, (countries.get(ev.country) || 0) + 1);
    devices.set(ev.device, (devices.get(ev.device) || 0) + 1);
    browsers.set(ev.browser, (browsers.get(ev.browser) || 0) + 1);
    referers.set(ev.referer, (referers.get(ev.referer) || 0) + 1);
  }

  const topEntries = (m: Map<string, number>) =>
    Array.from(m.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);

  return c.json({
    link: serializeLink(link),
    timeline: days.map((day) => ({ day, clicks: dayCounts.get(day) || 0 })),
    countries: topEntries(countries),
    devices: topEntries(devices),
    browsers: topEntries(browsers),
    referers: topEntries(referers),
    recent_clicks: list.slice(0, 25),
  });
});

adminRoutes.get("/settings", async (c) => {
  const settings = await getSiteSettings(c.env.DB);
  return c.json({ settings });
});

adminRoutes.put("/settings", async (c) => {
  const body = await c.req.json<Partial<SiteSettings>>().catch(() => ({} as Partial<SiteSettings>));
  if (body.root_redirect_url && body.root_redirect_url.trim()) {
    const check = validateTargetUrl(body.root_redirect_url);
    if (!check.ok) return c.json({ error: check.error }, 400);
  }
  await saveSiteSettings(c.env.DB, body);
  const settings = await getSiteSettings(c.env.DB);
  return c.json({ ok: true, settings });
});

adminRoutes.get("/export", async (c) => {
  const [{ results: links }, settings] = await Promise.all([
    c.env.DB.prepare("SELECT * FROM links ORDER BY created_at ASC").all<LinkRow>(),
    getSiteSettings(c.env.DB),
  ]);
  const payload = {
    schema_version: 1,
    exported_at: new Date().toISOString(),
    site: settings,
    links: (links || []).map((l) => ({
      slug: l.slug,
      target_url: l.target_url,
      title: l.title,
      expires_at: l.expires_at,
      max_clicks: l.max_clicks,
      is_active: Boolean(l.is_active),
    })),
  };
  return new Response(JSON.stringify(payload, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="snaplink-backup-${new Date().toISOString().slice(0, 10)}.json"`,
    },
  });
});

adminRoutes.post("/import", async (c) => {
  const body = await c.req
    .json<{ links?: Array<{ slug?: string; target_url?: string; title?: string; expires_at?: number | null; max_clicks?: number | null }> }>()
    .catch(() => null);
  if (!body || !Array.isArray(body.links)) return c.json({ error: "Invalid backup JSON" }, 400);

  const now = Date.now();
  let imported = 0;
  for (const item of body.links.slice(0, 200)) {
    const slug = (item.slug || "").trim();
    const url = (item.target_url || "").trim();
    if (!validateSlug(slug).ok || !validateTargetUrl(url).ok) continue;
    const exists = await c.env.DB.prepare("SELECT id FROM links WHERE LOWER(slug) = LOWER(?)").bind(slug).first();
    if (exists) continue;
    await c.env.DB.prepare(
      `INSERT INTO links (id, slug, target_url, title, expires_at, max_clicks, clicks_count, is_active, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, 0, 1, ?, ?)`
    )
      .bind(
        crypto.randomUUID().slice(0, 12),
        slug,
        url,
        item.title ? item.title.slice(0, 100) : null,
        item.expires_at || null,
        item.max_clicks || null,
        now,
        now
      )
      .run();
    imported++;
  }
  return c.json({ ok: true, imported });
});
