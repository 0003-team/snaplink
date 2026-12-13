import { useState, type FormEvent } from "react";
import { Lock } from "lucide-react";
import { api } from "../lib/api";
import type { TKey } from "../i18n";

interface UnlockPageProps {
  slug: string;
  t: (k: TKey) => string;
}

export function UnlockPage({ slug, t }: UnlockPageProps) {
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await api.unlockLink(slug, password);
      window.location.href = res.target_url;
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Incorrect password");
      setSubmitting(false);
    }
  };

  return (
    <main className="max-w-md mx-auto px-4 py-20">
      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-7 space-y-5">
        <div className="space-y-2">
          <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-500 flex items-center justify-center">
            <Lock className="w-5 h-5" />
          </div>
          <h1 className="text-lg font-semibold text-zinc-950 dark:text-zinc-50">{t("unlockTitle")}</h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">{t("unlockSubtitle")}</p>
          <p dir="ltr" className="text-xs font-mono text-zinc-400">
            /{slug}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs">{error}</div>
          )}
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={t("linkPasswordPlaceholder")}
            className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-3 py-2 text-sm text-zinc-950 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500"
          />
          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-lg bg-zinc-950 dark:bg-zinc-100 text-white dark:text-zinc-950 text-xs font-semibold hover:opacity-90 disabled:opacity-50 cursor-pointer"
          >
            {submitting ? "..." : t("unlockBtn")}
          </button>
        </form>
      </div>
    </main>
  );
}
