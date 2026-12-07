// 言語を変えたときの行き先（右上の言語ボタン。components/SiteHeader.tsx）。
// 決まり: いま見ているページの、その言語の版へ。無ければ、その言語のトップへ（1ページ＝1言語。lib/i18n.ts）。

import { articleOf, columnsOf, contactOf, homeOf, type Lang } from "./i18n";
import { requestHref } from "./request-service";

/**
 * @param l 選んだ言語
 * @param path いまのパス（/articles/hospital-bag など）
 * @param query いまの ?… の中身（先頭の ? なし）
 * @param langs 記事のページにある言語（記事の <article data-langs>）。分からなければ null
 * - コラムの一覧 → その言語の一覧。記事 → その言語の版があれば同じ記事、無ければその言語の一覧
 * - 相談 → その言語の相談（手続きの id と区のコードは持っていく。形が合うものだけ）
 * - コンタクト → その言語のコンタクト。ほか（Navi の画面・区のページなど、日本語だけのページ）→ その言語のトップ
 */
export function langTarget(l: Lang, path: string, query: string, langs: readonly string[] | null): string {
  if (path === "/articles") return columnsOf(l);
  const article = /^\/articles\/([a-z0-9-]+)$/.exec(path);
  if (article) return langs?.includes(l) ? articleOf(article[1], l) : columnsOf(l);
  if (path === "/request" || /^\/[a-z]{2}\/request$/.test(path)) {
    const q = new URLSearchParams(query);
    const step = q.get("step");
    const region = q.get("region");
    return requestHref(step && /^[a-z0-9_.-]{1,60}$/.test(step) ? step : null, region && /^\d{5}$/.test(region) ? region : null, l, q.get("about") === "booking" ? "booking" : null);
  }
  if (path === "/contact" || /^\/[a-z]{2}\/contact$/.test(path)) return contactOf(l);
  return homeOf(l);
}
