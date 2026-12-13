import { ArrowRight, BarChart3, Lock, Zap } from "lucide-react";
import type { TKey } from "../i18n";

interface HomePageProps {
  onGoAdmin: () => void;
  t: (k: TKey) => string;
}

export function HomePage({ onGoAdmin, t }: HomePageProps) {
  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-16 sm:py-24 space-y-16">
      <section className="max-w-2xl space-y-5">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-mono text-zinc-600 dark:text-zinc-400">
          <span className="w-2 h-2 rounded-full bg-emerald-500" />
          <span>Cloudflare Workers + D1</span>
        </div>
        <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50 leading-tight">
          {t("homeTitle")}
        </h1>
        <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400 leading-relaxed">
          {t("homeSubtitle")}
        </p>
        <div className="pt-2">
          <button
            onClick={onGoAdmin}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-zinc-950 dark:bg-zinc-100 text-white dark:text-zinc-950 text-xs font-semibold hover:opacity-90 transition cursor-pointer"
          >
            <span>{t("openDashboard")}</span>
            <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
          </button>
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          { icon: Zap, title: t("featureSpeed"), desc: t("featureSpeedDesc"), color: "text-emerald-500" },
          { icon: BarChart3, title: t("featureAnalytics"), desc: t("featureAnalyticsDesc"), color: "text-sky-500" },
          { icon: Lock, title: t("featureControl"), desc: t("featureControlDesc"), color: "text-amber-500" },
        ].map((item) => (
          <div
            key={item.title}
            className="rounded-2xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#111114] p-6 space-y-3"
          >
            <div className="w-9 h-9 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex items-center justify-center">
              <item.icon className={`w-4 h-4 ${item.color}`} />
            </div>
            <h2 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">{item.title}</h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">{item.desc}</p>
          </div>
        ))}
      </section>
    </main>
  );
}
