"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { homeOf, langOf, pageTitle, SYSTEM } from "@/lib/i18n";
import { IconTile } from "./Icon";

/**
 * 「ページが見つかりません」「うまく表示できませんでした」を、そのページの言語で出す（app/not-found.tsx・app/error.tsx）。
 * 言語は URL から決める（/en…・コラムの ?lang=）。用意しないと、Next.js の英語の文がどの言語のページにも出る（1ページ＝1言語。lib/i18n.ts）。
 * 形は、入力が無いときの画面（EmptyState）と同じ: 大きな印・2行の言葉・ボタン
 */
export function SystemMessage({ kind, onRetry }: { kind: "notFound" | "error"; onRetry?: () => void }) {
  const path = usePathname();
  const lang = langOf(path, useSearchParams().get("lang"));
  const t = SYSTEM[lang];
  // ブラウザのタブの題名も、その言語で（見つからないときだけ。エラーのときは、もとのページの題名のまま）
  useEffect(() => {
    if (kind === "notFound") document.title = pageTitle(lang, t.notFound);
  }, [kind, lang, t.notFound]);
  return (
    <div className="card space-y-4 px-5 py-8 text-center" lang={lang}>
      <div className="flex justify-center">
        <IconTile name={kind === "notFound" ? "help" : "alert"} tone="slate" size="size-16" />
      </div>
      <h1 className="text-xl font-bold text-ink">{kind === "notFound" ? t.notFound : t.error}</h1>
      <p className="text-base text-slate-600">{kind === "notFound" ? t.notFoundBody : t.errorBody}</p>
      {onRetry ? <button type="button" onClick={onRetry} className="btn btn-primary w-full">{t.retry}</button> : null}
      <Link href={homeOf(lang)} className={`btn w-full ${onRetry ? "btn-ghost" : "btn-primary"}`}>{t.home}</Link>
    </div>
  );
}
