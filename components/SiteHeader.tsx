"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
import { isAppPath } from "@/lib/app-paths";
import { columnsOf, contactOf, HEADER, homeOf, isLang, LANG_NAME, LANG_SWITCH, langOf, LANGS, type Lang } from "@/lib/i18n";
import { langTarget } from "@/lib/lang-target";

type Tab = { label: string; href: string; active: boolean };

/**
 * 上のタブ（公開ページだけ。アプリの画面では出さず、下のタブを使う）。タップ領域は 44px 以上。
 * - 日本語: Tsugiraku Navi（/navi）／負担軽減コラム／コンタクト
 * - 外国語: ホーム（その言語のトップ）／コラム／コンタクト（その言語）。どのタブも、その言語のページへ送る（1ページ＝1言語。lib/i18n.ts）
 */
function tabsOf(lang: Lang, path: string): Tab[] {
  const t = HEADER[lang];
  const under = (...roots: string[]) => roots.some((m) => path === m || path.startsWith(`${m}/`));
  if (lang === "ja") {
    return [
      { label: t.start, href: "/navi", active: under("/navi", "/tokyo") },
      { label: t.columns, href: columnsOf(lang), active: under("/articles") },
      { label: t.contact, href: contactOf(lang), active: under("/contact", "/about") },
    ];
  }
  return [
    { label: t.start, href: homeOf(lang), active: path === homeOf(lang) },
    { label: t.columns, href: columnsOf(lang), active: under("/articles") },
    { label: t.contact, href: contactOf(lang), active: under(contactOf(lang)) },
  ];
}

/**
 * 言語の切り替え。ボタン1つに畳み、押すと一覧が開く（東京アプリの上部は ロゴ＋1つのボタン だけ）。JSなしでも開く。
 * ボタンの名前は、どの言語のページでも英語の "Language"（2026-12-07 運営者の指示「言語を変える所だけは英語」。
 * ページの言語が読めない人が、ここを見つけられるように）。中の言語の名前は、その言語の文字。
 * いまの言語には、色だけでなく印（✓）も付ける。data-lang-switch は、言語の混ざりを調べる道具（scripts/lang-check.cjs）がここを除くための印
 */
function LangMenu({ lang, path, query }: { lang: Lang; path: string; query: string }) {
  const ref = useRef<HTMLDetailsElement>(null);
  // 記事のページにある言語（開いたときに読む。サーバーの HTML では一覧へのリンクにしておく）
  const [langs, setLangs] = useState<string[] | null>(null);
  return (
    <details
      ref={ref}
      data-lang-switch=""
      lang="en"
      className="group relative"
      onToggle={(e) => { if (e.currentTarget.open) setLangs(document.querySelector("article[data-langs]")?.getAttribute("data-langs")?.split(",").filter(isLang) ?? null); }}
    >
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1.5 rounded-full border border-slate-300 bg-white px-3 text-sm font-bold text-slate-700 [&::-webkit-details-marker]:hidden">
        {/* 地球の印は、幅 360px 未満の画面では出さない（"Language" の文字とロゴが、320px の幅に1行で収まらなくなる） */}
        <svg viewBox="0 0 24 24" className="size-5 max-[359px]:hidden" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20" />
        </svg>
        {LANG_SWITCH}
      </summary>
      <ul className="absolute right-0 z-30 mt-2 w-44 rounded-2xl border border-slate-200 bg-white p-1 shadow-card">
        {LANGS.map((l) => (
          <li key={l}>
            {/* 言語を変えるリンクは、ページを読み込み直す（<Link> ではなく <a>）。コラムの一覧どうし（?lang= だけが違う）を
                読み込み直さずに移ると、ブラウザのタブの題名が前の言語のまま残る（公開中のサイトで確認。2026-12-07）。
                読み込み直せば、題名・<html lang>・書体が、その言語でそろう */}
            <a
              href={langTarget(l, path, query, langs)}
              hrefLang={l}
              lang={l}
              aria-current={l === lang ? "true" : undefined}
              // 選んだら閉じる（「戻る」で前のページに戻ったとき、開いたままにしない）
              onClick={() => ref.current?.removeAttribute("open")}
              className={`flex min-h-11 items-center justify-between gap-2 rounded-xl px-3 text-base ${l === lang ? "font-bold text-indigo-800" : "text-slate-700 hover:bg-slate-50"}`}
            >
              {LANG_NAME[l]}
              {l === lang ? (
                <svg viewBox="0 0 24 24" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 12.5l4.5 4.5L19 7.5" />
                </svg>
              ) : null}
            </a>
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
export function HeaderView({ lang, path, query = "" }: { lang: Lang; path: string; query?: string }) {
  const t = HEADER[lang];
  const app = isAppPath(path);
  return (
    <header className="mx-auto max-w-2xl space-y-3 px-4 pt-4" lang={lang}>
      <div className="flex min-h-12 items-center justify-between gap-3">
        <Link href={homeOf(lang)} className="flex items-center gap-2.5">
          <span className="grid size-10 place-items-center rounded-xl bg-indigo-700 text-white">
            <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12.5l4.5 4.5L19 7.5" />
            </svg>
          </span>
          {/* 幅 360px 未満では、名前を少し小さくする（言語ボタンと合わせて、左右の余白の内側に収める） */}
          <span className="text-xl font-bold text-ink max-[359px]:text-lg">Tsugiraku</span>
          <span className="sr-only">{t.tagline}</span>
        </Link>
        <LangMenu lang={lang} path={path} query={query} />
      </div>
      {app ? null : (
        // 幅 360px 未満では、タブの左右の余白を詰め、文字を少し小さくする（「コンタクト」を1行に、「負担軽減コラム」を2行に収める）
        <nav aria-label="Tsugiraku" className="flex gap-1 rounded-full border border-slate-200 bg-white p-1">
          {tabsOf(lang, path).map((tab) => (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={tab.active ? "page" : undefined}
              className={`flex min-h-11 flex-1 flex-wrap items-center justify-center rounded-full px-2 text-center text-base font-bold leading-tight transition max-[359px]:px-1 max-[359px]:text-[0.9rem] ${tab.active ? "bg-indigo-700 text-white" : "text-slate-700 hover:bg-slate-50"}`}
            >
              {/* 言葉のかたまり（「|」で区切ったもの）の途中では折らない。2行になるときは、かたまりの間で折る */}
              {tab.label.split("|").map((part) => <span key={part} className="inline-block">{part}</span>)}
            </Link>
          ))}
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

/** 上の部分。言語は URL（/en など）と、コラムの ?lang= から決める（ブラウザの言語では決めない） */
export function SiteHeader() {
  const path = usePathname();
  const params = useSearchParams();
  const lang = langOf(path, params.get("lang"));
  return <HeaderView lang={lang} path={path} query={params.toString()} />;
}
