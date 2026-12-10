import { withAffiliate } from "@/lib/affiliate";
import type { Lang } from "@/lib/i18n";
import { localizeHref } from "@/lib/lang-href";
import { anchorsOf, parseInline, sectionsOf, tocOf, type Block } from "@/lib/markdown";
import { jaT, type T } from "@/lib/ui-i18n";
import { ArticleBox, ArticleSections, ArticleTable, ProductCompare, ProductStrip, RelatedCards, Talk, Toc, type RelatedCard } from "./ArticleParts";
import { OfferCard, type Offer } from "./OfferCard";
import { SectionControls } from "./SectionControls";

/**
 * 行の中の 太字・リンク・【要確認】。リンクは外部なら新しいタブで開き、rel を付ける。
 * サイトの中のリンク（/navi・/articles/…・/tokyo/…）は、記事の言語の版へ送る（lang。/navi → /en/navi、/articles/x → /articles/x?lang=en）
 */
export function Inline({ text, sponsored = false, lang = "ja" }: { text: string; /** PR記事: 外部リンクに rel="sponsored" を付ける（検索エンジン向けの広告リンクの印） */ sponsored?: boolean; /** 記事の言語 */ lang?: Lang }) {
  return (
    <>
      {parseInline(text).map((p, i) =>
        // 太字の中のリンク（例: **[品目](https://…)**）も解釈する
        p.type === "strong" ? <strong key={i}><Inline text={p.text} sponsored={sponsored} lang={lang} /></strong>
        : p.type === "mark" ? <mark key={i} className="bg-amber-100 px-1 text-amber-800">{p.text}</mark>
        : p.type === "link" ? (
          p.href.startsWith("/") ? <a key={i} href={localizeHref(p.href, lang)} className="link-inline">{p.text}</a>
          : <a key={i} href={withAffiliate(p.href)} target="_blank" rel={sponsored ? "sponsored nofollow noopener noreferrer" : "noopener noreferrer nofollow"} className="link-inline">{p.text}</a>
        )
        : <span key={i}>{p.text}</span>,
      )}
    </>
  );
}

type Props = { blocks: Block[]; skipH1?: boolean; sponsored?: boolean; /** [[product:id]]・[[compare:...]] の中身 */ products?: Map<string, Offer>; /** [[related:...]] の中身（slug → カード） */ related?: Map<string, RelatedCard>; /** 目次と見出しの id を付ける（いちばん外側だけ） */ top?: boolean; /** 商品ボックス・比較表のページ内の行き先の id（lib/markdown.ts anchorsOf の byBlock） */ anchors?: Map<Block, string>; /** 関連記事の見出し */ relatedTitle?: string; /** 記事の言語（サイトの中のリンク・日付の書き方） */ lang?: Lang; /** 部品の文言の訳（getT(lang)）。渡さなければ日本語 */ t?: T };

