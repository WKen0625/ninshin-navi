// 言語を変えたときの行き先（右上の言語ボタン。components/SiteHeader.tsx）。
// 決まり: いま見ているページの、その言語の版へ（2026-12-10 から、すべてのページが5言語にある）。
import { articleOf, columnsOf, type Lang } from "./i18n";
import { localizeHref, stripLang } from "./lang-href";

/**
 * @param l 選んだ言語
 * @param path いまのパス（/en/todo、/articles/hospital-bag など）
 * @param query いまの ?… の中身（先頭の ? なし）
 * @param langs 記事のページにある言語（記事の <article data-langs>）。分からなければ null
 */
export function langTarget(l: Lang, path: string, query: string, langs: readonly string[] | null): string {
  const q = new URLSearchParams(query);
  q.delete("lang");
  if (path === "/articles") {
    const stage = q.get("stage");
    return columnsOf(l, stage ?? undefined);
  }
  const article = /^\/articles\/([a-z0-9-]+)$/.exec(path);
  if (article) return !langs || langs.includes(l) ? articleOf(article[1], l) : columnsOf(l);
  // 相談の画面: 手続きの id と区のコードは、形が合うものだけ持っていく
  if (/^(\/[a-z]{2})?\/request$/.test(path)) {
    const keep = new URLSearchParams();
    const step = q.get("step");
    const region = q.get("region");
    if (step && /^[a-z0-9_.-]{1,60}$/.test(step)) keep.set("step", step);
    else if (q.get("about") === "booking") keep.set("about", "booking");
    if (region && /^\d{5}$/.test(region)) keep.set("region", region);
    const s = keep.toString();
    return localizeHref(`/request${s ? `?${s}` : ""}`, l);
  }
  const base = stripLang(path);
  const s = q.toString();
  return localizeHref(`${base}${s ? `?${s}` : ""}`, l);
}
