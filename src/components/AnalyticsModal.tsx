import { useEffect, useState } from "react";
import { Globe, Monitor, Share2, Smartphone, X } from "lucide-react";
import { api, type LinkAnalyticsResponse } from "../lib/api";
import type { TKey } from "../i18n";

interface AnalyticsModalProps {
  linkId: string;
  onClose: () => void;
  t: (k: TKey) => string;
}

export function AnalyticsModal({ linkId, onClose, t }: AnalyticsModalProps) {
  const [data, setData] = useState<LinkAnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [hovered, setHovered] = useState<{ day: string; clicks: number } | null>(null);

  useEffect(() => {
    setLoading(true);
    api
      .getAnalytics(linkId)
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [linkId]);

  const maxDayClicks = data ? Math.max(1, ...data.timeline.map((d) => d.clicks)) : 1;

  const renderBreakdown = (title: string, icon: React.ReactNode, items: Array<{ name: string; count: number }>) => {
    const total = items.reduce((s, i) => s + i.count, 0) || 1;
    return (
      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 p-4 space-y-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-zinc-700 dark:text-zinc-300">
          {icon}
          <span>{title}</span>
        </div>
        {items.length === 0 ? (
          <div className="text-xs text-zinc-500">{t("noClicksYet")}</div>
        ) : (
          <div className="space-y-2">
            {items.map((item) => {
              const pct = Math.round((item.count / total) * 100);
              return (
                <div key={item.name} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span dir="ltr" className="font-mono text-zinc-700 dark:text-zinc-300 truncate max-w-[70%]">
                      {item.name}
                    </span>
                    <span className="font-mono text-zinc-500">
                      {item.count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                    <div className="h-full rounded-full bg-emerald-500" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4 overflow-y-auto" onClick={onClose}>
      <div
        className="w-full max-w-3xl rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] shadow-2xl my-8 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h3 className="text-base font-semibold text-zinc-950 dark:text-zinc-50">
              {data ? `/${data.link.slug}` : t("analyticsTitle")}
            </h3>
            {data && (
              <p dir="ltr" className="text-xs font-mono text-zinc-500 truncate mt-0.5">
                {data.link.target_url} · {data.link.clicks_count} {t("clicks")}
              </p>
            )}
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-6 max-h-[78vh] overflow-y-auto">
          {loading ? (
            <div className="py-12 text-center text-xs text-zinc-500">Loading analytics...</div>
          ) : data ? (
            <>
              {/* 14-Day Clicks Bar Chart */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">{t("clicksTimeline")}</h4>
                  {hovered && (
                    <span dir="ltr" className="text-xs font-mono text-emerald-500">
                      {hovered.day}: {hovered.clicks} {t("clicks")}
                    </span>
                  )}
                </div>
                <div
                  dir="ltr"
                  className="h-36 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 p-4 flex items-end gap-2"
                  onMouseLeave={() => setHovered(null)}
                >
                  {data.timeline.map((item) => {
                    const heightPct = item.clicks === 0 ? 4 : Math.max(10, Math.round((item.clicks / maxDayClicks) * 100));
                    return (
                      <div
                        key={item.day}
                        onMouseEnter={() => setHovered(item)}
                        className="flex-1 h-full flex flex-col justify-end items-center gap-1 cursor-crosshair group"
                      >
                        <div
                          className={`w-full rounded-t-md transition-colors ${
                            item.clicks > 0
                              ? "bg-emerald-500 group-hover:bg-emerald-400"
                              : "bg-zinc-200 dark:bg-zinc-800"
                          }`}
                          style={{ height: `${heightPct}%` }}
                        />
                        <span className="text-[9px] font-mono text-zinc-400 hidden sm:block">{item.day.slice(8)}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 4 Breakdown Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {renderBreakdown(t("countries"), <Globe className="w-3.5 h-3.5 text-emerald-500" />, data.countries)}
                {renderBreakdown(t("devices"), <Smartphone className="w-3.5 h-3.5 text-sky-500" />, data.devices)}
                {renderBreakdown(t("browsers"), <Monitor className="w-3.5 h-3.5 text-amber-500" />, data.browsers)}
                {renderBreakdown(t("referers"), <Share2 className="w-3.5 h-3.5 text-rose-500" />, data.referers)}
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
