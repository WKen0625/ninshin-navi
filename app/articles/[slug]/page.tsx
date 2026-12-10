import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import Link from "@/components/LangLink";
import { LangFonts } from "@/components/LangFonts";
import { Disclosure } from "@/components/Disclosure";
import { Icon } from "@/components/Icon";
import { ArticleBody } from "@/components/Markdown";
import { RequestLink } from "@/components/RequestLink";
import { JsonLd } from "@/components/public/JsonLd";
import { ORGANIZATION } from "@/components/public/SiteJsonLd";
import { TranslationNote } from "@/components/TranslationNote";
import { UiLangProvider } from "@/components/UiLang";
import { getArticle, isLang, STAGE_LABEL, type Lang } from "@/lib/articles";
import { relatedSlugsIn } from "@/lib/markdown";
import { ARTICLE, articleOf, columnsOf, homeOf, LIST, pageTitle, PROGRAM_TEXT } from "@/lib/i18n";
import { loadProducts } from "@/lib/products";
import { absUrl, OG_IMAGE } from "@/lib/site";
import { fmtDate } from "@/lib/ui-i18n";
import { getT, loadDict } from "@/lib/ui-dict";

type Params = { params: Promise<{ slug: string }>; searchParams: Promise<{ lang?: string }> };

export async function generateMetadata({ params, searchParams }: Params): Promise<Metadata> {
  const { slug } = await params;
  const { lang: raw } = await searchParams;
  const a = getArticle(slug, isLang(raw) ? raw : "ja");
  // 記事が無いとき（404）。題名と説明は、言語によらない形にする（app/not-found.tsx と同じ。親の日本語の説明を引き継がない）
  if (!a) return { title: "404 - Tsugiraku", description: "Tsugiraku", robots: { index: false, follow: true } };
  return {
    title: pageTitle(a.lang, a.title),
    description: a.description,
    alternates: { canonical: articleOf(a.slug, a.lang), languages: Object.fromEntries(a.langs.map((l) => [l, articleOf(a.slug, l)])) },
    openGraph: { images: [OG_IMAGE], title: a.title, description: a.description, type: "article", url: articleOf(a.slug, a.lang), ...(a.updated ? { modifiedTime: a.updated } : {}), publishedTime: a.published },
  };
}

