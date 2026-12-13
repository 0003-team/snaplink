import { useCallback, useEffect, useState } from "react";
import { AlertCircle } from "lucide-react";
import { api } from "./lib/api";
import { translations, type Lang, type TKey } from "./i18n";
import { Header } from "./components/Header";
import { HomePage } from "./pages/HomePage";
import { UnlockPage } from "./pages/UnlockPage";
import { AdminLogin } from "./pages/AdminLogin";
import { AdminDashboard } from "./pages/AdminDashboard";

export function App() {
  const [pathname, setPathname] = useState(() => window.location.pathname);
  const [lang, setLang] = useState<Lang>(() => (localStorage.getItem("sl_lang") === "fa" ? "fa" : "en"));
  const [dark, setDark] = useState<boolean>(() => localStorage.getItem("sl_theme") !== "light");
  const [siteName, setSiteName] = useState("SnapLink");
  const [authState, setAuthState] = useState<{ initialized: boolean; authenticated: boolean } | null>(null);

  const t = useCallback((k: TKey) => translations[lang][k], [lang]);

  useEffect(() => {
    document.documentElement.dir = lang === "fa" ? "rtl" : "ltr";
    document.documentElement.lang = lang;
    localStorage.setItem("sl_lang", lang);
  }, [lang]);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem("sl_theme", dark ? "dark" : "light");
  }, [dark]);

  const fetchSite = useCallback(async () => {
    try {
      const res = await api.getSite();
      setSiteName(res.site_name || "SnapLink");
      document.title = `${res.site_name || "SnapLink"} — URL Shortener`;
    } catch {}
  }, []);

  const fetchAuth = useCallback(async () => {
    try {
      const res = await api.authStatus();
      setAuthState(res);
    } catch {
      setAuthState({ initialized: true, authenticated: false });
    }
  }, []);

  useEffect(() => {
    fetchSite();
  }, [fetchSite]);

  useEffect(() => {
    if (pathname.startsWith("/admin")) fetchAuth();
  }, [pathname, fetchAuth]);

  const navigate = (nextPath: string) => {
    setPathname(nextPath);
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, "", nextPath);
    }
  };

  useEffect(() => {
    const onPop = () => setPathname(window.location.pathname);
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const isAdmin = pathname.startsWith("/admin");
  const unlockMatch = pathname.match(/^\/unlock\/([^/]+)/);

  return (
    <div className="min-h-screen flex flex-col">
      <Header
        siteName={siteName}
        onGoHome={() => navigate("/")}
        onGoAdmin={() => navigate("/admin")}
        isAdmin={isAdmin}
        lang={lang}
        onToggleLang={() => setLang((p) => (p === "en" ? "fa" : "en"))}
        dark={dark}
        onToggleDark={() => setDark((p) => !p)}
        t={t}
      />

      <div className="flex-1">
        {isAdmin ? (
          !authState ? (
            <div className="py-20 text-center text-xs text-zinc-500">Loading...</div>
          ) : !authState.authenticated ? (
            <AdminLogin initialized={authState.initialized} onSuccess={fetchAuth} t={t} />
          ) : (
            <AdminDashboard
              onLogout={() => setAuthState({ initialized: true, authenticated: false })}
              onSiteChanged={fetchSite}
              t={t}
            />
          )
        ) : unlockMatch ? (
          <UnlockPage slug={decodeURIComponent(unlockMatch[1])} t={t} />
        ) : pathname === "/expired" || pathname === "/not-found" ? (
          <main className="max-w-md mx-auto px-4 py-24 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/15 text-rose-500 mx-auto flex items-center justify-center">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-semibold text-zinc-950 dark:text-zinc-50">
              {pathname === "/expired" ? t("expiredTitle") : t("notFoundTitle")}
            </h1>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {pathname === "/expired" ? t("expiredDesc") : t("notFoundDesc")}
            </p>
            <button
              onClick={() => navigate("/")}
              className="px-4 py-2 rounded-lg bg-zinc-950 dark:bg-zinc-100 text-white dark:text-zinc-950 text-xs font-semibold cursor-pointer"
            >
              {t("backHome")}
            </button>
          </main>
        ) : (
          <HomePage onGoAdmin={() => navigate("/admin")} t={t} />
        )}
      </div>

      <footer className="border-t border-zinc-200/70 dark:border-zinc-800/70 py-6 mt-12">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 text-center text-xs text-zinc-400 dark:text-zinc-500">
          {t("poweredBy")}
        </div>
      </footer>
    </div>
  );
}
