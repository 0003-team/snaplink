import type { Env, SiteSettings } from "../types";
import { generateRandomSecret } from "./auth";

const DEFAULT_SETTINGS: SiteSettings = {
  site_name: "SnapLink",
  root_redirect_url: "",
  default_lang: "en",
};

export async function getSiteSettings(db: D1Database): Promise<SiteSettings> {
  const { results } = await db.prepare("SELECT key, value FROM settings").all<{ key: string; value: string }>();
  const map = new Map<string, string>();
  for (const row of results || []) map.set(row.key, row.value);
  return {
    site_name: map.get("site_name") || DEFAULT_SETTINGS.site_name,
    root_redirect_url: map.get("root_redirect_url") || "",
    default_lang: map.get("default_lang") === "fa" ? "fa" : "en",
  };
}

export async function saveSiteSettings(db: D1Database, updates: Partial<SiteSettings>): Promise<void> {
  const entries: Array<[string, string]> = [];
  if (typeof updates.site_name === "string") entries.push(["site_name", updates.site_name.trim().slice(0, 64) || "SnapLink"]);
  if (typeof updates.root_redirect_url === "string") entries.push(["root_redirect_url", updates.root_redirect_url.trim().slice(0, 300)]);
  if (updates.default_lang === "en" || updates.default_lang === "fa") entries.push(["default_lang", updates.default_lang]);
  if (entries.length === 0) return;

  await db.batch(
    entries.map(([k, v]) => db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)").bind(k, v))
  );
}

export async function getOrCreateSessionSecret(env: Env): Promise<string> {
  if (env.SESSION_SECRET && env.SESSION_SECRET.length >= 16) return env.SESSION_SECRET;
  const row = await env.DB.prepare("SELECT value FROM settings WHERE key = 'session_secret'").first<{ value: string }>();
  if (row?.value) return row.value;
  const fresh = generateRandomSecret();
  await env.DB.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('session_secret', ?)").bind(fresh).run();
  return fresh;
}
