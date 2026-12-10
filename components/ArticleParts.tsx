// 記事の部品: 章の開閉・囲み・吹き出し・表・商品の比較表（lib/markdown.ts の書き方）。
// 吹き出しの話し手は「よくある疑問」と「Tsugiraku」だけ。実在の人や体験談のように見せない（作った体験談は載せない）。
// 見た目は東京アプリの型（2026-12-07）: 平らな白いカード、細い枠、文字を減らす（章は閉じて見出しだけ）。

// 文言は t（呼ぶ側が getT(lang) を渡す。渡さなければ日本語）。
import type { Lang } from "@/lib/i18n";
import type { BoxKind, TalkLine } from "@/lib/markdown";
import { jaT, tk, type T } from "@/lib/ui-i18n";
import { Icon, type IconName } from "./Icon";
import { checkedMonth, illustLabelOf, joinSentences, OfferButtons, OfferImage, type Offer } from "./OfferCard";

export type RelatedCard = { slug: string; title: string; description: string; href: string };

const BOX: Record<BoxKind, { title: string; icon: IconName; cls: string; iconCls: string }> = {
  summary: { title: tk("この記事でわかること"), icon: "flag", cls: "border-indigo-200 bg-indigo-50", iconCls: "bg-indigo-700 text-white" },
  point: { title: tk("ポイント"), icon: "sparkle", cls: "border-amber-200 bg-amber-50", iconCls: "bg-amber-500 text-white" },
  check: { title: tk("チェックリスト"), icon: "check", cls: "border-emerald-200 bg-emerald-50", iconCls: "bg-emerald-600 text-white" },
  caution: { title: tk("気をつけること"), icon: "alert", cls: "border-amber-300 bg-amber-50", iconCls: "bg-amber-600 text-white" },
  good: { title: tk("こんな人に合います"), icon: "heart", cls: "border-slate-200 bg-white", iconCls: "bg-emerald-600 text-white" },
  bad: { title: tk("こんな人は別の型も見て"), icon: "help", cls: "border-slate-200 bg-white", iconCls: "bg-slate-600 text-white" },
  memo: { title: tk("メモ"), icon: "pen", cls: "border-slate-200 bg-white", iconCls: "bg-slate-500 text-white" },
};

/** :::<kind> の囲み。中身（children）は本文と同じ部品 */
export function ArticleBox({ kind, title, children, t = jaT }: { kind: BoxKind; title: string | null; children: React.ReactNode; t?: T }) {
  const b = BOX[kind];
  return (
    <section className={`article-box rounded-2xl border p-4 ${b.cls} ${kind === "check" ? "article-box-check" : ""}`}>
      <p className="mb-2 flex items-center gap-2 text-lg font-bold text-ink">
        <span className={`grid size-8 shrink-0 place-items-center rounded-full ${b.iconCls}`}><Icon name={b.icon} className="size-5" /></span>
        {title ?? t(b.title)}
      </p>
      <div className="space-y-3">{children}</div>
    </section>
  );
}

/**
 * 章（##）の並び。閉じた状態で見出しだけを並べ、押すと中身が開く（ネイティブの details。JSなしでも開く）。
 * 見出しの並びがそのまま目次になる。中身は枠に入れず、ページの幅をそのまま使う（枠を重ねると文章が細くなる）。
 */
export function ArticleSections({ sections }: { sections: { id: string; title: string; body: React.ReactNode }[] }) {
  return (
    <div className="space-y-2">
      {sections.map((s) => (
        <details key={s.id} data-article-section className="group/sec">
          <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 group-open/sec:border-indigo-200 group-open/sec:bg-indigo-50 [&::-webkit-details-marker]:hidden">
            <h2 id={s.id} className="scroll-mt-4 text-lg leading-snug font-bold text-ink">{s.title}</h2>
            <Icon name="chevron" className="size-6 shrink-0 text-slate-500 transition group-open/sec:rotate-90" />
          </summary>
          <div className="prose-ja pt-5 pb-6">{s.body}</div>
        </details>
      ))}
    </div>
  );
}

/**
 * 記事に出てくる商品を、絵（または写真）と名前だけで先に並べる（「この記事に出てくるもの」）。
 * 章を閉じていても、何の話かが絵で伝わるように。押すと、その商品の箱（章の中）へ飛ぶ。順位ではない（記事に出てくる順）。
 */
