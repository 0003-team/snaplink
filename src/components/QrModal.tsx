import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Download, X } from "lucide-react";
import type { TKey } from "../i18n";

interface QrModalProps {
  slug: string;
  onClose: () => void;
  t: (k: TKey) => string;
}

export function QrModal({ slug, onClose, t }: QrModalProps) {
  const shortUrl = `${window.location.origin}/${slug}`;
  const [svgMarkup, setSvgMarkup] = useState("");
  const [pngUrl, setPngUrl] = useState("");

  useEffect(() => {
    QRCode.toString(shortUrl, { type: "svg", margin: 2, width: 240, color: { dark: "#09090B", light: "#FFFFFF" } })
      .then(setSvgMarkup)
      .catch(() => {});
    QRCode.toDataURL(shortUrl, { margin: 2, width: 512, color: { dark: "#09090B", light: "#FFFFFF" } })
      .then(setPngUrl)
      .catch(() => {});
  }, [shortUrl]);

  const downloadSvg = () => {
    const blob = new Blob([svgMarkup], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `qr-${slug}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4" onClick={onClose}>
      <div
        className="w-full max-w-sm rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-6 shadow-2xl space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h3 className="text-base font-semibold text-zinc-950 dark:text-zinc-50">{t("qrTitle")}</h3>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-col items-center gap-3">
          <div
            className="p-3 rounded-2xl bg-white border border-zinc-200 shadow-xs"
            dangerouslySetInnerHTML={{ __html: svgMarkup }}
          />
          <div dir="ltr" className="text-xs font-mono text-zinc-500 break-all text-center">
            {shortUrl}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            onClick={downloadSvg}
            disabled={!svgMarkup}
            className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            {t("downloadSvg")}
          </button>
          <a
            href={pngUrl}
            download={`qr-${slug}.png`}
            className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-zinc-950 dark:bg-zinc-100 text-white dark:text-zinc-950 text-xs font-semibold hover:opacity-90"
          >
            <Download className="w-3.5 h-3.5" />
            {t("downloadPng")}
          </a>
        </div>
      </div>
    </div>
  );
}
