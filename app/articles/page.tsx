import type { Metadata } from "next";
import { Suspense } from "react";
import { ArticleRows } from "@/components/ArticleRows";
import Link from "@/components/LangLink";
import { LangFonts } from "@/components/LangFonts";
import { RequestLink } from "@/components/RequestLink";
import { StageHint } from "@/components/StageHint";
import { TranslationNote } from "@/components/TranslationNote";
import { UiLangProvider } from "@/components/UiLang";
import { isLang, isStage, listArticles, STAGE_LABEL, STAGES, type Lang, type Stage } from "@/lib/articles";
import { columnsOf, LANGS, LIST, pageTitle } from "@/lib/i18n";
import { loadDict } from "@/lib/ui-dict";

export async function generateMetadata({ searchParams }: { searchParams: Promise<{ lang?: string; stage?: string }> }): Promise<Metadata> {
  const { lang: raw } = await searchParams;
  const lang: Lang = isLang(raw) ? raw : "ja";
  // 周期で絞ったページは一覧と同じ中身なので、正規のURLは言語ごとの一覧
  return {
    title: pageTitle(lang, LIST[lang].title),
    description: LIST[lang].description,
    alternates: { canonical: columnsOf(lang), languages: Object.fromEntries(LANGS.map((l) => [l, columnsOf(l)])) },
  };
}

export default async function ArticlesPage({ searchParams }: { searchParams: Promise<{ lang?: string; stage?: string }> }) {
  const { lang: raw, stage: rawStage } = await searchParams;
  const lang: Lang = isLang(raw) ? raw : "ja";
  const stage: Stage = isStage(rawStage) ? rawStage : "all";
  const t = LIST[lang];
  const articles = listArticles(lang, stage);
  // 時期ごとにまとめる。すべて: 初期→中期→後期→出産→産後→いつでも。時期で絞ったとき: その時期→いつでも
  const order: Stage[] = stage === "all" ? [...STAGES.filter((s) => s !== "all"), "all"] : [stage, "all"];
  const groups = order.map((s) => ({ stage: s, items: articles.filter((a) => a.stage === s) })).filter((g) => g.items.length > 0);
  return (
    // コラムは app/[lang] の外（?lang= の URL）なので、ここで画面の部品（StageHint・LangLink）に言語と辞書を渡す
    <UiLangProvider lang={lang} dict={loadDict(lang)}>
    {/* 外国語の一覧の上に「AIによる翻訳です」（日本語の版へのリンクつき） */}
    {lang !== "ja" ? <Suspense fallback={null}><TranslationNote lang={lang} /></Suspense> : null}
    <div className="space-y-6" lang={lang}>
      <LangFonts lang={lang} />
      <header className="space-y-2">
        <h1 className="h-page">{t.title}</h1>
        <p className="text-base text-slate-600">{t.lead}</p>
      </header>

      {/* 相談できる入口（lib/request-service.ts）。どの言語でも同じ場所に出す（2026-12-10 運営者の指示「他言語も日本語と同じ UI/UX」） */}
      <RequestLink variant="button" lang={lang} />

      {/* 予定日が入っている人には、いまの時期のコラムへの近道（絞り込みなしのときだけ。どの言語でも） */}
      {stage === "all" ? <StageHint /> : null}

      {/* 時期で絞る（東京アプリの型: 文字の長さに合わせた丸いチップ。選んでいるものだけ塗る） */}
      <nav aria-label={t.filter} className="flex flex-wrap gap-2">
        {STAGES.map((s) => (
          <Link
            key={s}
            href={columnsOf(lang, s)}
            aria-current={s === stage ? "page" : undefined}
            className={`flex min-h-11 items-center rounded-full border px-4 text-base font-bold whitespace-nowrap transition ${s === stage ? "border-indigo-700 bg-indigo-700 text-white" : "border-slate-300 bg-white text-slate-700 hover:border-indigo-300"}`}
          >
            {s === "all" ? t.all : STAGE_LABEL[lang][s]}
          </Link>
        ))}
      </nav>

      {groups.length === 0 ? (
        <p className="notice notice-muted">{t.none}</p>
      ) : (
        groups.map((g) => (
          <section key={g.stage} aria-labelledby={`stage-${g.stage}`} className="space-y-2">
            <h2 id={`stage-${g.stage}`} className="h-section">{STAGE_LABEL[lang][g.stage]}</h2>
            <ArticleRows articles={g.items} prLabel={t.pr} />
          </section>
        ))
      )}

      <p className="text-base text-slate-500">{t.note}</p>
    </div>
    </UiLangProvider>
  );
}
