"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { isAppPath } from "@/lib/app-paths";
import { requestHref } from "@/lib/request-service";
import { columnsOf, HEADER, homeOf, LANG_NAME, langOf, LANGS, type Lang } from "@/lib/i18n";

/** 上のタブ: Tsugiraku Navi（アプリ）／負担軽減コラム／コンタクト。アプリの画面では出さない（下のタブを使う）。タップ領域は 44px 以上 */
const TABS: { key: "navi" | "columns" | "contact"; href: string; match: string[] }[] = [
  { key: "navi", href: "/navi", match: ["/navi", "/tokyo"] },
  { key: "columns", href: "/articles", match: ["/articles"] },
  { key: "contact", href: "/contact", match: ["/contact", "/about"] },
];

/**
 * 言語の切り替え。ボタン1つに畳み、押すと一覧が開く（東京アプリの上部は ロゴ＋1つのボタン だけ）。JSなしでも開く。
 * コラムを見ているときは、その言語のコラム一覧へ（一覧の「ほかの言語」の行は、ここにまとめた）。相談の画面では、その言語の相談の画面へ。それ以外は、その言語のトップへ
 */
function LangMenu({ lang, path }: { lang: Lang; path: string }) {
  const inColumns = path === "/articles" || path.startsWith("/articles/");
  const inRequest = path === "/request" || /^\/[a-z]{2}\/request$/.test(path);
  const t = HEADER[lang];
  return (
    <details className="group relative">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1.5 rounded-full border border-slate-300 bg-white px-3 text-sm font-bold text-slate-700 [&::-webkit-details-marker]:hidden" aria-label={t.switcher}>
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20" />
        </svg>
        {LANG_NAME[lang]}
      </summary>
      <ul className="absolute right-0 z-30 mt-2 w-44 rounded-2xl border border-slate-200 bg-white p-1 shadow-card">
        {LANGS.map((l) => (
          <li key={l}>
            <Link href={inRequest ? requestHref(null, null, l) : inColumns ? columnsOf(l) : homeOf(l)} hrefLang={l} lang={l} aria-current={l === lang ? "true" : undefined} className={`flex min-h-11 items-center rounded-xl px-3 text-base ${l === lang ? "font-bold text-indigo-800" : "text-slate-700 hover:bg-slate-50"}`}>
              {LANG_NAME[l]}
            </Link>
          </li>
        ))}
      </ul>
    </details>
  );
}

/**
 * 上の部分の見た目。言語と現在のパスを受け取るだけで、フック（useSearchParams）を使わない。
 * layout.tsx の Suspense の fallback（HeaderFallback）にも同じものを出し、サーバーの HTML の時点で高さを確保する
 * （fallback が空だと、読み込み後に本文がずれ、CLS が悪くなる）
 */
export function HeaderView({ lang, path }: { lang: Lang; path: string }) {
  const t = HEADER[lang];
  const app = isAppPath(path);
  return (
    <header className="mx-auto max-w-2xl space-y-3 px-4 pt-4">
      <div className="flex min-h-12 items-center justify-between gap-3">
        <Link href={homeOf(lang)} className="flex items-center gap-2.5">
          <span className="grid size-10 place-items-center rounded-xl bg-indigo-700 text-white">
            <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12.5l4.5 4.5L19 7.5" />
            </svg>
          </span>
          <span className="text-xl font-bold text-ink">Tsugiraku</span>
          <span className="sr-only">{t.tagline}</span>
        </Link>
        <LangMenu lang={lang} path={path} />
      </div>
      {app ? null : (
        <nav aria-label="Tsugiraku" className="flex gap-1 rounded-full border border-slate-200 bg-white p-1">
          {TABS.map((tab) => {
            const active = tab.match.some((m) => path === m || path.startsWith(`${m}/`));
            const href = tab.key === "columns" ? columnsOf(lang) : tab.href;
            return (
              <Link
                key={tab.key}
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-11 flex-1 items-center justify-center rounded-full px-2 text-center text-base font-bold leading-tight transition ${active ? "bg-indigo-700 text-white" : "text-slate-700 hover:bg-slate-50"}`}
              >
                {t[tab.key]}
              </Link>
            );
          })}
        </nav>
      )}
    </header>
  );
}

/**
 * 読み込みまでの上の部分。パスは usePathname で分かる（静的なページでも使える）ので、
 * アプリの画面ではタブを出さず、本物と同じ高さにする。コラムの ?lang= だけは読み込み後に反映
 */
export function HeaderFallback() {
  const path = usePathname();
  return <HeaderView lang={langOf(path, null)} path={path} />;
}

/** 上の部分。言語は URL（/en など）と、コラムの ?lang= から決める */
export function SiteHeader() {
  const path = usePathname();
  const lang = langOf(path, useSearchParams().get("lang"));
  return <HeaderView lang={lang} path={path} />;
}
