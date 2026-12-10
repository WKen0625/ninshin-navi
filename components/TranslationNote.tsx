"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { TRANSLATION_NOTE, type Lang } from "@/lib/i18n";
import { stripLang } from "@/lib/lang-href";

/**
 * 「AIによる翻訳です」の注記（外国語のすべてのページの上）。このページの日本語の版へのリンクを添える。
 * 日本語の版へのリンクは、ページを読み込み直す（<a>。言語ボタンと同じ理由。components/SiteHeader.tsx）
 */
export function TranslationNote({ lang }: { lang: Exclude<Lang, "ja"> }) {
  const path = usePathname() ?? "/";
  const params = useSearchParams();
  const q = new URLSearchParams(params?.toString() ?? "");
  q.delete("lang");
  const ja = `${stripLang(path)}${q.toString() ? `?${q.toString()}` : ""}`;
  const t = TRANSLATION_NOTE[lang];
  return (
    <p data-translation-note="" className="mb-5 rounded-2xl bg-slate-100 px-4 py-2.5 text-sm text-slate-600" lang={lang}>
      {t.text}{" "}
      <a href={ja} hrefLang="ja" className="link-inline whitespace-nowrap">{t.link}</a>
    </p>
  );
}
