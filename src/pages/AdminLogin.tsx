import { useState, type FormEvent } from "react";
import { Lock, ShieldCheck } from "lucide-react";
import { api } from "../lib/api";
import type { TKey } from "../i18n";

interface AdminLoginProps {
  initialized: boolean;
  onSuccess: () => void;
  t: (k: TKey) => string;
}

export function AdminLogin({ initialized, onSuccess, t }: AdminLoginProps) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!initialized && password !== confirm) {
      setError(t("passwordMismatch"));
      return;
    }
    setSubmitting(true);
    try {
      if (initialized) await api.authLogin(password);
      else await api.authSetup(password);
      onSuccess();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="max-w-md mx-auto px-4 py-16 sm:py-24">
      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-7 space-y-6">
        <div className="space-y-2">
          <div className="w-10 h-10 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex items-center justify-center text-zinc-900 dark:text-zinc-100">
            {initialized ? <Lock className="w-4 h-4" /> : <ShieldCheck className="w-5 h-5 text-emerald-500" />}
          </div>
          <h1 className="text-lg font-semibold text-zinc-950 dark:text-zinc-50">
            {initialized ? t("loginTitle") : t("setupTitle")}
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
            {initialized ? t("loginSubtitle") : t("setupSubtitle")}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs">{error}</div>
          )}

          <div>
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
              {t("passwordLabel")}
            </label>
            <input
              type="password"
              required
              minLength={initialized ? 1 : 8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={initialized ? "••••••••" : t("passwordMinHint")}
              className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-3 py-2 text-sm text-zinc-950 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500"
            />
          </div>

          {!initialized && (
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                {t("confirmPasswordLabel")}
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-3 py-2 text-sm text-zinc-950 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-lg text-xs font-semibold bg-zinc-950 dark:bg-zinc-100 text-white dark:text-zinc-950 hover:opacity-90 disabled:opacity-50 transition cursor-pointer"
          >
            {submitting ? "..." : initialized ? t("signInBtn") : t("createAdminBtn")}
          </button>
        </form>
      </div>
    </main>
  );
}
