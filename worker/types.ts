export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  SESSION_SECRET?: string;
}

export interface LinkRow {
  id: string;
  slug: string;
  target_url: string;
  title: string | null;
  password_hash: string | null;
  expires_at: number | null;
  max_clicks: number | null;
  clicks_count: number;
  is_active: number;
  created_at: number;
  updated_at: number;
}

export interface ClickEventRow {
  id: number;
  link_id: string;
  country: string;
  device: string;
  browser: string;
  referer: string;
  clicked_at: number;
}

export interface SiteSettings {
  site_name: string;
  root_redirect_url: string;
  default_lang: "en" | "fa";
}
