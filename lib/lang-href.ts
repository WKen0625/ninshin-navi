// サイトの中のリンクを、いまの言語の版にする（/todo → /en/todo、/articles/x → /articles/x?lang=en）。
// ページの言語は URL で決まる（lib/i18n.ts）。日本語のページのリンクはそのまま。
import { isLang, type Lang } from "./i18n";

/** 言語の印を外したパス（/en/todo → /todo、/en → /） */
export function stripLang(path: string): string {
  const m = /^\/(en|zh|ko|ru)(?=\/|$)/.exec(path);
  return m ? path.slice(m[0].length) || "/" : path;
}

/** リンクを、その言語の版にする。外部・API・ファイル・すでに言語つきのものは、そのまま */
export function localizeHref(href: string, lang: Lang): string {
  if (lang === "ja" || !href.startsWith("/") || href.startsWith("//")) return href;
  const [pathAndQuery, hash = ""] = href.split("#");
  const [path, query = ""] = pathAndQuery.split("?");
  const first = path.split("/")[1] ?? "";
  if (isLang(first) || first === "api" || first === "_next" || /\.[a-z0-9]{2,4}$/i.test(path)) return href;
  const withHash = (s: string) => (hash ? `${s}#${hash}` : s);
  // コラムは ?lang= の形（URL を変えると、検索の評価を失う）
  if (path === "/articles" || path.startsWith("/articles/")) {
    const q = new URLSearchParams(query);
    if (!q.has("lang")) q.set("lang", lang);
    return withHash(`${path}?${q.toString()}`);
  }
  return withHash(`/${lang}${path === "/" ? "" : path}${query ? `?${query}` : ""}`);
}

/** API の URL に言語を付ける（制度データの訳を受け取るため） */
export function apiUrl(path: string, lang: Lang): string {
  if (lang === "ja") return path;
  return `${path}${path.includes("?") ? "&" : "?"}lang=${lang}`;
}