export default async function ArticlePage({ params, searchParams }: Params) {
  const { slug } = await params;
  const { lang: raw } = await searchParams;
  const lang: Lang = isLang(raw) ? raw : "ja";
  const a = getArticle(slug, lang);
  if (!a) notFound();
  const t = ARTICLE[lang];
  // 部品（囲み・吹き出し・商品の箱・比較表）の文言（locales/ui/<言語>.json）
  const ui = getT(lang);
  // 日付: 日本語はいままでどおり「2026/11/09」。ほかの言語は、その言語の書き方
  const fmt = (d: string) => (lang === "ja" ? d.replaceAll("-", "/") : fmtDate(lang, d));
  // 本文が段落から始まる記事は、その段落が導入になる。要約（description）は検索結果用にだけ使い、画面には重ねて出さない（文字を減らす）
  const first = a.blocks.find((x) => x.type !== "h1");
  // かっこと区切りの記号は、その言語のもの（韓国語・英語・ロシア語は半角。日本語の「・」を外国語のページに出さない）
  const paren = (n: number) => (lang === "ja" || lang === "zh" ? `（${n}）` : ` (${n})`);
  const sep = lang === "ja" ? "・" : " · ";
  return (
    // コラムは app/[lang] の外（?lang= の URL）なので、ここで画面の部品（useT・LangLink）に言語と辞書を渡す
    <UiLangProvider lang={lang} dict={loadDict(lang)}>
    {/* 外国語の記事の上に「AIによる翻訳です」（日本語の版へのリンクつき） */}
    {lang !== "ja" ? <Suspense fallback={null}><TranslationNote lang={lang} /></Suspense> : null}
    {/* data-langs: この記事がある言語。右上の言語ボタン（components/SiteHeader.tsx）が読み、同じ記事のその言語の版へ送る */}
    <article className="space-y-6 text-base" lang={lang} data-langs={a.langs.join(",")}>
      <LangFonts lang={lang} />
      {/* 上の部分（東京アプリの型）: もどる・時期の印・題名・日付だけ */}
      <header className="space-y-3">
        <Link href={columnsOf(lang)} className="-ml-1 inline-flex min-h-11 items-center gap-1 text-base font-bold text-indigo-800">
          <Icon name="chevron" className="size-5 rotate-180" />
          {t.back}
        </Link>
        <p className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-indigo-50 px-3 py-0.5 text-sm font-bold text-indigo-800">{STAGE_LABEL[lang][a.stage]}</span>
          {/* 設計原則8: PR表記必須（ステマ規制・各ASPの規約）。本文より前は「PR」の印だけ（文は出さない）。くわしい文言と規約の文言は記事の最後 */}
          {a.pr ? <span className="rounded-md border border-amber-300 bg-amber-50 px-1.5 text-sm font-bold tracking-wide text-amber-800">PR</span> : null}
        </p>
        <h1 className="text-2xl leading-snug font-bold tracking-tight text-ink">{a.title}</h1>
        {/* ほかの言語の版へは、右上の言語ボタンから（ページの中に、ほかの言語の文字を置かない。lib/i18n.ts） */}
        <p className="text-sm text-slate-500">
          {t.published} <time dateTime={a.published}>{fmt(a.published)}</time>
          {a.updated ? <>{sep}{t.updated} <time dateTime={a.updated}>{fmt(a.updated)}</time></> : null}
        </p>
        {first?.type === "p" ? null : <p className="text-base text-slate-600">{a.description}</p>}
      </header>

      <ArticleBody
        blocks={a.blocks}
        sponsored={a.pr}
        products={loadProducts(lang)}
        related={new Map(relatedSlugsIn(a.blocks).flatMap((s) => { const r = getArticle(s, lang) ?? getArticle(s, "ja"); return r ? [[s, { slug: s, title: r.title, description: r.description, href: articleOf(s, r.lang) }] as const] : []; }))}
        labels={{ hint: t.hint, openAll: t.openAll, closeAll: t.closeAll, products: t.products, related: t.related }}
        // 外国語の記事: 読んでも手続きは日本語。導入のすぐ下に、その言語で相談できる入口を置く（lib/request-service.ts）
        afterIntro={lang !== "ja" ? <RequestLink variant="button" lang={lang} /> : null}
        lang={lang}
        t={ui}
      />

      {a.pr ? (
        <section className="space-y-1 border-t border-slate-200 pt-4 text-sm leading-relaxed text-slate-500">
          <p>{t.prBody}</p>
          {a.programs.map((p) => <p key={p}>{PROGRAM_TEXT[lang][p]}</p>)}
        </section>
      ) : null}

      {/* 出典の一覧は開閉の中（本文の数字の横には、出典へのリンクがある） */}
      {a.sources.length > 0 ? (
        <Disclosure summary={`${t.sources}${paren(a.sources.length)}`}>
          <ul className="space-y-2">
            {a.sources.map((s) => (
              <li key={s.url}>
                <a href={s.url} target="_blank" rel="noopener noreferrer" className="link-inline">{s.label}</a>
                <span className="block text-slate-600">{t.checked} {fmt(s.verified_at)}</span>
              </li>
            ))}
          </ul>
        </Disclosure>
      ) : null}

      <p className="notice notice-muted">{t.disclaimer}</p>
      <Link href="/navi" className="btn btn-primary w-full">{t.navi}</Link>
      <RequestLink variant="button" lang={lang} />

      {/* 検索エンジン向け: 記事の構造化データ（題名・公開日・更新日・言語・出典）とパンくず */}
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "Article",
              headline: a.title.slice(0, 110),
              description: a.description,
              url: absUrl(articleOf(a.slug, lang)),
              mainEntityOfPage: absUrl(articleOf(a.slug, lang)),
              inLanguage: lang,
              datePublished: `${a.published}T00:00:00+09:00`,
              dateModified: `${a.updated ?? a.published}T00:00:00+09:00`,
              image: [absUrl("/opengraph-image.png")],
              author: ORGANIZATION,
              publisher: ORGANIZATION,
              ...(a.tags.length > 0 ? { keywords: a.tags.join(",") } : {}),
              ...(a.sources.length > 0 ? { citation: a.sources.map((s) => s.url) } : {}),
            },
            {
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: "Tsugiraku", item: absUrl(homeOf(lang)) },
                { "@type": "ListItem", position: 2, name: LIST[lang].title, item: absUrl(columnsOf(lang)) },
                { "@type": "ListItem", position: 3, name: a.title, item: absUrl(articleOf(a.slug, lang)) },
              ],
            },
          ],
        }}
      />
    </article>
    </UiLangProvider>
  );
}
