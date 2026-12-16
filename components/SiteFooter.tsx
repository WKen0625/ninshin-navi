"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { FOOTER, langOf } from "@/lib/i18n";
import { localizeHref } from "@/lib/lang-href";
import { REQUEST_SERVICE, requestButtonLabel, requestHref } from "@/lib/request-service";

/**
 * 画面下の共通部分。言語に合わせた文言と、<html lang> と書体（globals.css の [data-lang]）の切り替え。
 * 言語は URL から決める（ブラウザの言語では決めない）。リンクは、その言語の版へ（2026-12-10 から、すべてのページが5言語にある）
 */
export function SiteFooter() {
  const path = usePathname();
  const lang = langOf(path, useSearchParams().get("lang"));
  const t = FOOTER[lang];
  const to = (href: string) => localizeHref(href, lang);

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
        <Link href={to("/tokyo")} className="link">{t.wards}</Link>
        <Link href={to("/yokohama")} className="link">{t.yokohama}</Link>
        <Link href={to("/junbi")} className="link">{t.junbi}</Link>
        <Link href={to("/about")} className="link">{t.about}</Link>
        <Link href={to("/contact")} className="link">{t.contact}</Link>
        {/* 企業・団体向けの案内は日本語だけなので、日本語の画面にだけ出す */}
        {lang === "ja" ? <Link href="/for-companies" className="link">企業・団体の方へ</Link> : null}
        {REQUEST_SERVICE.enabled ? <Link href={requestHref(null, null, lang)} className="link">{requestButtonLabel(lang)}</Link> : null}
        <Link href={to("/privacy")} className="link">{t.privacy}</Link>
        <Link href={to("/terms")} className="link">{t.terms}</Link>
        <Link href={to("/policy")} className="link">{t.policy}</Link>
      </nav>
    </footer>
  );
}