export function ProductStrip({ title, items, t = jaT, lang = "ja" }: { title: string; items: { offer: Offer; anchor: string }[]; t?: T; lang?: Lang }) {
  if (items.length < 2) return null;
  const sponsored = items.some(({ offer: o }) => o.asin || o.rakuten_keyword || o.a8_html);
  return (
    <section aria-label={title} className="space-y-2">
      <p className="flex items-center gap-2 text-base font-bold text-ink">
        {sponsored ? <span className="rounded border border-slate-300 px-1 text-xs font-bold tracking-wide text-slate-500">PR</span> : null}
        {title}
      </p>
      <ul data-offer="" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
        {items.map(({ offer: o, anchor }) => (
          <li key={o.id} className="relative flex w-[9.5rem] shrink-0 flex-col items-center gap-2 rounded-2xl border border-slate-200 bg-white p-3 text-center">
            {/* 写真（楽天の画像）は、その商品のページへのリンクつきのまま出す（OfferImage）。絵のときは、枠ぜんたいが記事の中への移動 */}
            <span className={o.photo ? "relative z-10" : ""}><OfferImage offer={o} size="size-20" t={t} /></span>
            <a href={`#${anchor}`} className="text-base leading-snug font-bold text-ink no-underline after:absolute after:inset-0 after:rounded-2xl">
              <span className="line-clamp-2">{o.name.replace(lang === "ja" ? /（.*$/ : /\s*[（(].*$/, "")}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * 吹き出し。Q は読む人のよくある疑問、A は Tsugiraku の答え。
 * 話し手の名前を上に、ことばをその下に幅いっぱいで置く（印を横に置くと、ことばの列が細くなって縦長になる）。
 */
export function Talk({ lines, render, t = jaT }: { lines: TalkLine[]; render: (text: string) => React.ReactNode; t?: T }) {
  return (
    <div className="space-y-4">
      {lines.map((l, i) => {
        const q = l.who === "q";
        return (
          <div key={i} className="space-y-1.5">
            <p className={`flex items-center gap-2 text-sm leading-tight font-bold ${q ? "text-sky-800" : "text-indigo-800"}`}>
              {q ? (
                <span className="grid size-8 shrink-0 place-items-center rounded-full border border-sky-200 bg-sky-50 text-sky-700"><Icon name="help" className="size-5" /></span>
              ) : (
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-indigo-700 text-white"><Icon name="check" className="size-5" /></span>
              )}
              {q ? t("よくある疑問") : "Tsugiraku"}
            </p>
            <div className={`talk-bubble rounded-2xl border px-4 py-3 whitespace-pre-line ${q ? "border-slate-200 bg-white" : "border-indigo-100 bg-indigo-50"}`}>{render(l.text)}</div>
          </div>
        );
      })}
    </div>
  );
}

/** 目次（## の見出しへのリンク）。コラムは章の見出しの並びが目次になるので使わない（sectionsOf）。章に分けない文書用 */
export function Toc({ items, t = jaT }: { items: { id: string; text: string }[]; t?: T }) {
  if (items.length < 2) return null;
  return (
    <nav aria-label={t("目次")} className="rounded-2xl border border-slate-200 bg-white p-4">
      <p className="mb-2 flex items-center gap-2 text-lg font-bold text-ink"><Icon name="book" className="size-6 text-indigo-700" />{t("目次")}</p>
      <ol className="space-y-1">
        {items.map((t, i) => (
          <li key={t.id} className="flex gap-2">
            <span className="w-6 shrink-0 text-right font-bold text-indigo-700">{i + 1}.</span>
            <a href={`#${t.id}`} className="link-inline">{t.text}</a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

/**
 * | a | b | の表。
 * スマホでは表にしない: 1行を1枚のカードにして、列の名前の下に中身を置く（見出し→改行→文章）。
 * 列を横に並べると文章の列が細くなり、1行に数文字ずつの縦長になる（2026-12-07 運営者の指摘）。見た目は globals.css の .article-table
 */
export function ArticleTable({ head, rows, render }: { head: string[]; rows: string[][]; render: (text: string) => React.ReactNode }) {
  // 中身が短い列（6文字まで。例: 「腰ベルト型」）は、広い画面の表で折り返さない
  const short = head.map((_, j) => j > 0 && rows.every((r) => (r[j] ?? "").length <= 6));
  // スマホ: 列の名前も中身も短い列は、名前と中身を1行に（例: 「合う型　腰ベルト型」）。長い列は、名前の下に中身
  const inline = head.map((h, j) => j > 0 && h.length <= 10 && rows.every((r) => (r[j] ?? "").length <= 8));
  return (
    <div className="article-table">
      <table role="table" className={`${head.length === 2 ? "cols-2" : ""} ${head.length >= 4 ? "wide" : ""}`} style={head.length >= 4 ? ({ "--cols": head.length } as React.CSSProperties) : undefined}>
        <thead role="rowgroup">
          <tr role="row">{head.map((h, i) => <th key={i} role="columnheader" scope="col">{render(h)}</th>)}</tr>
        </thead>
        <tbody role="rowgroup">
          {rows.map((r, i) => (
            <tr key={i} role="row">
              {r.map((c, j) => (j === 0 ? <th key={j} role="rowheader" scope="row">{render(c)}</th> : <td key={j} role="cell" data-label={head[j] ?? ""} className={`${inline[j] ? "is-inline" : ""} ${short[j] ? "is-short" : ""}`}>{render(c)}</td>))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * 商品を横に並べた比較表（[[compare:a,b,c]]）。画像・商品名・specs の項目・ボタン。
 * 数字はメーカーの公表値（products.yaml の specs）。価格・評価は出さない（Amazon の規約。変わるため）。
 * 1列の幅を固定して横に動かす（列を細くしない）。
 */
export function ProductCompare({ offers, id, t = jaT, lang = "ja" }: { offers: Offer[]; /** ページ内の行き先（lib/markdown.ts anchorsOf） */ id?: string; t?: T; lang?: Lang }) {
  if (offers.length < 2) return null;
  const keys = [...new Set(offers.flatMap((o) => Object.keys(o.specs ?? {})))];
  const date = checkedMonth(lang, offers[0].checked_at);
  const sponsored = offers.some((o) => o.asin || o.rakuten_keyword);
  return (
    <figure id={id} data-offer="" className="scroll-mt-4 space-y-2">
      <div className="-mx-4 overflow-x-auto px-4">
        <table className="w-full border-separate border-spacing-0 overflow-hidden rounded-2xl border border-slate-200 bg-white text-base" style={{ minWidth: `${7 + offers.length * 10.5}rem` }}>
          <thead>
            <tr>
              <th scope="col" className="sticky left-0 z-10 w-28 border-b border-slate-200 bg-white px-2 py-3 text-left text-sm font-bold text-slate-500">
                {sponsored ? <span className="rounded border border-slate-300 px-1 text-xs font-bold tracking-wide text-slate-500">PR</span> : null}
              </th>
              {offers.map((o) => (
                <th key={o.id} scope="col" className="w-[10.5rem] border-b border-slate-200 px-2 py-3 align-top font-normal">
                  <div className="flex flex-col items-center gap-2 text-center">
                    <OfferImage offer={o} size="size-24" t={t} />
                    <span className="text-sm text-slate-500">{o.photo ? o.item : illustLabelOf(o, t)}</span>
                    <span className="text-base leading-snug font-bold text-ink">{o.name}</span>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {keys.map((k) => (
              <tr key={k} className="bg-white even:bg-slate-50">
                <th scope="row" className="sticky left-0 z-10 border-b border-slate-200 bg-inherit px-2 py-2 text-left text-sm font-bold whitespace-nowrap text-slate-600">{k}</th>
                {offers.map((o) => <td key={o.id} className="border-b border-slate-200 px-2 py-2 text-center align-top">{o.specs?.[k] ?? "—"}</td>)}
              </tr>
            ))}
            <tr>
              <th scope="row" className="sticky left-0 z-10 bg-white px-2 py-3 text-left text-sm font-bold text-slate-600">{t("見る")}</th>
              {offers.map((o) => <td key={o.id} className="px-2 py-3 align-top"><OfferButtons offer={o} stacked t={t} /></td>)}
            </tr>
          </tbody>
        </table>
      </div>
      <figcaption className="text-sm text-slate-500">
        {joinSentences(lang, [
          t("数字はメーカーの公表値（{date}に確認）。", { date }),
          offers.some((o) => !o.photo) ? t("絵は種類のイメージです。") : "",
          t("順位ではありません。"),
          t("価格と在庫はリンク先で確かめてください。"),
          t("表は横に動かせます。"),
        ])}
      </figcaption>
    </figure>
  );
}

/** 関連記事（[[related:a,b]]）。題名だけの行（東京アプリの一覧の型） */
export function RelatedCards({ cards, title: given, t = jaT }: { cards: RelatedCard[]; title?: string; t?: T }) {
  if (cards.length === 0) return null;
  const title = given ?? t("あわせて読みたい");
  return (
    <section aria-label={title} className="space-y-2">
      <p className="text-lg font-bold text-ink">{title}</p>
      <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {cards.map((c) => (
          <li key={c.slug}>
            <a href={c.href} className="flex min-h-14 items-center gap-3 px-4 py-3 no-underline hover:bg-slate-50">
              <span className="min-w-0 flex-1 text-base leading-snug font-bold text-ink">{c.title}</span>
              <Icon name="chevron" className="size-5 shrink-0 text-slate-400" />
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
