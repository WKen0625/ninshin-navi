// アプリの画面（入力した状態を使う画面）。下のタブを出し、上のタブ（Navi・コラム・コンタクト）は出さない。
// components/Nav.tsx と components/SiteHeader.tsx が同じ一覧を使う。
export const APP_PATHS = ["/navi", "/todo", "/hospitals", "/money", "/subsidies", "/share", "/notify", "/privacy", "/print", "/request"];

export const isAppPath = (path: string) => APP_PATHS.some((p) => path === p || path.startsWith(`${p}/`));
