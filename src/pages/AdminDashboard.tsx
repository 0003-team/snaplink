import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import {
  Activity,
  BarChart3,
  Copy,
  Download,
  ExternalLink,
  Link2,
  Lock,
  LogOut,
  MousePointerClick,
  Pause,
  Pencil,
  Play,
  Plus,
  QrCode,
  Search,
  Trash2,
  Upload,
} from "lucide-react";
import { api, type LinksResponse, type ShortLinkItem, type SiteSettings } from "../lib/api";
import type { TKey } from "../i18n";
import { LinkModal } from "../components/LinkModal";
import { QrModal } from "../components/QrModal";
import { AnalyticsModal } from "../components/AnalyticsModal";

interface AdminDashboardProps {
  onLogout: () => void;
  onSiteChanged: () => void;
  t: (k: TKey) => string;
}

export function AdminDashboard({ onLogout, onSiteChanged, t }: AdminDashboardProps) {
  const [tab, setTab] = useState<"links" | "settings">("links");
  const [data, setData] = useState<LinksResponse | null>(null);
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [modalLink, setModalLink] = useState<ShortLinkItem | null | undefined>(undefined);
  const [qrSlug, setQrSlug] = useState<string | null>(null);
  const [analyticsLinkId, setAnalyticsLinkId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: "ok" | "err"; msg: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const showToast = (type: "ok" | "err", msg: string) => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 2600);
  };

  const loadAll = async () => {
    setLoading(true);
    try {
      const [linksRes, settingsRes] = await Promise.all([api.getLinks(), api.getSettings()]);
      setData(linksRes);
      setSettings(settingsRes.settings);
    } catch (err: unknown) {
      showToast("err", err instanceof Error ? err.message : "Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleSaveLink = async (payload: Record<string, unknown>) => {
    if (modalLink) await api.updateLink(modalLink.id, payload);
    else await api.createLink(payload);
    await loadAll();
  };

  const handleToggleActive = async (link: ShortLinkItem) => {
    await api.updateLink(link.id, { is_active: !link.is_active });
    await loadAll();
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm(t("confirmDelete"))) return;
    await api.deleteLink(id);
    await loadAll();
  };

  const handleCopy = async (slug: string) => {
    const full = `${window.location.origin}/${slug}`;
    await navigator.clipboard.writeText(full);
    showToast("ok", `${t("copied")}: ${full}`);
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    try {
      const res = await api.saveSettings(settings);
      setSettings(res.settings);
      onSiteChanged();
      showToast("ok", t("settingsSaved"));
    } catch (err: unknown) {
      showToast("err", err instanceof Error ? err.message : "Failed to save settings");
    }
  };

  const handleImport = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      const res = await api.importBackup(parsed);
      await loadAll();
      showToast("ok", `${t("importSuccess")} (${res.imported})`);
    } catch (err: unknown) {
      showToast("err", err instanceof Error ? err.message : "Invalid JSON file");
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleLogout = async () => {
    await api.authLogout();
    onLogout();
  };

  const q = search.trim().toLowerCase();
  const filtered = (data?.links || []).filter(
    (l) =>
      !q ||
      l.slug.toLowerCase().includes(q) ||
      l.target_url.toLowerCase().includes(q) ||
      (l.title || "").toLowerCase().includes(q)
  );

  const inputCls =
    "w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-3 py-2 text-sm text-zinc-950 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 transition";

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {toast && (
        <div
          className={`fixed bottom-5 end-5 z-50 px-4 py-2.5 rounded-xl border text-xs font-medium shadow-xl max-w-md truncate ${
            toast.type === "ok"
              ? "bg-emerald-950/95 border-emerald-500/40 text-emerald-200"
              : "bg-rose-950/95 border-rose-500/40 text-rose-200"
          }`}
        >
          {toast.msg}
        </div>
      )}

      {/* Top Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
          {(["links", "settings"] as const).map((k) => (
            <button
              key={k}
              onClick={() => setTab(k)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                tab === k
                  ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 shadow-xs"
                  : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200"
              }`}
            >
              {k === "links" ? t("linksTab") : t("settingsTab")}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {tab === "links" && (
            <button
              onClick={() => setModalLink(null)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-zinc-950 dark:bg-zinc-100 text-white dark:text-zinc-950 text-xs font-semibold hover:opacity-90 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              {t("newLink")}
            </button>
          )}
          <button
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 text-zinc-500 hover:text-rose-500 hover:border-rose-500/30 text-xs font-medium transition cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{t("signOut")}</span>
          </button>
        </div>
      </div>

      {tab === "links" && (
        <>
          {/* 4-Card KPI Strip */}
          {data && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {[
                { label: t("totalLinks"), value: data.summary.total_links, icon: Link2, color: "text-emerald-500" },
                { label: t("activeLinks"), value: data.summary.active_links, icon: Activity, color: "text-sky-500" },
                { label: t("totalClicks"), value: data.summary.total_clicks, icon: MousePointerClick, color: "text-amber-500" },
                { label: t("clicks24h"), value: data.summary.clicks_24h, icon: BarChart3, color: "text-rose-500" },
              ].map((kpi) => (
                <div
                  key={kpi.label}
                  className="rounded-2xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#111114] p-4"
                >
                  <div className="flex items-center justify-between text-xs text-zinc-500">
                    <span>{kpi.label}</span>
                    <kpi.icon className={`w-3.5 h-3.5 ${kpi.color}`} />
                  </div>
                  <div className="mt-2 text-2xl font-mono font-bold text-zinc-950 dark:text-zinc-50">{kpi.value}</div>
                </div>
              ))}
            </div>
          )}

          {/* Search Bar */}
          <div className="relative max-w-sm">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("searchPlaceholder")}
              className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] ps-8 pe-3 py-2 text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
            />
          </div>

          {/* Links List */}
          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] overflow-hidden">
            {loading ? (
              <div className="p-8 text-center text-xs text-zinc-500">Loading...</div>
            ) : filtered.length === 0 ? (
              <div className="p-10 text-center space-y-3">
                <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">{t("noLinksYet")}</p>
                <button
                  onClick={() => setModalLink(null)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-zinc-950 dark:bg-zinc-100 text-white dark:text-zinc-950 text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {t("newLink")}
                </button>
              </div>
            ) : (
              <div className="divide-y divide-zinc-200/80 dark:divide-zinc-800/80">
                {filtered.map((link) => {
                  const isExpired = Boolean(link.expires_at && Date.now() > link.expires_at);
                  return (
                    <div
                      key={link.id}
                      className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-zinc-50/70 dark:hover:bg-zinc-900/40 transition-colors"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                              !link.is_active
                                ? "bg-zinc-200 dark:bg-zinc-800 text-zinc-500"
                                : isExpired
                                  ? "bg-rose-500/15 text-rose-500"
                                  : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                            }`}
                          >
                            {!link.is_active ? t("paused") : isExpired ? t("expired") : t("active")}
                          </span>
                          <a
                            href={`/${link.slug}`}
                            target="_blank"
                            rel="noreferrer"
                            dir="ltr"
                            className="font-mono font-semibold text-sm text-zinc-950 dark:text-zinc-50 hover:text-emerald-500 inline-flex items-center gap-1"
                          >
                            /{link.slug}
                            <ExternalLink className="w-3 h-3 opacity-60" />
                          </a>
                          {link.title && <span className="text-xs text-zinc-500">· {link.title}</span>}
                          {link.has_password && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-medium px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-600 dark:text-amber-400">
                              <Lock className="w-2.5 h-2.5" />
                              {t("protectedBadge")}
                            </span>
                          )}
                        </div>
                        <div dir="ltr" className="text-xs font-mono text-zinc-500 truncate">
                          {link.target_url}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          onClick={() => setAnalyticsLinkId(link.id)}
                          className="h-8 px-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs font-mono text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <BarChart3 className="w-3.5 h-3.5 text-emerald-500" />
                          <span>
                            {link.clicks_count}
                            {link.max_clicks ? `/${link.max_clicks}` : ""}
                          </span>
                        </button>
                        <button
                          onClick={() => handleCopy(link.slug)}
                          title={t("copyLink")}
                          className="p-2 rounded-lg border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setQrSlug(link.slug)}
                          title={t("qrCode")}
                          className="p-2 rounded-lg border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                        >
                          <QrCode className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleToggleActive(link)}
                          className="p-2 rounded-lg border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                        >
                          {link.is_active ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          onClick={() => setModalLink(link)}
                          className="p-2 rounded-lg border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(link.id)}
                          className="p-2 rounded-lg border border-zinc-200 dark:border-zinc-800 text-zinc-500 hover:text-rose-500 hover:border-rose-500/30 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}

      {tab === "settings" && settings && (
        <div className="space-y-6">
          <form
            onSubmit={handleSaveSettings}
            className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-6 space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                  {t("siteNameLabel")}
                </label>
                <input
                  type="text"
                  value={settings.site_name}
                  onChange={(e) => setSettings({ ...settings, site_name: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                  {t("defaultLangLabel")}
                </label>
                <select
                  value={settings.default_lang}
                  onChange={(e) => setSettings({ ...settings, default_lang: e.target.value as "en" | "fa" })}
                  className={inputCls}
                >
                  <option value="en">English (LTR)</option>
                  <option value="fa">فارسی (RTL)</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                {t("rootRedirectLabel")}
              </label>
              <input
                type="url"
                dir="ltr"
                value={settings.root_redirect_url}
                onChange={(e) => setSettings({ ...settings, root_redirect_url: e.target.value })}
                placeholder="https://ali0003.ir"
                className={`${inputCls} font-mono`}
              />
              <p className="text-[11px] text-zinc-500 mt-1">{t("rootRedirectHint")}</p>
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-zinc-950 dark:bg-zinc-100 text-white dark:text-zinc-950 text-xs font-semibold hover:opacity-90 cursor-pointer"
              >
                {t("save")}
              </button>
            </div>
          </form>

          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">{t("backupSection")}</h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">{t("backupHint")}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <a
                href="/api/admin/export"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                <Download className="w-3.5 h-3.5" />
                {t("exportJson")}
              </a>
              <input ref={fileInputRef} type="file" accept="application/json" onChange={handleImport} className="hidden" />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-zinc-950 dark:bg-zinc-100 text-white dark:text-zinc-950 text-xs font-semibold hover:opacity-90 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                {t("importJson")}
              </button>
            </div>
          </div>
        </div>
      )}

      {modalLink !== undefined && (
        <LinkModal initial={modalLink} onSave={handleSaveLink} onClose={() => setModalLink(undefined)} t={t} />
      )}
      {qrSlug && <QrModal slug={qrSlug} onClose={() => setQrSlug(null)} t={t} />}
      {analyticsLinkId && <AnalyticsModal linkId={analyticsLinkId} onClose={() => setAnalyticsLinkId(null)} t={t} />}
    </main>
  );
}
