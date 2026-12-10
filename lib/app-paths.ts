// アプリの画面（入力した状態を使う画面）。下のタブを出し、上のタブ（Navi・コラム・コンタクト）は出さない。
// components/Nav.tsx と components/SiteHeader.tsx が同じ一覧を使う。
export const APP_PATHS = ["/navi", "/todo", "/hospitals", "/money", "/subsidies", "/share", "/notify", "/privacy", "/print", "/request"];

/** アプリの画面か（/en/todo のような外国語の版も含む） */
export const isAppPath = (path: string) => {
  const p0 = path.replace(/^\/(en|zh|ko|ru)(?=\/|$)/, "") || "/";
  return APP_PATHS.some((p) => p0 === p || p0.startsWith(`${p}/`));
};
