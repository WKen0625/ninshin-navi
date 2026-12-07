"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { ABOUT_ARTICLE, articleOf, contactOf, FOOTER, langOf } from "@/lib/i18n";
import { REQUEST_SERVICE, requestButtonLabel, requestHref } from "@/lib/request-service";

/**
 * 画面下の共通部分。言語に合わせた文言と、<html lang> と書体（globals.css の [data-lang]）の切り替え。
 * 言語は URL から決める（ブラウザの言語では決めない）。外国語では、「このサイトについて」「コンタクト」「相談」はその言語のページへ送り、
 * 日本語だけのページ（区の一覧・記録と同意・規約）には、文言の中で「（日本語）」と書いてある（lib/i18n.ts FOOTER）
 */
export function SiteFooter() {
  const path = usePathname();
  const lang = langOf(path, useSearchParams().get("lang"));
  const t = FOOTER[lang];

  // 言語ごとの書体と、読み上げ・ハイフネーションのために <html lang> を合わせる
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dataset.lang = lang;
  }, [lang]);

  return (
    <footer className="mx-auto max-w-2xl space-y-1 px-4 pb-32 pt-6 text-base text-slate-600" lang={lang}>
      {/* 設計原則10: 医療的判断を返さない。全画面に添える。 */}
      <p className="notice notice-muted">{t.disclaimer}</p>
      <nav aria-label={t.about} className="flex flex-wrap gap-x-4">
        <Link href="/tokyo" className="link">{t.wards}</Link>
        {lang === "ja" ? <Link href="/junbi" className="link">出産準備リスト</Link> : null}
        <Link href={lang === "ja" ? "/about" : articleOf(ABOUT_ARTICLE, lang)} className="link">{t.about}</Link>
        <Link href={contactOf(lang)} className="link">{t.contact}</Link>
        {REQUEST_SERVICE.enabled ? <Link href={requestHref(null, null, lang)} className="link">{requestButtonLabel(lang)}</Link> : null}
        <Link href="/privacy" className="link">{t.privacy}</Link>
        <Link href="/terms" className="link">{t.terms}{t.draft}</Link>
        <Link href="/policy" className="link">{t.policy}{t.draft}</Link>
      </nav>
    </footer>
  );
}
