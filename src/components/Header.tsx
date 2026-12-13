import { Languages, Link2, Moon, Settings2, Sun } from "lucide-react";
import type { Lang, TKey } from "../i18n";

interface HeaderProps {
  siteName: string;
  onGoHome: () => void;
  onGoAdmin: () => void;
  isAdmin: boolean;
  lang: Lang;
  onToggleLang: () => void;
  dark: boolean;
  onToggleDark: () => void;
  t: (k: TKey) => string;
}

export function Header({
  siteName,
  onGoHome,
  onGoAdmin,
  isAdmin,
  lang,
  onToggleLang,
  dark,
  onToggleDark,
  t,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-zinc-200/80 dark:border-zinc-800/80 bg-white/85 dark:bg-[#09090B]/85 backdrop-blur-md">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
        <button onClick={onGoHome} className="flex items-center gap-2.5 group cursor-pointer focus:outline-none">
          <span className="w-8 h-8 rounded-lg bg-zinc-950 dark:bg-zinc-100 text-white dark:text-zinc-950 flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform">
            <Link2 className="w-4 h-4 stroke-[2.4]" />
          </span>
          <span className="font-semibold text-[15px] tracking-tight text-zinc-950 dark:text-zinc-50">{siteName}</span>
        </button>

        <nav className="flex items-center gap-1.5">
          <button
            onClick={onGoAdmin}
            className={`h-8 px-3 rounded-lg border text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
              isAdmin
                ? "border-zinc-300 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50"
                : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            }`}
          >
            <Settings2 className="w-3.5 h-3.5" />
            <span>{t("adminPanel")}</span>
          </button>

          <button
            onClick={onToggleLang}
            className="h-8 px-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Languages className="w-3.5 h-3.5" />
            <span>{lang === "en" ? "فا" : "EN"}</span>
          </button>

          <button
            onClick={onToggleDark}
            aria-label="Toggle theme"
            className="h-8 w-8 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center justify-center transition-colors cursor-pointer"
          >
            {dark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          </button>
        </nav>
      </div>
    </header>
  );
}