export function Blocks({ blocks, skipH1 = false, sponsored = false, products, related, top = true, anchors, relatedTitle, lang = "ja", t = jaT }: Props) {
  const render = (s: string) => <Inline text={s} sponsored={sponsored} lang={lang} />;
  // 目次と ## の見出しの id（sec-1, sec-2, …）。囲みの中の見出しは数えない
  const toc = top ? tocOf(blocks) : [];
  let h2 = 0;
  return (
    <>
      {blocks.map((b, i) => {
        switch (b.type) {
          case "h1":
            return skipH1 ? null : <h1 key={i} className="h-page">{b.text}</h1>;
          case "h2":
            h2 += 1;
            return <h2 key={i} id={top ? `sec-${h2}` : undefined} className="h-section scroll-mt-4 pt-3">{b.text}</h2>;
          case "h3":
            return <h3 key={i} className="text-lg font-bold text-ink">{b.text}</h3>;
          case "product":
            return products?.get(b.id) ? <OfferCard key={i} id={anchors?.get(b)} offer={products.get(b.id)!} t={t} lang={lang} /> : null;
          case "compare": {
            const offers = b.ids.map((id) => products?.get(id)).filter((o): o is Offer => Boolean(o));
            return <ProductCompare key={i} id={anchors?.get(b)} offers={offers} t={t} lang={lang} />;
          }
          case "toc":
            return <Toc key={i} items={toc} t={t} />;
          case "related":
            return <RelatedCards key={i} title={relatedTitle} t={t} cards={b.slugs.map((s) => related?.get(s)).filter((c): c is RelatedCard => Boolean(c))} />;
          case "box":
            return (
              <ArticleBox key={i} kind={b.kind} title={b.title} t={t}>
                <Blocks blocks={b.blocks} sponsored={sponsored} products={products} related={related} top={false} anchors={anchors} relatedTitle={relatedTitle} lang={lang} t={t} />
              </ArticleBox>
            );
          case "talk":
            return <Talk key={i} lines={b.lines} render={render} t={t} />;
          case "table":
            return <ArticleTable key={i} head={b.head} rows={b.rows} render={render} />;
          case "ul":
            return <ul key={i} className="list-disc space-y-2 pl-6">{b.items.map((x, j) => <li key={j}>{render(x)}</li>)}</ul>;
          case "ol":
            return <ol key={i} className="list-decimal space-y-2 pl-6">{b.items.map((x, j) => <li key={j}>{render(x)}</li>)}</ol>;
          case "quote":
            return <blockquote key={i} className="notice notice-muted whitespace-pre-line">{render(b.text)}</blockquote>;
          case "p":
            return <p key={i} className="whitespace-pre-line">{render(b.text)}</p>;
          default:
            return null;
        }
      })}
    </>
  );
}

/**
 * コラムの本文（東京アプリの型。2026-12-07）: 導入（最初の段落と要点の囲み）だけを見せ、章（##）は閉じた見出しの並びにする。
 * 押すと章が開く。見出しの並びが目次になるので [[toc]] は出さない。商品のある記事は、章の上に絵と名前の並びを置く。
 * 章が2つ未満の文書は、分けずにそのまま出す。
 */
export function ArticleBody({ blocks, sponsored = false, products, related, labels, afterIntro, lang = "ja", t = jaT }: { blocks: Block[]; sponsored?: boolean; products?: Map<string, Offer>; related?: Map<string, RelatedCard>; labels: { hint: string; openAll: string; closeAll: string; products: string; related: string }; /** 導入のすぐ下（章の並びの上）に置くもの */ afterIntro?: React.ReactNode; /** 記事の言語 */ lang?: Lang; /** 部品の文言の訳（getT(lang)） */ t?: T }) {
  const anchors = anchorsOf(blocks);
  const common = { sponsored, products, related, anchors: anchors.byBlock, relatedTitle: labels.related, lang, t };
  const { intro, sections, notes, tail } = sectionsOf(blocks);
  if (sections.length < 2) return <><div className="prose-ja"><Blocks blocks={blocks} skipH1 {...common} /></div>{afterIntro}</>;
  const items = [...anchors.byProduct].flatMap(([id, anchor]) => { const offer = products?.get(id); return offer ? [{ offer, anchor }] : []; });
  return (
    <>
      {intro.some((b) => b.type !== "h1") ? <div className="prose-ja"><Blocks blocks={intro} skipH1 top={false} {...common} /></div> : null}
      {afterIntro}
      <ProductStrip title={labels.products} items={items} t={t} lang={lang} />
      <div className="space-y-3">
        <SectionControls hint={labels.hint} openAll={labels.openAll} closeAll={labels.closeAll} />
        <ArticleSections sections={sections.map((s) => ({ id: s.id, title: s.title, body: <Blocks blocks={s.blocks} top={false} {...common} /> }))} />
      </div>
      {notes.length > 0 ? <div className="prose-ja"><Blocks blocks={notes} top={false} {...common} /></div> : null}
      {tail.length > 0 ? <Blocks blocks={tail} top={false} {...common} /> : null}
    </>
  );
}
