export interface ShortLinkItem {
  id: string;
  slug: string;
  target_url: string;
  title: string | null;
  has_password: boolean;
  expires_at: number | null;
  max_clicks: number | null;
  clicks_count: number;
  is_active: boolean;
  created_at: number;
  updated_at: number;
}

export interface LinksResponse {
  links: ShortLinkItem[];
  summary: {
    total_links: number;
    active_links: number;
    total_clicks: number;
    clicks_24h: number;
  };
}

export interface LinkAnalyticsResponse {
  link: ShortLinkItem;
  timeline: Array<{ day: string; clicks: number }>;
  countries: Array<{ name: string; count: number }>;
  devices: Array<{ name: string; count: number }>;
  browsers: Array<{ name: string; count: number }>;
  referers: Array<{ name: string; count: number }>;
  recent_clicks: Array<{
    id: number;
    country: string;
    device: string;
    browser: string;
    referer: string;
    clicked_at: number;
  }>;
}

export interface SiteSettings {
  site_name: string;
  root_redirect_url: string;
  default_lang: "en" | "fa";
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers || {}) },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  getSite: () => requestJson<{ site_name: string; default_lang: "en" | "fa" }>("/api/site"),
  unlockLink: (slug: string, password: string) =>
    requestJson<{ ok: boolean; target_url: string }>(`/api/unlock/${encodeURIComponent(slug)}`, {
      method: "POST",
      body: JSON.stringify({ password }),
    }),
  authStatus: () => requestJson<{ initialized: boolean; authenticated: boolean }>("/api/auth/status"),
  authSetup: (password: string) =>
    requestJson<{ ok: boolean }>("/api/auth/setup", { method: "POST", body: JSON.stringify({ password }) }),
  authLogin: (password: string) =>
    requestJson<{ ok: boolean }>("/api/auth/login", { method: "POST", body: JSON.stringify({ password }) }),
  authLogout: () => requestJson<{ ok: boolean }>("/api/auth/logout", { method: "POST" }),

  getLinks: () => requestJson<LinksResponse>("/api/admin/links"),
  createLink: (payload: Record<string, unknown>) =>
    requestJson<{ link: ShortLinkItem }>("/api/admin/links", { method: "POST", body: JSON.stringify(payload) }),
  updateLink: (id: string, payload: Record<string, unknown>) =>
    requestJson<{ link: ShortLinkItem }>(`/api/admin/links/${id}`, { method: "PUT", body: JSON.stringify(payload) }),
  deleteLink: (id: string) => requestJson<{ ok: boolean }>(`/api/admin/links/${id}`, { method: "DELETE" }),
  getAnalytics: (id: string) => requestJson<LinkAnalyticsResponse>(`/api/admin/links/${id}/analytics`),

  getSettings: () => requestJson<{ settings: SiteSettings }>("/api/admin/settings"),
  saveSettings: (payload: Partial<SiteSettings>) =>
    requestJson<{ ok: boolean; settings: SiteSettings }>("/api/admin/settings", {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  importBackup: (payload: unknown) =>
    requestJson<{ ok: boolean; imported: number }>("/api/admin/import", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
};
